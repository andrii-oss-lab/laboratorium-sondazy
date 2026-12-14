// Treść wszystkich zadań w jednym miejscu. Kolejność, numery i odpowiedzi
// są takie same jak na slajdach prezentacji (Zadania 1–8). Excel to zadanie 4b: robimy je na zajęciach po zadaniu 4.

export const ETAPY = [
  { id: 'start', skrot: 'Start', krotko: 'Start', tytul: 'Witaj na zajęciach', czesc: 'Start', czas: '1 min',
    cel: 'Dołączyć do zajęć i zobaczyć, jak działa strona.' },
  { id: 'liczby', skrot: 'Zgadnij', nr: 1, krotko: '1', tytul: 'Zgadnij liczbę', czesc: 'Część 1 · Czym są sondaże internetowe', czas: '2 min',
    cel: 'Zobaczyć skalę badań przez internet i to, kogo sondaż tylko online pomija.' },
  { id: 'couper', skrot: 'Klasyfikacja', nr: 2, krotko: '2', tytul: 'Sklasyfikuj badanie', czesc: 'Część 2 · Rodzaje sondaży', czas: '3 min', forma: 'w parach',
    cel: 'Odróżnić dobór probabilistyczny od nieprobabilistycznego i nazwać typ badania według Coupera.' },
  { id: 'zrodla', skrot: 'Źródło błędu', nr: 3, krotko: '3', tytul: 'Znajdź źródło błędu', czesc: 'Część 3 · Problem reprezentatywności', czas: '3 min',
    cel: 'Rozpoznać, na którym etapie badania gubimy populację: pokrycie, dobór, braki odpowiedzi czy pomiar.' },
  { id: 'obciazenie', skrot: 'Obciążenie', nr: 4, krotko: '4', tytul: 'Który sondaż jest najbardziej obciążony?', czesc: 'Część 4 · Metody poprawy', czas: '3 min + symulacja',
    cel: 'Sprawdzić w symulatorze, że o obciążeniu decyduje sposób doboru, a nie wielkość próby.' },
  { id: 'excel', skrot: 'Excel', nr: '4b', krotko: '4b', tytul: 'Uratuj sondaż (Excel)', czesc: 'Część 4 · Metody poprawy', czas: 'ok. 15 min', forma: 'w parach',
    cel: 'Policzyć samemu błąd dużej próby ze wzoru Menga oraz wagi, wynik ważony, deff i n efektywne.' },
  { id: 'flagi', skrot: 'Flagi', nr: 5, krotko: '5', tytul: 'Czerwone flagi', czesc: 'Część 5 · Przykładowe badanie', czas: '2 min',
    cel: 'Przeczytać doniesienie o sondażu jak metodolog: kto odpowiadał, jak zadano pytanie, czego brakuje.' },
  { id: 'projekt', skrot: 'Projekt ankiety', nr: 6, krotko: '6', tytul: 'Zaprojektuj ankietę', czesc: 'Część 6 · Projekt ankiety (główne zadanie)', czas: 'ok. 15 min', forma: 'w parach',
    cel: 'Przejść drogę od celu do gotowej ankiety: dobór próby, pytania na różnych skalach i kolejność bloków.' },
  { id: 'ai', skrot: 'AI', nr: 7, krotko: '7', tytul: 'AI w ankiecie: pomaga czy szkodzi?', czesc: 'Część 7 · Extra: AI w sondażach', czas: '90 s',
    cel: 'Odróżnić rozsądne użycie AI w badaniu od takiego, które psuje dane.' },
  { id: 'quiz', skrot: 'Quiz', nr: 8, krotko: '8', tytul: 'Quiz', czesc: 'Część 8 · Quiz i podsumowanie', czas: '6 min',
    cel: 'Powtórzyć najważniejsze pojęcia i wyłapać błędy w pytaniach ankietowych.' },
  { id: 'powrot', skrot: 'Koniec', krotko: 'Koniec', tytul: 'Koniec: Twój wynik i najważniejszy wniosek', czesc: 'Część 8 · Podsumowanie', czas: '2 min',
    cel: 'Zobaczyć ranking i zapamiętać jedno zdanie z zajęć.' },
];
export const etap = id => ETAPY.find(e => e.id === id);
export const etapLabel = id => { const e = etap(id); return e ? (e.nr ? `Zadanie ${e.nr} · ${e.tytul}` : e.tytul) : ''; };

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

/* ---------- Zadanie 4: Który sondaż jest najbardziej obciążony? ---------- */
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

