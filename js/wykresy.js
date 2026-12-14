// Wykresy i grafiki zadań. Te same komponenty pokazuje uczestnik, ekran (projektor) i panel.
// Wszystko rysujemy jako SVG albo HTML (bez bibliotek); każdy wykres ma opis dla czytnika ekranu.

import { h, clear, pl, proc, calk, ikona } from './ui.js';
import { LICZBY, COUPER, TSE } from './content.js';
import * as SIM from './sim.js';

const NS = 'http://www.w3.org/2000/svg';
// s('svg', {atrybuty}, ...dzieci) – jak h(), ale dla SVG; tekst trafia przez textContent.
export function s(tag, attrs = {}, ...kids) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null && v !== false) el.setAttribute(k, v);
  for (const k of kids.flat(Infinity)) {
    if (k == null || k === false) continue;
    el.append(k instanceof Node ? k : document.createTextNode(String(k)));
  }
  return el;
}
const mmss = sek => `${Math.floor(sek / 60)}:${String(Math.round(sek % 60)).padStart(2, '0')}`;
const liczba = t => parseFloat(String(t).replace(',', '.'));

/* ───────────── ikony etapów ───────────── */
const IKONY = { start: 'clip', liczby: 'percent', couper: 'grid', zrodla: 'funnel', dane: 'table', obciazenie: 'target', flagi: 'flag', excel: 'sheet', projekt: 'wrench', ai: 'chip', quiz: 'trophy', powrot: 'chart' };
export const ikonaEtapu = (id, klasa = '') => h(`span.stage-ico${klasa ? '.' + klasa : ''}`, { 'aria-hidden': 'true' }, ikona(IKONY[id] || 'spark'));

/* ───────────── Zadanie 1: oś 0–100% z prawdziwą wartością ───────────── */
// glosy: liczby głosów na 4 przedziały (albo null w trybie samodzielnym), moja: indeks wybranego przedziału
export function skalaLiczby(q, { glosy = null, moja = null } = {}) {
  const W = 600, L = 18, R = 18, X = v => L + (v / 100) * (W - L - R);
  const prawda = liczba(q.wynik);
  const n = glosy ? glosy.reduce((a, b) => a + b, 0) : 0;
  const opisGlosow = glosy && n ? `; głosy sali: ${LICZBY.przedzialy.map((p, i) => `${p} ${Math.round((glosy[i] / n) * 100)}%`).join(', ')}` : '';
  const svg = s('svg', { viewBox: `0 0 ${W} 92`, class: 'viz skala', role: 'img', 'aria-label': `Prawdziwa wartość ${q.wynik} na osi od 0 do 100%${opisGlosow}` });
  [0, 25, 50, 75].forEach((a, i) => {
    const udzial = glosy && n ? glosy[i] / n : 0;
    svg.append(s('rect', { x: X(a) + 1, y: 34, width: X(a + 25) - X(a) - 2, height: 30, rx: 6, class: `band${i === q.dobra ? ' ok' : ''}`, style: `fill-opacity:${glosy ? (0.1 + 0.75 * udzial).toFixed(2) : 0.12}` }));
    svg.append(s('text', { x: (X(a) + X(a + 25)) / 2, y: 54, 'text-anchor': 'middle', class: `band-lab${glosy && udzial > 0.45 ? ' inv' : ''}` }, glosy && n ? `${Math.round(udzial * 100)}% sali` : LICZBY.przedzialy[i]));
    if (moja === i) svg.append(s('rect', { x: X(a) + 1, y: 34, width: X(a + 25) - X(a) - 2, height: 30, rx: 6, class: 'mine' }));
  });
  [0, 25, 50, 75, 100].forEach(v => svg.append(s('text', { x: X(v), y: 84, 'text-anchor': v === 0 ? 'start' : v === 100 ? 'end' : 'middle', class: 'axis' }, `${v}%`)));
  const xp = X(prawda);
  svg.append(s('line', { x1: xp, x2: xp, y1: 22, y2: 68, class: 'pin' }), s('circle', { cx: xp, cy: 22, r: 6, class: 'pin-dot' }),
    s('text', { x: Math.min(W - 70, Math.max(70, xp)), y: 13, 'text-anchor': 'middle', class: 'pin-lab' }, `prawda: ${q.wynik}`));
  return h('div.skala-box', svg,
    h('p.legend', h('span.sw.pin'), ' prawdziwa wartość ', glosy ? [h('span.sw.band'), ' im ciemniej, tym więcej głosów sali '] : null, moja != null ? [h('span.sw.mine'), ' Twój wybór'] : null));
}

