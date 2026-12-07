// „Doktor pytań”: proste reguły wyłapujące sześć typowych błędów ze slajdu
// „Najczęstsze błędy” (sugestia, pytanie podwójne, brak „nie wiem”, nakładające się
// kategorie, niezrównoważona skala, nieostre słowa) oraz kilka dodatkowych.
// To heurystyka: podpowiada, a nie wystawia ocen.

const ma = (t, re) => re.test(t);

export function diagnoza(pytanie, odpowiedzi = '') {
  const q = String(pytanie || '').trim();
  const a = String(odpowiedzi || '').trim();
  const ql = q.toLowerCase();
  const out = [];
  const W = (typ, tytul, opis) => out.push({ typ, tytul, opis });
  if (!q) return [{ typ: 'i', tytul: 'Wpisz pytanie', opis: 'Odpowiedzi oddziel ukośnikiem /, np. „Tak / Nie / Nie wiem”.' }];

  if (ma(ql, /\bczy nie\b|\bnie uważasz\b|\bnie sądzisz\b|\bnie zgodzisz\b|\bnie myślisz\b/))
    W('w', 'Przeczenie', 'Pytanie z „nie” myli i podsuwa odpowiedź. Zapytaj wprost, np. skalą zgody.');
  if (ma(ql, /(^|czy |nie )zgadzasz się,? że|zgodzisz się,? że|przecież|oczywiście|wreszcie|fataln|skandaliczn|wspaniał|niestety|na szczęście|słuszn|niepotrzebn/))
    W('w', 'Pytanie sugerujące', 'Ocena wpisana w pytanie popycha respondenta. Usuń przymiotniki oceniające i „zgadzasz się, że”.');
  if (ma(ql.replace(/^(czy|jak|ile|gdzie|kiedy|na ile)\s+/, ''), /\s(i|oraz|a także|lub|albo)\s/))
    W('w', 'Możliwe pytanie podwójne', 'Spójnik „i”, „oraz” albo „lub” często łączy dwie sprawy w jednym pytaniu. Jeśli tak jest, zrób z tego dwa pytania.');
  // pomijamy stwierdzenia w cudzysłowie (np. teza do skali Likerta) i „zwykle” przy pytaniu o liczbę
  if (ma(ql.replace(/[„"“][^”"]*[”"]/g, ''), /\b(często|rzadko|regularnie|dużo|mało|czasami|niedawno|ostatnio)\b/))
    W('w', 'Nieostre słowo', '„Często” czy „ostatnio” każdy rozumie inaczej. Podaj okres i liczbę, np. „ile dni w ostatnim tygodniu…”.');
  if (q.split(/\s+/).length > 25)
    W('i', 'Długie pytanie', 'Ponad 25 słów. Skróć, żeby respondent nie zgubił sensu.');
  if (ma(ql, /zarab|dochód|dochod|wynagrodz|pensj|zdrow|chorob|głosow|religi|długi|zadłuż|wag[aię]\b/))
    W('i', 'Temat drażliwy', 'Daj takie pytanie pod koniec ankiety i dodaj opcję „wolę nie odpowiadać”.');
  if (!/\?\s*[”"]?\s*$/.test(q))
    W('i', 'Brak znaku zapytania', 'Jeśli to pytanie, zakończ je znakiem zapytania.');

  if (a) {
    const opts = a.split('/').map(s => s.trim()).filter(Boolean);
    const ol = opts.map(s => s.toLowerCase());
    const przedzialy = opts.map(s => {
      const m = s.replace(/\s/g, '').match(/^(\d+)[–-](\d+)/);
      return m ? [+m[1], +m[2]] : null;
    });
    for (let i = 1; i < przedzialy.length; i++) {
      const [p, c] = [przedzialy[i - 1], przedzialy[i]];
      if (!p || !c) continue;
      if (c[0] <= p[1]) W('w', 'Przedziały się nakładają', `„${opts[i - 1]}” i „${opts[i]}” mają wspólną wartość ${c[0]}. Zacznij następny przedział od ${p[1] + 1}.`);
      else if (c[0] > p[1] + 1) W('w', 'Luka między przedziałami', `Między „${opts[i - 1]}” a „${opts[i]}” brakuje wartości.`);
    }
    const poz = ol.filter(s => /doskonal|bardzo dobrz|dobrz|zdecydowanie tak|raczej tak|świetn/.test(s) && !/\bnie\b|źle/.test(s)).length;
    const neg = ol.filter(s => /źle|słabo|zdecydowanie nie|raczej nie|fataln/.test(s)).length;
    if (poz + neg >= 3 && poz !== neg)
      W('w', 'Niezrównoważona skala', `Odpowiedzi pozytywnych jest ${poz}, negatywnych ${neg}. Daj tyle samo po obu stronach.`);
    if (!ol.some(s => /nie wiem|trudno powiedzieć|nie dotyczy|nie pamiętam|wolę nie|nie mam zdania|nie korzystam/.test(s)))
      W('i', 'Brak „nie wiem” lub „nie dotyczy”', 'Osoba bez zdania wybierze cokolwiek. Rozważ taką opcję.');
    if (opts.length === 1)
      W('i', 'Jedna odpowiedź', 'Oddziel odpowiedzi ukośnikiem /.');
  }
  if (!out.some(o => o.typ === 'w'))
    out.unshift({ typ: 'ok', tytul: 'Nie widzę typowych błędów', opis: 'Sprawdź jeszcze pytanie pilotażem na 10–15 osobach.' });
  return out;
}

export const liczbaOstrzezen = (q, a) => diagnoza(q, a).filter(x => x.typ === 'w').length;