/* ---------- Zadanie 5: Czerwone flagi (fikcyjna notka, jak na slajdzie) ---------- */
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

/* ---------- Zadanie 4b: Excel „Uratuj sondaż” ---------- */
export const EXCEL = {
  plik: 'materialy/Zadania_Excel.xlsx',
  nazwaPliku: 'Zadania_Excel.xlsx',
  // Na stronę wpisujemy tylko wyniki z części „Zadanie dla was” na dole każdego arkusza.
  // typ 'wybor': pytanie A/B/C, poprawność widać dopiero po omówieniu.
  arkusze: [
    { id: 'a1', g: 'Arkusz 1', nazwa: 'Arkusz 1', temat: 'Błąd szacunku (USA 2016)',
      pytanie: 'Ile wynosi błąd szacunku w wyborach w USA 2016 przy 2,3 mln ankiet i ρ = −0,005? (komórka B25, w pkt proc.)',
      wynik: 2.49, tol: 0.0101, fmt: 'dec', modul: true, ulamek: true, jedn: 'pkt proc.', przyklad: 'np. 1,23',
      wyjasnienie: '|ρ| · √((N − n) / n) · σ = 0,005 · √99 · 0,5 ≈ 0,0249, czyli ok. 2,49 pkt proc. Ponad 2 mln ankiet, a błąd jak w małej próbie losowej: decyduje ρ, a nie n.' },
    { id: 'a2n', g: 'Arkusz 2', nazwa: 'Arkusz 2', temat: 'n efektywne',
      pytanie: 'Efektywna liczebność próby n_eff = n / deff (komórka B31, zaokrąglij do całości)',
      wynik: 242, tol: 1, fmt: 'liczba', jedn: 'osoby', przyklad: 'np. 150',
      wyjasnienie: 'Wagi: młodsi 0,4 / 0,75 ≈ 0,53, starsi 0,6 / 0,25 = 2,4. deff = 400 · 661,3 / 400² ≈ 1,65, więc n_eff = 400 / 1,65 ≈ 242. Ważenie kosztuje: 400 ankiet jest wartych tyle, co ok. 242 z próby bez wag.' },
    { id: 'a2w', g: 'Arkusz 2', nazwa: 'Arkusz 2', temat: 'Wpływ ważenia', typ: 'wybor',
      pytanie: 'Jak ważenie wpłynęło na wynik ankiety o pracy zdalnej w porównaniu z wynikiem przed ważeniem (50,0%)?',
      opcje: [
        'A) Obniżyło wynik o 14 pkt proc. (do 36,0%), bo zmniejszyło nadreprezentację młodych',
        'B) Podniosło wynik do 64,0%, bo młodzi pracują zdalnie rzadziej',
        'C) Nie zmieniło wyniku, zmieniło tylko liczebność próby n_eff',
      ],
      wynik: 0,
      wyjasnienie: 'Młodsi (60% „tak”) to 75% ankiety, a tylko 40% populacji, więc dostają wagę 0,53; starsi (20% „tak”) dostają wagę 2,4. Po ważeniu: 144 / 400 = 36,0%, czyli o 14 pkt proc. mniej.' },
  ],
  wniosek: 'Ogromna próba z samoselekcją myli się jak mała próba losowa, a ważenie poprawia strukturę kosztem precyzji: deff rośnie, n_eff spada.',
};