/* ───────────── Zadanie 2: mapa typologii Coupera ───────────── */
// przypisania: { typ: ['A', 'C'] } – które badania leżą na danym typie (po odsłonięciu)
export function mapaCoupera({ przypisania = {}, podpis = true } = {}) {
  const kafel = t => h(`div.cm-tile${t.prob ? '.prob' : ''}${przypisania[t.t]?.length ? '.has' : ''}`,
    h('span.cm-num', String(t.t)), h('b', t.nazwa), h('small', t.przyklad),
    przypisania[t.t]?.length ? h('div.cm-chips', przypisania[t.t].map(id => h('span.tag', id))) : null);
  return h('figure.couper-map', { 'aria-label': 'Typologia Coupera: typy 1–3 nieprobabilistyczne, typy 4–8 probabilistyczne' },
    h('div.cm-groups',
      h('div.cm-group.nonprob', h('p.cm-head', h('b', 'Nieprobabilistyczne'), h('small', 'udział zależy od chęci')), h('div.cm-tiles', COUPER.filter(t => !t.prob).map(kafel))),
      h('div.cm-group.prob', h('p.cm-head', h('b', 'Probabilistyczne'), h('small', 'znane prawdopodobieństwo wyboru')), h('div.cm-tiles', COUPER.filter(t => t.prob).map(kafel)))),
    podpis ? h('figcaption.cm-axis', h('span', 'samoselekcja'), h('span.cm-arrow', { 'aria-hidden': 'true' }), h('span', 'coraz większa kontrola nad doborem')) : null);
}

/* ───────────── Zadanie 3: lejek błędu całkowitego ───────────── */
// przypisania: { indeksStraty: ['1', '4'] } – numery sytuacji przypisane do miejsca straty (po odsłonięciu)
export function lejekTSE({ przypisania = {} } = {}) {
  const WYS = [100, 86, 70, 56, 46];
  const kids = [];
  TSE.etapy.forEach((e, i) => {
    kids.push(h('div.tf-stage', { style: `--h:${WYS[i]}%` }, h('div.tf-box', h('b', e.t), h('small', e.d))));
    const st = TSE.straty[i];
    if (st) kids.push(h(`div.tf-gap${przypisania[i]?.length ? '.has' : ''}`,
      h('span.tf-arrow', { 'aria-hidden': 'true' }),
      h('b', st.t), h('small', st.d),
      przypisania[i]?.length ? h('div.cm-chips', przypisania[i].map(id => h('span.tag', id))) : null));
  });
  return h('figure.tse-funnel', { 'aria-label': `Lejek: ${TSE.etapy.map(e => e.t).join(' → ')}. Między etapami: ${TSE.straty.map(x => x.t).join(', ')}.` },
    h('div.tf-row', kids));
}

/* ───────────── wspólne: pasek składu i skala wyniku ───────────── */
export function pasekSkladu(udzialy, { etykiety = SIM.WIEK } = {}) {
  return h('div.stackbar', { role: 'img', 'aria-label': udzialy.map((u, i) => `${etykiety[i]}: ${Math.round(u * 100)}%`).join(', ') },
    udzialy.map((u, i) => h(`span.seg.seg${i}`, { style: { width: `${u * 100}%` } }, u >= 0.09 ? `${Math.round(u * 100)}%` : '')));
}
export const legendaWieku = () => h('p.legend.age-legend', SIM.WIEK.map((w, i) => [h(`span.sw.seg${i}`), ` ${w} `]));

