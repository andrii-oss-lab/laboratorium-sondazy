// Treść wszystkich zadań w jednym miejscu. Kolejność, numery i odpowiedzi
// są takie same jak na slajdach prezentacji (Zadania 1–12).

export const ETAPY = [
  { id: 'start', skrot: 'Start', krotko: 'Start', tytul: 'Na start: krótka ankieta', czesc: 'Start', czas: '2 min',
    cel: 'Krótka rozgrzewka. Do tej ankiety wrócimy na końcu zajęć.' },
  { id: 'liczby', skrot: 'Zgadnij', nr: 1, krotko: '1', tytul: 'Zgadnij liczbę', czesc: 'Część 1 · Czym są sondaże internetowe', czas: '2 min',
    cel: 'Zobaczyć skalę badań przez internet i to, kogo sondaż tylko online pomija.' },
  { id: 'couper', skrot: 'Klasyfikacja', nr: 2, krotko: '2', tytul: 'Sklasyfikuj badanie', czesc: 'Część 2 · Rodzaje sondaży', czas: '3 min', forma: 'w parach',
    cel: 'Odróżnić dobór probabilistyczny od nieprobabilistycznego i nazwać typ badania według Coupera.' },
  { id: 'zrodla', skrot: 'Źródło błędu', nr: 3, krotko: '3', tytul: 'Znajdź źródło błędu', czesc: 'Część 3 · Problem reprezentatywności', czas: '3 min',
    cel: 'Rozpoznać, na którym etapie badania gubimy populację: pokrycie, dobór, braki odpowiedzi czy pomiar.' },
  { id: 'dane', skrot: 'Czyszczenie', nr: 4, krotko: '4', tytul: 'Kogo usunąć z danych?', czesc: 'Część 3 · Problem reprezentatywności', czas: '2 min',
    cel: 'Odróżnić odpowiedzi niskiej jakości (speeder, bot, duplikat) od zwykłego, choć szybkiego respondenta.' },
  { id: 'obciazenie', skrot: 'Obciążenie', nr: 5, krotko: '5', tytul: 'Który sondaż jest najbardziej obciążony?', czesc: 'Część 4 · Metody poprawy', czas: '2 min + symulacja',
    cel: 'Sprawdzić w symulatorze, że o obciążeniu decyduje sposób doboru, a nie wielkość próby.' },
  { id: 'flagi', skrot: 'Flagi', nr: 6, krotko: '6', tytul: 'Czerwone flagi', czesc: 'Część 5 · Analiza badania', czas: '90 s',
    cel: 'Przeczytać doniesienie o sondażu jak metodolog: kto odpowiadał, jak zadano pytanie, czego brakuje.' },
  { id: 'excel', skrot: 'Excel', nr: 7, krotko: '7', tytul: 'Uratuj sondaż (Excel)', czesc: 'Część 6 · Zadanie w Excelu', czas: '18 min', forma: 'w parach',
    cel: 'Policzyć samemu: wartość dużej próby (wzór Menga), kwoty, wagi, deff i wpływ czyszczenia danych.' },
  { id: 'kolejnosc', skrot: 'Budowa ankiety', nr: 8, krotko: '8', tytul: 'Ułóż ankietę', czesc: 'Część 7 · Ankieta do pracy dyplomowej', czas: '90 s',
    cel: 'Poznać standardową budowę kwestionariusza do pracy dyplomowej.' },
  { id: 'napraw', skrot: 'Napraw pytanie', nr: 9, krotko: '9', tytul: 'Napraw pytanie', czesc: 'Część 7 · Ankieta do pracy dyplomowej', czas: '3 min', forma: 'w parach',
    cel: 'Rozpoznać i poprawić typowe błędy w pytaniach ankietowych.' },
  { id: 'narzedzia', skrot: 'Narzędzia', nr: 10, krotko: '10', tytul: 'Dobierz narzędzie', czesc: 'Część 7 · Ankieta do pracy dyplomowej', czas: '1 min',
    cel: 'Wybrać darmowe narzędzie, które pasuje do potrzeb konkretnego badania.' },
  { id: 'ai', skrot: 'AI', nr: 11, krotko: '11', tytul: 'AI w ankiecie: pomaga czy szkodzi?', czesc: 'Część 7 · Ankieta do pracy dyplomowej', czas: '90 s',
    cel: 'Odróżnić rozsądne użycie AI w badaniu od takiego, które psuje dane.' },
  { id: 'quiz', skrot: 'Quiz', nr: 12, krotko: '12', tytul: 'Quiz', czesc: 'Część 8 · Quiz i podsumowanie', czas: '8 min',
    cel: 'Powtórzyć najważniejsze pojęcia ze wszystkich części prezentacji.' },
  { id: 'powrot', skrot: 'Koniec', krotko: 'Koniec', tytul: 'Eksperyment: ochotnicy kontra cała sala', czesc: 'Część 8 · Podsumowanie', czas: '4 min',
    cel: 'Zobaczyć samoselekcję na własnych danych i sprawdzić wzór Menga.' },
];
export const etap = id => ETAPY.find(e => e.id === id);
export const etapLabel = id => { const e = etap(id); return e ? (e.nr ? `Zadanie ${e.nr} · ${e.tytul}` : e.tytul) : ''; };

/* ---------- Start: eksperyment z samoselekcją (w całości na sali) ----------
   Krok 1: dobrowolna ankieta (można pominąć) – ochotnicy to „próba z samoselekcji”.
   Krok 2: to samo pytanie do wszystkich – cała sala to „populacja”.
   Pytanie kontrolne nie powinno mieć związku z chęcią wypełniania ankiet (ρ ≈ 0). */