/* ---------- Zadanie 4b: formuły krok po kroku (oznaczenia i komórki jak w pliku Excel) ---------- */
// t: element wzoru (_{x} = indeks dolny, ^{x} = górny, √(…) = pierwiastek z kreską), op: znak działania, wynik: lewa strona wzoru.
// Wartości i formuły Excela uczestnik widzi dopiero po omówieniu, żeby nie dostać gotowych wyników.
export const FORMULY = [
  { id: 'meng', arkusz: 'Arkusz 1 · błąd szacunku (slajd 10)', excel: '=ABS(B22)*B24*B23*100',
    uwaga: 'Najpierw czynnik w B24: =PIERWIASTEK((B20-B21)/B21). Mnożymy przez 100, żeby mieć punkty procentowe.', czesci: [
    { t: '|ȳ_{n} − Ȳ_{N}|', wynik: true, opis: 'błąd szacunku: o ile średnia z próby różni się od prawdziwej wartości w populacji (B25).', wartosc: '≈ 0,0249, czyli ok. 2,49 pkt proc.' },
    { op: '=' },
    { t: '|ρ|', opis: 'siła samoselekcji: korelacja między udziałem w badaniu a badaną cechą (B22). Liczy się wartość bezwzględna.', wartosc: 'ρ = −0,005, więc |ρ| = 0,005' },
    { op: '·' },
    { t: '√((N − n) / n)', opis: 'czynnik wielkości próby: N to populacja (B20), n liczba ankiet (B21). Wpisz go w B24.', wartosc: '√((230 mln − 2,3 mln) / 2,3 mln) = √99 ≈ 9,95' },
    { op: '·' },
    { t: 'σ', opis: 'odchylenie standardowe badanej cechy w populacji (B23).', wartosc: '0,5' },
  ] },
  { id: 'waga', arkusz: 'Arkusz 2 · waga grupy (slajd 14)', excel: '=B8/E8',
    uwaga: 'Najpierw udział w ankiecie, np. w E8: =C8/$C$9. Grupa, której w ankiecie jest za mało (p < P), dostaje wagę większą od 1.', czesci: [
    { t: 'w_{i}', wynik: true, opis: 'waga każdej ankiety z grupy wieku i (kolumna F).', wartosc: 'przykład liczony razem: 18–34: 0,50; 35–54: 1,00; 55+: 2,67' },
    { op: '=' },
    { t: 'P_{i}', opis: 'udział grupy w populacji, z GUS (kolumna B).', wartosc: '55+: 0,40' },
    { op: '/' },
    { t: 'p_{i}', opis: 'udział grupy w ankiecie: p_i = n_i / n (kolumna E).', wartosc: '55+: 75 / 500 = 0,15' },
  ] },
  { id: 'wazony', arkusz: 'Arkusz 2 · wynik ważony (slajd 14)', excel: '=SUMA.ILOCZYNÓW(C6:C8;F6:F8;D6:D8)/SUMA.ILOCZYNÓW(C6:C8;F6:F8)',
    uwaga: 'Przed ważeniem wychodzi 53,0%, bo w ankiecie jest za dużo młodych.', czesci: [
    { t: 'ȳ_{w}', wynik: true, opis: 'odsetek „tak” po ważeniu (B15).', wartosc: 'przykład liczony razem: 196,25 / 500 = 39,3%' },
    { op: '=' },
    { t: 'Σ(n_{i}·w_{i}·y_{i})', opis: 'ważona liczba odpowiedzi „tak”: w każdej grupie liczba osób × waga × odsetek „tak”, potem suma.', wartosc: '196,25' },
    { op: '/' },
    { t: 'Σ(n_{i}·w_{i})', opis: 'suma wag wszystkich ankiet. Po poststratyfikacji wychodzi tyle, ile ankiet.', wartosc: '500' },
  ] },
  { id: 'deff', arkusz: 'Arkusz 2 · efekt schematu Kisha i n_eff (slajd 15)', excel: '=C9*SUMA.ILOCZYNÓW(C6:C8;F6:F8;F6:F8)/SUMA.ILOCZYNÓW(C6:C8;F6:F8)^2',
    uwaga: 'n_eff w B18: =C9/B17. Im bardziej zróżnicowane wagi, tym większe deff i mniejsze n_eff.', czesci: [
    { t: 'deff', wynik: true, opis: 'ile razy ważenie zwiększa wariancję wyniku w porównaniu z próbą bez wag (B17).', wartosc: 'przykład liczony razem: 1,54' },
    { op: '=' },
    { t: 'n', opis: 'liczba ankiet (C9).', wartosc: '500' },
    { op: '·' },
    { t: 'Σ(n_{i}·w_{i}^{2})', opis: 'w każdej grupie liczba osób × waga do kwadratu, potem suma.', wartosc: 'ok. 770,8' },
    { op: '/' },
    { t: '[Σ(n_{i}·w_{i})]^{2}', opis: 'kwadrat sumy wag, czyli tej samej sumy co w mianowniku wyniku ważonego.', wartosc: '500² = 250 000' },
    { op: 'oraz' },
    { t: 'n_{eff}', wynik: true, opis: 'efektywna liczebność próby: ilu ankietom bez wag odpowiada próba po ważeniu (B18).', wartosc: '500 / 1,54 ≈ 324' },
    { op: '=' },
    { t: 'n / deff', opis: 'liczba ankiet podzielona przez efekt schematu.', wartosc: '500 / 1,54' },
  ] },
];

