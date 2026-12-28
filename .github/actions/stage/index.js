// based on stage/index.js from ungoogled-chromium-windows, license in LICENSE.ungoogled_chromium
import * as core from '@actions/core';
import * as io from '@actions/io';
import * as exec from '@actions/exec';
import {DefaultArtifactClient} from '@actions/artifact';
import {existsSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';

const ROOT = 'C:\\hxp';
const TIMEOUT_EXIT_CODE = 42;

async function upload(name, files, root, days) {
    const artifact = new DefaultArtifactClient();
    for (let i = 0; i < 5; ++i) {
        try { await artifact.deleteArtifact(name); } catch {}
        try {
            await artifact.uploadArtifact(name, files, root, {retentionDays: days, compressionLevel: 0});
            return;
        } catch (e) {
            console.error(`Upload failed: ${e}`);
            await new Promise(r => setTimeout(r, 10000));
        }
    }
    throw new Error(`Could not upload ${name}`);
}

// exit code 1 is only a warning, there are always a few broken symlinks in src
async function run7z(args) {
    const code = await exec.exec('7z', [...args, '-bso0'], {ignoreReturnCode: true});
    if (code > 1) throw new Error(`7z failed with code ${code}`);
}

async function saveBuild(stageName) {
    const fixes = readdirSync(`${ROOT}\\patches\\fixes`).filter(f => f.endsWith('.patch'));
    writeFileSync(`${ROOT}\\build\\src\\.fixes`, fixes.join('\n') + '\n');
    await new Promise(r => setTimeout(r, 5000));
    await run7z(['a', '-tzip', `${ROOT}\\stage.zip`, `${ROOT}\\build\\src`, '-mx=3', '-mtc=on']);
    await upload(stageName, [`${ROOT}\\stage.zip`], ROOT, 5);
}

// annotations are cut at about 4000 characters
function reportErrors(errors) {
    let text = '';
    let count = 0;
    for (const line of errors) {
        if (text.length + line.length > 3500) {
            if (++count === 9) return;
            core.error(text);
            text = '';
        }
        text += line.slice(0, 600) + '\n';
    }
    if (text) core.error(text);
}

async function run() {
    process.on('SIGINT', () => {});
    const start = Math.floor(Date.now() / 1000);
    const arch = core.getInput('arch', {required: true});
    if (!['x86', 'x64'].includes(arch)) throw new Error(`Unknown architecture: ${arch}`);
    if (core.getBooleanInput('finished')) {
        core.setOutput('finished', true);
        return;
    }
    const stageName = `stage-${arch}`;
    const first = core.getBooleanInput('first');
    // run id of a failed build to continue from
    const resume = first ? JSON.parse(readFileSync('resume.json', 'utf8'))[arch] : '';
    if (!first || resume) {
        await exec.exec(process.execPath, [`${import.meta.dirname}\\download.js`, stageName, `${ROOT}\\build`, resume],
            {env: {...process.env, GH_TOKEN: core.getInput('token')}});
        await run7z(['x', `${ROOT}\\build\\stage.zip`, `-o${ROOT}\\build`, '-y']);
        await io.rmRF(`${ROOT}\\build\\stage.zip`);
        await exec.exec('python', ['scripts/apply_fixes.py', ROOT]);
    }
    const args = ['build.py', '--ci', String(start), '-j', '4'];
    if (arch === 'x86') args.push('--x86');
    let tail = '';
    let rest = '';
    const errors = new Set();
    const keep = data => {
        tail = (tail + data).slice(-3500);
        const lines = (rest + data).split(/\r?\n/);
        rest = lines.pop();
        for (const line of lines) {
            if (/\berror(\[E\d+\])?:|^FAILED:|hunk.*FAILED/i.test(line) && errors.size < 500) errors.add(line.trim());
        }
    };
    const listeners = {stdout: keep, stderr: keep};
    const code = await exec.exec('python', args, {cwd: ROOT, ignoreReturnCode: true, listeners});
    reportErrors(errors);
    if (code === 0) {
        await exec.exec('python', [...args, '--do-package'], {cwd: ROOT});
        const zips = readdirSync(`${ROOT}\\build`).filter(f => /^helium-xp_.*\.zip$/.test(f));
        if (zips.length !== 1) throw new Error(`Expected one package, got: ${zips}`);
        await upload(`helium-xp-${arch}`, [`${ROOT}\\build\\${zips[0]}`], `${ROOT}\\build`, 14);
        core.setOutput('finished', true);
    } else if (code === TIMEOUT_EXIT_CODE) {
        await saveBuild(stageName);
        core.setOutput('finished', false);
    } else {
        // keep the progress if it got as far as compiling
        if (existsSync(`${ROOT}\\build\\src\\out\\Default\\build.ninja`)) await saveBuild(stageName);
        throw new Error(`Build failed with code ${code}\n${tail}`);
    }
}

run().catch(err => core.setFailed(err.message));
