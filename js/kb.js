// Wbudowana baza wiedzy asystenta. Odpowiada, gdy lokalny model (Ollama) jest
// wyłączony albo nie zdąży. Podpowiada krok po kroku i nie podaje gotowych wyników zadań.

const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l');

const KB = [
  { k: ['waga', 'wagi', 'wage', 'poststratyfik', 'w = p'], odp: 'Waga grupy to jej udział w populacji podzielony przez udział w próbie: w = P / p.\n1. Policz udział grupy w próbie: p = n_grupy / n.\n2. Podziel udział z GUS przez p, np. =B6/E6.\nGrupa niedoreprezentowana dostaje wagę > 1, nadreprezentowana < 1.' },
  { k: ['wynik wazony', 'srednia wazona', 'odsetek wazony', 'suma.iloczynow', 'sumproduct'], odp: 'Wynik ważony = Σ w·y / Σ w.\nW Excelu: =SUMA.ILOCZYNÓW(wagi; wyniki)/SUMA(wagi), jeśli każdy respondent ma wiersz.\nGdy masz tabelę grup: w każdej grupie policz n·w·y i n·w, zsumuj obie kolumny i podziel jedną sumę przez drugą.' },
  { k: ['deff', 'efekt schematu', 'kish'], odp: 'Efekt schematu Kisha: deff = n · Σw² / (Σw)² = 1 + CV²(w).\n1. Dodaj kolumnę n·w² (liczebność grupy razy kwadrat wagi).\n2. deff = n * SUMA(n·w²) / SUMA(n·w)^2.\nIm bardziej zróżnicowane wagi, tym większy deff.' },
  { k: ['n efektywne', 'neff', 'n_eff', 'efektywn'], odp: 'Po ważeniu: n efektywne = n / deff.\nNajpierw policz deff, potem podziel przez nie liczbę ankiet, np. =C9/B17, i zaokrąglij do całości.\nIm bardziej zróżnicowane wagi, tym mniejsze n efektywne.' },
  { k: ['margines', 'blad statystyczny', 'przedzial ufnosci', '1,96', '1.96', 'pierwiastek'], odp: 'Margines błędu dla odsetka: 1,96 · √(p(1−p)/n).\nW Excelu: =1,96*PIERWIASTEK(p*(1-p)/n).\nPo ważeniu wstaw n efektywne zamiast n, więc margines rośnie. Przy samoselekcji margines nie ma sensu, bo nie obejmuje obciążenia.' },
  { k: ['meng', 'rho', 'ρ', 'paradoks', 'duzych danych', 'data defect'], odp: 'Tożsamość Menga: błąd szacunku = |ρ| · √((N − n)/n) · σ.\n1. Policz czynnik wielkości próby: =PIERWIASTEK((N-n)/n).\n2. Pomnóż |ρ| (funkcja ABS) przez ten czynnik i przez σ, a potem przez 100, żeby mieć punkty procentowe.\nρ to korelacja między udziałem w badaniu a badaną cechą. W próbie losowej ρ ≈ 0, a przy samoselekcji nawet małe ρ daje duży błąd mimo ogromnej próby.' },
  { k: ['kwot', 'kwota', 'zaokr', 'round'], odp: 'Kwota komórki = udział komórki w populacji × n.\nW Excelu: =ZAOKR(udział*$B$4;0), gdzie B4 to n.\nRealizacja = zebrane / kwota. Brakuje = MAKS(0; kwota − zebrane). Status: =JEŻELI(zebrane>=kwota;"zamknięta";"otwarta").' },
  { k: ['jezeli', 'jeżeli', 'if(', 'warunek', 'flaga'], odp: 'Funkcja JEŻELI(warunek; gdy_prawda; gdy_fałsz).\nPrzykład flagi speedera: =JEŻELI(czas<0,4*MEDIANA(czasy);1;0).\nKilka warunków łączysz LUB(...) albo ORAZ(...), np. =JEŻELI(LUB(F2=1;G2=1);"usuń";"zostaw").' },
  { k: ['speeder', 'straightlin', 'test uwagi', 'czyszczen', 'duplikat', 'mediana'], odp: 'Czyszczenie danych:\n• speeder: czas < 40% mediany czasu,\n• straightlining: te same odpowiedzi w całej baterii,\n• niezdany test uwagi,\n• duplikat ID: LICZ.JEŻELI($A$5:A5; A5)>1 (pierwsza ankieta zostaje, usuwamy powtórkę).\nOznacz każdy problem kolumną 0/1, usuń ankiety z co najmniej jedną flagą i policz odsetek „tak” od nowa.' },
  { k: ['cawi', 'cati', 'capi', 'casi', 'mixed', 'push-to-web', 'tryb'], odp: 'CAWI – wywiad przez internet (Computer-Assisted Web Interviewing), CATI – telefoniczny, CAPI – osobisty z ankieterem i tabletem, CASI – samodzielne wypełnianie na komputerze. Mixed-mode łączy tryby; push-to-web najpierw zaprasza do internetu, potem proponuje inny tryb.' },
  { k: ['couper', 'typ coupera', 'typologi', 'rodzaje sondaz'], odp: 'Typologia Coupera (2000):\nnieprobabilistyczne – 1 sondy rozrywkowe, 2 nieograniczona samoselekcja, 3 panele ochotnicze (opt-in);\nprobabilistyczne – 4 intercept, 5 lista populacji o wysokim pokryciu, 6 mixed-mode z opcją web, 7 losowo rekrutowany panel internautów, 8 losowy panel całej populacji.\nPytaj: kto mógł trafić do próby i z jakim prawdopodobieństwem?' },
  { k: ['pokrycie', 'pokrycia', 'operat', 'brak odpowiedzi', 'brakow', 'pomiar', 'tse', 'calkowity', 'zrodlo bledu'], odp: 'Błąd całkowity badania (TSE) w sondażu internetowym:\n• pokrycie – osoby bez internetu nie są w operacie,\n• dobór – samoselekcja, udział zależy od zainteresowania tematem,\n• braki odpowiedzi – odmawiający różnią się od odpowiadających,\n• pomiar – pośpiech, straightlining, boty, pytania sugerujące.' },
  { k: ['samoselekc', 'ochotnik', 'opt-in', 'link', 'duza proba', 'duzej proby'], odp: 'Samoselekcja: o udziale decyduje respondent, więc udział bywa skorelowany z badaną cechą (ρ > 0). Duże N tego nie naprawia. Kwoty i wagi wyrównują strukturę tylko w zmiennych, które kontrolujemy.' },
  { k: ['raking', 'kalibrac', 'propensity', 'sklonnosc', 'mrp', 'xbox'], odp: 'Metody ważenia: poststratyfikacja (znany łączny rozkład), raking (Deming i Stephan, 1940: dopasowanie rozkładów brzegowych po kolei), kalibracja (Deville i Särndal, 1992), ważenie skłonnością (Lee, 2006). MRP to model wielopoziomowy z poststratyfikacją (sondaż na Xboxie, Wang i in., 2015) – działa tylko, gdy model jest dobry.' },
  { w: 0.6, k: ['reprezentatyw'], odp: 'Próba jest reprezentatywna, gdy wnioski da się przenieść na populację, a to zależy od sposobu doboru, nie od liczby odpowiedzi. W pracy dyplomowej przy linku w mediach społecznościowych pisz o doborze wygodnym, opisz strukturę próby i porównaj ją z GUS.' },
  { k: ['bledy w pytaniach', 'bledow w pytaniach', 'zle pytanie', 'pytanie podwojne', 'sugerujac', 'przeczen', 'skala', 'nie wiem', 'przedzial', 'naklad'], odp: 'Sześć błędów w pytaniach: sugestia, pytanie podwójne, brak „nie wiem / nie dotyczy”, nakładające się kategorie, niezrównoważona skala, nieostre słowa. Wpisz swoje pytanie w zadaniu 7 (projekt ankiety): „Doktor pytań” wskaże problemy na bieżąco.' },
  { k: ['narzedzi', 'google forms', 'microsoft forms', 'limesurvey', 'interankiety', 'typeform', 'surveymonkey'], odp: 'Darmowe narzędzia: Google Forms (prosty, eksport do Arkuszy), Microsoft Forms (konto uczelniane, integracja z Excelem), LimeSurvey (open source, pełna kontrola danych), Interankiety (polskie, limit 50 odpowiedzi miesięcznie), SurveyPlanet, Typeform i SurveyMonkey (plany darmowe z limitami). Limity się zmieniają – sprawdź przed badaniem.' },
  { k: ['nominaln', 'porzadkow', 'ilosciow', 'likert', 'otwart', 'rodzaj pytan', 'skala pomiar'], odp: 'Skale w ankiecie:\n• nominalna – kategorie bez porządku (np. środek transportu), dodaj „inne”,\n• porządkowa – np. Likert 1–5 od „zdecydowanie się nie zgadzam” do „zdecydowanie się zgadzam”, plus „nie wiem”,\n• ilościowa – liczba albo przedziały bez luk i bez nakładania (0–14, 15–29…),\n• otwarta – bez listy, odpowiedź własnymi słowami; trudniej ją policzyć, ale daje pomysły.' },
  { k: ['dyplom', 'magister', 'licencjat', 'ile odpowiedzi', 'pilotaz', 'cronbach'], odp: 'Do pracy dyplomowej: cel → hipotezy → zmienne → pytania; pilotaż na 10–15 osobach; do 12–15 minut wypełniania; metryczka na końcu. Orientacyjnie 100+ odpowiedzi do testowania hipotez, 150+ do regresji, alfa Cronbacha ≥ 0,70 (reguły praktyczne, nie normy).' },
  { k: ['sztuczn', 'llm', 'chatgpt', 'boty', 'bot ', ' ai ', ' ai?', 'syntetycz'], odp: 'AI w ankiecie:\n• pomaga badaczowi: pretest i poprawianie pytań (dwuznaczności, sugestie), tłumaczenie (ESS w rundzie 13 dodaje tłumaczenie przez LLM do procedury TRAPD), kodowanie odpowiedzi otwartych;\n• szkodzi, gdy zastępuje ludzi: boty oparte na LLM przechodzą testy uwagi (Westwood, 2025), respondenci wklejają odpowiedzi z czatu, a „syntetyczni respondenci” nie zastąpią pomiaru opinii prawdziwych osób.\nZasada: AI pomaga badaczowi, ale decyzja i weryfikacja zostają przy człowieku.' },
  { w: 0.3, k: ['excel', 'arkusz', 'zolte', 'żółte', 'plik', 'formul'], odp: 'Uzupełniasz żółte komórki formułami; niebieskie to dane wejściowe. Najpierw liczymy razem górną część arkusza, potem sami robicie „Zadanie dla was” na dole. Przydatne funkcje polskiego Excela: SUMA.ILOCZYNÓW, PIERWIASTEK, ABS, SUMA. Separatorem argumentów jest średnik.' },
];

