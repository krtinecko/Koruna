# Koruna pro Android a iPhone
## 1. Spusť místní demo
1. Rozbal celý ZIP. Otevři složku, kde vidíš package.json a App.js.
2. Na Windows nainstaluj Node.js LTS z https://nodejs.org/ včetně npm. Použij Node 22.13 nebo novější. Otevři nové okno terminálu až po instalaci.
3. Klikni do adresního řádku otevřené složky v Průzkumníku, napiš cmd a stiskni Enter. Příkazy níže zadávej jednotlivě. První stáhne balíčky, druhý je sladí s verzí Expo a třetí zobrazí QR kód.
```bat
npm install
npx expo install --fix
npx expo start
```
4. V Androidu otevři Expo Go pro SDK 56. Verzi pro Android najdeš na https://expo.dev/go?sdkVersion=56&platform=android&device=true . Připoj mobil i počítač ke stejné Wi-Fi a v Expo Go naskenuj QR kód z terminálu. Dokud aplikaci zkoušíš, nech terminál otevřený.
5. Uvidíš účet @alex s 10 000 Kč. V Platbách vyber @nina, napiš 125,50 a potvrď převod. Na přehledu má zbýt 9 874,50 Kč. V Profilu přepni na @nina. Její zůstatek má být 10 125,50 Kč. Oba účty uvidí stejný převod ve své historii. Data dema se ukládají do telefonu.
6. V sekci Karta vyzkoušej pozastavení a aktivaci. SIM identifikátor slouží pouze v aplikaci. Převody mezi účty fungují i s pozastavenou kartou.

## 2. Až budeš chtít účty mezi telefony
Místní demo můžeš používat samostatně. Online režim má vlastní účty a historii.

1. Na https://supabase.com/ založ samostatný prázdný projekt v tarifu Free. Použij jej pouze pro tento simulátor.
2. V SQL Editoru otevři nový dotaz, vlož celý obsah souboru supabase.sql a jednou klikni na Run. Tím vznikne databáze a pravidla pro převody.
3. V Authentication v nastavení registrací povol přihlašování e-mailem a vypni Confirm email pro tento testovací projekt. Aplikace z přezdívky vytvoří interní adresu s koncovkou @koruna.example. Schránka je fiktivní a reset hesla přes e-mail zde nefunguje.
4. V Connect svého projektu najdi Project URL a Publishable key. Ve složce s package.json vytvoř soubor pojmenovaný přesně .env a vlož dva řádky s vlastními hodnotami. V Poznámkovém bloku zvol při uložení typ „Všechny soubory“.
```ini
EXPO_PUBLIC_SUPABASE_URL=https://TVUJ-PROJEKT.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_TVUJ_VEREJNY_KLIC
```
   Do mobilní aplikace patří pouze veřejný publishable key. Heslo databáze a tajný klíč patří správci projektu.
5. Ukonči Expo v terminálu přes Ctrl+C a spusť npx expo start --clear. Po otevření uvidíš ONLINE SIMULÁTOR. Vytvoř dva různé účty s přezdívkami a vlastními testovacími hesly. Na jednom telefonu se mezi nimi můžeš odhlásit a přihlásit. Na druhém můžeš otevřít stejný projekt.
6. Každý nový účet dostane 10 000 virtuálních Kč. Převod zadej pomocí přezdívky příjemce. Pro aktualizaci na druhém telefonu stáhni přehled prstem dolů.

## 3. Zpřístupni Korunu na iPhonu přes TestFlight

Pro první sestavení potřebuješ přístup k projektu v Expo a k týmu s aktivním členstvím v Apple Developer Programu. Sestavení běží v Expo cloudu a můžeš ho spustit z Windows.

1. V nastavení projektu na Expo ověř, že prostředí `preview` obsahuje `EXPO_PUBLIC_SUPABASE_URL` a `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` pro stejný Supabase projekt jako Android APK. Soubor `.env` nech lokálně.
2. Přihlas se do Expo přes `npx eas-cli@latest login` a spusť sestavení a odeslání do App Store Connect.

   ```sh
   npx eas-cli@latest build --platform ios --profile testflight --auto-submit
   ```

3. V App Store Connect přidej sestavení do externí skupiny v TestFlight. První sestavení pro skupinu musí projít kontrolou Apple. Po schválení můžeš kamarády pozvat e-mailem nebo odkazem a oni si Korunu nainstalují v TestFlight.

## Více karet a úprava zůstatku
V online projektu po základním supabase.sql spusť v SQL Editoru také zustatek.sql a karty.sql, každý jako samostatný dotaz. Pokud už účet používáš a ruční zůstatek funguje, stačí pro přidávání karet spustit karty.sql. V místním demu přeskoč nastavení databáze.

V záložce Karty klepni na Přidat kartu. Zadej vlastní název, vyber Visa, Mastercard nebo American Express a jednu ze tří barev. Náhled se mění při výběru. Po vytvoření můžeš přepínat mezi kartami a každou samostatně pozastavit. Všechny patří k jednomu virtuálnímu účtu.

## Nastavení profilu
V Profil → Nastavení si vyber světlý nebo tmavý vzhled. Volba se ukládá na telefonu. U online účtu můžeš změnit heslo zadáním současného a dvojím zadáním nového. Pokud už karty používáš online, spusť aktualizovaný karty.sql pro podporu American Express.

## Platby fiktivním příjemcům a firmám

Záložka **Příjemci** obsahuje fiktivní kontakty z Česka. Platbu firmě vytvoříš přes profilovou fotku → **Nastavení** → **Vlastní simulovaná platba**. Vyber logo, zadej název podle potřeby a potvrď částku. Platba se odečte od virtuálního zůstatku a objeví se v záložce **Platby → Historie** s označením simulace.

Pro online režim po základním `supabase.sql` spusť také `simulovane-platby.sql`. V lokálním demu fungují simulované platby bez databázového nastavení.

## Soubory
- App.js obsahuje české obrazovky a navigaci.
- bank.mjs počítá částky v celých haléřích a provádí místní převody.
- cloud.js spojuje aplikaci se Supabase.
- supabase.sql zakládá účty, zapisuje historii a provádí obě části převodu v jedné databázové transakci.
