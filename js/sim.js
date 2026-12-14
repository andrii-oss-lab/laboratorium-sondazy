// Symulator sondaży. Populacja i parametry są zgodne z przykładem z arkusza 2 w Excelu:
// udziały wieku 25/35/40%, korzystanie z AI 70/45/15%, więc prawda ≈ 39,3%.

export const WIEK = ['18–34', '35–54', '55+'];
export const UDZIAL = [0.25, 0.35, 0.40];
export const AI = [0.70, 0.45, 0.15];
export const N = 100000;

const mulberry32 = seed => () => {
  seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// Jedna wspólna populacja dla wszystkich (ten sam seed), więc każdy ma tę samą prawdę.
const R = mulberry32(2026);
export const wiek = new Uint8Array(N);
export const ai = new Uint8Array(N);
const liczebnosc = [0, 0, 0];
let suma = 0;
for (let i = 0; i < N; i++) {
  const u = R();
  const a = u < UDZIAL[0] ? 0 : u < UDZIAL[0] + UDZIAL[1] ? 1 : 2;
  wiek[i] = a;
  ai[i] = R() < AI[a] ? 1 : 0;
  liczebnosc[a]++;
  suma += ai[i];
}
export const PRAWDA = suma / N;
const P = liczebnosc.map(c => c / N);

/* Mechanizmy doboru. Każdy zwraca prawdopodobieństwa udziału dla każdej osoby. */
const SKLONNOSC_WIEK = [3, 1.5, 0.5];      // młodzi częściej klikają linki
const ODPOWIEDZI_C = [0.18, 0.25, 0.30];   // list z PESEL: starsi odpisują częściej

function linkProbs(n, sila) {
  const pi = new Float64Array(N);
  let W = 0;
  for (let i = 0; i < N; i++) { pi[i] = SKLONNOSC_WIEK[wiek[i]] * (ai[i] ? sila : 1); W += pi[i]; }
  for (let i = 0; i < N; i++) pi[i] = Math.min(1, n * pi[i] / W);
  return pi;
}
function kwotyProbs(n, sila) {
  const pi = new Float64Array(N);
  const W = [0, 0, 0];
  for (let i = 0; i < N; i++) { pi[i] = ai[i] ? sila : 1; W[wiek[i]] += pi[i]; }
  for (let i = 0; i < N; i++) { const h = wiek[i]; pi[i] = Math.min(1, n * P[h] * pi[i] / W[h]); }
  return pi;
}
function losowaProbs(n, stopa, sila) {
  // losowanie z rejestru, potem odpowiada tylko część; sila > 1 oznacza, że korzystający z AI odpowiadają chętniej
  const pi = new Float64Array(N);
  let m = 0;
  for (let h = 0; h < 3; h++) m += P[h] * ODPOWIEDZI_C[h] * (AI[h] * sila + 1 - AI[h]);
  const skala = stopa / m;
  for (let i = 0; i < N; i++) pi[i] = Math.min(1, (n / N) * ODPOWIEDZI_C[wiek[i]] * skala * (ai[i] ? sila : 1));
  return pi;
}

// Losowanie Poissona i ocena. ważenie = poststratyfikacja według wieku.
function losuj(pi, wazenie, maska) {
  const k = [0, 0, 0], y = [0, 0, 0];
  let n = 0, sy = 0;
  for (let i = 0; i < N; i++) {
    const r = Math.random() < pi[i];
    if (maska && i < maska.length) maska[i] = r ? 1 : 0;
    if (r) { n++; sy += ai[i]; k[wiek[i]]++; y[wiek[i]] += ai[i]; }
  }
  let est = n ? sy / n : NaN;
  let deff = 1;
  if (wazenie && n) {
    let e = 0, sw = 0, sw2 = 0;
    for (let h = 0; h < 3; h++) {
      if (!k[h]) continue;
      e += P[h] * y[h] / k[h];
      const w = P[h] / (k[h] / n);
      sw += w * k[h]; sw2 += w * w * k[h];
    }
    est = e;
    deff = n * sw2 / (sw * sw);
  }
  return { n, est, deff, sy, sklad: k.map(c => (n ? c / n : 0)) };
}

// Korelacja ρ między udziałem w badaniu a cechą (tożsamość Menga) dla danej realizacji.
function rho(nResp, yResp) {
  const f = nResp / N;
  const cov = yResp / N - f * PRAWDA;
  return cov / Math.sqrt(f * (1 - f) * PRAWDA * (1 - PRAWDA));
}

/* Trzy sondaże z zadania 4 (parametry jak na slajdzie). */
export const SONDAZE_Z4 = {
  A: () => linkProbs(4500, 3),
  B: () => kwotyProbs(800, 1.5),
  C: () => losowaProbs(1200, 0.25, 1.1),
};
const WAZ_Z4 = { A: false, B: true, C: true };
const cacheZ4 = {};
export function sondazZ4(id) {
  cacheZ4[id] = cacheZ4[id] || SONDAZE_Z4[id]();
  const r = losuj(cacheZ4[id], WAZ_Z4[id]);
  return { ...r, blad: r.est - PRAWDA };
}

/* Laboratorium swobodne */
export const METODY = {
  losowa: { nazwa: 'Losowa próba (odpowiadają wszyscy)', opis: 'Każdy ma taką samą szansę trafić do próby. Siła samoselekcji nie działa.' },
  link: { nazwa: 'Link w internecie (samoselekcja)', opis: 'Odpowiada, kto zobaczy link i zechce kliknąć: młodzi częściej, a korzystający z AI tyle razy chętniej, ile ustawisz.' },
  kwoty: { nazwa: 'Panel opt-in z kwotami wieku', opis: 'Struktura wieku zgadza się z populacją, ale wewnątrz grup działa samoselekcja.' },
  pesel: { nazwa: 'Losowanie z PESEL, 25% odpowiedzi', opis: 'Dobór losowy, ale odpowiada co czwarta osoba; korzystający z AI odpowiadają tyle razy chętniej, ile ustawisz.' },
};
export function probsFor(metoda, n, sila) {
  if (metoda === 'losowa') { const pi = new Float64Array(N); pi.fill(Math.min(1, n / N)); return pi; }
  if (metoda === 'link') return linkProbs(n, sila);
  if (metoda === 'kwoty') return kwotyProbs(n, sila);
  return losowaProbs(n * 4, 0.25, sila); // n = oczekiwana liczba odpowiedzi
}
export function jednaProba(pi, wazenie, maska) {
  const r = losuj(pi, wazenie, maska);
  const blad = r.est - PRAWDA;
  const margines = r.n ? 1.96 * Math.sqrt(Math.max(r.est * (1 - r.est), 1e-9) * r.deff / r.n) : NaN;
  // ρ: korelacja udziału z cechą w tej realizacji (tożsamość Menga, średnia bez wag)
  const rh = r.n ? rho(r.n, r.sy) : 0;
  const f = r.n / N;
  // ile osób z prostej próby losowej dałoby taki sam błąd
  const nEff = wazenie || rh * rh < 1e-9
    ? Math.min(r.n, (PRAWDA * (1 - PRAWDA)) / Math.max(blad * blad, 1e-12))
    : Math.min(r.n, f / (1 - f) / (rh * rh));
  return { ...r, blad, margines, rho: rh, nEff, pokrywa: Math.abs(blad) <= margines };
}
export function powtorz(pi, wazenie, razy, onChunk) {
  // liczy w porcjach, żeby nie blokować interfejsu
  const wyniki = [];
  return new Promise(resolve => {
    const krok = () => {
      const t0 = performance.now();
      while (wyniki.length < razy && performance.now() - t0 < 30) wyniki.push(jednaProba(pi, wazenie));
      onChunk?.(wyniki.length / razy);
      if (wyniki.length < razy) setTimeout(krok, 0); else resolve(wyniki);
    };
    krok();
  });
}

/* Oczekiwany skład i wynik sondaży z zadania 4 (bez losowania): do wykresu „Kto odpowiada?”. */
export const SKLAD_POPULACJI = P;
export function oczekiwane(id) {
  cacheZ4[id] = cacheZ4[id] || SONDAZE_Z4[id]();
  const pi = cacheZ4[id];
  const k = [0, 0, 0], y = [0, 0, 0];
  for (let i = 0; i < N; i++) { k[wiek[i]] += pi[i]; y[wiek[i]] += pi[i] * ai[i]; }
  const n = k[0] + k[1] + k[2];
  const surowo = (y[0] + y[1] + y[2]) / n;
  const wazony = P.reduce((s, p, h) => s + p * y[h] / k[h], 0);
  return { n, sklad: k.map(c => c / n), surowo, wynik: WAZ_Z4[id] ? wazony : surowo, wazenie: WAZ_Z4[id] };
}