export const START = {
  tytul: 'Ty i internet: krótka ankieta',
  pytanie: 'Czy w ostatnim miesiącu wypełniłeś(-aś) co najmniej jedną ankietę internetową, o którą ktoś poprosił (np. do pracy dyplomowej)?',
  opcjeY: ['Tak', 'Nie'],
  kontrolne: 'W którym półroczu masz urodziny?',
  opcjeK: ['styczeń–czerwiec', 'lipiec–grudzień'],
  // Pytania tła: kamuflaż i realny wysiłek (6 pytań). Ich odpowiedzi NIE są zapisywane.
  dobrowolna: [
    { id: 'f1', t: 'Ile godzin dziennie spędzasz w internecie poza nauką i pracą?', o: ['mniej niż 2', '2–4', '4–6', 'ponad 6'] },
    { id: 'y' },
    { id: 'f2', t: 'Z jakiego urządzenia najczęściej korzystasz z internetu?', o: ['telefon', 'laptop', 'komputer stacjonarny', 'tablet'] },
    { id: 'k' },
    { id: 'f3', t: 'Jak często korzystasz z narzędzi AI przy nauce?', o: ['codziennie', 'co tydzień', 'rzadziej', 'wcale'] },
    { id: 'f4', t: 'Z ilu serwisów społecznościowych korzystasz co tydzień?', o: ['0–1', '2–3', '4 i więcej'] },
  ],
  wyjasnienie: 'Ankieta na starcie była dobrowolna, więc wypełnili ją chętni. Potem pytanie o wypełnianie ankiet dostali wszyscy. Jeśli chęć udziału wiąże się z badaną cechą (ρ > 0), ochotnicy dają zawyżony wynik. Pytanie kontrolne (półrocze urodzin) nie ma związku z chęcią udziału, więc tam różnica powinna być mała. Pozostałe pytania były tylko tłem ankiety: ich odpowiedzi nie były zapisywane.',
  malaGrupa: 'W grupie 15–25 osób jedna osoba to 4–7 pkt proc., więc wynik jest kruchy i może wyjść słabiej niż w teorii. Tożsamość Menga działa jednak dokładnie dla każdej grupy: różnica = ρ × √((N − n)/n) × σ.',
};
// pełne treści pytań y i k w ankiecie dobrowolnej
START.dobrowolna[1] = { id: 'y', t: START.pytanie, o: START.opcjeY };
START.dobrowolna[3] = { id: 'k', t: START.kontrolne, o: START.opcjeK };

/* ---------- Zadanie 1: Zgadnij liczbę ---------- */
export const LICZBY = {
  przedzialy: ['do 25%', '25–50%', '50–75%', 'ponad 75%'],
  pytania: [
    { id: 'A', tekst: 'Jaką część przychodów polskiej branży badawczej dają badania online (CAWI)?', dobra: 1, wynik: '29,5%', zrodlo: 'PTBRiO i Insight Map, 2024', komentarz: 'CAWI to największa technika w przychodach branży.' },
    { id: 'B', tekst: 'Jaki odsetek dorosłych Polaków regularnie korzysta z internetu?', dobra: 3, wynik: '79%', zrodlo: 'CBOS, 2025', komentarz: 'Co piąty dorosły nie korzysta regularnie z internetu, więc sondaż wyłącznie online z definicji go pomija: to błąd pokrycia.' },
    { id: 'C', tekst: 'Jaki odsetek mieszkańców spisał się przez internet w spisie powszechnym 2021?', dobra: 2, wynik: '56%', zrodlo: 'GUS, NSP 2021', komentarz: 'Nawet spis powszechny łączył samospis internetowy z wywiadami telefonicznymi i bezpośrednimi.' },
  ],
};

/* ---------- Zadanie 2: Sklasyfikuj badanie (typologia Coupera, 2000) ---------- */
export const COUPER = [
  { t: 1, nazwa: 'Sondy rozrywkowe', prob: false, przyklad: '„Sonda” pod artykułem na portalu' },
  { t: 2, nazwa: 'Nieograniczona samoselekcja', prob: false, przyklad: 'Link w mediach społecznościowych, otwarty dla każdego' },
  { t: 3, nazwa: 'Panele ochotnicze (opt-in)', prob: false, przyklad: 'Rejestracja za punkty lub nagrody' },
  { t: 4, nazwa: 'Intercept', prob: true, przyklad: 'Zaproszenie dla co n-tej osoby odwiedzającej stronę' },
  { t: 5, nazwa: 'Lista populacji o wysokim pokryciu', prob: true, przyklad: 'Wszyscy studenci z uczelnianych adresów e-mail' },
  { t: 6, nazwa: 'Mixed-mode z opcją web', prob: true, przyklad: 'CBOS; ESS od rundy 13' },
  { t: 7, nazwa: 'Losowo rekrutowany panel internautów', prob: true, przyklad: 'Losowa rekrutacja, ale tylko osoby z internetem' },
  { t: 8, nazwa: 'Losowy panel całej populacji', prob: true, przyklad: 'LISS (Holandia): sprzęt i internet dla osób offline' },
];
export const KLASYFIKACJA = [
  { id: 'A', opis: 'Sonda „Czy…?” pod artykułem na portalu informacyjnym', prob: false, typ: 1, klucz: 'Nieprobabilistyczne · typ 1, sonda rozrywkowa', why: 'Odpowiada, kto chce, i to dla zabawy. Wynik nie mówi nic o populacji.' },
  { id: 'B', opis: 'Link do ankiety do pracy licencjackiej na grupie roku', prob: false, typ: 2, klucz: 'Nieprobabilistyczne · typ 2, samoselekcja', why: 'Link jest otwarty, a udział zależy od chęci. Klasyczny dobór wygodny.' },
  { id: 'C', opis: 'Panel: ochotnicy zbierają punkty, kwoty płeć × wiek', prob: false, typ: 3, klucz: 'Nieprobabilistyczne · typ 3; kwoty nie zmieniają typu', why: 'Pułapka: kwoty sprawiają, że struktura się zgadza, ale to nadal ochotnicy.' },
  { id: 'D', opis: 'Ankieta do wszystkich studentów UEP na maile uczelniane', prob: true, typ: 5, klucz: 'Probabilistyczne · typ 5, pełna lista populacji', why: 'Pełna lista, ale wynik dotyczy tylko studentów UEP, a braki odpowiedzi i tak zostają.' },
  { id: 'E', opis: 'Pop-up dla co 20. osoby odwiedzającej sklep internetowy', prob: true, typ: 4, klucz: 'Probabilistyczne wśród odwiedzających · typ 4', why: 'Losowe, ale tylko wśród odwiedzających sklep, a nie wszystkich klientów.' },
  { id: 'F', opis: 'List z loginem do osoby wylosowanej z PESEL; można też przez telefon', prob: true, typ: 6, klucz: 'Probabilistyczne · typ 6, mixed-mode z opcją web', why: 'Schemat CBOS i ESS: losowanie z rejestru PESEL, respondent może wybrać internet.' },
];

