# pobiera helium-windows i podmienia patche
# uzycie: python przygotuj.py C:\hxp
import shutil
import subprocess
import sys
from pathlib import Path

HELIUM_WINDOWS = '098a452054ddc9e27f536ca7b1c42deb1a10072e'
REPO = Path(__file__).resolve().parent.parent
# dwa pierwsze sa juz w supermium, zamiast trzeciego jest 04
POMINIETE = ('windows-disable-encryption.patch', 'windows-disable-machine-id.patch',
             'change-branding.patch')


def git(*args, cwd):
    subprocess.run(['git', '-c', 'core.autocrlf=false', '-c', 'core.longpaths=true', *args],
                   cwd=cwd, check=True)


def main():
    cel = Path(sys.argv[1]).resolve()
    if cel.exists() and any(cel.iterdir()):
        sys.exit(f'{cel} nie jest pusty')
    cel.mkdir(parents=True, exist_ok=True)
    git('init', '-q', cwd=cel)
    git('config', 'core.autocrlf', 'false', cwd=cel)
    git('remote', 'add', 'origin', 'https://github.com/imputnet/helium-windows.git', cwd=cel)
    git('fetch', '-q', '--depth=1', 'origin', HELIUM_WINDOWS, cwd=cel)
    git('checkout', '-q', 'FETCH_HEAD', cwd=cel)
    git('submodule', 'update', '--init', '--depth=1', cwd=cel)
    git('apply', str(REPO / 'skrypty' / 'helium-windows.patch'), cwd=cel)

    wspolne = cel / 'helium-chromium' / 'patches'
    shutil.rmtree(wspolne)
    wspolne.mkdir()
    nazwy = sorted(p.name for p in (REPO / 'patches').glob('0[123]-*.patch'))
    assert len(nazwy) == 3, nazwy
    for nazwa in nazwy:
        shutil.copy(REPO / 'patches' / nazwa, wspolne)
    (wspolne / 'series').write_text('\n'.join(nazwy) + '\n', encoding='utf-8', newline='\n')

    seria = cel / 'patches' / 'series'
    linie = [x for x in seria.read_text(encoding='utf-8').splitlines() if x.strip()]
    zostaja = [x for x in linie if not x.endswith(POMINIETE)]
    assert len(linie) - len(zostaja) == len(POMINIETE)
    shutil.copy(REPO / 'patches' / '04-nazwa-helium.patch', cel / 'patches')
    seria.write_text('\n'.join(zostaja + ['04-nazwa-helium.patch']) + '\n', encoding='utf-8',
                     newline='\n')
    print('gotowe', cel)


if __name__ == '__main__':
    main()
