// based on stage/index.js from ungoogled-chromium-windows, license in LICENSE.ungoogled_chromium
import * as core from '@actions/core';
import * as io from '@actions/io';
import * as exec from '@actions/exec';
import {DefaultArtifactClient} from '@actions/artifact';
import {readdirSync} from 'node:fs';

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
    if (!core.getBooleanInput('first')) {
        await exec.exec(process.execPath, [`${import.meta.dirname}\\download.js`, stageName, `${ROOT}\\build`]);
        await exec.exec('7z', ['x', `${ROOT}\\build\\stage.zip`, `-o${ROOT}\\build`, '-y', '-bso0']);
        await io.rmRF(`${ROOT}\\build\\stage.zip`);
    }
    const args = ['build.py', '--ci', String(start), '-j', '2'];
    if (arch === 'x86') args.push('--x86');
    let tail = '';
    const keep = data => { tail = (tail + data).slice(-3500); };
    const listeners = {stdout: keep, stderr: keep};
    const code = await exec.exec('python', args, {cwd: ROOT, ignoreReturnCode: true, listeners});
    if (code === 0) {
        await exec.exec('python', [...args, '--do-package'], {cwd: ROOT});
        const zips = readdirSync(`${ROOT}\\build`).filter(f => /^helium-xp_.*\.zip$/.test(f));
        if (zips.length !== 1) throw new Error(`Expected one package, got: ${zips}`);
        await upload(`helium-xp-${arch}`, [`${ROOT}\\build\\${zips[0]}`], `${ROOT}\\build`, 14);
        core.setOutput('finished', true);
    } else if (code === TIMEOUT_EXIT_CODE) {
        await new Promise(r => setTimeout(r, 5000));
        await exec.exec('7z', ['a', '-tzip', `${ROOT}\\stage.zip`, `${ROOT}\\build\\src`, '-mx=3', '-mtc=on', '-bso0']);
        await upload(stageName, [`${ROOT}\\stage.zip`], ROOT, 2);
        core.setOutput('finished', false);
    } else {
        throw new Error(`Build failed with code ${code}\n${tail}`);
    }
}

run().catch(err => core.setFailed(err.message));