/* ---------- Zadanie 3: Znajdź źródło błędu (Total Survey Error) ---------- */
export const BLEDY = ['Pokrycie', 'Dobór (samoselekcja)', 'Braki odpowiedzi', 'Pomiar'];
// Lejek błędu całkowitego (jak na slajdzie o TSE): etapy i straty między nimi; indeksy strat = indeksy BLEDY.
export const TSE = {
  etapy: [
    { t: 'Populacja', d: 'dorośli w Polsce' },
    { t: 'Operat', d: 'osoby z internetem' },
    { t: 'Próba', d: 'zaproszeni lub klikający' },
    { t: 'Respondenci', d: 'kto skończył' },
    { t: 'Odpowiedzi', d: 'w bazie danych' },
  ],
  straty: [
    { t: 'Błąd pokrycia', d: 'osoby offline nie mają szans' },
    { t: 'Błąd doboru', d: 'samoselekcja chętnych' },
    { t: 'Braki odpowiedzi', d: 'odmawiający są inni' },
    { t: 'Błąd pomiaru', d: 'pośpiech, sugestia, boty' },
  ],
};
export const ZRODLA = [
  { id: 's1', opis: 'Ankieta o bankowości: osoby bez internetu nie mogą odpowiedzieć', dobra: 0, klucz: 'Błąd pokrycia', why: 'Osoby bez internetu nie są w operacie, więc nie mają szans trafić do próby.' },
  { id: 's2', opis: 'Badanie o komunikacji miejskiej rozesłane na grupie rowerzystów', dobra: 1, klucz: 'Błąd doboru: samoselekcja', why: 'Do próby trafiają ci, których temat obchodzi, a rowerzyści mają inne zdanie niż ogół.' },
  { id: 's3', opis: 'Z 2000 wylosowanych odpowiedziało 300, głównie najaktywniejsi', dobra: 2, klucz: 'Błąd braku odpowiedzi', why: 'Próba była losowa, ale odpowiedzieli inni niż ci, którzy odmówili.' },
  { id: 's4', opis: 'Ktoś zaznacza wszędzie „3” i kończy 40 pytań w 2 minuty', dobra: 3, klucz: 'Błąd pomiaru: satisficing', why: 'Odpowiadanie „byle jak”: speeder i straightlining.' },
  { id: 's5', opis: 'Pytanie: „Czy zgadzasz się, że podatki są za wysokie?”', dobra: 3, klucz: 'Błąd pomiaru: pytanie sugerujące', why: 'Pytanie podsuwa odpowiedź. Lepiej skala od „zdecydowanie za niskie” do „zdecydowanie za wysokie”.' },
];

/* ---------- Zadanie 5: Który sondaż jest najbardziej obciążony? ---------- */
export const OBCIAZENIE = {
  pytanie: '„Czy korzystasz z AI w pracy?”',
  sondaze: [
    { id: 'A', n: 4500, opis: 'Link na portalu branżowym, bez ważenia' },
    { id: 'B', n: 800, opis: 'Panel internetowy opt-in, kwoty płeć × wiek i ważenie' },
    { id: 'C', n: 1200, opis: 'Losowa próba z PESEL, list z loginem i opcja telefonu; 25% odpowiedzi; ważenie' },
  ],
  kolejnosc: ['A', 'B', 'C'],
  klucz: 'Od najbardziej obciążonego: A → B → C. Duże N nie pomaga przy samoselekcji. C ma mało odpowiedzi, ale losowy dobór i znane prawdopodobieństwa wyboru.',
  why: 'A: czytelnicy portalu branżowego częściej korzystają z AI niż ogół i nikt tego nie koryguje, więc ρ jest duże. B: kwoty i wagi wyrównują strukturę, ale w panelu zostaje samoselekcja. C: losowy dobór, ryzyko zostaje tylko po stronie braków odpowiedzi, a ważenie je częściowo ogranicza.',
};