/* ---------- Zadanie 6: Zaprojektuj ankietę (główne zadanie, w parach) ---------- */
export const PROJEKT = {
  tematy: [
    { id: 't1', t: 'Dojazdy na uczelnię', opis: 'jak studenci dojeżdżają i ile czasu im to zajmuje', cel: 'np. Poznać, jak studenci UEP dojeżdżają na zajęcia i co skróciłoby ich dojazd.' },
    { id: 't2', t: 'AI na studiach', opis: 'do czego studenci używają AI w nauce i czy mu ufają', cel: 'np. Sprawdzić, jak często i do czego studenci używają narzędzi AI przy nauce.' },
    { id: 't3', t: 'Praca w trakcie studiów', opis: 'ilu studentów pracuje i jak godzi pracę z nauką', cel: 'np. Określić, jaka część studentów pracuje i jak praca wpływa na naukę.' },
    { id: 't4', t: 'Życie na kampusie', opis: 'stołówka, biblioteka, miejsca do nauki', cel: 'np. Ocenić, z jakich usług kampusu studenci korzystają i co trzeba poprawić.' },
  ],
  dobor: [
    { id: 'losowa', t: 'Losowa próba z listy', opis: 'np. losujemy 300 adresów uczelnianych i wysyłamy zaproszenia', rada: 'Dobór probabilistyczny: znane szanse wyboru. W pracy opisz operat (czyja lista), ilu osobom wysłano zaproszenie i ile odpowiedziało (stopa odpowiedzi).' },
    { id: 'link', t: 'Link na grupie roku lub w mediach społecznościowych', opis: 'wypełnia, kto zobaczy i zechce', rada: 'Dobór wygodny z samoselekcją. Nie pisz „próba reprezentatywna”. Opisz, kto odpowiedział, i porównaj strukturę z danymi uczelni.' },
    { id: 'kwoty', t: 'Kwoty, np. kierunek × rok studiów', opis: 'zbieramy ankiety, aż każda komórka się zapełni', rada: 'Struktura zgadza się tylko w zmiennych kwotowych. Napisz, skąd wzięto kwoty i że wewnątrz komórek dobór jest dowolny.' },
  ],
  skale: [
    { id: 'nom', t: 'Nominalna', opis: 'kategorie bez porządku, jeden wybór', przyklad: 'Czym najczęściej dojeżdżasz na uczelnię?', przykladOdp: 'tramwaj / autobus / rower / samochód / pieszo / inny', odp: true },
    { id: 'por', t: 'Porządkowa (Likert)', opis: 'skala 1–5 i odpowiedź „nie wiem”', przyklad: 'Na ile zgadzasz się ze zdaniem: „Dojazd zajmuje mi za dużo czasu”?', przykladOdp: 'zdecydowanie się nie zgadzam / raczej się nie zgadzam / ani tak, ani nie / raczej się zgadzam / zdecydowanie się zgadzam / nie wiem', odp: true },
    { id: 'licz', t: 'Ilościowa', opis: 'liczba albo przedziały bez luk i nakładania', przyklad: 'Ile minut zwykle trwa Twój dojazd w jedną stronę?', przykladOdp: '0–14 / 15–29 / 30–44 / 45–59 / 60 i więcej', odp: true },
    { id: 'otw', t: 'Otwarta', opis: 'odpowiedź własnymi słowami', przyklad: 'Co najbardziej ułatwiłoby Ci dojazd na uczelnię?', przykladOdp: '', odp: false },
  ],
};

/* ---------- Zadanie 6, krok 4: kolejność bloków ankiety ---------- */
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

/* ---------- Zadanie 7: AI w ankiecie (jak na slajdzie o AI) ---------- */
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

/* ---------- Zadanie 8: quiz (te same pytania co w pliku do Kahoota) ----------
   4 pytania z teorii i 4 typu „co jest źle w tym pytaniu?” (błędy ze slajdu „Najczęstsze błędy”). */
