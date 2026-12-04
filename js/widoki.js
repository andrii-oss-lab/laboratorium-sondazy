// Widoki wyników etapów: te same komponenty pokazuje ekran (projektor),
// panel prowadzącego (podgląd) i uczestnik po odsłonięciu odpowiedzi.

import { h, slupki, pl, proc, calk, ikona, qrSvg, linkUczestnika } from './ui.js';
import { START, Z1, Z2, Z3, Z4, Z5, Z6, Z7, Z8, QUIZ, COUPER, BLEDY, quizId } from './content.js';
import { odsloniete, ranking, rozklad, sprawdzZ6, punktyQuiz, eksperyment } from './wyniki.js';
import { PRAWDA } from './sim.js';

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
  const para = (tytul, c) => h('section.result-card',
    h('h3', tytul),
    slupki([
      { label: `Ochotnicy z dobrowolnej ankiety (n = ${c.n})`, value: Number.isFinite(c.pn) ? Math.round(c.pn * 100) : 0, hi: true },
      { label: `Cała sala (N = ${c.N})`, value: Number.isFinite(c.p) ? Math.round(c.p * 100) : 0 },
    ], { max: 100, format: v => `${v}% „tak”` }),
    h('p.answer', `Różnica: ${pkt(c.blad)}`));
  let uwaga = null;
  if (!g.N) uwaga = 'Nikt jeszcze nie odpowiedział na pytanie do wszystkich (krok 2).';
  else if (!g.n) uwaga = 'Nikt nie wypełnił dobrowolnej ankiety, więc nie ma z kim porównać.';
  else if (g.n === g.N) uwaga = 'Dobrowolną ankietę wypełnili wszyscy (f = 1): tym razem samoselekcji nie było.';
  else if (!(g.sigma > 0)) uwaga = 'Wszyscy odpowiedzieli tak samo (σ = 0), więc różnicy być nie może.';
  const st = (k2, v) => h('div', h('dt', k2), h('dd', v));
  return h('div.stack.experiment',
    h('p.eyebrow', `„${START.pytanie}”`),
    h(`div.grid-2`, para('Badana cecha: wypełnianie ankiet', g), para('Pytanie kontrolne: urodzeni w styczniu–czerwcu', k)),
    uwaga ? h('p.notice.warn', uwaga) : h('section.result-card.meng',
      h('h3', 'Tożsamość Menga na danych z sali'),
      h('dl.stats', st('udział ochotników f = n/N', pl(g.f, 2)), st('ρ (udział × cecha)', pl(g.rho, 2)), st('σ cechy', pl(g.sigma, 2)), st('ρ · √((N − n)/n) · σ', pkt(g.meng))),
      h('p', `Wzór daje dokładnie różnicę z wykresu (${pkt(g.blad)}). Dla pytania kontrolnego ρ = ${pl(k.rho, 2)}, więc różnica wynosi ${pkt(k.blad)}`)),
    h('p.note', START.wyjasnienie),
    h('p.note', START.malaGrupa));
}