/* ---------- Zadanie 6: Czerwone flagi (fikcyjna notka, jak na slajdzie) ---------- */
// Fragmenty notki: f = flaga (numer jak na slajdzie), n = fragment neutralny.
export const FLAGI = {
  naglowek: [
    { t: 'SONDAŻ: ' },
    { t: '82% Polaków', f: 'f6' },
    { t: ' chce ' },
    { t: 'czterodniowego tygodnia pracy!', n: 'n1' },
  ],
  tresc: [
    { t: 'W ankiecie ' },
    { t: 'na naszym portalu', f: 'f1' },
    { t: ' wzięło udział ' },
    { t: 'aż 15 000 internautów, więc wyniki są w pełni reprezentatywne', f: 'f2' },
    { t: '. ' },
    { t: 'Zapytaliśmy:', n: 'n2' },
    { t: ' „' },
    { t: 'Czy nie uważasz, że', f: 'f3' },
    { t: ' Polacy ' },
    { t: 'pracują za dużo i zasługują', f: 'f4' },
    { t: ' na czterodniowy tydzień pracy?”' },
  ],
  flagi: {
    f1: { nr: 1, nazwa: 'Samoselekcja', opis: 'Czytelnicy portalu to nie wszyscy Polacy, a odpowiadają chętni.' },
    f2: { nr: 2, nazwa: 'Duże N to nie reprezentatywność', opis: 'Liczba odpowiedzi nie usuwa obciążenia (Meng, Literary Digest).' },
    f3: { nr: 3, nazwa: 'Pytanie sugerujące z przeczeniem', opis: '„Czy nie uważasz, że…” podsuwa odpowiedź „tak”.' },
    f4: { nr: 4, nazwa: 'Pytanie podwójne', opis: '„Pracują za dużo” i „zasługują” to dwie różne sprawy.' },
    f6: { nr: 'bonus', nazwa: 'Populacja w nagłówku', opis: 'Badano czytelników portalu, a nagłówek mówi o „Polakach”.' },
  },
  neutralne: {
    n1: 'Sam temat badania jest w porządku.',
    n2: 'Podanie treści pytania to dobra praktyka, nie błąd.',
  },
  // Flaga 5 ze slajdu: czego brakuje w notce
  braki: [
    { id: 'b1', t: 'termin badania', brak: true },
    { id: 'b2', t: 'zleceniodawca i wykonawca', brak: true },
    { id: 'b3', t: 'informacja o ważeniu', brak: true },
    { id: 'b4', t: 'struktura próby', brak: true },
    { id: 'b5', t: 'liczba respondentów', brak: false },
    { id: 'b6', t: 'treść pytania', brak: false },
  ],
  podsumowanie: 'Flaga 5: brak terminu, zleceniodawcy i informacji o ważeniu. Margines błędu i tak nie miałby sensu przy samoselekcji.',
};

/* ---------- Zadanie 7: Excel „Uratuj sondaż” ---------- */
export const EXCEL = {
  plik: 'materialy/Sondaze_zadanie_studenci.xlsx',
  arkusze: [
    { id: 'a1', g: 'Arkusz 1 · 3 min', nazwa: 'Arkusz 1 · 3 min', temat: 'Paradoks dużych danych', pytanie: 'Ile „wart” jest milion odpowiedzi, gdy ρ = 0,005 i N = 30 mln? (n efektywne)', wynik: 1379, tol: 15, fmt: 'liczba', wyjasnienie: 'n efektywne = f/(1−f)/ρ², gdzie f = n/N. Przy ρ = 0,05 zostaje już tylko około 14 osób.' },
    { id: 'a2', g: 'Arkusz 2 · 4 min', nazwa: 'Arkusz 2 · 4 min', temat: 'Dobór kwotowy', pytanie: 'Ilu ankiet brakuje łącznie do wypełnienia kwot (n = 1000)?', wynik: 331, tol: 0, fmt: 'liczba', wyjasnienie: 'Najwolniej zapełniają się kwoty osób 55+: mężczyźni 29%, kobiety 32% po trzech dniach.' },
    { id: 'a3w', g: 'Arkusz 3 · 8 min', nazwa: 'Arkusz 3 · 8 min', temat: 'Wynik ważony', pytanie: 'Odsetek „tak” po ważeniu (w %)', wynik: 39.3, tol: 0.15, fmt: 'proc', wyjasnienie: 'Bez wag 53,0%, po ważeniu 39,3%. Dla porównania GUS: 39,8% osób w wieku 16–74 korzysta z AI.' },
    { id: 'a3d', g: 'Arkusz 3 · 8 min', nazwa: 'Arkusz 3', temat: 'Efekt schematu', pytanie: 'deff Kisha (2 miejsca po przecinku)', wynik: 1.54, tol: 0.011, fmt: 'dec', wyjasnienie: 'deff = n·Σw²/(Σw)². Zróżnicowane wagi zwiększają wariancję.' },
    { id: 'a3n', g: 'Arkusz 3 · 8 min', nazwa: 'Arkusz 3', temat: 'n efektywne', pytanie: 'n efektywne = n / deff (zaokrąglij do całości)', wynik: 324, tol: 2, fmt: 'liczba', wyjasnienie: '500 ankiet po ważeniu jest wartych około 324; margines błędu rośnie z ±4,4 do ±5,3 pkt proc.' },
    { id: 'bonus', g: 'Bonus dla szybszych', nazwa: 'Bonus', temat: 'Czyszczenie danych', pytanie: 'Odsetek „tak” po usunięciu podejrzanych ankiet (w %)', wynik: 41.9, tol: 0.15, fmt: 'proc', wyjasnienie: 'Usuwamy 9 z 40 ankiet (speederzy, straightlining, test uwagi, duplikat): 55% spada do 41,9%.' },
  ],
  wniosek: 'Wagi wyrównały wiek, ale nie usuną samoselekcji wewnątrz grup wieku.',
};

