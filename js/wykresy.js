// Wykresy i grafiki zadań. Te same komponenty pokazuje uczestnik, ekran (projektor) i panel.
// Wszystko rysujemy jako SVG albo HTML (bez bibliotek); każdy wykres ma opis dla czytnika ekranu.

import { h, clear, pl, proc, calk, ikona } from './ui.js';
import { LICZBY, COUPER, TSE, DANE } from './content.js';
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
const IKONY = { start: 'clip', liczby: 'percent', couper: 'grid', zrodla: 'funnel', dane: 'table', obciazenie: 'target', flagi: 'flag', excel: 'sheet', kolejnosc: 'list', napraw: 'wrench', narzedzia: 'toolbox', ai: 'chip', quiz: 'trophy', powrot: 'chart' };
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

/* ───────────── Zadanie 4: karta danych respondenta ───────────── */
export function kartaRespondenta(x) {
  const { mediana, prog, test, testOk } = DANE;
  const W = 300, MAX = 900, X = v => 4 + (Math.min(v, MAX) / MAX) * (W - 8);
  const szybki = x.czas < prog * mediana;
  const czas = s('svg', { viewBox: `0 0 ${W} 40`, class: 'viz resp-time', role: 'img', 'aria-label': `Czas wypełniania ${mmss(x.czas)}; mediana ${mmss(mediana)}, próg ${Math.round(prog * 100)}% mediany ${mmss(prog * mediana)}` },
    s('rect', { x: 4, y: 18, width: W - 8, height: 12, rx: 6, class: 'track' }),
    s('rect', { x: 4, y: 18, width: Math.max(6, X(x.czas) - 4), height: 12, rx: 6, class: `fill${szybki ? ' fast' : ''}` }),
    s('line', { x1: X(prog * mediana), x2: X(prog * mediana), y1: 13, y2: 35, class: 'thr' }),
    s('text', { x: X(prog * mediana), y: 10, 'text-anchor': 'middle', class: 'lab thr-lab' }, `próg ${mmss(prog * mediana)}`),
    s('line', { x1: X(mediana), x2: X(mediana), y1: 13, y2: 35, class: 'med' }),
    s('text', { x: X(mediana), y: 10, 'text-anchor': 'middle', class: 'lab' }, `mediana ${mmss(mediana)}`));
  const P = 300, px = i => 12 + i * ((P - 24) / 19), py = v => 50 - (v - 1) * 10;
  const takieSame = x.wzor.every(v => v === x.wzor[0]);
  const zdany = x.wzor[test] === testOk;
  const wzor = s('svg', { viewBox: `0 0 ${P} 60`, class: 'viz resp-wzor', role: 'img', 'aria-label': `20 odpowiedzi na skali 1–5: ${takieSame ? `wszystkie takie same (${x.wzor[0]})` : 'zróżnicowane'}; pytanie kontrolne ${zdany ? 'zaliczone' : 'niezaliczone'}` },
    [1, 3, 5].map(v => s('line', { x1: 8, x2: P - 8, y1: py(v), y2: py(v), class: 'grid' })),
    s('text', { x: 0, y: py(5) + 4, class: 'axis' }, '5'), s('text', { x: 0, y: py(1) + 4, class: 'axis' }, '1'),
    s('polyline', { points: x.wzor.map((v, i) => `${px(i)},${py(v)}`).join(' '), class: `line${takieSame ? ' flat' : ''}` }),
    x.wzor.map((v, i) => i === test ? null : s('circle', { cx: px(i), cy: py(v), r: 2.8, class: 'pt' })),
    s('rect', { x: px(test) - 5, y: py(x.wzor[test]) - 5, width: 10, height: 10, rx: 2, transform: `rotate(45 ${px(test)} ${py(x.wzor[test])})`, class: `test ${zdany ? 'ok' : 'bad'}` }));
  return h('div.resp',
    h('div.resp-row', h('span.resp-k', 'Czas'), czas, h(`span.resp-v${szybki ? '.bad' : ''}`, mmss(x.czas))),
    h('div.resp-row', h('span.resp-k', 'Odpowiedzi'), wzor, h('span.resp-v', takieSame ? 'same „3”' : 'różne')),
    h('div.resp-tags',
      h(`span.rtag${zdany ? '.ok' : '.bad'}`, ikona(zdany ? 'check' : 'x'), zdany ? ' test uwagi (◆) zaliczony' : ' test uwagi (◆) niezaliczony'),
      x.duplikat ? h('span.rtag.bad', ikona('x'), ` to samo urządzenie i odpowiedzi co ${x.duplikat}, 40 s później`) : null),
    x.otwarte ? h('blockquote.resp-quote', h('span.resp-k', 'Pytanie otwarte'), `„${x.otwarte}”`) : null);
}

