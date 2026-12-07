// Quiz w stylu teleturnieju: kolorowe kafelki z kształtami, odliczanie w kółku,
// słupki odpowiedzi, ranking ze zmianą miejsc i podium. Wspólne dla uczestnika, ekranu i panelu.
// Animacje grają tylko raz, przy nowym pytaniu albo nowej fazie (klasa .anim), bo widok
// przebudowujemy wyłącznie przy zmianie fazy; liczniki aktualizujemy w miejscu.

import { h, calk, ikona } from './ui.js';
import { QUIZ, quizId } from './content.js';
import { ranking, rozklad } from './wyniki.js';
import { s } from './wykresy.js';

const ileOdp = o => Object.keys(o || {}).length;
const LITERY = 'ABCD';
const KSZTALTY = ['koło', 'trójkąt', 'kwadrat', 'romb'];

export function ksztalt(i) {
  const f = [
    () => s('circle', { cx: 12, cy: 12, r: 8.5 }),
    () => s('path', { d: 'M12 3.5l9.5 16.5h-19z' }),
    () => s('rect', { x: 4.5, y: 4.5, width: 15, height: 15, rx: 2 }),
    () => s('path', { d: 'M12 2.5l9.5 9.5-9.5 9.5-9.5-9.5z' }),
  ][i];
  return s('svg', { viewBox: '0 0 24 24', class: 'shape', 'aria-hidden': 'true' }, f());
}

// Kafelek odpowiedzi; tag 'button' dla uczestnika, 'div' dla ekranu.
export function kafelek(i, tekst, { tag = 'div', attrs = {}, stan = '' } = {}) {
  return h(`${tag}.tile.t${i}${stan ? '.' + stan : ''}`, { style: `--d:${i * 70}ms`, ...attrs },
    h('span.tile-shape', ksztalt(i)),
    h('span.sr-only', `${LITERY[i]} (${KSZTALTY[i]}): `),
    h('span.tile-text', tekst),
    stan === 'right' ? h('span.tile-mark', ikona('check')) : null);
}

// Odliczanie w kółku: el.ustaw(zostało, całość)
export function pierscien(duzy = false) {
  const R = 26, C = 2 * Math.PI * R;
  const pasek = s('circle', { cx: 32, cy: 32, r: R, class: 'ring-bar', 'stroke-dasharray': C.toFixed(1), 'stroke-dashoffset': '0' });
  const liczba = h('span.ring-num');
  const el = h(`div.ring${duzy ? '.big' : ''}`, { role: 'timer', 'aria-label': 'Pozostały czas' },
    s('svg', { viewBox: '0 0 64 64', 'aria-hidden': 'true' }, s('circle', { cx: 32, cy: 32, r: R, class: 'ring-bg' }), pasek), liczba);
  el.ustaw = (zostalo, calosc) => {
    const f = Math.max(0, Math.min(1, zostalo / calosc));
    pasek.setAttribute('stroke-dashoffset', (C * (1 - f)).toFixed(1));
    const sek = Math.ceil(zostalo);
    if (liczba.textContent !== String(sek)) liczba.textContent = String(sek);
    el.classList.toggle('low', zostalo <= 5);
  };
  return el;
}

// Pasek z wynikiem odpowiedzi u uczestnika: ok | bad | none
export function baner(typ, tytul, podtytul, prawy) {
  return h(`div.g-banner.${typ}`, { role: 'status' },
    h('span.g-banner-ico', ikona(typ === 'ok' ? 'check' : 'x')),
    h('div', h('p.g-banner-title', tytul), podtytul ? h('p.g-banner-sub', podtytul) : null),
    prawy ? h('p.g-banner-rank', prawy) : null);
}

// Ranking przed bieżącym pytaniem (do strzałek zmiany miejsca)
export function rankingPrzed(uczestnicy, odp, stan) {
  const q = stan?.quiz;
  if (!q) return [];
  return ranking(uczestnicy, odp, { ...stan, quiz: { ...q, faza: 'pytanie' } });
}
const zmiana = (uid, teraz, przed) => {
  const a = przed.findIndex(x => x.uid === uid), b = teraz.findIndex(x => x.uid === uid);
  if (a < 0 || b < 0 || a === b) return null;
  return a > b ? h('span.chg.up', { 'aria-label': `awans o ${a - b}` }, `▲ ${a - b}`) : h('span.chg.down', { 'aria-label': `spadek o ${b - a}` }, `▼ ${b - a}`);
};

export function listaRankingu(ctx, ile = 5, mojUid = null) {
  const teraz = ranking(ctx.uczestnicy, ctx.odp, ctx.stan);
  const przed = rankingPrzed(ctx.uczestnicy, ctx.odp, ctx.stan);
  return h('ol.g-rank', teraz.slice(0, ile).map((x, i) => h(`li${x.uid === mojUid ? '.me' : ''}`, { style: `--d:${i * 90}ms` },
    h('span.g-pos', String(i + 1)), h('span.g-nick', x.nick), zmiana(x.uid, teraz, przed), h('span.g-pts', `${calk(x.pkt)}`))));
}

