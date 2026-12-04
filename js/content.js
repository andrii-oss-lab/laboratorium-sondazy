// Treść wszystkich zadań w jednym miejscu. Kolejność, numery i odpowiedzi
// są takie same jak na slajdach prezentacji (Zadania 1–9).

export const ETAPY = [
  { id: 'start', skrot: 'Start', krotko: 'Start', tytul: 'Na start: krótka ankieta', czesc: 'Start', czas: '2 min' },
  { id: 'z1', skrot: 'Zgadnij', nr: 1, krotko: '1', tytul: 'Zgadnij liczbę', czesc: 'Część 1 · Czym są sondaże internetowe', czas: '2 min' },
  { id: 'z2', skrot: 'Klasyfikacja', nr: 2, krotko: '2', tytul: 'Sklasyfikuj badanie', czesc: 'Część 2 · Rodzaje sondaży', czas: '3 min', forma: 'w parach' },
  { id: 'z3', skrot: 'Źródło błędu', nr: 3, krotko: '3', tytul: 'Znajdź źródło błędu', czesc: 'Część 3 · Problem reprezentatywności', czas: '3 min' },
  { id: 'z4', skrot: 'Obciążenie', nr: 4, krotko: '4', tytul: 'Który sondaż jest najbardziej obciążony?', czesc: 'Część 4 · Metody poprawy', czas: '2 min + symulacja' },
  { id: 'z5', skrot: 'Flagi', nr: 5, krotko: '5', tytul: 'Czerwone flagi', czesc: 'Część 5 · Analiza badania', czas: '90 s' },
  { id: 'z6', skrot: 'Excel', nr: 6, krotko: '6', tytul: 'Uratuj sondaż (Excel)', czesc: 'Część 6 · Zadanie w Excelu', czas: '18 min', forma: 'w parach' },
  { id: 'z7', skrot: 'Pytania', nr: 7, krotko: '7', tytul: 'Napraw pytanie', czesc: 'Część 7 · Ankieta do pracy dyplomowej', czas: '3 min', forma: 'w parach' },
  { id: 'z8', skrot: 'Mini-badanie', nr: 8, krotko: '8', tytul: 'Zaprojektujcie mini-badanie', czesc: 'Część 7 · Ankieta do pracy dyplomowej', czas: '4 min', forma: 'w grupach' },
  { id: 'z9', skrot: 'Quiz', nr: 9, krotko: '9', tytul: 'Quiz', czesc: 'Część 8 · Quiz i podsumowanie', czas: '8 min' },
  { id: 'powrot', skrot: 'Koniec', krotko: 'Koniec', tytul: 'Eksperyment: ochotnicy kontra cała sala', czesc: 'Część 8 · Podsumowanie', czas: '4 min' },
];
export const etap = id => ETAPY.find(e => e.id === id);
export const etapLabel = id => { const e = etap(id); return e ? (e.nr ? `Zadanie ${e.nr} · ${e.tytul}` : e.tytul) : ''; };

/* ---------- Start: eksperyment z samoselekcją (w całości na sali) ----------
   Krok 1: dobrowolna ankieta (można pominąć) – ochotnicy to „próba z samoselekcji”.
   Krok 2: to samo pytanie do wszystkich – cała sala to „populacja”.
   Pytanie kontrolne nie powinno mieć związku z chęcią wypełniania ankiet (ρ ≈ 0). */
