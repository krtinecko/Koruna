# Koruna

Koruna je český simulátor bankovnictví pro Android a web. Můžeš si v něm vyzkoušet převody, virtuální karty, spoření a půjčky. Všechny částky jsou virtuální.

**[Stáhnout nejnovější APK pro Android](https://github.com/krtinecko/Koruna/releases/latest)**

**[Otevřít Korunu v prohlížeči](https://krtinecko.github.io/Koruna/)**

<img src="docs/koruna-android.png" alt="Přehled Koruny na Androidu s virtuální kartou, zůstatkem a historií plateb" width="340">

## Co umí

- Převody mezi virtuálními účty podle přezdívky a přehled příjmů a výdajů.
- Simulované platby fiktivním českým příjemcům a firmám. U vlastní platby můžeš zadat jméno a vybrat logo obchodu.
- Virtuální karty s vlastním názvem a barvou, pozastavením a odebráním s potvrzením.
- Spořicí účty a virtuální půjčky se splátkovým kalendářem.
- Místní demo s ukázkovými účty a online režim pro používání na více telefonech.

## Instalace na Android

V nejnovějším vydání otevři sekci **Assets**, stáhni soubor `.apk` a otevři jej na telefonu. Hotové APK funguje samostatně bez Expo Go.

## Na iPhonu

Otevři webovou Korunu v Safari. Pokud ji chceš mít na ploše, klepni na **Sdílet → Přidat na plochu** a zapni **Otevřít jako webovou aplikaci**, pokud se volba zobrazí. Online přihlášení používá stejné virtuální účty jako Android.

## Vývoj

Projekt používá React Native, Expo SDK 56, SQLite pro místní data a Supabase pro online režim. Po naklonování spusť tyto příkazy ve složce projektu.

```sh
npm ci
npx expo start
```

Projekt otevři v Expo Go pro SDK 56 na Androidu nebo v Android emulátoru. Pro místní demo stačí samotný projekt. Nastavení Supabase a databázové skripty popisuje [návod k online režimu](START.md#2-až-budeš-chtít-účty-mezi-telefony). Soubor `.env` s místní konfigurací patří pouze do tvého checkoutu.

Pro vývoj webové verze spusť `npm run web`. `npm run export:web` vytvoří statický web ve složce `dist`. GitHub Pages používají hodnoty `EXPO_PUBLIC_SUPABASE_URL` a `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` z proměnných repozitáře.