// Dwa pytania podpowiadane w panelu asystenta, osobno dla każdego etapu (podczas quizu asystent milczy).
export const PYTANIA = {
  start: ['Co znaczy, że próba jest reprezentatywna?', 'Czym jest CAWI?'],
  liczby: ['Czym jest CAWI?', 'Co to jest błąd pokrycia?'],
  couper: ['Jakie są typy sondaży według Coupera?', 'Czym jest panel opt-in?'],
  zrodla: ['Co to jest całkowity błąd badania (TSE)?', 'Na czym polega samoselekcja?'],
  obciazenie: ['Dlaczego duża próba nie naprawia samoselekcji?', 'Co to jest ρ we wzorze Menga?'],
  excel: ['Jak policzyć wagę?', 'Jak policzyć deff?'],
  flagi: ['Jaka formuła na margines błędu?', 'Na czym polega samoselekcja?'],
  projekt: ['Jakie są najczęstsze błędy w pytaniach?', 'Czym różnią się skale nominalne i porządkowe?'],
  ai: ['Jak AI może pomóc w ankiecie?', 'Czym grożą boty w sondażach?'],
  quiz: [],
  powrot: ['Jak ocenić, czy sondaż jest reprezentatywny?', 'Jaka formuła na margines błędu?'],
};

