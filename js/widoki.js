// Widoki wyników etapów: te same komponenty pokazuje ekran (projektor),
// panel prowadzącego (podgląd) i uczestnik po odsłonięciu odpowiedzi.

import { h, slupki, pl, proc, calk, ikona, qrSvg, linkUczestnika } from './ui.js';
import { START, LICZBY, KLASYFIKACJA, ZRODLA, OBCIAZENIE, FLAGI, EXCEL, NAPRAW, DANE, KOLEJNOSC, kolejnoscPoprawna, NARZEDZIA, AI_ANKIETA, QUIZ, COUPER, BLEDY, quizId } from './content.js';
import { odsloniete, ranking, rozklad, sprawdzExcel, punktyQuiz, eksperyment, trafieniaKolejnosci } from './wyniki.js';
import { PRAWDA } from './sim.js';
import { skalaLiczby, mapaCoupera, lejekTSE, kartaRespondenta, skladSondazy, krzywaMenga } from './wykresy.js';

const ileOdp = o => Object.keys(o || {}).length;
const procent = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const fmtProc = (a, b) => `${procent(a, b)}%`;

// ctx = { stan, odp, uczestnicy, online }
export function wynikiEtapu(id, ctx, opt = {}) {
  const f = WIDOKI[id];
  return f ? f(ctx, opt) : h('p.muted', 'Brak wyników dla tego etapu.');
}

export function porownanie(ctx, { duzy = false } = {}) {
  const e = eksperyment(ctx.odp);
  const g = e.glowne, k = e.kontrolne;
  const pc = v => (Number.isFinite(v) ? `${pl(v * 100, 0)}%` : '–');
  const pkt = v => (Number.isFinite(v) ? `${v >= 0 ? '+' : '−'}${pl(Math.abs(v) * 100, 1)} pkt proc.` : '–');
  const para = (tytul, c, jedn) => h('section.result-card',
    h('h3', tytul),
    slupki([
      { label: `Ochotnicy z dobrowolnej ankiety (n = ${c.n})`, value: Number.isFinite(c.pn) ? Math.round(c.pn * 100) : 0, hi: true },
      { label: `Cała sala (N = ${c.N})`, value: Number.isFinite(c.p) ? Math.round(c.p * 100) : 0 },
    ], { max: 100, format: v => `${v}% ${jedn}` }),
    h('p.answer', `Różnica: ${pkt(c.blad)}`));
  let uwaga = null;
  if (!g.N) uwaga = 'Nikt jeszcze nie odpowiedział na pytanie do wszystkich (krok 2).';
  else if (!g.n) uwaga = 'Nikt nie wypełnił dobrowolnej ankiety, więc nie ma z kim porównać.';
  else if (g.n === g.N) uwaga = 'Dobrowolną ankietę wypełnili wszyscy (f = 1): tym razem samoselekcji nie było.';
  else if (!(g.sigma > 0)) uwaga = 'Wszyscy odpowiedzieli tak samo (σ = 0), więc różnicy być nie może.';
  const st = (k2, v) => h('div', h('dt', k2), h('dd', v));
  return h('div.stack.experiment',
    h('p.eyebrow', `„${START.pytanie}”`),
    h(`div.grid-2`, para('Badana cecha: wypełnił(a) ankietę w ostatnim miesiącu', g, '„tak”'), para('Pytanie kontrolne: urodziny w styczniu–czerwcu', k, 'I półr.')),
    uwaga ? h('p.notice.warn', uwaga) : h('section.result-card.meng',
      h('h3', 'Tożsamość Menga na danych z sali'),
      h('dl.stats', st('udział ochotników f = n/N', pl(g.f, 2)), st('ρ (udział × cecha)', pl(g.rho, 2)), st('σ cechy', pl(g.sigma, 2)), st('ρ · √((N − n)/n) · σ', pkt(g.meng))),
      h('p', `Wzór daje dokładnie różnicę z wykresu (${pkt(g.blad)}). Dla pytania kontrolnego ρ = ${pl(k.rho, 2)}, więc różnica wynosi ${pkt(k.blad)}`)),
    uwaga ? null : krzywaMenga(g, { interaktywny: !duzy }),
    h('p.note', START.wyjasnienie),
    h('p.note', START.malaGrupa));
}