const WIDOKI = {
  start(ctx) {
    if (odsloniete(ctx.stan, 'start')) return porownanie(ctx);
    const e = eksperyment(ctx.odp), m = ileOdp(ctx.online);
    return h('div.center-block',
      h('p.big-number', `${Object.keys(ctx.odp?.start || {}).length}`), h('p', `osób zdecydowało o krótkiej ankiecie (z ${m} online)`),
      ctx.stan?.krok2 ? h('p', `Pytanie do wszystkich: ${e.N} odpowiedzi`) : null,
      h('p.muted', 'Wyniki pokażemy na końcu zajęć.'));
  },

  z1(ctx, { duzy }) {
    const odp = ctx.odp?.z1 || {};
    return h(`div.grid-${duzy ? 3 : 1}`, Z1.pytania.map(q => {
      const c = rozklad(odp, v => v?.[q.id], 4), n = c.reduce((a, b) => a + b, 0);
      const jawne = odsloniete(ctx.stan, 'z1', q.id);
      return h('section.result-card',
        h('h3', h('span.tag', q.id), ' ', q.tekst),
        slupki(Z1.przedzialy.map((p, i) => ({ label: p, value: c[i], hi: jawne && i === q.dobra })), { format: v => fmtProc(v, n) }),
        jawne ? h('p.answer', ikona('check'), ` ${q.wynik} `, h('small', q.zrodlo)) : h('p.muted', `${n} odpowiedzi`));
    }));
  },

  z2(ctx, { duzy }) {
    const odp = Object.values(ctx.odp?.z2 || {});
    return h(`div.grid-${duzy ? 3 : 2}`, Z2.map(c => {
      const ans = odp.map(a => a?.[c.id]).filter(Boolean);
      const n = ans.length;
      const prob = ans.filter(a => a.p === true).length;
      const typy = Array(9).fill(0); ans.forEach(a => { if (a.t) typy[Number(a.t)]++; });
      const naj = typy.indexOf(Math.max(...typy));
      const jawne = odsloniete(ctx.stan, 'z2', c.id);
      const dobrze = ans.filter(a => a.p === c.prob && Number(a.t) === c.typ).length;
      return h('section.result-card',
        h('h3', h('span.tag', c.id), ' ', c.opis),
        h('p', `Probabilistyczne: ${fmtProc(prob, n)} · najczęściej typ ${n ? naj : '–'}`),
        jawne ? h('p.answer', ikona('check'), ` ${c.klucz} `, h('small', `· w pełni dobrze: ${fmtProc(dobrze, n)}`)) : h('p.muted', `${n} odpowiedzi`));
    }));
  },

  z3(ctx, { duzy }) {
    const odp = ctx.odp?.z3 || {};
    return h(`div.grid-${duzy ? 3 : 1}`, Z3.map((s, k) => {
      const c = rozklad(odp, v => v?.[s.id], 4), n = c.reduce((a, b) => a + b, 0);
      const jawne = odsloniete(ctx.stan, 'z3', s.id);
      return h('section.result-card',
        h('h3', h('span.tag', String(k + 1)), ' ', s.opis),
        slupki(BLEDY.map((b, i) => ({ label: b, value: c[i], hi: jawne && i === s.dobra })), { format: v => fmtProc(v, n) }),
        jawne ? h('p.answer', ikona('check'), ` ${s.klucz}`) : null);
    }));
  },

  z4(ctx, { duzy }) {
    const odp = Object.values(ctx.odp?.z4 || {});
    const n = odp.filter(a => a?.naj).length;
    const c = ['A', 'B', 'C'].map(id => odp.filter(a => a?.naj === id).length);
    const jawne = odsloniete(ctx.stan, 'z4');
    const sims = Object.values(ctx.odp?.z4sim || {});
    return h(`div.${duzy ? 'grid-z4' : 'stack'}`,
      h('section.result-card',
        h('h3', 'Najbardziej obciążony według sali'),
        slupki(['A', 'B', 'C'].map((id, i) => ({ label: duzy ? `Sondaż ${id}` : `Sondaż ${id} (N = ${calk(Z4.sondaze[i].n)})`, value: c[i], hi: jawne && id === 'A' })), { format: v => fmtProc(v, n) }),
        jawne ? h('p.answer', ikona('check'), ' ', Z4.klucz) : h('p.muted', `${n} głosów`)),
      h('section.result-card',
        h('h3', `Wasze symulacje (${sims.length})`),
        sims.length ? wykresSymulacji(sims, duzy) : h('p.muted', 'Po odsłonięciu odpowiedzi każdy przeprowadza trzy sondaże w symulatorze. Kropki pojawią się tutaj.')));
  },

  z5(ctx) {
    const odp = Object.values(ctx.odp?.z5 || {});
    const n = odp.length;
    if (!odsloniete(ctx.stan, 'z5')) {
      const sr = n ? odp.reduce((s, a) => s + Object.keys(Z5.flagi).filter(f => a?.f?.[f]).length, 0) / n : 0;
      return h('div.center-block', h('p.big-number', pl(sr, 1)), h('p', `średnio znalezionych flag · ${n} osób szuka`));
    }
    const flagi = Object.entries(Z5.flagi).map(([id, f]) => ({ label: `${f.nr === 'bonus' ? 'Bonus' : f.nr + '.'} ${f.nazwa}`, value: odp.filter(a => a?.f?.[id]).length, hi: true }));
    const braki = Z5.braki.filter(b => b.brak).map(b => ({ label: `Brak: ${b.t}`, value: odp.filter(a => a?.b?.[b.id]).length }));
    return h('div.grid-2',
      h('section.result-card', h('h3', 'Kto znalazł którą flagę'), slupki(flagi, { max: Math.max(1, n), format: v => fmtProc(v, n) })),
      h('section.result-card', h('h3', 'Flaga 5: czego brakuje w notce'), slupki(braki, { max: Math.max(1, n), format: v => fmtProc(v, n) }), h('p.note', Z5.podsumowanie)));
  },

  z6(ctx) {
    const odp = ctx.odp?.z6 || {};
    const u = ctx.uczestnicy || {};
    const n = Object.keys(odp).length;
    const jawne = odsloniete(ctx.stan, 'z6');
    const wiersze = Z6.arkusze.map(a => ({ label: `${a.nazwa}: ${a.temat}`, value: Object.values(odp).filter(x => sprawdzZ6(a.id, x?.[a.id])).length }));
    const gotowi = Object.entries(odp)
      .map(([uid, x]) => ({ nick: u[uid]?.nick || '?', ok: Z6.arkusze.filter(a => sprawdzZ6(a.id, x?.[a.id])).length }))
      .sort((a, b) => b.ok - a.ok).slice(0, 8);
    return h('div.grid-2',
      h('section.result-card', h('h3', `Poprawne wyniki (zgłosiło ${n})`), slupki(wiersze, { max: Math.max(1, n), format: v => `${v}` })),
      h('section.result-card',
        h('h3', jawne ? 'Co pokazał Excel' : 'Najszybsze pary'),
        jawne
          ? h('ul.plain', Z6.arkusze.map(a => h('li', h('b', `${a.temat}: `), a.wyjasnienie)), h('li.strong', Z6.wniosek))
          : h('ol.leader', gotowi.map(g => h('li', h('span', g.nick), h('span', `${g.ok}/${Z6.arkusze.length}`))))));
  },

  z7(ctx) {
    const odp = ctx.odp?.z7 || {};
    const uid = ctx.stan?.pokaz?.z7;
    const wyb = uid && odp[uid];
    const jawne = odsloniete(ctx.stan, 'z7');
    return h('div.stack',
      wyb ? h('section.result-card.spot',
        h('h3', `Poprawki: ${ctx.uczestnicy?.[uid]?.nick || 'para'}`),
        h('div.grid-3', Z7.map(q => h('div.mini',
          h('p.bad', q.pytanie), h('p.good', wyb[q.id]?.q || '–'), wyb[q.id]?.a ? h('p.muted', wyb[q.id].a) : null))))
        : h('p.muted', `Wysłane poprawki: ${ileOdp(odp)}. Prowadzący może pokazać wybraną parę na ekranie.`),
      jawne ? h('div.grid-3', Z7.map(q => h('section.result-card', h('h3', h('span.tag', q.id), ' ', q.diagnoza), h('p.bad', q.pytanie), h('p.good', q.lepiej)))) : null);
  },

  z8(ctx, { duzy }) {
    const odp = ctx.odp?.z8 || {};
    const wyb = ctx.stan?.pokaz?.z8;
    const karty = Object.entries(odp).sort(([a], [b]) => (a === wyb ? -1 : b === wyb ? 1 : 0));
    if (!karty.length) return h('p.muted', 'Grupy jeszcze projektują. Karty pojawią się po wysłaniu.');
    return h(`div.grid-${duzy ? 3 : 2}`, karty.map(([uid, g]) => kartaBadania(g, uid === wyb)));
  },

  z9(ctx, { duzy }) {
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

export function kartaBadania(g, wyrozniona = false) {
  const pole = (etykieta, v) => (v ? h('div.kv', h('dt', etykieta), h('dd', v)) : null);
  return h(`article.result-card.study${wyrozniona ? '.spot' : ''}`,
    h('p.eyebrow', g.temat || 'Mini-badanie'),
    h('h3', g.grupa || 'Grupa'),
    h('dl', pole('Cel', g.cel), pole('Hipoteza', g.hipoteza), pole('Zmienne', g.zmienne),
      g.pytania ? h('div.kv', h('dt', 'Pytania'), h('dd', h('ol', ['p1', 'p2', 'p3'].map(k => (g.pytania[k] ? h('li', g.pytania[k]) : null))))) : null,
      pole('Dobór próby', [g.kogo, g.skad, g.ile && `n ≈ ${g.ile}`].filter(Boolean).join(' · ')),
      pole('Reprezentatywne dla', g.populacja), pole('Narzędzie', [g.narzedzie, g.dlaczego].filter(Boolean).join(' – '))));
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
    case 'z1': return h('p.task-lead', 'Przy każdym pytaniu zaznaczcie na stronie jeden przedział.');
    case 'z2': return h('p.task-lead', 'W parach: probabilistyczne czy nie? Który typ według Coupera (1–8)?');
    case 'z3': return h('p.task-lead', 'Pokrycie, dobór, braki odpowiedzi czy pomiar?');
    case 'z4': return h('div.stack',
      h('p.task-lead', `Pytanie we wszystkich: ${Z4.pytanie} Który sondaż jest najbardziej, a który najmniej obciążony?`),
      h('div.grid-3', Z4.sondaze.map(s => h('div.result-card.survey', h('p.eyebrow', `Sondaż ${s.id}`), h('p.survey-n', `N = ${calk(s.n)}`), h('p', s.opis)))));
    case 'z5': {
      const span = cz => (cz.f && jawne ? h('mark.flag-on', cz.t) : cz.t);
      return h('div.stack',
        h('p.task-lead', 'Kliknijcie na stronie fragmenty, które są czerwonymi flagami. Szukajcie co najmniej pięciu.'),
        h('div.result-card.article', h('p.eyebrow', 'Fikcyjny przykład'), h('p.article-title', Z5.naglowek.map(span)), h('p', Z5.tresc.map(span))));
    }
    case 'z6': return h('div.stack',
      h('p.task-lead', 'Plik pobieracie ze strony (Zadanie 6). Żółte komórki uzupełniacie formułami, wyniki wpisujecie na stronie. Pracujecie w parach.'),
      h('div.grid-3', [['Arkusz 1 · 3 min', 'Paradoks dużych danych'], ['Arkusz 2 · 4 min', 'Dobór kwotowy'], ['Arkusz 3 · 8 min', 'Wagi i efekt schematu'], ['Bonus', 'Czyszczenie danych']]
        .map(([a, b]) => h('div.result-card', h('p.eyebrow', a), h('h3', b)))));
    case 'z7': return jawne ? null : h('div.stack',
      h('p.task-lead', 'W parach popraw trzy pytania na stronie. Doktor pytań podpowiada na bieżąco.'),
      h('div.grid-3', Z7.map(q => h('div.result-card', h('p.eyebrow', `Pytanie ${q.id}`), h('p.bad', `„${q.pytanie}”`), h('p.muted', q.odp)))));
    case 'z8': return h('div.stack',
      h('p.task-lead', `Grupy 3–4 osobowe, 4 minuty. Temat: ${Z8.tematy.join(' · ')}.`),
      h('ol.steps-inline', Z8.kroki.map(k => h('li', k))));
    default: return null;
  }
}
