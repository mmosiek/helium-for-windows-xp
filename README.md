# Helium for Windows XP

Helium 0.8.5 ported to Supermium v144 so it can run on Windows XP. x86 and x64.

Work in progress, it has not compiled even once yet.

## Building

Everything is built on GitHub Actions. Just push a tag:

    git tag x86-2
    git push origin x86-2

`x64-*` builds 64-bit, `all-*` builds both. You can also start it by hand from the Actions tab.
The finished zip is at the bottom of the build page.

If a build fails while compiling, put the run id in `resume.json`, add the fix to `patches/fixes`
and push a new tag. It continues from there instead of starting over.

## Running on XP

You need to add `progwrp.dll` to the zip with progwrp_patcher from the author of Supermium:
https://github.com/win32ss/supermium/issues/1452

That dll is closed source, so it is not in this repo.

## What's inside

- `patches/01` Helium on Supermium
- `patches/02` devtools and search engines
- `patches/03` uBlock
- `patches/04` program name
- `scripts/` prepares the source for the build

Look and privacy settings come from Helium. XP support, GDI fonts and the classic theme come from Supermium.
Supermium tab styles and closing tabs with a double click are not included.

Sources: supermium `82756ad44eee3166e8ac4fa7605632690ac70bc9`, helium-windows 0.8.5.1

## Credits

- [Helium](https://github.com/imputnet/helium)
- [Supermium](https://github.com/win32ss/supermium)
- [ungoogled-chromium](https://github.com/ungoogled-software/ungoogled-chromium)

Unofficial project, not affiliated with any of the above.

## License

GPL-3.0, same as Helium. Code from ungoogled-chromium and Chromium keeps its own license (BSD).