export const START = {
  pytanie: 'Czy zwykle wypełniasz ankiety, o które ktoś prosi na grupie?',
  kontrolne: 'Czy urodziłeś(-aś) się w pierwszej połowie roku (styczeń–czerwiec)?',
  dobrowolna: [
    { id: 'f1', t: 'Ile godzin średnio śpisz w nocy?', o: ['mniej niż 6', '6–7', '7–8', 'ponad 8'] },
    { id: 'y', t: 'Czy zwykle wypełniasz ankiety, o które ktoś prosi na grupie?', o: ['Tak', 'Nie'] },
    { id: 'f2', t: 'Jak zwykle dojeżdżasz na uczelnię?', o: ['komunikacja miejska', 'samochód', 'rower lub hulajnoga', 'pieszo'] },
    { id: 'k', t: 'Czy urodziłeś(-aś) się w pierwszej połowie roku (styczeń–czerwiec)?', o: ['Tak', 'Nie'] },
    { id: 'f3', t: 'Ile kaw lub herbat wypijasz dziennie?', o: ['0', '1', '2', '3 i więcej'] },
    { id: 'f4', t: 'Czy pracujesz w trakcie studiów?', o: ['tak, na etat', 'tak, dorywczo', 'nie'] },
  ],
  wyjasnienie: 'Najpierw ankieta była dobrowolna: wypełnili ją chętni. Potem to samo pytanie dostali wszyscy. Jeśli chęć udziału wiąże się z badaną cechą (ρ > 0), ochotnicy dają zawyżony wynik. Przy pytaniu kontrolnym (miesiąc urodzenia) takiego związku nie ma, więc różnica powinna być mała.',
  malaGrupa: 'W grupie 15–25 osób jedna osoba to 4–7 pkt proc., więc wynik jest kruchy i może wyjść słabiej niż w teorii. Tożsamość Menga działa jednak dokładnie dla każdej grupy: różnica = ρ × √((N − n)/n) × σ.',
};

/* ---------- Zadanie 1: Zgadnij liczbę ---------- */
export const Z1 = {
  przedzialy: ['do 25%', '25–50%', '50–75%', 'ponad 75%'],
  pytania: [
    { id: 'A', tekst: 'Jaką część przychodów polskiej branży badawczej dają badania online (CAWI)?', dobra: 1, wynik: '29,5%', zrodlo: 'PTBRiO i Insight Map, 2024', komentarz: 'CAWI to największa technika w przychodach branży.' },
    { id: 'B', tekst: 'Jaki odsetek dorosłych Polaków regularnie korzysta z internetu?', dobra: 3, wynik: '79%', zrodlo: 'CBOS, 2025', komentarz: 'Co piąty dorosły nie korzysta regularnie z internetu, więc sondaż wyłącznie online z definicji go pomija: to błąd pokrycia.' },
    { id: 'C', tekst: 'Jaki odsetek mieszkańców spisał się przez internet w spisie powszechnym 2021?', dobra: 2, wynik: '56%', zrodlo: 'GUS, NSP 2021', komentarz: 'Nawet spis powszechny łączył samospis internetowy z wywiadami telefonicznymi i bezpośrednimi.' },
  ],
};

/* ---------- Zadanie 2: Sklasyfikuj badanie (typologia Coupera, 2000) ---------- */
export const COUPER = [
  { t: 1, nazwa: 'Sondy rozrywkowe', prob: false },
  { t: 2, nazwa: 'Nieograniczona samoselekcja', prob: false },
  { t: 3, nazwa: 'Panele ochotnicze (opt-in)', prob: false },
  { t: 4, nazwa: 'Intercept', prob: true },
  { t: 5, nazwa: 'Lista populacji o wysokim pokryciu', prob: true },
  { t: 6, nazwa: 'Mixed-mode z opcją web', prob: true },
  { t: 7, nazwa: 'Losowo rekrutowany panel internautów', prob: true },
  { t: 8, nazwa: 'Losowy panel całej populacji', prob: true },
];
export const Z2 = [
  { id: 'A', opis: 'Sonda „Czy…?” pod artykułem na portalu informacyjnym', prob: false, typ: 1, klucz: 'Nieprobabilistyczne · typ 1, sonda rozrywkowa', why: 'Odpowiada, kto chce, i to dla zabawy. Wynik nie mówi nic o populacji.' },
  { id: 'B', opis: 'Link do ankiety do pracy licencjackiej na grupie roku', prob: false, typ: 2, klucz: 'Nieprobabilistyczne · typ 2, samoselekcja', why: 'Link jest otwarty, a udział zależy od chęci. Klasyczny dobór wygodny.' },
  { id: 'C', opis: 'Panel: ochotnicy zbierają punkty, kwoty płeć × wiek', prob: false, typ: 3, klucz: 'Nieprobabilistyczne · typ 3; kwoty nie zmieniają typu', why: 'Pułapka: kwoty sprawiają, że struktura się zgadza, ale to nadal ochotnicy.' },
  { id: 'D', opis: 'Ankieta do wszystkich studentów UEP na maile uczelniane', prob: true, typ: 5, klucz: 'Probabilistyczne · typ 5, pełna lista populacji', why: 'Pełna lista, ale wynik dotyczy tylko studentów UEP, a braki odpowiedzi i tak zostają.' },
  { id: 'E', opis: 'Pop-up dla co 20. osoby odwiedzającej sklep internetowy', prob: true, typ: 4, klucz: 'Probabilistyczne wśród odwiedzających · typ 4', why: 'Losowe, ale tylko wśród odwiedzających sklep, a nie wszystkich klientów.' },
  { id: 'F', opis: 'List z loginem do osoby wylosowanej z PESEL; można też przez telefon', prob: true, typ: 6, klucz: 'Probabilistyczne · typ 6, mixed-mode z opcją web', why: 'Schemat CBOS i ESS: losowanie z rejestru PESEL, respondent może wybrać internet.' },
];

