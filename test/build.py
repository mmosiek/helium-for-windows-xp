# fake build: timeout, then failure, then success
import sys
from pathlib import Path
root = Path('build')
if '--do-package' in sys.argv:
    (root / 'helium-xp_test_x86-windows.zip').write_bytes(b'test')
    sys.exit()
n_file = root / 'src' / 'n'
n = int(n_file.read_text()) + 1 if n_file.exists() else 1
(root / 'src/out/Default').mkdir(parents=True, exist_ok=True)
(root / 'src/out/Default/build.ninja').write_text('x')
n_file.write_text(str(n))
print('call', n, 'mtime of old.txt', (root / 'src/old.txt').stat().st_mtime, flush=True)
print(f'foo.cc:{n}: error: test error', flush=True)
sys.exit({1: 42, 2: 1}.get(n, 0))