export const QUIZ = [
  { q: 'Które badanie online jest probabilistyczne?', a: ['Link udostępniony na grupie roku', 'Panel opt-in z punktami za ankiety', 'Losowa próba z PESEL, login w liście', 'Sonda na portalu informacyjnym'], ok: 2, czas: 20 },
  { q: 'Osoby bez internetu nie mogą trafić do próby. To błąd:', a: ['pokrycia', 'pomiaru', 'przetwarzania danych', 'losowy'], ok: 0, czas: 20 },
  { q: '250 tys. odpowiedzi z Facebooka czy 1000 z panelu losowego: który sondaż był trafniejszy?', a: ['250 tys. z Facebooka', 'Oba tak samo', 'Nie da się tego ocenić', '1000 z panelu losowego'], ok: 3, czas: 20 },
  { q: 'Grupa stanowi 40% populacji i 15% próby. Jaka jest jej waga poststratyfikacyjna?', a: ['0,375', '1,00', '2,67', '0,55'], ok: 2, czas: 30 },
  { q: 'Co jest źle w pytaniu: „Czy nie uważasz, że studia magisterskie są niepotrzebne?”', a: ['Jest sugerujące i ma przeczenie', 'Pyta o dwie rzeczy naraz', 'Ma nakładające się przedziały', 'Nic, jest poprawne'], ok: 0, czas: 30 },
  { q: 'Co jest źle w pytaniu: „Jak oceniasz jakość i cenę jedzenia w stołówce?”', a: ['Brak odpowiedzi „nie wiem”', 'Pyta o dwie rzeczy naraz', 'Jest sugerujące', 'Nic, jest poprawne'], ok: 1, czas: 30 },
  { q: '„Ile zarabiasz? 0–2000 zł / 2000–4000 zł / ponad 4000 zł”. Co jest źle?', a: ['Przedziały się nakładają i brak „wolę nie odpowiadać”', 'Pytanie jest podwójne', 'Jest za dużo kategorii', 'Nic, jest poprawne'], ok: 0, czas: 30 },
  { q: '„Jak oceniasz akademik? Doskonale / Bardzo dobrze / Dobrze / Słabo”. Co jest źle?', a: ['Pytanie jest sugerujące', 'Przedziały się nakładają', 'Skala jest niezrównoważona i brak „nie dotyczy”', 'Pytanie jest podwójne'], ok: 2, czas: 30 },
];
export const quizId = i => 'q' + i;

/* ---------- Ciekawostki, które prowadzący może wysłać na ekrany ---------- */
export const CIEKAWOSTKI = [
  { id: 'digest', etap: 'zrodla', tytul: 'Literary Digest, 1936', tekst: '2,4 mln odesłanych ankiet wskazało zwycięstwo Landona. Wygrał Roosevelt z ok. 61% głosów. Zawiódł i operat, i braki odpowiedzi (Squire, 1988).' },
  { id: 'meng', etap: 'zrodla', tytul: 'Paradoks dużych danych', tekst: 'USA 2016: przy ρ ≈ −0,005 aż 2,3 mln odpowiedzi daje taki błąd jak losowa próba ok. 400 osób (Meng, 2018).' },
  { id: 'facebook', etap: 'flagi', tytul: '250 tysięcy = 10 osób', tekst: 'Przy szacowaniu odsetka zaszczepionych 250 tys. odpowiedzi tygodniowo z Facebooka było wartych tyle, co 10 losowo wybranych osób (Bradley i in., 2021).' },
  { id: 'okret', etap: 'zrodla', tytul: 'Licencja na okręt podwodny', tekst: '12% badanych opt-in poniżej 30 lat zadeklarowało licencję na atomowy okręt podwodny. W rzeczywistości to praktycznie zero (Pew, 2024).' },
  { id: 'bot', etap: 'ai', tytul: 'Agent AI jako respondent', tekst: 'Agent oparty na LLM zdał 99,8% standardowych testów uwagi w 6000 prób (Westwood, 2025). Skala zagrożenia jest sporna.' },
  { id: 'xbox', etap: 'obciazenie', tytul: 'Sondaż na Xboxie', tekst: '93% mężczyzn i 65% osób w wieku 18–29 lat, a mimo to po MRP prognozy wyborów 2012 były porównywalne z tradycyjnymi sondażami (Wang i in., 2015).' },
  { id: 'pew', etap: 'obciazenie', tytul: 'Panele losowe vs opt-in', tekst: 'Średni błąd na 28 wskaźnikach: 2,6 pkt proc. w panelach probabilistycznych i 5,8 w próbach opt-in, przy tej samej metodzie ważenia (Pew, 2023).' },
  { id: 'cbos', etap: 'flagi', tytul: 'CBOS 2025', tekst: 'Surowe dane z próby PESEL dawały Trzaskowskiemu 29,5%, z telefonicznej 38,7%. Po ważeniu i imputacji 32,7%, wynik wyborów 31,4% (Sadowski i Batorski, 2025).' },
  { id: 'gus', etap: 'excel', tytul: 'Wasi respondenci też używają AI', tekst: 'Z AI korzysta już 39,8% Polaków w wieku 16–74 (GUS, 2026).' },
];

/* ---------- Punktacja ---------- */
export const PKT = { zadanie: 100, quizMax: 1000, quizMin: 500, projekt: 300, galeria: 200 };
