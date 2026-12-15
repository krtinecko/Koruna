# Koruna

Koruna je český simulátor bankovnictví pro Android. Můžeš si v něm vyzkoušet převody, virtuální karty, spoření a půjčky. Všechny částky jsou virtuální.

**[Stáhnout nejnovější APK pro Android](https://github.com/krtinecko/Koruna/releases/latest)**

<img src="docs/koruna-android.png" alt="Přehled Koruny na Androidu s virtuální kartou, zůstatkem a historií plateb" width="340">

## Co umí

- Převody mezi virtuálními účty podle přezdívky a přehled příjmů a výdajů.
- Simulované platby fiktivním českým příjemcům a firmám. U vlastní platby můžeš zadat jméno a vybrat logo obchodu.
- Virtuální karty s vlastním názvem a barvou, pozastavením a odebráním s potvrzením.
- Spořicí účty a virtuální půjčky se splátkovým kalendářem.
- Místní demo s ukázkovými účty a online režim pro používání na více telefonech.

## Instalace na Android

V nejnovějším vydání otevři sekci **Assets**, stáhni soubor `.apk` a otevři jej na telefonu. Hotové APK funguje samostatně bez Expo Go.

## Vývoj

Projekt používá React Native, Expo SDK 56, SQLite pro místní data a Supabase pro online režim. Po naklonování spusť tyto příkazy ve složce projektu.

```sh
npm ci
npx expo start
```

Projekt otevři v Expo Go pro SDK 56 na Androidu nebo v Android emulátoru. Pro místní demo stačí samotný projekt. Nastavení Supabase a databázové skripty popisuje [návod k online režimu](START.md#2-až-budeš-chtít-účty-mezi-telefony). Soubor `.env` s místní konfigurací patří pouze do tvého checkoutu.