// punkty: [{ v, klasa: 'raw'|'final', etykieta }]; prawda w ułamku
export function skalaWyniku(punkty, { prawda = SIM.PRAWDA, od = 0.2, doo = 0.9, szer = 280, etykiety = true } = {}) {
  const L = 16, R = 16, X = v => L + ((Math.min(doo, Math.max(od, v)) - od) / (doo - od)) * (szer - L - R);
  const opis = punkty.map(p => `${p.etykieta} ${proc(p.v)}`).join(', ');
  const svg = s('svg', { viewBox: `0 0 ${szer} 44`, class: 'viz skala-wyniku', role: 'img', 'aria-label': `${opis}${opis ? '; ' : ''}prawda ${proc(prawda)}` },
    s('line', { x1: L, x2: szer - R, y1: 24, y2: 24, class: 'axisline' }),
    [0.2, 0.4, 0.6, 0.8].filter(v => v >= od && v <= doo).map(v => s('text', { x: X(v), y: 42, 'text-anchor': 'middle', class: 'axis' }, `${Math.round(v * 100)}%`)),
    s('line', { x1: X(prawda), x2: X(prawda), y1: 10, y2: 32, class: 'truth' }),
    punkty.length && punkty.some(p => Math.abs(p.v - prawda) > 0.004) ? s('line', { x1: X(prawda), x2: X(punkty[punkty.length - 1].v), y1: 24, y2: 24, class: 'gap' }) : null,
    punkty.map(p => s('circle', { cx: X(p.v), cy: 24, r: p.klasa === 'final' ? 6.5 : 5, class: `pt ${p.klasa}` })),
    etykiety && punkty.length ? etykietaWyniku(punkty[punkty.length - 1].v) : null);
  return svg;
  function etykietaWyniku(v) {
    // podpis obok kropki, po stronie przeciwnej do linii prawdy, żeby się nie nakładały
    const lewa = v < prawda - 0.002 || X(v) > szer - 52;
    return s('text', { x: X(v) + (lewa ? -9 : 9), y: 15, 'text-anchor': lewa ? 'end' : 'start', class: 'val' }, proc(v));
  }
}

