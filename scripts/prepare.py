# fetches helium-windows and swaps in our patches
# usage: python prepare.py C:\hxp
import shutil
import subprocess
import sys
from pathlib import Path

HELIUM_WINDOWS = '098a452054ddc9e27f536ca7b1c42deb1a10072e'
REPO = Path(__file__).resolve().parent.parent
# first two are already in supermium, 04 replaces the third
SKIPPED = ('windows-disable-encryption.patch', 'windows-disable-machine-id.patch',
           'change-branding.patch')


def git(*args, cwd):
    subprocess.run(['git', '-c', 'core.autocrlf=false', '-c', 'core.longpaths=true', *args],
                   cwd=cwd, check=True)


def main():
    dest = Path(sys.argv[1]).resolve()
    if dest.exists() and any(dest.iterdir()):
        sys.exit(f'{dest} is not empty')
    dest.mkdir(parents=True, exist_ok=True)
    git('init', '-q', cwd=dest)
    git('config', 'core.autocrlf', 'false', cwd=dest)
    git('remote', 'add', 'origin', 'https://github.com/imputnet/helium-windows.git', cwd=dest)
    git('fetch', '-q', '--depth=1', 'origin', HELIUM_WINDOWS, cwd=dest)
    git('checkout', '-q', 'FETCH_HEAD', cwd=dest)
    git('submodule', 'update', '--init', '--depth=1', cwd=dest)
    git('apply', str(REPO / 'scripts' / 'helium-windows.patch'), cwd=dest)

    common = dest / 'helium-chromium' / 'patches'
    shutil.rmtree(common)
    common.mkdir()
    names = sorted(p.name for p in (REPO / 'patches').glob('0[123]-*.patch'))
    assert len(names) == 3, names
    for name in names:
        shutil.copy(REPO / 'patches' / name, common)
    (common / 'series').write_text('\n'.join(names) + '\n', encoding='utf-8', newline='\n')

    series = dest / 'patches' / 'series'
    lines = [x for x in series.read_text(encoding='utf-8').splitlines() if x.strip()]
    kept = [x for x in lines if not x.endswith(SKIPPED)]
    assert len(lines) - len(kept) == len(SKIPPED)
    shutil.copy(REPO / 'patches' / '04-helium-branding.patch', dest / 'patches')
    # build fixes go last, so a saved build can pick up only the new ones
    fixes = sorted((REPO / 'patches' / 'fixes').glob('*.patch'))
    (dest / 'patches' / 'fixes').mkdir()
    for fix in fixes:
        shutil.copy(fix, dest / 'patches' / 'fixes')
    kept += ['04-helium-branding.patch'] + [f'fixes/{x.name}' for x in fixes]
    series.write_text('\n'.join(kept) + '\n', encoding='utf-8', newline='\n')
    print('done', dest)


if __name__ == '__main__':
    main()