const WIDOKI = {
  start(ctx, opt = {}) {
    if (odsloniete(ctx.stan, 'start')) return porownanie(ctx, opt);
    const e = eksperyment(ctx.odp), m = ileOdp(ctx.online);
    return h('div.center-block',
      h('p.big-number', `${Object.keys(ctx.odp?.start || {}).length}`), h('p', `osób zdecydowało o krótkiej ankiecie (z ${m} online)`),
      ctx.stan?.krok2 ? h('p', `Pytanie do wszystkich: ${e.N} odpowiedzi`) : null,
      h('p.muted', 'Wyniki pokażemy na końcu zajęć.'));
  },

  liczby(ctx, { duzy }) {
    const odp = ctx.odp?.liczby || {};
    return h(`div.grid-${duzy ? 3 : 1}`, LICZBY.pytania.map(q => {
      const c = rozklad(odp, v => v?.[q.id], 4), n = c.reduce((a, b) => a + b, 0);
      const jawne = odsloniete(ctx.stan, 'liczby', q.id);
      return h('section.result-card',
        h('h3', h('span.tag', q.id), ' ', q.tekst),
        slupki(LICZBY.przedzialy.map((p, i) => ({ label: p, value: c[i], hi: jawne && i === q.dobra })), { format: v => fmtProc(v, n) }),
        jawne ? h('p.answer', ikona('check'), ` ${q.wynik} `, h('small', q.zrodlo)) : h('p.muted', `${n} odpowiedzi`),
        jawne ? skalaLiczby(q, { glosy: c }) : null);
    }));
  },

  couper(ctx, { duzy }) {
    const odp = Object.values(ctx.odp?.couper || {});
    return h(`div.grid-${duzy ? 3 : 2}`, KLASYFIKACJA.map(c => {
      const ans = odp.map(a => a?.[c.id]).filter(Boolean);
      const n = ans.length;
      const prob = ans.filter(a => a.p === true).length;
      const typy = Array(9).fill(0); ans.forEach(a => { if (a.t) typy[Number(a.t)]++; });
      const naj = typy.indexOf(Math.max(...typy));
      const jawne = odsloniete(ctx.stan, 'couper', c.id);
      const dobrze = ans.filter(a => a.p === c.prob && Number(a.t) === c.typ).length;
      return h('section.result-card',
        h('h3', h('span.tag', c.id), ' ', c.opis),
        h('p', `Probabilistyczne: ${fmtProc(prob, n)} · najczęściej typ ${n ? naj : '–'}`),
        jawne ? h('p.answer', ikona('check'), ` ${c.klucz} `, h('small', `· w pełni dobrze: ${fmtProc(dobrze, n)}`)) : h('p.muted', `${n} odpowiedzi`));
    }));
  },

  zrodla(ctx, { duzy }) {
    const odp = ctx.odp?.zrodla || {};
    return h(`div.grid-${duzy ? 3 : 1}`, ZRODLA.map((s, k) => {
      const c = rozklad(odp, v => v?.[s.id], 4), n = c.reduce((a, b) => a + b, 0);
      const jawne = odsloniete(ctx.stan, 'zrodla', s.id);
      return h('section.result-card',
        h('h3', h('span.tag', String(k + 1)), ' ', s.opis),
        slupki(BLEDY.map((b, i) => ({ label: b, value: c[i], hi: jawne && i === s.dobra })), { format: v => fmtProc(v, n) }),
        jawne ? h('p.answer', ikona('check'), ` ${s.klucz}`) : null);
    }));
  },

  obciazenie(ctx, { duzy }) {
    const odp = Object.values(ctx.odp?.obciazenie || {});
    const n = odp.filter(a => a?.naj).length;
    const c = ['A', 'B', 'C'].map(id => odp.filter(a => a?.naj === id).length);
    const jawne = odsloniete(ctx.stan, 'obciazenie');
    const sims = Object.values(ctx.odp?.symulacje || {});
    return h(`div.${duzy ? 'grid-z4' : 'stack'}`,
      h('section.result-card',
        h('h3', 'Najbardziej obciążony według sali'),
        slupki(['A', 'B', 'C'].map((id, i) => ({ label: duzy ? `Sondaż ${id}` : `Sondaż ${id} (N = ${calk(OBCIAZENIE.sondaze[i].n)})`, value: c[i], hi: jawne && id === 'A' })), { format: v => fmtProc(v, n) }),
        jawne ? h('p.answer', ikona('check'), ' ', OBCIAZENIE.klucz) : h('p.muted', `${n} głosów`)),
      h('section.result-card',
        h('h3', `Wasze symulacje (${sims.length})`),
        sims.length ? wykresSymulacji(sims, duzy) : h('p.muted', 'Po odsłonięciu odpowiedzi każdy przeprowadza trzy sondaże w symulatorze. Kropki pojawią się tutaj.')),
      jawne ? h('section.result-card.span-all', h('h3', 'Kto odpowiada w każdym sondażu?'), skladSondazy()) : null);
  },

  flagi(ctx) {
    const odp = Object.values(ctx.odp?.flagi || {});
    const n = odp.length;
    if (!odsloniete(ctx.stan, 'flagi')) {
      const sr = n ? odp.reduce((s, a) => s + Object.keys(FLAGI.flagi).filter(f => a?.f?.[f]).length, 0) / n : 0;
      return h('div.center-block', h('p.big-number', pl(sr, 1)), h('p', `średnio znalezionych flag · ${n} osób szuka`));
    }
    const flagi = Object.entries(FLAGI.flagi).map(([id, f]) => ({ label: `${f.nr === 'bonus' ? 'Bonus' : f.nr + '.'} ${f.nazwa}`, value: odp.filter(a => a?.f?.[id]).length, hi: true }));
    const braki = FLAGI.braki.filter(b => b.brak).map(b => ({ label: `Brak: ${b.t}`, value: odp.filter(a => a?.b?.[b.id]).length }));
    return h('div.grid-2',
      h('section.result-card', h('h3', 'Kto znalazł którą flagę'), slupki(flagi, { max: Math.max(1, n), format: v => fmtProc(v, n) })),
      h('section.result-card', h('h3', 'Flaga 5: czego brakuje w notce'), slupki(braki, { max: Math.max(1, n), format: v => fmtProc(v, n) }), h('p.note', FLAGI.podsumowanie)));
  },

  excel(ctx) {
    const odp = ctx.odp?.excel || {};
    const u = ctx.uczestnicy || {};
    const n = Object.keys(odp).length;
    const jawne = odsloniete(ctx.stan, 'excel');
    const wiersze = EXCEL.arkusze.map(a => ({ label: `${a.nazwa}: ${a.temat}`, value: Object.values(odp).filter(x => sprawdzExcel(a.id, x?.[a.id])).length }));
    const gotowi = Object.entries(odp)
      .map(([uid, x]) => ({ nick: u[uid]?.nick || '?', ok: EXCEL.arkusze.filter(a => sprawdzExcel(a.id, x?.[a.id])).length }))
      .sort((a, b) => b.ok - a.ok).slice(0, 8);
    return h('div.grid-2',
      h('section.result-card', h('h3', `Poprawne wyniki (zgłosiło ${n})`), slupki(wiersze, { max: Math.max(1, n), format: v => `${v}` })),
      h('section.result-card',
        h('h3', jawne ? 'Co pokazał Excel' : 'Najszybsze pary'),
        jawne
          ? h('ul.plain', EXCEL.arkusze.map(a => h('li', h('b', `${a.temat}: `), a.wyjasnienie)), h('li.strong', EXCEL.wniosek))
          : h('ol.leader', gotowi.map(g => h('li', h('span', g.nick), h('span', `${g.ok}/${EXCEL.arkusze.length}`))))));
  },

  napraw(ctx) {
    const odp = ctx.odp?.napraw || {};
    const uid = ctx.stan?.pokaz?.napraw;
    const wyb = uid && odp[uid];
    const jawne = odsloniete(ctx.stan, 'napraw');
    return h('div.stack',
      wyb ? h('section.result-card.spot',
        h('h3', `Poprawki: ${ctx.uczestnicy?.[uid]?.nick || 'para'}`),
        h('div.grid-3', NAPRAW.map(q => h('div.mini',
          h('p.bad', q.pytanie), h('p.good', wyb[q.id]?.q || '–'), wyb[q.id]?.a ? h('p.muted', wyb[q.id].a) : null))))
        : h('p.muted', `Wysłane poprawki: ${ileOdp(odp)}. Prowadzący może pokazać wybraną parę na ekranie.`),
      jawne ? h('div.grid-3', NAPRAW.map(q => h('section.result-card', h('h3', h('span.tag', q.id), ' ', q.diagnoza), h('p.bad', q.pytanie), h('p.good', q.lepiej)))) : null);
  },

  dane(ctx, { duzy }) {
    return wynikiWyboru(ctx, 'dane', DANE.profile, DANE.opcje, x => (x.usun ? 1 : 0), x => x.opis, duzy, DANE.wniosek, x => kartaRespondenta(x));
  },

  kolejnosc(ctx) {
    const odp = Object.values(ctx.odp?.kolejnosc || {}).filter(a => typeof a?.o === 'string');
    const n = odp.length;
    const jawne = odsloniete(ctx.stan, 'kolejnosc');
    const caleDobrze = odp.filter(a => trafieniaKolejnosci(a.o) === kolejnoscPoprawna.length).length;
    const tekst = id => KOLEJNOSC.bloki.find(b => b.id === id)?.t;
    return h('div.grid-2',
      h('section.result-card',
        h('h3', `Na właściwym miejscu (${n} odpowiedzi)`),
        slupki(kolejnoscPoprawna.map((id, i) => ({ label: `${i + 1}. ${jawne ? tekst(id).split(':')[0] : 'pozycja ' + (i + 1)}`, value: odp.filter(a => a.o.split(',')[i] === id).length, hi: jawne })), { max: Math.max(1, n), format: v => fmtProc(v, n) }),
        h('p.answer', `W całości dobrze: ${fmtProc(caleDobrze, n)}`)),
      jawne ? h('section.result-card', h('h3', 'Poprawna kolejność'), h('ol', kolejnoscPoprawna.map(id => h('li', tekst(id)))), h('p.note', KOLEJNOSC.why))
        : h('section.result-card', h('h3', 'Bloki do ułożenia'), h('ul', KOLEJNOSC.poczatek.map(id => h('li', tekst(id))))));
  },

  narzedzia(ctx, { duzy }) {
    return wynikiWyboru(ctx, 'narzedzia', NARZEDZIA.sytuacje, NARZEDZIA.opcje, x => x.dobra, x => x.opis, duzy, NARZEDZIA.uwaga);
  },

  ai(ctx, { duzy }) {
    return wynikiWyboru(ctx, 'ai', AI_ANKIETA.sytuacje, AI_ANKIETA.opcje, x => x.dobra, x => x.opis, duzy);
  },

  quiz(ctx, { duzy }) {
    const q = ctx.stan?.quiz;
    if (!q || q.faza == null) return h('div.center-block', h('p.big-number', `${QUIZ.length}`), h('p', 'pytań ze wszystkich części prezentacji · gramy indywidualnie'));
    if (q.faza === 'ranking' || q.faza === 'koniec') return tablicaWynikow(ctx, duzy ? 10 : 8);
    const pyt = QUIZ[q.idx];
    const odp = ctx.odp?.quiz?.[quizId(q.idx)] || {};
    const c = rozklad(odp, v => v?.a, 4), n = c.reduce((a, b) => a + b, 0);
    const wynik = q.faza === 'wynik';
    return h('div.quiz-view',
      h('p.eyebrow', `Pytanie ${q.idx + 1} z ${QUIZ.length}`),
      h('h3.quiz-q', pyt.q),
      wynik
        ? slupki(pyt.a.map((a, i) => ({ label: `${'ABCD'[i]}. ${a}`, value: c[i], hi: i === pyt.ok })), { format: v => fmtProc(v, n) })
        : h('div.quiz-answers.static', pyt.a.map((a, i) => h(`div.qa.qa${i}`, h('b', 'ABCD'[i]), ' ', a))),
      h('p.muted', `${n} z ${ileOdp(ctx.online)} odpowiedzi`));
  },

  powrot(ctx, opt) { return odsloniete(ctx.stan, 'start') ? porownanie(ctx, opt) : WIDOKI.start(ctx); },
};