/* ---------- Zadanie 7: formuły krok po kroku (oznaczenia i komórki jak w pliku Excel) ---------- */
// t: element wzoru (_{x} = indeks dolny), op: znak działania, wynik: lewa strona wzoru.
// Wartości i formuły Excela uczestnik widzi dopiero po omówieniu, żeby nie dostać gotowych wyników.
export const FORMULY = [
  { id: 'meng', arkusz: 'Arkusz 1 · paradoks dużych danych', excel: '=MIN($A12;$B12/(1-$B12)/D$8^2)', uwaga: 'MIN pilnuje, żeby n efektywne nie przekroczyło n.', czesci: [
    { t: 'n_{eff}', wynik: true, opis: 'efektywna liczebność: ilu osobom z prostej próby losowej odpowiada próba z samoselekcją.', wartosc: 'ok. 1379 osób przy milionie odpowiedzi i ρ = 0,005' },
    { op: '=' },
    { t: 'f', opis: 'frakcja doboru f = n/N, czyli jaka część populacji odpowiedziała (kolumna B).', wartosc: '1 000 000 / 30 000 000 ≈ 0,033' },
    { op: '/' },
    { t: '(1 − f)', opis: 'część populacji, która nie odpowiedziała.', wartosc: '≈ 0,967' },
    { op: '·' },
    { t: '1/ρ²', opis: 'kara za samoselekcję. ρ to korelacja między udziałem w badaniu a badaną cechą (wiersz 8). Im większe ρ, tym mniejsze n efektywne.', wartosc: 'ρ = 0,005, więc 1/ρ² = 40 000' },
  ] },
  { id: 'waga', arkusz: 'Arkusz 3 · waga grupy', excel: '=B7/E7', uwaga: 'Grupa, której w próbie jest za mało (p < P), dostaje wagę większą od 1.', czesci: [
    { t: 'w_{h}', wynik: true, opis: 'waga każdej ankiety z grupy wieku h (kolumna F).', wartosc: '55+: 2,67; 35–54: 1,00; 18–34: 0,50' },
    { op: '=' },
    { t: 'P_{h}', opis: 'udział grupy w populacji, np. z GUS (kolumna B).', wartosc: '55+: 0,40' },
    { op: '/' },
    { t: 'p_{h}', opis: 'udział grupy w próbie: p_h = n_h / n (kolumna E).', wartosc: '55+: 75 / 500 = 0,15' },
  ] },
  { id: 'wazony', arkusz: 'Arkusz 3 · wynik ważony', excel: '=SUMA(I5:I7)/SUMA(G5:G7)', uwaga: 'Bez wag wychodzi 53,0%, bo w próbie jest za dużo młodych.', czesci: [
    { t: 'ȳ_{w}', wynik: true, opis: 'odsetek „tak” po ważeniu.', wartosc: '196,25 / 500 = 39,3%' },
    { op: '=' },
    { t: 'Σ n_{h}·w_{h}·y_{h}', opis: 'suma kolumny I: ważona liczba odpowiedzi „tak”.', wartosc: '196,25' },
    { op: '/' },
    { t: 'Σ n_{h}·w_{h}', opis: 'suma kolumny G. Po poststratyfikacji wychodzi tyle, ile ankiet.', wartosc: '500' },
  ] },
  { id: 'deff', arkusz: 'Arkusz 3 · efekt schematu Kisha', excel: '=C8*SUMA(H5:H7)/SUMA(G5:G7)^2', uwaga: 'Im bardziej zróżnicowane wagi, tym większe deff.', czesci: [
    { t: 'deff', wynik: true, opis: 'ile razy ważenie zwiększa wariancję wyniku w porównaniu z próbą bez wag.', wartosc: '1,54' },
    { op: '=' },
    { t: 'n', opis: 'liczba ankiet (komórka C8).', wartosc: '500' },
    { op: '·' },
    { t: 'Σ n_{h}·w_{h}²', opis: 'suma kolumny H.', wartosc: 'ok. 770,8' },
    { op: '/' },
    { t: '(Σ n_{h}·w_{h})²', opis: 'kwadrat sumy kolumny G.', wartosc: '500² = 250 000' },
  ] },
  { id: 'neff', arkusz: 'Arkusz 3 · n efektywne', excel: '=C8/B16', uwaga: '500 ankiet po ważeniu jest wartych tyle, co ok. 324 bez wag.', czesci: [
    { t: 'n_{eff}', wynik: true, opis: 'ile ankiet bez wag dałoby taką samą precyzję.', wartosc: 'ok. 324' },
    { op: '=' },
    { t: 'n', opis: 'liczba ankiet.', wartosc: '500' },
    { op: '/' },
    { t: 'deff', opis: 'efekt schematu z wiersza 16.', wartosc: '1,54' },
  ] },
  { id: 'margines', arkusz: 'Arkusz 3 · margines błędu po ważeniu', excel: '=1,96*PIERWIASTEK(B14*(1-B14)/B17)*100', uwaga: 'Przy samoselekcji margines i tak nie mówi nic o obciążeniu.', czesci: [
    { t: 'MoE', wynik: true, opis: 'margines błędu 95% w punktach procentowych.', wartosc: '±5,3 pkt proc. (bez wag ±4,4)' },
    { op: '=' },
    { t: '1,96', opis: 'wartość z rozkładu normalnego dla poziomu ufności 95%.', wartosc: '1,96' },
    { op: '·' },
    { t: '√(p_{w}(1 − p_{w}) / n_{eff})', opis: 'błąd standardowy odsetka. Po ważeniu bierzemy wynik ważony p_w i n efektywne zamiast n.', wartosc: '√(0,393 · 0,607 / 324) ≈ 0,027' },
    { op: '·' },
    { t: '100', opis: 'zamiana na punkty procentowe.', wartosc: '100' },
  ] },
];

