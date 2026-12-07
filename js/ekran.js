// Ekran na projektor: pokazuje bieżący etap (treść zadania i wyniki sali), ranking i ciekawostki.

import { polacz, POKOJ_RE } from './store.js';
import { DOMYSLNY_POKOJ } from './config.js';
import { etap, etapLabel, QUIZ, quizId } from './content.js';
import { h, $, clear, debounce, linkUczestnika, ikona } from './ui.js';
import { wynikiEtapu, widokDolacz, tablicaWynikow, opisZadania } from './widoki.js';
import { ikonaEtapu } from './wykresy.js';
import { scenaQuizu } from './quiz-ui.js';

const E = { db: null, stan: {}, odp: {}, uczestnicy: {}, online: {} };
const main = $('#main');
const pokoj = (new URLSearchParams(location.search).get('pokoj') || DOMYSLNY_POKOJ).toUpperCase();

start();

async function start() {
  if (!POKOJ_RE.test(pokoj)) { clear(main, h('p.card', 'Nieprawidłowy kod pokoju w adresie.')); return; }
  try { E.db = await polacz(pokoj); } catch (e) { console.error(e); clear(main, h('p.card', 'Nie udało się połączyć z bazą.')); return; }
  $('#s-link').textContent = linkUczestnika(pokoj).replace(/^https?:\/\//, '');
  $('#s-code').textContent = pokoj;
  const odsw = debounce(render, 120);
  for (const k of ['stan', 'odpowiedzi', 'uczestnicy', 'online']) E.db.on(k, v => { E[k === 'odpowiedzi' ? 'odp' : k] = v || {}; odsw(); ciekawostka(); });
  setInterval(tick, 250);
  $('#s-full').addEventListener('click', pelny);
  addEventListener('keydown', e => { if (e.key === 'f' || e.key === 'F') pelny(); });
}

const pelny = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())?.catch?.(() => {});
const ctx = () => ({ stan: E.stan, odp: E.odp, uczestnicy: E.uczestnicy, online: E.online });

let klucz = '';
async function render() {
  const st = E.stan || {};
  const tryb = st.ekran || 'auto';
  const id = st.etap || 'start';
  $('#s-online').textContent = `${Object.keys(E.online || {}).length} online`;
  // Widok dołączania przerysowujemy tylko, gdy zmieni się lista osób (kod QR jest asynchroniczny)
  if (tryb === 'dolacz' || (tryb === 'auto' && id === 'start')) {
    const k = `dolacz|${Object.keys(E.online || {}).sort().join()}`;
    if (k === klucz) return;
    klucz = k;
    const widok = await widokDolacz(pokoj, E.online, E.uczestnicy, true);
    clear(main, h('section.screen-view', widok));
    return;
  }
  klucz = '';
  if (tryb === 'auto' && id === 'quiz') {
    // Scena quizu: przebudowa tylko przy nowym pytaniu albo fazie; liczniki aktualizujemy w miejscu.
    const k = `${st.quiz?.idx}|${st.quiz?.faza}`;
    if (E.quizEl && E.quizEl.klucz === k && main.contains(E.quizEl)) { E.quizEl.aktualizuj(ctx()); return; }
    E.quizEl = scenaQuizu(ctx(), { duzy: true, anim: true });
    clear(main, h('section.screen-view.quiz-screen', E.quizEl));
    return;
  }
  E.quizEl = null;
  if (tryb === 'ranking') return clear(main, h('section.screen-view', h('p.eyebrow', 'Ranking'), h('h1', 'Najlepsze wyniki'), tablicaWynikow(ctx(), 10)));
  const e = etap(id);
  clear(main, h('section.screen-view',
    h('header.screen-head', h('p.eyebrow', `${e.czesc} · ${e.czas}${e.forma ? ' · ' + e.forma : ''}`), ikonaEtapu(id, 'big'), h('h1', etapLabel(id)), id === 'quiz' && st.quiz?.faza === 'pytanie' ? h('p#s-timer.timer.big') : null),
    opisZadania(id, ctx()),
    wynikiEtapu(id, ctx(), { duzy: true })));
}

function tick() {
  if (E.quizEl) E.quizEl.tick(E.db.now());
  const q = E.stan?.quiz;
  const el = $('#s-timer');
  if (!el || q?.faza !== 'pytanie') return;
  const start = E.stan?.quizStarty?.[quizId(q.idx)];
  if (!start) return;
  const s = Math.max(0, Math.ceil(QUIZ[q.idx].czas - (E.db.now() - start) / 1000));
  el.textContent = `${s}`;
  el.classList.toggle('low', s <= 5);
}

let ostatnia = null;
function ciekawostka() {
  const c = E.stan?.ciekawostka;
  if (!c?.tytul || c.t === ostatnia) return;
  const pierwsza = ostatnia === null;
  ostatnia = c.t;
  if (pierwsza && E.db.now() - (c.t || 0) > 15000) return;
  const box = $('#s-fact');
  clear(box, h('div.fact-card', h('p.eyebrow', ikona('spark'), ' Ciekawostka'), h('h2', c.tytul), h('p', c.tekst)));
  box.hidden = false;
  clearTimeout(E.tFact);
  E.tFact = setTimeout(() => { box.hidden = true; }, 15000);
}