// Wspólny widok zadań typu „wybierz jedną z opcji” dla listy sytuacji
function wynikiWyboru(ctx, id, lista, opcje, klucz, opis, duzy, wniosek, grafika) {
  const odp = ctx.odp?.[id] || {};
  const jawne = odsloniete(ctx.stan, id);
  return h('div.stack',
    h(`div.${duzy ? 'grid-wybor' : 'grid-1'}`, lista.map((x, k) => {
      const c = rozklad(odp, v => v?.[x.id], opcje.length), n = c.reduce((a, b) => a + b, 0);
      return h('section.result-card.wybor',
        h('h3', h('span.tag', /^[A-Z]$/.test(x.id) ? x.id : String(k + 1)), ' ', opis(x)),
        grafika ? grafika(x) : null,
        slupki(opcje.map((o, i) => ({ label: o, value: c[i], hi: jawne && i === klucz(x) })), { format: v => fmtProc(v, n) }),
        jawne ? h('p.answer', ikona('check'), ` ${x.why}`) : h('p.muted', `${n} odpowiedzi`));
    })),
    jawne && wniosek ? h('p.note', wniosek) : null);
}

export function tablicaWynikow(ctx, ile = 10) {
  const r = ranking(ctx.uczestnicy, ctx.odp, ctx.stan).slice(0, ile);
  if (!r.length) return h('p.muted', 'Brak uczestników.');
  return h('ol.leader.big', r.map((x, i) => h(`li${i < 3 ? '.podium' : ''}`, h('span.pos', `${i + 1}`), h('span', x.nick), h('span.pts', `${calk(x.pkt)} pkt`))));
}