/* ---------- Zadanie 9: Napraw pytanie ---------- */
export const NAPRAW = [
  { id: 'A', pytanie: 'Czy nie uważasz, że studia magisterskie są niepotrzebne?', odp: 'Tak / Nie', diagnoza: 'Przeczenie i sugestia', lepiej: '„Na ile zgadzasz się, że studia magisterskie pomagają na rynku pracy?” Skala 1–5 i „nie wiem”.' },
  { id: 'B', pytanie: 'Jak oceniasz jakość i cenę jedzenia w stołówce?', odp: 'Bardzo dobrze / Dobrze / Źle', diagnoza: 'Pytanie podwójne', lepiej: 'Dwa pytania: jakość (1–5) i cena (1–5), plus „nie korzystam ze stołówki”.' },
  { id: 'C', pytanie: 'Ile zarabiasz?', odp: '0–2000 zł / 2000–4000 zł / ponad 4000 zł', diagnoza: 'Nakładające się przedziały, brak odmowy', lepiej: '0–1999 / 2000–3999 / 4000 zł i więcej / „wolę nie odpowiadać”; pytanie na końcu ankiety.' },
];

/* ---------- Zadanie 4: Kogo usunąć z danych? ---------- */
export const DANE = {
  kontekst: 'Ankieta ma 20 pytań. Mediana czasu wypełniania to 6 minut. Pytanie kontrolne brzmi: „Zaznacz «raczej się nie zgadzam»”.',
  // Dane do wykresów na kartach respondentów: czas w sekundach, 20 odpowiedzi na skali 1–5 (pytanie 12 to test uwagi, poprawnie = 2).
  mediana: 360, prog: 0.4, test: 11, testOk: 2,
  opcje: ['Zostaw', 'Usuń'],
  profile: [
    { id: 'A', czas: 70, wzor: Array(20).fill(3), opis: 'Czas 1 min 10 s. We wszystkich pytaniach odpowiedź „3”. Pytanie kontrolne niezaliczone.', usun: true, why: 'Speeder (poniżej 40% mediany), straightlining i niezdany test uwagi.' },
    { id: 'B', czas: 340, wzor: [4, 3, 5, 4, 2, 4, 3, 4, 5, 3, 4, 2, 3, 4, 4, 5, 3, 2, 4, 3], otwarte: 'Dojeżdżam tramwajem, zimą częściej autobusem', opis: 'Czas 5 min 40 s. Odpowiedzi zróżnicowane, test zdany. Pytanie otwarte: „Dojeżdżam tramwajem, zimą częściej autobusem”.', usun: false, why: 'Typowy, rzetelny respondent.' },
    { id: 'C', czas: 150, wzor: [2, 4, 3, 5, 4, 3, 2, 4, 3, 4, 5, 2, 4, 3, 3, 4, 2, 5, 3, 4], opis: 'Czas 2 min 30 s. Odpowiedzi zróżnicowane, test zdany.', usun: false, why: 'Szybki, ale powyżej progu 40% mediany (2 min 24 s) i bez innych sygnałów. Nadgorliwe czyszczenie też zniekształca wynik.' },
    { id: 'D', czas: 365, wzor: [3, 4, 4, 2, 5, 3, 4, 3, 2, 4, 4, 2, 3, 5, 4, 3, 4, 2, 3, 4], otwarte: 'Jako model językowy nie mam osobistych doświadczeń, ale…', opis: 'Czas 6 min 5 s, test zdany. Pytanie otwarte: „Jako model językowy nie mam osobistych doświadczeń, ale…”.', usun: true, why: 'Odpowiedź wygenerowana przez AI: bot albo wklejka z czatu. Test uwagi tego nie wykrył.' },
    { id: 'E', czas: 336, wzor: [4, 3, 5, 4, 2, 4, 3, 4, 5, 3, 4, 2, 3, 4, 4, 5, 3, 2, 4, 3], otwarte: 'Dojeżdżam tramwajem, zimą częściej autobusem', duplikat: 'B', opis: 'To samo urządzenie i identyczne odpowiedzi jak w ankiecie B, wysłana 40 s później.', usun: true, why: 'Duplikat: ta sama osoba liczyłaby się dwa razy.' },
    { id: 'F', czas: 840, wzor: [5, 4, 4, 3, 4, 2, 5, 4, 3, 3, 4, 2, 4, 4, 5, 3, 3, 4, 2, 4], otwarte: 'nie wiem', opis: 'Czas 14 min. Odpowiedzi zróżnicowane, test zdany. Pytanie otwarte: „nie wiem”.', usun: false, why: 'Długi czas i krótka odpowiedź to nie błąd. „Nie wiem” jest uczciwą odpowiedzią.' },
  ],
  wniosek: 'Czyścimy według reguł ustalonych przed badaniem (czas, test uwagi, duplikaty, odpowiedzi otwarte), a nie „na oko”. Te same reguły ćwiczycie w bonusie w Excelu.',
};

