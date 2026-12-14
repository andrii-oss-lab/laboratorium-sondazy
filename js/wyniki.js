// Punktacja i agregaty liczone z surowych odpowiedzi. Liczymy je po stronie
// przeglądarki, więc nikt nie może sobie dopisać punktów w bazie.

import { LICZBY, KLASYFIKACJA, ZRODLA, FLAGI, EXCEL, QUIZ, AI_ANKIETA, kolejnoscPoprawna, quizId, PKT } from './content.js';
import { parsujLiczbe, pl, calk } from './ui.js';

export const odsloniete = (stan, zad, item) => {
  const o = stan?.odsloniete?.[zad];
  return o === true || (item != null && o && o[item] === true);
};

export const sprawdzExcel = (id, wartosc) => {
  const a = EXCEL.arkusze.find(x => x.id === id);
  if (!a || wartosc == null || wartosc === '') return null;
  // pytanie A/B/C: zapisany numer opcji
  if (a.typ === 'wybor') return Number(wartosc) === a.wynik;
  const v = parsujLiczbe(wartosc);
  if (!Number.isFinite(v)) return null;
  // procenty i punkty procentowe można wpisać jako 39,3 albo 0,393
  let kandydaci = a.fmt === 'proc' || a.ulamek ? [v, v * 100] : [v];
  // błąd szacunku liczy się z |ρ|; wynik ze znakiem minus też jest dobry
  if (a.modul) kandydaci = kandydaci.map(Math.abs);
  return kandydaci.some(x => Math.abs(x - a.wynik) <= a.tol);
};

// poprawny wynik zadania z Excela do pokazania w omówieniu: liczba z jednostką albo litera odpowiedzi
export const wynikExcel = a => a.typ === 'wybor'
  ? String(a.opcje?.[a.wynik] ?? '').slice(0, 1)
  : `${a.fmt === 'proc' ? pl(a.wynik, 1) + '%' : a.fmt === 'dec' ? pl(a.wynik, 2) : calk(a.wynik)}${a.jedn ? ' ' + a.jedn : ''}`;

export const punktyQuiz = (ans, start, czas) => {
  if (!ans || ans.a == null) return 0;
  const t = Math.max(0, (ans.t ?? start) - start) / 1000;
  return Math.round(PKT.quizMax - (PKT.quizMax - PKT.quizMin) * Math.min(1, t / czas));
};

// Szczegóły punktów jednego uczestnika
export function punkty(uid, odp = {}, stan = {}) {
  let suma = 0;
  const z1 = odp.liczby?.[uid] || {};
  for (const q of LICZBY.pytania) if (odsloniete(stan, 'liczby', q.id) && z1[q.id] === q.dobra) suma += PKT.zadanie;
  const z2 = odp.couper?.[uid] || {};
  for (const c of KLASYFIKACJA) if (odsloniete(stan, 'couper', c.id)) {
    const a = z2[c.id] || {};
    if (a.p === c.prob) suma += PKT.zadanie / 2;
    if (Number(a.t) === c.typ) suma += PKT.zadanie / 2;
  }
  const z3 = odp.zrodla?.[uid] || {};
  for (const s of ZRODLA) if (odsloniete(stan, 'zrodla', s.id) && z3[s.id] === s.dobra) suma += PKT.zadanie;
  if (odsloniete(stan, 'obciazenie')) {
    const a = odp.obciazenie?.[uid] || {};
    if (a.naj === 'A') suma += PKT.zadanie;
    if (a.min === 'C') suma += PKT.zadanie;
  }
  // Zadanie 4b (Excel): po omówieniu 50 pkt za każdy poprawny wynik i dobrą odpowiedź A/B/C.
  if (odsloniete(stan, 'excel')) {
    const a = odp.excel?.[uid] || {};
    for (const x of EXCEL.arkusze) if (sprawdzExcel(x.id, a[x.id])) suma += PKT.zadanie / 2;
  }
  if (odsloniete(stan, 'flagi')) suma += punktyFlagi(odp.flagi?.[uid]);
  // Zadanie 6: wysłany, kompletny projekt; zwycięzca galerii dostaje dodatkowe punkty.
  const pr = odp.projekt?.[uid];
  if (pr?.wyslano && pr.temat != null && pr.dobor && ['nom', 'por', 'licz', 'otw'].every(k => String(pr.pyt?.[k]?.q || '').trim())) suma += PKT.projekt;
  if (zwyciezcyGalerii(odp, stan).includes(uid)) suma += PKT.galeria;
  const za = (id, lista, klucz) => {
    if (!odsloniete(stan, id)) return;
    const a = odp[id]?.[uid] || {};
    for (const x of lista) if (a[x.id] === klucz(x)) suma += PKT.zadanie / 2;
  };
  za('ai', AI_ANKIETA.sytuacje, x => x.dobra);
  suma += punktyQuizSuma(uid, odp, stan);
  return suma;
}

// Projekty z galerii z największą liczbą głosów (po odsłonięciu wyników)
export function zwyciezcyGalerii(odp = {}, stan = {}) {
  if (!stan?.galeriaWynik) return [];
  const gal = Object.keys(stan.galeria || {}).filter(u => odp.projekt?.[u]);
  const licz = Object.fromEntries(gal.map(u => [u, 0]));
  for (const g of Object.values(odp.glosy || {})) if (g?.na in licz) licz[g.na]++;
  const max = Math.max(0, ...Object.values(licz));
  return max > 0 ? gal.filter(u => licz[u] === max) : [];
}

export function punktyFlagi(a) {
  if (!a) return 0;
  let s = 0;
  for (const f of Object.keys(FLAGI.flagi)) if (a.f?.[f]) s += 50;
  for (const n of Object.keys(FLAGI.neutralne)) if (a.f?.[n]) s -= 25;
  for (const b of FLAGI.braki) if (!!a.b?.[b.id] === b.brak) s += b.brak ? 25 : 0; else if (a.b?.[b.id]) s -= 25;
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

// Ile bloków ankiety stoi na właściwym miejscu (kolejność zapisana jako "wstep,filtr,…")
export function trafieniaKolejnosci(zapis) {
  if (typeof zapis !== 'string') return 0;
  const o = zapis.split(',');
  return kolejnoscPoprawna.filter((id, i) => o[i] === id).length;
}