/* ───────────── Zadanie 4: kto odpowiada w sondażach A, B, C ───────────── */
let oczekiwaneCache = null;
export function skladSondazy({ wynik = true } = {}) {
  oczekiwaneCache = oczekiwaneCache || Object.fromEntries(['A', 'B', 'C'].map(id => [id, SIM.oczekiwane(id)]));
  const O = oczekiwaneCache;
  const wiersz = (etykieta, podpis, sklad, punkty) => h('div.sk-row',
    h('div.sk-lab', h('b', etykieta), h('small', podpis)),
    pasekSkladu(sklad),
    wynik ? skalaWyniku(punkty) : null);
  return h(`div.sklad${wynik ? '' : '.bez-wyniku'}`,
    h('div.sk-head', h('span'), h('span', 'Struktura wieku odpowiadających'), wynik ? h('span', 'Wynik: korzysta z AI') : null),
    wiersz('Populacja', `${calk(SIM.N)} osób`, SIM.SKLAD_POPULACJI, []),
    ['A', 'B', 'C'].map(id => wiersz(`Sondaż ${id}`, `ok. ${calk(O[id].n)} odpowiedzi${O[id].wazenie ? ' · z wagami' : ' · bez wag'}`, O[id].sklad,
      O[id].wazenie ? [{ v: O[id].surowo, klasa: 'raw', etykieta: 'bez wag' }, { v: O[id].wynik, klasa: 'final', etykieta: 'z wagami' }] : [{ v: O[id].wynik, klasa: 'final', etykieta: 'wynik' }])),
    h('div.sk-foot', legendaWieku(), wynik ? h('p.legend', h('span.sw.raw'), ' bez wag ', h('span.sw.final'), ' wynik końcowy ', h('span.sw.truth'), ` prawda ${proc(SIM.PRAWDA)}`) : null),
    wynik
      ? h('p.note', `B ma taką samą strukturę wieku jak populacja (kwoty), a mimo to przestrzeliwuje o ${pl((O.B.wynik - SIM.PRAWDA) * 100, 0)} pkt: wewnątrz grup wieku zgłaszają się chętniejsi. A ma 4500 odpowiedzi i ${pl((O.A.wynik - SIM.PRAWDA) * 100, 0)} pkt błędu. C ma tylko ok. ${calk(O.C.n)} odpowiedzi, a po ważeniu jest najbliżej prawdy.`)
      : h('p.sk-lock', ikona('lock'), ' Wynik każdego sondażu na tle prawdy pokażemy po odsłonięciu odpowiedzi.'));
}
/* ───────────── Zadanie 4b: formuły krok po kroku ───────────── */
// Wzór jako tekst: _{x} indeks dolny, ^{x} górny, _{i}^{2} oba nad sobą,
// √(…) i √99 z kreską nad całym wyrażeniem pod pierwiastkiem (bez podwójnych nawiasów).
// Znak pierwiastka rysowany tak, żeby łączył się z kreską nad wyrażeniem (sam znak √ z fontu jej nie dosięga).
const pierwiastek = (...tresc) => {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 10 20'); svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true'); svg.classList.add('rad-z');
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', 'M0.6 12.2 L2.6 10.8 L5.9 19.2 L10 0.6'); p.setAttribute('vector-effect', 'non-scaling-stroke');
  svg.append(p);
  return h('span.sqrt', h('span.sr-only', '√'), svg, h('span.rad', ...tresc));
};
export function wzor(t) {
  const out = [];
  let buf = '', i = 0;
  const dodaj = n => { if (buf) { out.push(buf); buf = ''; } out.push(n); };
  const klamra = j => { const k = t.indexOf('}', j); return k < 0 ? null : [t.slice(j + 2, k), k + 1]; };
  while (i < t.length) {
    const c = t[i];
    if (c === '√') {
      let j = i + 1;
      while (t[j] === ' ') j++;
      if (t[j] === '(') {
        let d = 0, k = j;
        for (; k < t.length; k++) { if (t[k] === '(') d++; else if (t[k] === ')' && --d === 0) break; }
        if (k < t.length) { dodaj(pierwiastek(...wzor(t.slice(j + 1, k)))); i = k + 1; continue; }
      } else {
        const m = /^[\p{L}\p{N}₀-₉]+(?:[,.]\p{N}+)*/u.exec(t.slice(j));
        if (m) { dodaj(pierwiastek(m[0])); i = j + m[0].length; continue; }
      }
    }
    if ((c === '_' || c === '^') && t[i + 1] === '{') {
      const a = klamra(i);
      if (a) {
        const b = c === '_' && t[a[1]] === '^' && t[a[1] + 1] === '{' ? klamra(a[1]) : null;
        if (b) { dodaj(h('span.subsup', h('sup', b[0]), h('sub', a[0]))); i = b[1]; continue; }
        dodaj(h(c === '_' ? 'sub' : 'sup', a[0])); i = a[1]; continue;
      }
    }
    buf += t[i++];
  }
  if (buf) out.push(buf);
  return out;
}
const zIndeksami = wzor;
const bezIndeksow = t => t.replace(/\^\{2\}/g, '²').replace(/_\{([^}]*)\}/g, '_$1').replace(/\^\{([^}]*)\}/g, '^$1');
// Zwraca { el, ustaw(jawne) }: przed omówieniem tylko znaczenie, po omówieniu też wartości i formuły Excela.
export function formulyKrokPoKroku(formuly) {
  let jawne = false;
  const wiersze = formuly.map(f => {
    const info = h('div.fx-info', { 'aria-live': 'polite' });
    const excel = h('p.fx-excel', { hidden: true });
    const przyciski = [];
    let wybrany = null;
    const pokaz = () => {
      if (!wybrany) return clear(info);
      clear(info, h('b', zIndeksami(wybrany.t)), ': ', wybrany.opis,
        jawne ? h('span.fx-val', 'W arkuszu: ', wzor(wybrany.wartosc)) : h('span.fx-val.muted', 'Wartość z arkusza pokażemy po omówieniu.'));
    };
    const eq = h('div.fx-eq', { role: 'group', 'aria-label': `Wzór: ${f.czesci.map(c => bezIndeksow(c.op || c.t)).join(' ')}` },
      f.czesci.map(c => {
        if (c.op) return h('span.fx-op', { 'aria-hidden': 'true' }, c.op);
        const b = h(`button.fx-t${c.wynik ? '.wynik' : ''}`, { type: 'button', 'aria-pressed': 'false', onclick: () => {
          wybrany = c; przyciski.forEach(x => x.setAttribute('aria-pressed', String(x === b))); pokaz();
        } }, zIndeksami(c.t));
        przyciski.push(b);
        return b;
      }));
    pokaz();
    return { f, excel, pokaz, el: h('div.fx', h('p.eyebrow.fx-name', f.arkusz), eq, info, excel) };
  });
  const ustaw = j => {
    jawne = j;
    for (const w of wiersze) {
      w.excel.hidden = !j;
      clear(w.excel, j ? ['W Excelu: ', h('code', w.f.excel), w.f.uwaga ? ` ${w.f.uwaga}` : ''] : null);
      w.pokaz();
    }
  };
  return {
    el: h('section.card.formuly', h('h3', 'Formuły krok po kroku'),
      h('p.muted', 'Kliknij dowolną część wzoru, żeby zobaczyć, co oznacza i skąd ją wziąć w arkuszu. Wartości i gotowe formuły Excela pojawią się po omówieniu.'),
      h('div.fx-list', wiersze.map(w => w.el))),
    ustaw,
  };
}
