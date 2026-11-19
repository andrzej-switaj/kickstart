# KickStart ⚽ – instrukcja uruchomienia

Aplikacja webowa (PWA) instalowana na iPhonie z Safari („Do ekranu początkowego”).
Działa offline, synchronizuje telefon syna i rodzica przez Supabase i wysyła powiadomienia push (iOS 16.4+).

## Co jest w środku

| Plik / folder | Do czego służy |
|---|---|
| `index.html`, `css/`, `js/`, `icons/`, `sw.js`, `manifest.webmanifest` | aplikacja (to idzie na GitHub Pages) |
| `config.js` | adres i klucz Supabase + publiczny klucz push |
| `js/content-exercises.js` | biblioteka ćwiczeń i domyślne treningi (rano ~15 min, wieczór ~30 min, weekend ~60 min) |
| `js/content-quiz.js` | pytania: matematyka, angielski, polski, przyroda/geografia (6 klasa) |
| `supabase/schema.sql` | baza danych |
| `supabase/notifications.sql` | wyzwalacz i harmonogram powiadomień |
| `supabase/functions/notify/index.ts` | funkcja wysyłająca powiadomienia |
| `../kickstart-sekrety/SEKRETY.txt` | **prywatne** klucze – nigdy ich nie publikuj |

## Krok 1 – Supabase (baza i synchronizacja)

1. Załóż konto na <https://supabase.com> → **New project** (region: *Central EU (Frankfurt)*, plan Free).
2. **SQL Editor → New query** → wklej całą zawartość `supabase/schema.sql` → **Run**.
3. **Project Settings → API**: skopiuj *Project URL* i klucz *anon public* do `config.js`
   (`SUPABASE_URL`, `SUPABASE_ANON_KEY`).

## Krok 2 – Powiadomienia push

1. **Edge Functions → Deploy a new function → Via Editor**, nazwa: `notify`.
   Wklej zawartość `supabase/functions/notify/index.ts` → **Deploy**.
2. **Edge Functions → Secrets**: dodaj 4 wartości z pliku `kickstart-sekrety/SEKRETY.txt`
   (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `CRON_SECRET`).
3. W `supabase/notifications.sql` podmień `<<<PROJECT_REF>>>` (część adresu przed `.supabase.co`),
   `<<<ANON_KEY>>>` i `<<<CRON_SECRET>>>`, a potem uruchom go w **SQL Editor**.

## Krok 3 – GitHub Pages (adres aplikacji)

1. Na <https://github.com> → **New repository** → nazwa `kickstart`, **Public**.
2. **Add file → Upload files** → przeciągnij **zawartość** folderu `kickstart`
   (bez folderu `supabase` i bez `INSTRUKCJA.md`, choć nie zaszkodzą) → **Commit**.
3. **Settings → Pages → Branch: main / (root) → Save**. Po ~1 minucie aplikacja jest pod adresem
   `https://TWOJA-NAZWA.github.io/kickstart/`.

> Klucz *anon* Supabase i publiczny klucz push mogą być jawne. Dostępu do danych rodziny pilnuje
> 8-znakowy kod rodziny i PIN rodzica sprawdzany w bazie (5 błędnych prób = blokada na 15 min).

## Krok 4 – Telefony

**Rodzic:** Safari → adres aplikacji → *Udostępnij → Do ekranu początkowego* → otwórz z ikony →
**Jestem rodzicem → Nowa rodzina** (imię syna, PIN) → zapisz **kod rodziny** → Ustawienia → włącz powiadomienia.
Drugi rodzic: *Jestem rodzicem → Mam już kod* (kod + PIN).

**Syn:** Safari → adres → *Do ekranu początkowego* → otwórz z ikony → **Jestem synem** → kod rodziny →
na ekranie głównym **🔔 Włącz przypomnienia**.

> Ważne: na iPhonie aplikacja z ekranu początkowego ma osobne dane niż Safari, więc konfigurację
> zawsze rób już w aplikacji otwartej z ikony.

## Jak działa

- **Dni powszednie:** Poranny rozruch (~15 min) + Wieczorny trening (~30 min, z piłką i quizem).
- **Weekend:** Weekendowy mecz treningowy (~60 min).
- **Punkty:** 2 pkt za ćwiczenie, bonus za ukończony trening (30/50/100 – gdy zrobione ≥80% ćwiczeń),
  5 pkt za dobrą odpowiedź w quizie. Dodatkowe quizy mają dzienny limit punktów (domyślnie 150).
- **Poziomy:** Żak → Orlik → Młodzik → Trampkarz → Junior → … → Legenda.
- **Seria 🔥:** kolejne dni z co najmniej jednym treningiem.
- **Pora snu 🌙:** noc przed szkołą (nd–czw) 22:00–22:30, noc weekendowa (pt–sob) 23:00–23:30. Syn klika „Idę spać”
  w oknie (lub do 60 min wcześniej) i dostaje 20 pkt, a co 7 nocy z rzędu bonus +50. Po czasie godzina się zapisuje bez punktów.
  Rodzic widzi godziny w pulpicie i może zmienić okna i punkty w Ustawieniach.
- **Hasło dnia 💬:** codziennie inna sentencja motywacyjna; rodzic może dodać własne (co trzeci dzień).
- **Nagrody:** syn wymienia punkty, rodzic zatwierdza (dostaje powiadomienie).
- **Rodzic** może edytować każdy trening (kolejność, czas, powtórzenia, przerwy, quizy), nagrody,
  godziny przypomnień, przedmioty i własne słówka z angielskiego.

## Aktualizacje

Po zmianie plików wgraj je ponownie na GitHub. Aplikacja pobiera najnowszą wersję przy otwarciu
z internetem; zmień numer wersji w `sw.js` (`CACHE = 'kickstart-v…'`) i w `index.html` (`?v=…` przy plikach).

## Test na Macu

`ruby -run -e httpd -- --port=8765 kickstart` i otwórz <http://localhost:8765>.
Bez uzupełnionego `config.js` aplikacja działa w trybie lokalnym (jedno urządzenie, rodzic wchodzi PIN-em przez 🔒).
