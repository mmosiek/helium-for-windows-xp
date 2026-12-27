# Helium for Windows XP

Helium 0.8.5 przeniesione na Supermium v144, żeby działało na Windows XP. Wersje x86 i x64.

Na razie wersja robocza, jeszcze ani razu się nie skompilowała.

## Budowanie

Wszystko buduje się na GitHub Actions. Wystarczy wysłać tag:

    git tag x86-1
    git push origin x86-1

`x64-*` buduje 64 bity, `obie-*` obie wersje. Można też odpalić ręcznie z zakładki Actions.
Gotowy zip jest potem na dole strony z buildem.

## Uruchamianie na XP

Do zipa trzeba dorzucić `progwrp.dll` przez progwrp_patcher od autora Supermium:
https://github.com/win32ss/supermium/issues/1452

Ta dllka ma zamknięty kod, więc nie ma jej w repo.

## Co jest w środku

- `patches/01` Helium na Supermium
- `patches/02` devtools i wyszukiwarki
- `patches/03` uBlock
- `patches/04` nazwa programu
- `skrypty/` przygotowanie źródeł do builda

Wygląd i ustawienia prywatności są z Helium. Obsługa XP, czcionki GDI i klasyczny motyw z Supermium.
Nie ma stylów kart z Supermium i zamykania karty dwuklikiem.

Źródła: supermium `82756ad44eee3166e8ac4fa7605632690ac70bc9`, helium-windows 0.8.5.1

## Podziękowania

- [Helium](https://github.com/imputnet/helium)
- [Supermium](https://github.com/win32ss/supermium)
- [ungoogled-chromium](https://github.com/ungoogled-software/ungoogled-chromium)

Projekt nieoficjalny, niezwiązany z autorami powyższych.

## Licencja

GPL-3.0, tak jak Helium. Kod z ungoogled-chromium i Chromium na swoich licencjach (BSD).
