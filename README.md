# Laboratorium sondaży – zajęcia na żywo

Interaktywna strona do prezentacji **„Sondaże internetowe: rodzaje i reprezentatywność, przykładowe badanie”**
(Metoda reprezentacyjna, UEP, 15.12.2026). Każdy uczestnik otwiera ją na swoim komputerze lub telefonie,
odpowiada na zadania 1–12 ze slajdów, a wyniki całej sali pojawiają się na żywo na ekranie.

| Strona | Dla kogo | Co robi |
| --- | --- | --- |
| `index.html` | uczestnicy | dołączenie pseudonimem, eksperyment z samoselekcją, zadania 1–12, symulator, asystent AI |
| `prowadzacy.html` | prowadzący | otwieranie etapów, odsłanianie odpowiedzi, quiz, ciekawostki, eksport wyników |
| `ekran.html` | projektor | kod QR do dołączenia, wyniki sali, symulacje, quiz, ranking |
| `asystent/asystent.py` | laptop prowadzącego | łączy bazę z lokalnym modelem w Ollamie |

Bez konfiguracji strona działa w **trybie demo**: karty jednej przeglądarki synchronizują się ze sobą
(dobre do próby). Tryb na żywo dla całej sali wymaga darmowej bazy Firebase (10 minut, niżej).

## 1. Uruchomienie lokalnie (localhost)

Moduły JavaScript nie działają z `file://`, więc stronę trzeba podać przez serwer:

```bash
cd laboratorium-sondazy
python3 -m http.server 8000
```

Otwórz `http://localhost:8000/prowadzacy.html` (PIN dowolny, np. 1234), w kolejnych kartach
`http://localhost:8000/` jako uczestnicy i `http://localhost:8000/ekran.html` jako ekran.
Na Macu możesz też dwukrotnie kliknąć `start-lokalnie.command`.

## 2. Baza na żywo: Firebase Realtime Database