/* ---------- Zadanie 8: Ułóż ankietę ---------- */
export const KOLEJNOSC = {
  bloki: [
    { id: 'wstep', t: 'Wstęp: cel badania, czas wypełniania, anonimowość, informacja RODO' },
    { id: 'filtr', t: 'Pytanie filtrujące, np. „Czy pracujesz w trakcie studiów?”' },
    { id: 'glowne', t: 'Pytania główne: od ogólnych do szczegółowych' },
    { id: 'drazliwe', t: 'Pytania drażliwe, np. o zarobki, z opcją „wolę nie odpowiadać”' },
    { id: 'metryczka', t: 'Metryczka: wiek, płeć, kierunek, rok studiów' },
  ],
  poczatek: ['glowne', 'metryczka', 'drazliwe', 'wstep', 'filtr'],
  why: 'Wstęp buduje zaufanie i spełnia RODO. Filtr kieruje do właściwych pytań. Pytania główne idą od ogólnych do szczegółowych. Trudne pytania na końcu nie zniechęcają na starcie, a metryczka na końcu nie męczy i nie wpływa na odpowiedzi.',
};
export const kolejnoscPoprawna = KOLEJNOSC.bloki.map(b => b.id);

/* ---------- Zadanie 10: Dobierz narzędzie (jak na slajdzie z narzędziami) ---------- */
export const NARZEDZIA = {
  opcje: ['Google Forms', 'Microsoft Forms', 'LimeSurvey', 'Interankiety', 'SurveyPlanet'],
  sytuacje: [
    { id: 's1', opis: 'Szybka ankieta do licencjatu: chcesz mieć wyniki od razu w arkuszu i nic nie płacić.', dobra: 0, why: 'Google Forms: najprostszy start i eksport do Arkuszy Google.' },
    { id: 's2', opis: 'Masz uczelniane konto Microsoft 365, a analizę zrobisz w Excelu.', dobra: 1, why: 'Microsoft Forms: konto uczelniane i integracja z Excelem.' },
    { id: 's3', opis: 'Pytasz o zdrowie, dane muszą zostać na serwerze uczelni i potrzebujesz rozbudowanej logiki.', dobra: 2, why: 'LimeSurvey: open source na własnym serwerze, pełna kontrola danych.' },
    { id: 's4', opis: 'Chcesz polskiego narzędzia zgodnego z RODO, wystarczy kilkadziesiąt odpowiedzi.', dobra: 3, why: 'Interankiety: polskie i zgodne z RODO, ale za darmo tylko 50 odpowiedzi miesięcznie.' },
  ],
  uwaga: 'Limity planów darmowych się zmieniają: sprawdzajcie je na stronach producentów przed badaniem.',
};

/* ---------- Zadanie 11: AI w ankiecie (jak na slajdzie o AI) ---------- */
export const AI_ANKIETA = {
  opcje: ['Pomaga', 'Szkodzi'],
  sytuacje: [
    { id: 'a1', opis: 'Przed pilotażem prosisz AI o wskazanie pytań dwuznacznych i sugerujących, a decyzję o poprawkach podejmujesz sam.', dobra: 0, why: 'Pretest z pomocą AI wyłapuje błędy, a decyzja zostaje po stronie badacza.' },
    { id: 'a2', opis: 'Zamiast zbierać odpowiedzi, generujesz 300 „syntetycznych respondentów” i opisujesz ich jak próbę.', dobra: 1, why: 'Model językowy nie zastąpi pomiaru opinii prawdziwych ludzi.' },
    { id: 'a3', opis: 'AI wstępnie koduje 500 odpowiedzi otwartych, a Ty sprawdzasz losowe 10% i poprawiasz klucz kodowania.', dobra: 0, why: 'Kodowanie odpowiedzi otwartych z kontrolą człowieka przyspiesza analizę.' },
    { id: 'a4', opis: 'Respondent wkleja pytanie otwarte do czatu i przepisuje odpowiedź.', dobra: 1, why: '„LLM pollution”: odpowiedź nie jest opinią respondenta.' },
    { id: 'a5', opis: 'AI tłumaczy kwestionariusz, a tłumaczenie przechodzi przegląd ludzi i pretest.', dobra: 0, why: 'Tak robi ESS w rundzie 13: tłumaczenie przez LLM jako jeden krok procedury TRAPD.' },
  ],
};