// Wykres kropkowy: wynik każdej symulacji dla sondaży A, B, C na tle prawdy.
export function wykresSymulacji(sims, duzy = false) {
  const W = duzy ? 560 : 640, Hrow = duzy ? 58 : 48, top = 18, left = 34, right = 14;
  const H = top + Hrow * 3 + 26;
  const x0 = 0.25, x1 = 0.85;
  const X = v => left + ((Math.min(x1, Math.max(x0, v)) - x0) / (x1 - x0)) * (W - left - right);
  const ns = 'http://www.w3.org/2000/svg';
  const el = (t, a = {}, txt) => { const e = document.createElementNS(ns, t); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); if (txt != null) e.textContent = txt; return e; };
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'sim-plot', role: 'img', 'aria-label': `Wyniki ${sims.length} symulacji sondaży A, B i C na tle prawdziwej wartości ${proc(PRAWDA)}` });
  for (let t = 0.3; t <= 0.81; t += 0.1) {
    svg.append(el('line', { x1: X(t), x2: X(t), y1: top - 6, y2: top + Hrow * 3, class: 'grid' }));
    svg.append(el('text', { x: X(t), y: H - 6, 'text-anchor': 'middle', class: 'axis' }, `${Math.round(t * 100)}%`));
  }
  ['A', 'B', 'C'].forEach((id, r) => {
    const cy = top + Hrow * r + Hrow / 2;
    svg.append(el('text', { x: 4, y: cy + 5, class: 'rowlab' }, id));
    const vals = sims.map(s => s?.[id]).filter(v => Number.isFinite(v));
    vals.forEach((v, i) => svg.append(el('circle', { cx: X(v), cy: cy + (((i * 37) % 17) - 8) * (Hrow / 40), r: duzy ? 5 : 4, class: `dot dot-${id}` })));
    if (vals.length) {
      const m = vals.reduce((a, b) => a + b, 0) / vals.length;
      svg.append(el('line', { x1: X(m), x2: X(m), y1: cy - Hrow / 2 + 6, y2: cy + Hrow / 2 - 6, class: 'mean' }));
      svg.append(el('text', { x: X(m) + 6, y: cy - Hrow / 2 + 14, class: 'meanlab' }, `${vals.length > 1 ? 'średnio ' : ''}${pl(m * 100, 1)}%`));
    }
  });
  svg.append(el('line', { x1: X(PRAWDA), x2: X(PRAWDA), y1: top - 10, y2: top + Hrow * 3 + 2, class: 'truth' }));
  svg.append(el('text', { x: X(PRAWDA) - 4, y: top - 8, 'text-anchor': 'end', class: 'truthlab' }, `prawda ${pl(PRAWDA * 100, 1)}%`));
  return svg;
}

