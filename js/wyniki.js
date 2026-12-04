// Punktacja i agregaty liczone z surowych odpowiedzi. Liczymy je po stronie
// przeglądarki, więc nikt nie może sobie dopisać punktów w bazie.

import { Z1, Z2, Z3, Z5, Z6, QUIZ, quizId, PKT } from './content.js';
import { parsujLiczbe } from './ui.js';

export const odsloniete = (stan, zad, item) => {
  const o = stan?.odsloniete?.[zad];
  return o === true || (item != null && o && o[item] === true);
};

export const sprawdzZ6 = (id, wartosc) => {
  const a = Z6.arkusze.find(x => x.id === id);
  const v = parsujLiczbe(wartosc);
  if (!a || !Number.isFinite(v)) return null;
  // procenty można wpisać jako 39,3 albo 0,393
  const kandydaci = a.fmt === 'proc' ? [v, v * 100] : [v];
  return kandydaci.some(x => Math.abs(x - a.wynik) <= a.tol);
};

export const punktyQuiz = (ans, start, czas) => {
  if (!ans || ans.a == null) return 0;
  const t = Math.max(0, (ans.t ?? start) - start) / 1000;
  return Math.round(PKT.quizMax - (PKT.quizMax - PKT.quizMin) * Math.min(1, t / czas));
};

// Szczegóły punktów jednego uczestnika
export function punkty(uid, odp = {}, stan = {}) {
  let suma = 0;
  const z1 = odp.z1?.[uid] || {};
  for (const q of Z1.pytania) if (odsloniete(stan, 'z1', q.id) && z1[q.id] === q.dobra) suma += PKT.zadanie;
  const z2 = odp.z2?.[uid] || {};
  for (const c of Z2) if (odsloniete(stan, 'z2', c.id)) {
    const a = z2[c.id] || {};
    if (a.p === c.prob) suma += PKT.zadanie / 2;
    if (Number(a.t) === c.typ) suma += PKT.zadanie / 2;
  }
  const z3 = odp.z3?.[uid] || {};
  for (const s of Z3) if (odsloniete(stan, 'z3', s.id) && z3[s.id] === s.dobra) suma += PKT.zadanie;
  if (odsloniete(stan, 'z4')) {
    const a = odp.z4?.[uid] || {};
    if (a.naj === 'A') suma += PKT.zadanie;
    if (a.min === 'C') suma += PKT.zadanie;
  }
  if (odsloniete(stan, 'z5')) suma += punktyZ5(odp.z5?.[uid]);
  const z6 = odp.z6?.[uid] || {};
  for (const a of Z6.arkusze) if (sprawdzZ6(a.id, z6[a.id])) suma += PKT.zadanie;
  if (odp.z7?.[uid]) suma += PKT.zadanie;
  if (odp.z8?.[uid]) suma += PKT.zadanie;
  suma += punktyQuizSuma(uid, odp, stan);
  return suma;
}

export function punktyZ5(a) {
  if (!a) return 0;
  let s = 0;
  for (const f of Object.keys(Z5.flagi)) if (a.f?.[f]) s += 50;
  for (const n of Object.keys(Z5.neutralne)) if (a.f?.[n]) s -= 25;
  for (const b of Z5.braki) if (!!a.b?.[b.id] === b.brak) s += b.brak ? 25 : 0; else if (a.b?.[b.id]) s -= 25;
  return Math.max(0, s);
}

export function punktyQuizSuma(uid, odp, stan) {
  const q = stan?.quiz;
  if (!q) return 0;
  let s = 0;
  QUIZ.forEach((pyt, i) => {
    const zakonczone = i < q.idx || (i === q.idx && q.faza !== 'pytanie');
    if (!zakonczone) return;
    const a = odp.quiz?.[quizId(i)]?.[uid];
    const start = stan.quizStarty?.[quizId(i)];
    if (a && a.a === pyt.ok && start) s += punktyQuiz(a, start, pyt.czas);
  });
  return s;
}

export function ranking(uczestnicy = {}, odp = {}, stan = {}) {
  return Object.entries(uczestnicy)
    .map(([uid, u]) => ({ uid, nick: u?.nick || '?', pkt: punkty(uid, odp, stan) }))
    .sort((a, b) => b.pkt - a.pkt || a.nick.localeCompare(b.nick, 'pl'));
}

export const rozklad = (obj, klucz, n) => {
  const c = Array(n).fill(0);
  for (const v of Object.values(obj || {})) { const x = klucz(v); if (Number.isInteger(x) && x >= 0 && x < n) c[x]++; }
  return c;
};

// Eksperyment z samoselekcją: cała sala (krok 2) to populacja, ochotnicy (krok 1) to próba.
// Tożsamość Menga (2018) jest dokładna dla każdej skończonej populacji:
// średnia ochotników − średnia sali = ρ(R, Y) × √((N − n)/n) × σ(Y).
export function eksperyment(odp = {}) {
  const sala = Object.entries(odp.start2 || {}).filter(([, v]) => Number.isInteger(v?.y));
  const N = sala.length;
  const liczCeche = klucz => {
    const wiersze = sala.filter(([, v]) => Number.isInteger(v?.[klucz]))
      .map(([uid, v]) => ({ R: odp.start?.[uid]?.udzial === true ? 1 : 0, Y: v[klucz] === 0 ? 1 : 0 }));
    const NN = wiersze.length;
    const n = wiersze.reduce((s, w) => s + w.R, 0);
    const p = NN ? wiersze.reduce((s, w) => s + w.Y, 0) / NN : NaN;
    const pn = n ? wiersze.filter(w => w.R).reduce((s, w) => s + w.Y, 0) / n : NaN;
    const f = NN ? n / NN : NaN;
    const sigma = Math.sqrt(p * (1 - p));
    const cov = NN ? wiersze.reduce((s, w) => s + w.R * w.Y, 0) / NN - f * p : NaN;
    const rho = sigma > 0 && f > 0 && f < 1 ? cov / (Math.sqrt(f * (1 - f)) * sigma) : NaN;
    const meng = Number.isFinite(rho) ? rho * Math.sqrt((NN - n) / n) * sigma : NaN;
    return { N: NN, n, p, pn, f, sigma, rho, blad: pn - p, meng };
  };
  const decyzje = Object.values(odp.start || {});
  return {
    N, glowne: liczCeche('y'), kontrolne: liczCeche('k'),
    wypelnilo: decyzje.filter(d => d?.udzial === true).length,
    pominelo: decyzje.filter(d => d?.udzial === false).length,
  };
}