/* ---------- Zadanie 3: Znajdź źródło błędu (Total Survey Error) ---------- */
export const BLEDY = ['Pokrycie', 'Dobór (samoselekcja)', 'Braki odpowiedzi', 'Pomiar'];
export const Z3 = [
  { id: 's1', opis: 'Ankieta o bankowości: osoby bez internetu nie mogą odpowiedzieć', dobra: 0, klucz: 'Błąd pokrycia', why: 'Osoby bez internetu nie są w operacie, więc nie mają szans trafić do próby.' },
  { id: 's2', opis: 'Badanie o komunikacji miejskiej rozesłane na grupie rowerzystów', dobra: 1, klucz: 'Błąd doboru: samoselekcja', why: 'Do próby trafiają ci, których temat obchodzi, a rowerzyści mają inne zdanie niż ogół.' },
  { id: 's3', opis: 'Z 2000 wylosowanych odpowiedziało 300, głównie najaktywniejsi', dobra: 2, klucz: 'Błąd braku odpowiedzi', why: 'Próba była losowa, ale odpowiedzieli inni niż ci, którzy odmówili.' },
  { id: 's4', opis: 'Ktoś zaznacza wszędzie „3” i kończy 40 pytań w 2 minuty', dobra: 3, klucz: 'Błąd pomiaru: satisficing', why: 'Odpowiadanie „byle jak”: speeder i straightlining.' },
  { id: 's5', opis: 'Pytanie: „Czy zgadzasz się, że podatki są za wysokie?”', dobra: 3, klucz: 'Błąd pomiaru: pytanie sugerujące', why: 'Pytanie podsuwa odpowiedź. Lepiej skala od „zdecydowanie za niskie” do „zdecydowanie za wysokie”.' },
];