const PODPOWIEDZI = {
  start: 'Na razie nic nie trzeba robić: zadania otwierają się po kolei, gdy prowadzący dojdą do nich na slajdach. Możesz zapytać mnie o pojęcia z prezentacji.',
  liczby: 'Zgadnij przedział i zastanów się, co z tego wynika dla sondaży wyłącznie przez internet.',
  couper: 'Najpierw rozstrzygnij, czy znamy prawdopodobieństwo wyboru każdej osoby. Jeśli nie – typy 1–3; jeśli tak – typy 4–8.',
  zrodla: 'Zadaj sobie pytanie: na którym etapie gubimy ludzi – operat, dobór, odpowiedź czy sama treść odpowiedzi?',
  obciazenie: 'Porównaj sposób doboru, a nie wielkość próby. Potem sprawdź intuicję w symulatorze.',
  flagi: 'Szukaj: kto mógł odpowiedzieć, jak zadano pytanie i czego brakuje w opisie metody.',
  excel: 'Napisz, w którym arkuszu i której komórce utknąłeś. Mogę wyjaśnić formułę krok po kroku.',
  projekt: 'Idź krokami: cel → dobór (i jak opiszesz jego ograniczenia) → cztery pytania na różnych skalach → kolejność bloków. Przy każdym pytaniu sprawdź sugestię, pytanie podwójne, „nie wiem”, przedziały bez luk i zrównoważoną skalę.',
  ai: 'Zapytaj: czy AI pomaga badaczowi, a decyzja i weryfikacja zostają przy człowieku? Czy raczej zastępuje odpowiedzi prawdziwych ludzi?',
  quiz: 'Podczas quizu asystent milczy :)',
  powrot: 'Najważniejsze zdanie z zajęć: o reprezentatywności decyduje dobór próby, a nie internet ani liczba odpowiedzi. Wróć do dowolnego zadania z paska u góry, żeby je powtórzyć.',
};

export function odpowiedzBazy(pytanie, etap) {
  const q = norm(pytanie);
  let best = null, score = 0;
  for (const e of KB) {
    const s = (e.w ?? 1) * e.k.reduce((acc, k) => acc + (q.includes(norm(k)) ? Math.max(norm(k).length, 5) : 0), 0);
    if (s > score) { score = s; best = e; }
  }
  if (best) return best.odp;
  return (PODPOWIEDZI[etap] ? PODPOWIEDZI[etap] + '\n\n' : '') +
    'Zapytaj np. o: wagi, wynik ważony, deff, n efektywne, margines błędu, kwoty, wzór Menga, typologię Coupera, źródła błędu albo funkcje Excela.';
}
