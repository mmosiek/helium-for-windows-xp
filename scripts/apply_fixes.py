# applies patches/fixes that a restored build does not have yet
# usage: python apply_fixes.py C:\hxp
import subprocess
import sys
from pathlib import Path


def main():
    root = Path(sys.argv[1])
    src = root / 'build' / 'src'
    done_file = src / '.fixes'
    done = done_file.read_text(encoding='utf-8').split() if done_file.exists() else []
    for fix in sorted((root / 'patches' / 'fixes').glob('*.patch')):
        if fix.name in done:
            continue
        print('applying', fix.name)
        subprocess.run([str(src / 'third_party/git/usr/bin/patch.exe'), '-p1', '--ignore-whitespace',
                        '--no-backup-if-mismatch', '--forward', '-i', str(fix)], cwd=src, check=True)
        done.append(fix.name)
        done_file.write_text('\n'.join(done) + '\n', encoding='utf-8', newline='\n')


if __name__ == '__main__':
    main()