/* ---------- Zadanie 4: Który sondaż jest najbardziej obciążony? ---------- */
export const Z4 = {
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

/* ---------- Zadanie 5: Czerwone flagi (fikcyjna notka, jak na slajdzie) ---------- */
// Fragmenty notki: f = flaga (numer jak na slajdzie), n = fragment neutralny.
export const Z5 = {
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

/* ---------- Zadanie 6: Excel „Uratuj sondaż” ---------- */
export const Z6 = {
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

/* ---------- Zadanie 7: Napraw pytanie ---------- */
export const Z7 = [
  { id: 'A', pytanie: 'Czy nie uważasz, że studia magisterskie są niepotrzebne?', odp: 'Tak / Nie', diagnoza: 'Przeczenie i sugestia', lepiej: '„Na ile zgadzasz się, że studia magisterskie pomagają na rynku pracy?” Skala 1–5 i „nie wiem”.' },
  { id: 'B', pytanie: 'Jak oceniasz jakość i cenę jedzenia w stołówce?', odp: 'Bardzo dobrze / Dobrze / Źle', diagnoza: 'Pytanie podwójne', lepiej: 'Dwa pytania: jakość (1–5) i cena (1–5), plus „nie korzystam ze stołówki”.' },
  { id: 'C', pytanie: 'Ile zarabiasz?', odp: '0–2000 zł / 2000–4000 zł / ponad 4000 zł', diagnoza: 'Nakładające się przedziały, brak odmowy', lepiej: '0–1999 / 2000–3999 / 4000 zł i więcej / „wolę nie odpowiadać”; pytanie na końcu ankiety.' },
];

/* ---------- Zadanie 8: Mini-badanie ---------- */
export const Z8 = {
  tematy: ['Dojazdy na UEP', 'AI na studiach', 'Praca w trakcie studiów'],
  narzedzia: ['Google Forms', 'Microsoft Forms', 'LimeSurvey', 'Interankiety', 'SurveyPlanet', 'Typeform / SurveyMonkey'],
  kroki: [
    'Cel i jedna hipoteza',
    'Dwie zmienne i trzy pytania, w tym jedno ze skalą',
    'Dobór próby: kogo, skąd i ile osób?',
    'Dla jakiej populacji wynik będzie reprezentatywny?',
    'Narzędzie: które i dlaczego?',
  ],
  uwaga: 'Link na grupie roku da wynik co najwyżej dla osób, które odpowiedziały, a nie dla wszystkich studentów.',
};

/* ---------- Zadanie 9: quiz (te same 16 pytań co w pliku do Kahoota) ---------- */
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
  { id: 'digest', etap: 'z3', tytul: 'Literary Digest, 1936', tekst: '2,4 mln odesłanych ankiet wskazało zwycięstwo Landona. Wygrał Roosevelt z ok. 61% głosów. Zawiódł i operat, i braki odpowiedzi (Squire, 1988).' },
  { id: 'meng', etap: 'z3', tytul: 'Paradoks dużych danych', tekst: 'USA 2016: przy ρ ≈ −0,005 aż 2,3 mln odpowiedzi daje taki błąd jak losowa próba ok. 400 osób (Meng, 2018).' },
  { id: 'facebook', etap: 'z5', tytul: '250 tysięcy = 10 osób', tekst: 'Przy szacowaniu odsetka zaszczepionych 250 tys. odpowiedzi tygodniowo z Facebooka było wartych tyle, co 10 losowo wybranych osób (Bradley i in., 2021).' },
  { id: 'okret', etap: 'z3', tytul: 'Licencja na okręt podwodny', tekst: '12% badanych opt-in poniżej 30 lat zadeklarowało licencję na atomowy okręt podwodny. W rzeczywistości to praktycznie zero (Pew, 2024).' },
  { id: 'bot', etap: 'z7', tytul: 'Agent AI jako respondent', tekst: 'Agent oparty na LLM zdał 99,8% standardowych testów uwagi w 6000 prób (Westwood, 2025). Skala zagrożenia jest sporna.' },
  { id: 'xbox', etap: 'z4', tytul: 'Sondaż na Xboxie', tekst: '93% mężczyzn i 65% osób w wieku 18–29 lat, a mimo to po MRP prognozy wyborów 2012 były porównywalne z tradycyjnymi sondażami (Wang i in., 2015).' },
  { id: 'pew', etap: 'z4', tytul: 'Panele losowe vs opt-in', tekst: 'Średni błąd na 28 wskaźnikach: 2,6 pkt proc. w panelach probabilistycznych i 5,8 w próbach opt-in, przy tej samej metodzie ważenia (Pew, 2023).' },
  { id: 'cbos', etap: 'z5', tytul: 'CBOS 2025', tekst: 'Surowe dane z próby PESEL dawały Trzaskowskiemu 29,5%, z telefonicznej 38,7%. Po ważeniu i imputacji 32,7%, wynik wyborów 31,4% (Sadowski i Batorski, 2025).' },
  { id: 'gus', etap: 'z6', tytul: 'Wasi respondenci też używają AI', tekst: 'Z AI korzysta już 39,8% Polaków w wieku 16–74 (GUS, 2026).' },
];

/* ---------- Punktacja ---------- */
export const PKT = { zadanie: 100, quizMax: 1000, quizMin: 500 };