/* ---------- Zadanie 12: quiz (te same 16 pytań co w pliku do Kahoota) ---------- */
export const QUIZ = [
  { q: 'Co oznacza skrót CAWI?', a: ['Computer-Assisted Web Interviewing', 'Computer-Assisted Wireless Interview', 'Central Analysis of Web Inquiries', 'Computer-Aided Writing Interface'], ok: 0, czas: 20 },
  { q: 'Jaki udział w przychodach polskiej branży badawczej miał CAWI w 2024 r.?', a: ['ok. 10%', 'ok. 30%', 'ok. 60%', 'ok. 80%'], ok: 1, czas: 20 },
  { q: 'Które badanie online jest probabilistyczne?', a: ['Link udostępniony na grupie roku', 'Panel opt-in z punktami za ankiety', 'Losowa próba z PESEL, login w liście', 'Sonda na portalu informacyjnym'], ok: 2, czas: 20 },
  { q: 'Kto zaproponował w 2000 r. typologię sondaży internetowych?', a: ['Leslie Kish', 'Mick P. Couper', 'George Gallup', 'Jerzy Neyman'], ok: 1, czas: 20 },
  { q: 'Osoby bez internetu nie mogą trafić do próby. To błąd:', a: ['pokrycia', 'pomiaru', 'przetwarzania danych', 'losowy'], ok: 0, czas: 20 },
  { q: 'Literary Digest (1936) zebrał ok. 2,4 mln odpowiedzi. Jaka była jego prognoza?', a: ['Błędna – wskazał przegranego', 'Trafna co do 1 pkt proc.', 'Trafna dzięki ważeniu', 'Nie opublikowano prognozy'], ok: 0, czas: 20 },
  { q: '250 tys. odpowiedzi z Facebooka czy 1000 z panelu losowego – który sondaż był trafniejszy?', a: ['250 tys. z Facebooka', 'Oba tak samo', 'Nie da się tego ocenić', '1000 z panelu losowego'], ok: 3, czas: 20 },
  { q: 'Ilu badanych opt-in poniżej 30 lat „miało licencję” na atomowy okręt podwodny (Pew)?', a: ['0%', '2%', '30%', '12%'], ok: 3, czas: 20 },
  { q: 'Agent AI w badaniu Westwooda (2025) przechodził standardowe testy uwagi w:', a: ['12% prób', '50% prób', '99,8% prób', '75% prób'], ok: 2, czas: 20 },
  { q: 'Dobór kwotowy gwarantuje:', a: ['Losowość wewnątrz komórek', 'Znane prawdopodobieństwa wyboru', 'Zgodną strukturę tylko dla zmiennych kwot', 'Brak obciążenia wyników'], ok: 2, czas: 20 },
  { q: 'Grupa stanowi 40% populacji i 15% próby. Jaka jest jej waga poststratyfikacyjna?', a: ['0,375', '1,00', '2,67', '0,55'], ok: 2, czas: 30 },
  { q: 'Co się dzieje, gdy wagi są bardzo zróżnicowane?', a: ['Maleje wariancja', 'Rośnie deff, maleje n efektywne', 'Znika obciążenie', 'Rośnie stopa odpowiedzi'], ok: 1, czas: 20 },
  { q: 'Sondaż na Xboxie (2012): 93% mężczyzn. Co dało trafne prognozy?', a: ['Większa próba', 'Usunięcie odpowiedzi kobiet', 'MRP – model i poststratyfikacja', 'Losowanie z PESEL'], ok: 2, czas: 20 },
  { q: 'Od której rundy Europejski Sondaż Społeczny zbiera dane tylko przez web i papier?', a: ['Runda 13 (2027/28)', 'Runda 10', 'Runda 11', 'Runda 12'], ok: 0, czas: 20 },
  { q: 'Respondent odpowiedział na 40 pytań w 45 sekund. Jak go nazywamy?', a: ['Speeder', 'Straightliner', 'Nonrespondent', 'Respondent kwotowy'], ok: 0, czas: 20 },
  { q: '„Czy studia są ciekawe i przydatne?” – jaki to błąd?', a: ['Pytanie sugerujące', 'Brak opcji „nie wiem”', 'Pytanie podwójne', 'Zbyt długa skala'], ok: 2, czas: 20 },
];
export const quizId = i => 'q' + i;

/* ---------- Ciekawostki, które prowadzący może wysłać na ekrany ---------- */
export const CIEKAWOSTKI = [
  { id: 'digest', etap: 'zrodla', tytul: 'Literary Digest, 1936', tekst: '2,4 mln odesłanych ankiet wskazało zwycięstwo Landona. Wygrał Roosevelt z ok. 61% głosów. Zawiódł i operat, i braki odpowiedzi (Squire, 1988).' },
  { id: 'meng', etap: 'zrodla', tytul: 'Paradoks dużych danych', tekst: 'USA 2016: przy ρ ≈ −0,005 aż 2,3 mln odpowiedzi daje taki błąd jak losowa próba ok. 400 osób (Meng, 2018).' },
  { id: 'facebook', etap: 'flagi', tytul: '250 tysięcy = 10 osób', tekst: 'Przy szacowaniu odsetka zaszczepionych 250 tys. odpowiedzi tygodniowo z Facebooka było wartych tyle, co 10 losowo wybranych osób (Bradley i in., 2021).' },
  { id: 'okret', etap: 'dane', tytul: 'Licencja na okręt podwodny', tekst: '12% badanych opt-in poniżej 30 lat zadeklarowało licencję na atomowy okręt podwodny. W rzeczywistości to praktycznie zero (Pew, 2024).' },
  { id: 'bot', etap: 'ai', tytul: 'Agent AI jako respondent', tekst: 'Agent oparty na LLM zdał 99,8% standardowych testów uwagi w 6000 prób (Westwood, 2025). Skala zagrożenia jest sporna.' },
  { id: 'xbox', etap: 'obciazenie', tytul: 'Sondaż na Xboxie', tekst: '93% mężczyzn i 65% osób w wieku 18–29 lat, a mimo to po MRP prognozy wyborów 2012 były porównywalne z tradycyjnymi sondażami (Wang i in., 2015).' },
  { id: 'pew', etap: 'obciazenie', tytul: 'Panele losowe vs opt-in', tekst: 'Średni błąd na 28 wskaźnikach: 2,6 pkt proc. w panelach probabilistycznych i 5,8 w próbach opt-in, przy tej samej metodzie ważenia (Pew, 2023).' },
  { id: 'cbos', etap: 'flagi', tytul: 'CBOS 2025', tekst: 'Surowe dane z próby PESEL dawały Trzaskowskiemu 29,5%, z telefonicznej 38,7%. Po ważeniu i imputacji 32,7%, wynik wyborów 31,4% (Sadowski i Batorski, 2025).' },
  { id: 'gus', etap: 'excel', tytul: 'Wasi respondenci też używają AI', tekst: 'Z AI korzysta już 39,8% Polaków w wieku 16–74 (GUS, 2026).' },
];

/* ---------- Punktacja ---------- */
export const PKT = { zadanie: 100, quizMax: 1000, quizMin: 500 };