// Widok dołączania (ekran i panel)
export async function widokDolacz(pokoj, online, uczestnicy, duzy = true) {
  const link = linkUczestnika(pokoj);
  const qr = await qrSvg(link, duzy ? 320 : 180);
  const nicki = Object.keys(online || {}).map(uid => uczestnicy?.[uid]?.nick).filter(Boolean);
  return h('div.join',
    h('div.join-qr', qr),
    h('div.join-text',
      h('p.eyebrow', 'Dołącz do zajęć'),
      h('p.join-link', link.replace(/^https?:\/\//, '')),
      h('p', 'Kod pokoju: ', h('b.code', pokoj)),
      h('p.join-count', ikona('users'), ` ${nicki.length} osób online`),
      h('ul.nick-cloud', nicki.slice(-40).map(n => h('li', n)))));
}

export { punktyQuiz };

// Treść zadania na ekranie (projektor zastępuje slajd z zadaniem)
export function opisZadania(id, ctx) {
  const jawne = odsloniete(ctx.stan, id);
  switch (id) {
    case 'liczby': return h('p.task-lead', 'Przy każdym pytaniu zaznaczcie na stronie jeden przedział.');
    case 'couper': {
      const przyp = {};
      KLASYFIKACJA.forEach(c => { if (odsloniete(ctx.stan, 'couper', c.id)) (przyp[c.typ] = przyp[c.typ] || []).push(c.id); });
      return h('div.stack', h('p.task-lead', 'W parach: probabilistyczne czy nie? Który typ według Coupera (1–8)?'), mapaCoupera({ przypisania: przyp }));
    }
    case 'zrodla': {
      const przyp = {};
      ZRODLA.forEach((x, k) => { if (odsloniete(ctx.stan, 'zrodla', x.id)) (przyp[x.dobra] = przyp[x.dobra] || []).push(String(k + 1)); });
      return h('div.stack', h('p.task-lead', 'Pokrycie, dobór, braki odpowiedzi czy pomiar? Gdzie w lejku gubimy populację?'), lejekTSE({ przypisania: przyp }));
    }
    case 'obciazenie': return h('div.stack',
      h('p.task-lead', `Pytanie we wszystkich: ${OBCIAZENIE.pytanie} Który sondaż jest najbardziej, a który najmniej obciążony?`),
      h('div.grid-3', OBCIAZENIE.sondaze.map(s => h('div.result-card.survey', h('p.eyebrow', `Sondaż ${s.id}`), h('p.survey-n', `N = ${calk(s.n)}`), h('p', s.opis)))));
    case 'flagi': {
      const span = cz => (cz.f && jawne ? h('mark.flag-on', cz.t) : cz.t);
      return h('div.stack',
        h('p.task-lead', 'Kliknijcie na stronie fragmenty, które są czerwonymi flagami. Szukajcie co najmniej pięciu.'),
        h('div.result-card.article', h('p.eyebrow', 'Fikcyjny przykład'), h('p.article-title', FLAGI.naglowek.map(span)), h('p', FLAGI.tresc.map(span))));
    }
    case 'excel': return h('div.stack',
      h('p.task-lead', 'Plik pobieracie ze strony (Zadanie 7). Żółte komórki uzupełniacie formułami, wyniki wpisujecie na stronie. Pracujecie w parach.'),
      h('div.grid-3', [['Arkusz 1 · 3 min', 'Paradoks dużych danych'], ['Arkusz 2 · 4 min', 'Dobór kwotowy'], ['Arkusz 3 · 8 min', 'Wagi i efekt schematu'], ['Bonus', 'Czyszczenie danych']]
        .map(([a, b]) => h('div.result-card', h('p.eyebrow', a), h('h3', b)))));
    case 'napraw': return jawne ? null : h('div.stack',
      h('p.task-lead', 'W parach popraw trzy pytania na stronie. Doktor pytań podpowiada na bieżąco.'),
      h('div.grid-3', NAPRAW.map(q => h('div.result-card', h('p.eyebrow', `Pytanie ${q.id}`), h('p.bad', `„${q.pytanie}”`), h('p.muted', q.odp)))));
    case 'dane': return h('p.task-lead', `Zostawić czy usunąć? ${DANE.kontekst}`);
    case 'kolejnosc': return h('p.task-lead', 'Ułóżcie na stronie pięć bloków ankiety do pracy dyplomowej we właściwej kolejności.');
    case 'narzedzia': return h('p.task-lead', 'Do każdej sytuacji dobierzcie darmowe narzędzie ze slajdu.');
    case 'ai': return h('p.task-lead', 'Pomaga czy szkodzi? Oceńcie pięć sposobów użycia AI w badaniu ankietowym.');
    default: return null;
  }
}