1. [console.firebase.google.com](https://console.firebase.google.com) → **Add project** (np. `sondaze-lab`, Analytics niepotrzebne).
2. **Build → Realtime Database → Create database** → lokalizacja *Belgium (europe-west1)* → **Start in locked mode**.
3. **Build → Authentication → Get started → Sign-in method → Anonymous → Enable**.
4. **Project settings → General → Your apps → `</>`** → zarejestruj aplikację web → skopiuj obiekt `firebaseConfig`.
5. Wklej go do `js/config.js` w miejsce `export const FIREBASE = null;`, np.:
   ```js
   export const FIREBASE = { apiKey: '…', authDomain: '…', databaseURL: 'https://…europe-west1.firebasedatabase.app', projectId: '…', appId: '…' };
   ```
6. **Realtime Database → Rules** → wklej całą zawartość `database.rules.json` → **Publish**.
7. **Authentication → Settings → Authorized domains** → dodaj `TWOJ-LOGIN.github.io`.

Klucze z `firebaseConfig` nie są tajne (są w każdej stronie z Firebase). Bazę chronią reguły:
tylko zalogowani anonimowo mogą czytać, każdy zapisuje wyłącznie swoje odpowiedzi, a stan zajęć
zmienia tylko prowadzący z PIN-em. Odpowiedzi w quizie przyjmowane są tylko w czasie pytania.

> Projekt Bloom ma już bazę, ale ma własne reguły. Czysty nowy projekt jest prostszy i bezpieczniejszy.

## 3. Publikacja na GitHub Pages

1. Na github.com utwórz **publiczne** repozytorium `laboratorium-sondazy`.
2. Wgraj zawartość tego folderu (GitHub Desktop, VS Code albo w przeglądarce „Add file → Upload files”), razem z plikiem `.nojekyll`.
   Na Macu Finder ukrywa pliki z kropką (Cmd+Shift+. je pokazuje). Bez `.nojekyll` GitHub pomija folder `js/vendor`, więc ekran zawiesza się na „Łączenie…” (brak kodu QR). Plik możesz też utworzyć w przeglądarce: „Add file → Create new file”, nazwa `.nojekyll`, pusta treść.
   ```bash
   git init && git add . && git commit -m "Laboratorium sondaży"
   git branch -M main
   git remote add origin https://github.com/TWOJ-LOGIN/laboratorium-sondazy.git
   git push -u origin main
   ```
3. **Settings → Pages → Build and deployment → Deploy from a branch → main / (root) → Save.**
4. Po minucie strona działa pod `https://TWOJ-LOGIN.github.io/laboratorium-sondazy/`.
   Link dla uczestników: `…/laboratorium-sondazy/?pokoj=MR15`, panel: `…/prowadzacy.html`, ekran: `…/ekran.html`.

## 4. Asystent AI na lokalnym modelu (Ollama)

Pytania uczestników trafiają do bazy, skrypt na Twoim Macu przekazuje je do Ollamy i zapisuje odpowiedź.
Laptop robi tylko połączenia wychodzące, więc nie trzeba tunelu ani wspólnego Wi-Fi.

```bash
ollama pull qwen2.5:7b                         # ok. 4,7 GB, dobrze radzi sobie z polskim
python3 asystent/asystent.py --pokoj MR15      # zapyta o PIN prowadzącego
```

- Model zmienisz flagą `--model` (np. `llama3.1:8b`, `gemma2:9b` albo polski Bielik – nazwę znajdziesz na ollama.com, wyszukując „bielik”).
- Wiedzę asystenta (zadania, wzory, komórki w Excelu) opisuje `asystent/kontekst.md`. Asystent tłumaczy krok po kroku i nie podaje gotowych wyników.
- Gdy skrypt nie działa, odpowiada wbudowana baza wiedzy (`js/kb.js`), a prowadzący może odpowiedzieć ręcznie w panelu (zakładka „Asystent”).
- Na M1 Pro model 7B odpowiada w kilka sekund; pytania ustawiają się w kolejce.

## 5. Przebieg zajęć (zgodny ze slajdami)

| Slajd | Etap w panelu | Co się dzieje |
| --- | --- | --- |
| 2 „Dołączcie do zajęć” | Start | ekran pokazuje QR; każdy widzi krótką **dobrowolną** ankietę „Ty i internet” (krok 1 eksperymentu; zapisujemy tylko 2 z 6 pytań) |
| po agendzie | Start | w panelu „Otwórz pytanie do wszystkich” (krok 2): odpowiada cała sala |
| po slajdzie 4 | 1 · Zgadnij liczbę | głosowanie, odsłanianie A, B, C |
| po slajdzie 8 | 2 · Sklasyfikuj badanie | rodzaj doboru i typ Coupera, odsłanianie A–F |
| po slajdzie 9 | 3 · Znajdź źródło błędu | pokrycie / dobór / braki odpowiedzi / pomiar |
| po slajdzie 11 | 4 · Kogo usunąć z danych? | sześciu respondentów: zostaw albo usuń (speeder, bot, duplikat) |
| po slajdzie 16 | 5 · Obciążenie | głosowanie, potem symulacja: kropki całej sali na ekranie |
| po slajdzie 19 | 6 · Czerwone flagi | klikanie fragmentów notki, mapa znalezionych flag |
| 20–21 | 7 · Excel | pobranie pliku, zgłaszanie wyników, postęp par, asystent |
| po slajdzie 22 | 8 · Ułóż ankietę | kolejność pięciu bloków kwestionariusza |
| po slajdzie 23 | 9 · Napraw pytanie | poprawki z „Doktorem pytań”, najlepsze na ekranie |
| po slajdzie 24 | 10 · Dobierz narzędzie | cztery sytuacje, wybór narzędzia ze slajdu |
| po slajdzie 25 | 11 · AI: pomaga czy szkodzi? | pięć sposobów użycia AI w badaniu |
| 26 | 12 · Quiz | 16 pytań na czas, ranking (bez limitu graczy) |
| 27 | Koniec | wyniki eksperymentu: ochotnicy vs cała sala, ρ i wzór Menga na danych z sali |

Zadania nie mają osobnych slajdów: w czasie zadania projektor pokazuje `ekran.html` (treść zadania + wyniki na żywo).

**Eksperyment a mała grupa (15–25 osób).** Cała sala to „populacja”, ochotnicy to „próba”, więc porównanie
jest dokładne dla sali. Jedna osoba to jednak 4–7 pkt proc., więc efekt może wyjść słabiej niż w teorii.
Tożsamość Menga (różnica = ρ × √((N − n)/n) × σ) zgadza się zawsze, a pytanie kontrolne pokazuje, że cecha
niezwiązana z chęcią udziału nie przesuwa się.

Plik `Kahoot_sondaze_import.xlsx` zostaje jako plan B dla quizu.

## 6. Lista kontrolna

- [ ] Rano: otwórz panel, ustaw PIN pokoju (pierwsze wejście ustawia go na stałe), uruchom asystenta.
- [ ] Próba z 2–3 telefonami: dołączenie, odpowiedź, odsłonięcie, quiz.
- [ ] Projektor: `ekran.html` na drugim monitorze, klawisz **F** = pełny ekran.
- [ ] Po zajęciach: panel → Ekran → **Eksport wyników (JSON)**, potem **Wyczyść pokój**.

## 7. Prywatność

Uczestnik podaje tylko pseudonim. Logowanie jest anonimowe (bez e-maila), dane leżą w Twojej bazie
Firebase i można je usunąć jednym przyciskiem. Strona nie używa ciasteczek ani analityki.

## 8. Struktura

```
index.html, prowadzacy.html, ekran.html   strony
css/app.css                               wygląd (jasny motyw, dostępność)
js/config.js                              konfiguracja Firebase i kod pokoju
js/content.js                             treść wszystkich zadań (jedno źródło prawdy)
js/store.js                               warstwa danych: Firebase albo tryb demo
js/sim.js                                 symulator sondaży (populacja jak w Excelu)
js/wyniki.js, js/widoki.js                punktacja i widoki wyników
js/wykresy.js                             wykresy i grafiki zadań (oś, mapa Coupera, lejek TSE, karty respondentów, skład prób, krzywa Menga)
js/doctor.js, js/kb.js                    „Doktor pytań” i baza wiedzy asystenta
js/uczestnik.js, prowadzacy.js, ekran.js  logika stron
js/vendor/qrcode.js                       qrcode-generator (MIT, Kazuhiko Arase)
asystent/asystent.py, kontekst.md         mostek do Ollamy
database.rules.json                       reguły bezpieczeństwa bazy
materialy/                                plik Excel dla studentów
```

## 9. Problemy

- **„Nie udało się połączyć z bazą”** – sprawdź `databaseURL` w `js/config.js` i czy włączone jest logowanie anonimowe.
- **Odpowiedzi się nie zapisują** – reguły nie zostały opublikowane albo uczestnik jest offline (status w nagłówku).
- **Zapomniany PIN** – w konsoli Firebase usuń wpis `klucze/KOD` lub użyj nowego kodu pokoju. W trybie demo PIN zapisuje się w przeglądarce: użyj nowego kodu pokoju albo wyczyść dane witryny.
- **Ekran zawiesza się na „Łączenie…”** – w repozytorium brakuje pliku `.nojekyll` (patrz punkt 3).
- **Asystent offline** – Ollama nie działa (`ollama list`), zły PIN albo brak internetu na laptopie.
- **Sieć uczelni blokuje stronę** – uczestnicy mogą użyć danych komórkowych; strona działa też na telefonie.