export function podium(ctx) {
  const r = ranking(ctx.uczestnicy, ctx.odp, ctx.stan);
  const miejsca = [[1, r[1]], [0, r[0]], [2, r[2]]].filter(([, x]) => x);
  const konfetti = h('div.confetti', { 'aria-hidden': 'true' },
    Array.from({ length: 36 }, (_, i) => h(`span.c${i % 4}`, { style: `left:${(i * 37) % 100}%;--d:${(i % 12) * 120}ms;--x:${((i * 53) % 40) - 20}px` })));
  return h('div.podium-wrap', konfetti,
    h('div.podium', miejsca.map(([m, x]) => h(`div.pod.p${m + 1}`, { style: `--d:${[300, 0, 600][m]}ms` },
      h('span.pod-nick', x.nick), h('span.pod-pts', `${calk(x.pkt)} pkt`), h('div.pod-bar', h('span.pod-pos', String(m + 1)))))));
}

// Scena quizu na ekranie (projektor) i w podglądzie panelu.
// Zwraca element z polami: klucz (pytanie|faza), aktualizuj(ctx), tick(teraz).
export function scenaQuizu(ctx, { duzy = true, anim = true } = {}) {
  const st = ctx.stan || {}, q = st.quiz;
  const root = h(`div.game${anim ? '.anim' : ''}${duzy ? '.on-screen' : ''}`);
  root.klucz = `${q?.idx}|${q?.faza}`;
  root.aktualizuj = () => {};
  root.tick = () => {};
  if (!q || q.faza == null) {
    const online = h('p.g-sub');
    root.append(h('div.g-lobby', h('p.g-kicker', 'Zadanie 8'), h('h2.g-title', 'Quiz'),
      h('p.g-sub', `${QUIZ.length} pytań ze wszystkich części prezentacji`),
      h('div.tiles.mini', [0, 1, 2, 3].map(i => h(`span.tile.t${i}`, { style: `--d:${i * 70}ms` }, h('span.tile-shape', ksztalt(i))))),
      h('p.g-sub', 'Odpowiadacie na swoich urządzeniach. Dobra i szybka odpowiedź: od 500 do 1000 punktów.'), online));
    root.aktualizuj = c => { online.textContent = `Gotowych do gry: ${ileOdp(c.online)}`; };
  } else if (q.faza === 'pytanie') {
    const pyt = QUIZ[q.idx];
    const ring = pierscien(duzy);
    const licznik = h('p.g-count', { 'aria-live': 'off' });
    root.append(
      h('div.g-head', h('span.g-pill', `Pytanie ${q.idx + 1} z ${QUIZ.length}`), ring),
      h('h2.g-q', pyt.q),
      h('div.tiles', pyt.a.map((a, i) => kafelek(i, a))),
      licznik);
    root.aktualizuj = c => {
      const n = ileOdp(c.odp?.quiz?.[quizId(q.idx)]);
      licznik.replaceChildren(h('b', String(n)), ` z ${ileOdp(c.online)} odpowiedzi`);
    };
    root.tick = teraz => {
      const start = st.quizStarty?.[quizId(q.idx)];
      if (start) ring.ustaw(Math.max(0, pyt.czas - (teraz - start) / 1000), pyt.czas);
    };
  } else if (q.faza === 'wynik') {
    const pyt = QUIZ[q.idx];
    const c = rozklad(ctx.odp?.quiz?.[quizId(q.idx)] || {}, v => v?.a, 4);
    const n = c.reduce((a, b) => a + b, 0), max = Math.max(1, ...c);
    root.append(
      h('div.g-head', h('span.g-pill', `Pytanie ${q.idx + 1} z ${QUIZ.length}`), h('span.g-pill.ok', ikona('check'), ` ${Math.round((c[pyt.ok] / Math.max(1, n)) * 100)}% dobrze`)),
      h('h2.g-q.small', pyt.q),
      h('div.cols', { role: 'img', 'aria-label': `Rozkład odpowiedzi: ${pyt.a.map((a, i) => `${LITERY[i]} ${c[i]}`).join(', ')}. Poprawna: ${LITERY[pyt.ok]}.` },
        pyt.a.map((a, i) => h(`div.col.t${i}${i === pyt.ok ? '.ok' : '.no'}`, { style: `--h:${(c[i] / max).toFixed(3)};--d:${i * 90}ms` },
          h('span.col-n', String(c[i])), h('span.col-bar'), h('span.col-lab', ksztalt(i), i === pyt.ok ? ikona('check') : null)))),
      h('div.tiles', pyt.a.map((a, i) => kafelek(i, a, { stan: i === pyt.ok ? 'right' : 'dim' }))));
  } else {
    const koniec = q.faza === 'koniec';
    root.append(h('div.g-head', h('span.g-pill', koniec ? 'Koniec quizu' : `Ranking po pytaniu ${q.idx + 1}`)));
    if (koniec) root.append(podium(ctx), listaRankingu(ctx, duzy ? 8 : 5));
    else root.append(listaRankingu(ctx, 5));
  }
  root.aktualizuj(ctx);
  root.tick(Date.now());
  return root;
}