/* ───────────── wspólne: pasek składu i skala wyniku ───────────── */
export function pasekSkladu(udzialy, { etykiety = SIM.WIEK } = {}) {
  return h('div.stackbar', { role: 'img', 'aria-label': udzialy.map((u, i) => `${etykiety[i]}: ${Math.round(u * 100)}%`).join(', ') },
    udzialy.map((u, i) => h(`span.seg.seg${i}`, { style: { width: `${u * 100}%` } }, u >= 0.09 ? `${Math.round(u * 100)}%` : '')));
}
export const legendaWieku = () => h('p.legend.age-legend', SIM.WIEK.map((w, i) => [h(`span.sw.seg${i}`), ` ${w} `]));

// punkty: [{ v, klasa: 'raw'|'final', etykieta }]; prawda w ułamku
export function skalaWyniku(punkty, { prawda = SIM.PRAWDA, od = 0.2, doo = 0.9, szer = 280, etykiety = true } = {}) {
  const L = 8, R = 8, X = v => L + ((Math.min(doo, Math.max(od, v)) - od) / (doo - od)) * (szer - L - R);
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

/* ───────────── Zadanie 5: kto odpowiada w sondażach A, B, C ───────────── */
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

/* ───────────── Eksperyment: krzywa tożsamości Menga ───────────── */
let rhoWybrane = null; // zapamiętane między przerysowaniami (dane z sali odświeżają widok)
export function krzywaMenga(g, { interaktywny = true } = {}) {
  if (!(g?.N > 0 && g.n > 0 && g.n < g.N && g.sigma > 0)) return null;
  const rhoSali = Math.abs(g.rho);
  const rhoMax = Math.max(0.6, Math.ceil(rhoSali * 10) / 10);
  const F0 = 0.1, YMAX = 60;
  const W = 600, H = 270, L = 50, R = 18, T = 18, B = 44;
  const X = f => L + ((f - F0) / (1 - F0)) * (W - L - R);
  const Y = pp => T + (1 - Math.min(pp, YMAX * 1.2) / YMAX) * (H - T - B);
  const roznica = (rho, f) => rho * Math.sqrt(Math.max(0, 1 - f) / f) * g.sigma * 100;
  const sciezka = rho => { const pts = []; for (let k = 0; k <= 90; k++) { const f = Math.min(1, F0 + k * 0.01); pts.push(`${X(f).toFixed(1)},${Y(roznica(rho, f)).toFixed(1)}`); } return `M${pts.join('L')}`; };
  const id = `clip${Math.random().toString(36).slice(2, 8)}`;
  const wyjscie = h('p.note');
  const rysuj = rho => {
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'viz meng-plot', role: 'img', 'aria-label': `Różnica między ochotnikami a całą salą w zależności od udziału ochotników, dla ρ = ${pl(rho, 2)}. Nasza sala: f = ${pl(g.f, 2)}, różnica ${pl(Math.abs(g.blad) * 100, 1)} pkt proc.` },
      s('defs', {}, s('clipPath', { id }, s('rect', { x: L, y: T, width: W - L - R, height: H - T - B }))),
      [0, 10, 20, 30, 40, 50, 60].map(v => [s('line', { x1: L, x2: W - R, y1: Y(v), y2: Y(v), class: 'grid' }), s('text', { x: L - 8, y: Y(v) + 4, 'text-anchor': 'end', class: 'axis' }, String(v))]),
      [0.1, 0.25, 0.5, 0.75, 1].map(f => s('text', { x: X(f), y: H - B + 18, 'text-anchor': 'middle', class: 'axis' }, `${Math.round(f * 100)}%`)),
      s('text', { x: (L + W - R) / 2, y: H - 6, 'text-anchor': 'middle', class: 'axis-title' }, 'jaka część sali wypełniła dobrowolną ankietę (f = n/N)'),
      s('text', { x: 14, y: (T + H - B) / 2, 'text-anchor': 'middle', transform: `rotate(-90 14 ${(T + H - B) / 2})`, class: 'axis-title' }, 'różnica, pkt proc.'),
      s('g', { 'clip-path': `url(#${id})` },
        interaktywny && Math.abs(rho - rhoSali) > 0.005 ? s('path', { d: sciezka(rhoSali), class: 'curve ghost' }) : null,
        s('path', { d: sciezka(rho), class: 'curve' })),
      s('circle', { cx: X(Math.max(F0, g.f)), cy: Y(Math.abs(g.blad) * 100), r: 7, class: 'room' }),
      s('text', { x: X(Math.max(F0, g.f)) + (g.f > 0.7 ? -12 : 12), y: Y(Math.abs(g.blad) * 100) - 10, 'text-anchor': g.f > 0.7 ? 'end' : 'start', class: 'room-lab' }, `nasza sala: ${pl(Math.abs(g.blad) * 100, 1)} pkt`));
    const p90 = roznica(rho, 0.9), p30 = roznica(rho, 0.3);
    wyjscie.textContent = rho < 0.005
      ? 'Przy ρ = 0 (dobór losowy albo chęć udziału niezwiązana z cechą) różnica znika, niezależnie od tego, ile osób odpowie.'
      : `Przy ρ = ${pl(rho, 2)}: gdyby ankietę wypełniło 30% sali, różnica wynosiłaby ok. ${pl(p30, 0)} pkt, a przy 90% wciąż ok. ${pl(p90, 0)} pkt. Więcej odpowiedzi zmniejsza błąd powoli; zniknie dopiero, gdy ρ = 0.`;
    return svg;
  };
  let rho = interaktywny && rhoWybrane != null ? Math.min(rhoWybrane, rhoMax) : rhoSali;
  const box = h('div.meng-chart');
  const wykres = h('div');
  wykres.append(rysuj(rho));
  if (!interaktywny) return h('section.result-card.meng-viz', h('h3', 'Jak różnica zależy od liczby ochotników'), wykres, wyjscie);
  const out = h('output', { for: 'meng-rho' }, pl(rho, 2));
  const suwak = h('input#meng-rho', { type: 'range', min: 0, max: rhoMax, step: 0.01, value: rho, 'aria-describedby': 'meng-rho-opis', oninput: e => {
    rho = Number(e.target.value); rhoWybrane = rho; out.textContent = pl(rho, 2);
    wykres.replaceChildren(rysuj(rho));
  } });
  const reset = h('button.btn.small.ghost', { type: 'button', onclick: () => { rho = rhoSali; rhoWybrane = null; suwak.value = rho; out.textContent = pl(rho, 2); wykres.replaceChildren(rysuj(rho)); } }, 'Wartość z naszej sali');
  box.append(
    h('div.meng-ctl', h('label', { for: 'meng-rho' }, 'Korelacja chęci udziału z cechą ρ: ', out), suwak, reset),
    h('p.hint#meng-rho-opis', `W naszej sali ρ = ${pl(g.rho, 2)}. Przesuń suwak: mniejsze ρ to mniejsza samoselekcja.`),
    wykres, wyjscie);
  return h('section.result-card.meng-viz', h('h3', 'Jak różnica zależy od liczby ochotników i od ρ'), box);
}

/* ───────────── Zadanie 7: formuły krok po kroku ───────────── */
const zIndeksami = t => {
  const out = []; const re = /_\{([^}]*)\}/g; let last = 0, m;
  while ((m = re.exec(t))) { if (m.index > last) out.push(t.slice(last, m.index)); out.push(h('sub', m[1])); last = re.lastIndex; }
  if (last < t.length) out.push(t.slice(last));
  return out;
};
const bezIndeksow = t => t.replace(/_\{([^}]*)\}/g, '_$1');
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
        jawne ? h('span.fx-val', 'W arkuszu: ', wybrany.wartosc) : h('span.fx-val.muted', 'Wartość z arkusza pokażemy po omówieniu.'));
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
