// Panel prowadzącego: sterowanie etapami zgodnie ze slajdami, odsłanianie odpowiedzi,
// quiz na żywo, podgląd asystenta i ciekawostki na ekrany.

import { polacz, maFirebase, POKOJ_RE, TS } from './store.js';
import { DOMYSLNY_POKOJ, ASYSTENT_TIMEOUT_S } from './config.js';
import { ETAPY, etap, etapLabel, LICZBY, KLASYFIKACJA, ZRODLA, QUIZ, CIEKAWOSTKI, PROJEKT, quizId } from './content.js';
import { kompletnosc, ostrzezenia } from './projekt-ui.js';
import { h, $, clear, toast, ikona, calk, store as trwaly, kartaStore, debounce, linkUczestnika, qrSvg } from './ui.js';
const store = maFirebase() ? trwaly : kartaStore;
import { odsloniete, ranking } from './wyniki.js';
import { wynikiEtapu } from './widoki.js';

const P = { db: null, pokoj: '', stan: {}, odp: {}, uczestnicy: {}, online: {}, asystent: {}, asStatus: null, tab: 'uczestnicy' };
const main = $('#main');

const NOTATKI = {
  start: 'Slajd 2 „Dołączcie”: ekran pokazuje QR i listę osób online. Gdy większość dołączy, przechodzimy do agendy, a po slajdzie 4 klikamy Zadanie 1.',
  liczby: 'Czytamy pytanie A, sala głosuje, odsłaniamy. Tak samo B i C. Wniosek: co piąty dorosły nie korzysta regularnie z internetu, więc sondaż wyłącznie online pomija go z definicji (błąd pokrycia).',
  couper: 'Pary mają 2 minuty. Odsłaniamy A–F po kolei i pytamy salę przed każdym kliknięciem. Pułapki: C (kwoty nie zmieniają typu), D (tylko studenci UEP), E (tylko odwiedzający sklep).',
  zrodla: 'Czytamy po kolei, sala odpowiada, odsłaniamy. 1 pokrycie, 2 dobór, 3 braki odpowiedzi, 4 i 5 pomiar.',
  obciazenie: 'Głosowanie, potem odsłonięcie A → B → C. Następnie wszyscy klikają „Przeprowadź trzy sondaże”: na ekranie widać kropki całej sali. A trafia zawsze w to samo, ale złe miejsce.',
  flagi: '90 sekund na szukanie. Zbieramy pomysły z sali, potem odsłaniamy flagi. Bonus: populacja w nagłówku, brak struktury próby, brak marginesu błędu.',
  projekt: 'Główne zadanie, slajd 23, po slajdach „Narzędzia”, „Etapy” i „Najczęstsze błędy” (20–22). Pary mają ok. 15 minut na cztery kroki. Na ekranie widać postęp i tematy. Chodzimy po sali i pomagamy. Ok. 5 minut przed końcem wybierz 3–4 wysłane projekty: „Pokaż na ekranie” omawia jeden, „Do galerii” zbiera kilka. Sala od razu głosuje na stronie (minuta), potem „Pokaż wyniki głosowania”. Najlepszy projekt dostaje +200 pkt.',
  ai: 'Po slajdzie „AI w sondażach”. 90 sekund. Pomaga: pretest pytań, kodowanie odpowiedzi otwartych z kontrolą, tłumaczenie z przeglądem (TRAPD w ESS). Szkodzi: syntetyczni respondenci i odpowiedzi wklejane z czatu.',
  quiz: 'Osiem pytań bez limitu graczy: cztery z teorii i cztery „co jest źle w tym pytaniu”. Po każdym krótko komentujemy, zwłaszcza wagę 2,67 i błędy w pytaniach.',
  excel: 'Po zadaniu 4 (slajd 16). Dwa arkusze w pliku Zadania_Excel.xlsx. Najpierw liczymy razem górną część arkusza w Excelu na projektorze, potem chwila, żeby sala sama zrobiła „Zadanie dla was” i wpisała wyniki na stronie (liczby sprawdzają się od razu, pytanie A/B/C dopiero po omówieniu). Na koniec kliknij „Wyniki i omówienie” i pokażcie rozwiązanie. Klucz: arkusz 1, B25 = 2,49 pkt proc. (2,48–2,50); arkusz 2, B31: n_eff = 242; pytanie A/B/C: A (po ważeniu 36,0%). Za każdy dobry wynik jest 50 pkt.',
  powrot: 'Slajd „Podsumowanie”: ekran pokazuje ranking i najważniejsze zdanie z zajęć. Po zajęciach: Eksport wyników i Wyczyść pokój.',
};

init();

function init() {
  const params = new URLSearchParams(location.search);
  const zapis = store.get('lab-prowadzacy');
  const pokoj = (params.get('pokoj') || zapis?.pokoj || DOMYSLNY_POKOJ).toUpperCase();
  if (zapis?.pin && zapis.pokoj === pokoj) zaloguj(pokoj, zapis.pin, true);
  else logowanie(pokoj);
}

function logowanie(pokoj) {
  const blad = h('p.form-error', { role: 'alert', hidden: true });
  const fP = h('input#p-pokoj', { value: pokoj, maxLength: 12, required: true, autocapitalize: 'characters', spellcheck: false });
  const fPin = h('input#p-pin', { type: 'password', minLength: 4, maxLength: 40, required: true, autocomplete: 'off' });
  clear(main, h('div.join-wrap', h('form.card.join-card', { onsubmit: e => {
    e.preventDefault();
    const p = fP.value.trim().toUpperCase(), pin = fPin.value.trim();
    blad.hidden = true;
    if (!POKOJ_RE.test(p)) { blad.textContent = 'Kod pokoju to 3–12 liter lub cyfr.'; blad.hidden = false; return; }
    if (pin.length < 4) { blad.textContent = 'PIN musi mieć co najmniej 4 znaki.'; blad.hidden = false; return; }
    zaloguj(p, pin);
  } },
  h('p.eyebrow', 'Panel prowadzącego'), h('h1', 'Zaloguj się do pokoju'),
  h('p.lead', 'Pierwsza osoba, która wpisze PIN dla nowego pokoju, ustala go na stałe. Pozostali prowadzący (i skrypt asystenta) logują się tym samym PIN-em.'),
  h('div.field', h('label', { for: 'p-pokoj' }, 'Kod pokoju'), fP),
  h('div.field', h('label', { for: 'p-pin' }, 'PIN prowadzącego'), fPin, h('small.hint', 'Nie zapisuj go na slajdach. Uczestnicy go nie potrzebują.')),
  blad,
  h('div.actions', h('button.btn.primary', { type: 'submit' }, 'Wejdź do panelu')),
  !maFirebase() ? h('p.notice', ikona('bulb'), ' Tryb demo: panel steruje kartami uczestników otwartymi w tej samej przeglądarce.') : null)));
  fPin.focus();
}

async function zaloguj(pokoj, pin, auto = false) {
  clear(main, h('p.loading', { role: 'status' }, 'Łączenie…'));
  try { P.db = await polacz(pokoj); } catch (e) { console.error(e); toast('Nie udało się połączyć z bazą.', 'error', 8000); return logowanie(pokoj); }
  const ok = await P.db.zostanProwadzacym(pin);
  if (!ok) { store.del('lab-prowadzacy'); toast(auto ? 'Zapisany PIN jest nieaktualny.' : 'Błędny PIN dla tego pokoju.', 'error'); return logowanie(pokoj); }
  P.pokoj = pokoj;
  store.set('lab-prowadzacy', { pokoj, pin });
  P.db.onBlad = e => toast(`Błąd zapisu: ${e?.code || e?.message || ''}`, 'error');
  const st = await P.db.get('stan');
  if (!st?.etap) await P.db.update('stan', { etap: 'start', 'otwarte/start': true, ekran: 'auto' });
  const odsw = debounce(render, 60);
  for (const k of ['stan', 'odpowiedzi', 'uczestnicy', 'online', 'asystent']) {
    P.db.on(k, v => { P[k === 'odpowiedzi' ? 'odp' : k] = v || {}; odsw(); });
  }
  P.db.on('asystent_status', v => { P.asStatus = v; odsw(); });
  P.db.onStatus(ok2 => { P.polaczony = ok2; renderNaglowek(); });
  szkielet();
  setInterval(tick, 500);
}

const ctx = () => ({ stan: P.stan, odp: P.odp, uczestnicy: P.uczestnicy, online: P.online });
const aktualny = () => P.stan?.etap || 'start';
// Etap oglądany w panelu. Klik na liście tylko go podgląda; uczestnicy i ekran przechodzą
// dopiero po „Udostępnij wszystkim”. null = panel pokazuje etap udostępniony.
let wybrany = null;
const ogladany = () => wybrany || aktualny();
const wybierz = id => { wybrany = id === aktualny() ? null : id; render(); };

function szkielet() {
  document.body.classList.remove('joining');
  renderNaglowek();
  clear(main, h('div.p-layout',
    h('nav.p-stages#p-stages', { 'aria-label': 'Etapy zajęć' }),
    h('section.p-main#p-main', { 'aria-live': 'off' }),
    h('aside.p-side#p-side', { 'aria-label': 'Ranking, asystent, ciekawostki, ekran' })));
  render();
}

function renderNaglowek() {
  const tryb = P.db?.mode === 'demo' ? ['demo', `Tryb demo · ${P.pokoj}`] : P.polaczony === false ? ['off', 'Brak połączenia'] : ['on', `Na żywo · ${P.pokoj}`];
  clear($('#status'), h(`span.status-pill.${tryb[0]}`, h('span.dot', { 'aria-hidden': 'true' }), tryb[1]));
  clear($('#user'),
    h('a.btn.small.ghost', { href: `ekran.html?pokoj=${encodeURIComponent(P.pokoj)}`, target: '_blank', rel: 'noopener' }, ikona('screen'), ' Ekran'),
    h('button.btn.small.ghost', { type: 'button', onclick: pokazLink }, 'Link i QR'),
    h('button.btn.small.ghost', { type: 'button', onclick: () => { store.del('lab-prowadzacy'); location.reload(); } }, 'Wyloguj'));
}

async function pokazLink() {
  const link = linkUczestnika(P.pokoj);
  const d = h('dialog.modal', h('h2', 'Link dla uczestników'), h('p.join-link', link), await qrSvg(link, 260),
    h('div.actions',
      h('button.btn.primary', { type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(link); toast('Skopiowano link.', 'ok'); } catch { toast('Nie udało się skopiować. Zaznacz link ręcznie.', 'info'); } } }, 'Kopiuj link'),
      h('button.btn.ghost', { type: 'button', onclick: () => d.close() }, 'Zamknij')));
  d.addEventListener('close', () => d.remove());
  document.body.append(d); d.showModal();
}

/* ───────────── render ───────────── */
// Nie przerysowujemy kontenera, w którym ktoś właśnie pisze: odświeżymy go po wyjściu z pola.
function bezpiecznie(id, fn) {
  const el = $(id);
  if (!el) return;
  const a = document.activeElement;
  const pisze = a && el.contains(a) && (a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || (a.tagName === 'INPUT' && !['radio', 'checkbox', 'button', 'submit'].includes(a.type)));
  if (pisze) {
    if (!el.dataset.czeka) { el.dataset.czeka = '1'; el.addEventListener('focusout', () => setTimeout(() => { if (!el.contains(document.activeElement)) { delete el.dataset.czeka; fn(); } }, 0), { once: true }); }
    return;
  }
  const fid = a && el.contains(a) ? a.id : null;
  fn();
  if (fid) document.getElementById(fid)?.focus();
}
function render() {
  if (!$('#p-main')) return;
  bezpiecznie('#p-stages', renderEtapy);
  bezpiecznie('#p-main', renderGlowny);
  bezpiecznie('#p-side', renderBok);
}

function liczbaOdp(id) {
  if (id === 'quiz') return Object.keys(P.odp?.quiz?.[quizId(P.stan?.quiz?.idx ?? 0)] || {}).length;
  if (id === 'start') return Object.keys(P.online || {}).length;
  if (id === 'powrot') return 0;
  return Object.keys(P.odp?.[id] || {}).length;
}

function renderEtapy() {
  const nav = $('#p-stages');
  const online = Object.keys(P.online || {}).length;
  clear(nav, h('p.eyebrow', `Online: ${online} · zapisanych: ${Object.keys(P.uczestnicy || {}).length}`),
    h('ol.p-list', ETAPY.map(e => {
      const cur = ogladany() === e.id;
      const live = aktualny() === e.id;
      const otw = !!P.stan?.otwarte?.[e.id];
      return h(`li${cur ? '.current' : ''}${live ? '.live' : ''}`,
        h('button.p-stage', { type: 'button', id: `p-st-${e.id}`, 'aria-current': cur ? 'step' : null, onclick: () => wybierz(e.id) },
          h('span.step-num', e.nr ? e.krotko : '•'),
          h('span.p-stage-name', e.tytul),
          h('span.p-count', { title: 'Liczba odpowiedzi' }, `${liczbaOdp(e.id)}`)),
        h('span.p-flags', live ? h('span.chip.live', 'u wszystkich') : null, live ? ' ' : null, otw ? 'otwarte' : 'zamknięte', odsloniete(P.stan, e.id) ? ' · odsłonięte' : ''));
    })),
    h('p.small.muted', 'Kliknięcie etapu tylko go podgląda u ciebie. Uczestnicy i ekran przechodzą dopiero po „Udostępnij wszystkim”.'));
}

const otworz = id => P.db.update('stan', { etap: id, [`otwarte/${id}`]: true });
const przelacz = (sciezka, wartosc) => P.db.set(`stan/odsloniete/${sciezka}`, wartosc ? true : null);

function renderGlowny() {
  const box = $('#p-main');
  const id = ogladany();
  const e = etap(id);
  const udostepnione = id === aktualny();
  const prev = box.querySelector('.p-preview-body');
  const scroll = prev?.scrollTop;
  // szybkie przejście do poprzedniego i następnego etapu
  const i = ETAPY.findIndex(x => x.id === id);
  const wstecz = i > 0 ? ETAPY[i - 1] : null, dalej = i >= 0 && i < ETAPY.length - 1 ? ETAPY[i + 1] : null;
  const nazwa = x => (x.nr ? `Zadanie ${x.nr}` : x.skrot);
  clear(box,
    h('header.p-head',
      h('div.p-nav',
        wstecz ? h('button.btn.small.ghost', { type: 'button', onclick: () => wybierz(wstecz.id), title: etapLabel(wstecz.id) }, `← ${nazwa(wstecz)}`) : h('span'),
        dalej ? h('button.btn.small.ghost', { type: 'button', onclick: () => wybierz(dalej.id), title: etapLabel(dalej.id) }, `${nazwa(dalej)} →`) : null),
      h('p.eyebrow', e.czesc), h('h2', etapLabel(id)),
      h('div.p-share', udostepnione
        ? h('p.p-share-on', ikona('eye'), ' Udostępnione: uczestnicy i ekran są teraz na tym etapie.')
        : [h('button.btn.primary#p-udostepnij', { type: 'button', onclick: () => { wybrany = null; otworz(id); } }, ikona('send'), ' Udostępnij wszystkim'),
          h('span.muted.small', `Teraz u wszystkich: ${etapLabel(aktualny())}`)]),
      h('p.note', NOTATKI[id] || '')),
    h('div.p-controls', sterowanie(id)),
    h('section.card.p-preview', h('h3', 'Podgląd wyników (tak samo na ekranie)'), h('div.p-preview-body', wynikiEtapu(id, ctx(), { duzy: false }))));
  if (scroll) box.querySelector('.p-preview-body').scrollTop = scroll;
}

function przyciskOdslon(sciezka, label) {
  const [zad, item] = sciezka.split('/');
  const on = odsloniete(P.stan, zad, item);
  return h(`button.btn.small.${on ? 'primary' : 'ghost'}`, { type: 'button', 'aria-pressed': String(on), onclick: () => przelacz(sciezka, !on) }, on ? ikona('eye') : ikona('lock'), ` ${label}`);
}

function sterowanie(id) {
  const st = P.stan || {};
  switch (id) {
    case 'start': return h('p.muted', `Online: ${Object.keys(P.online || {}).length}. Gdy wszyscy dołączą, wybierz Zadanie 1 i kliknij „Udostępnij wszystkim”.`);
    case 'powrot': return null;
    case 'liczby': return h('div.actions', LICZBY.pytania.map(q => przyciskOdslon(`liczby/${q.id}`, `Odpowiedź ${q.id}`)));
    case 'couper': return h('div.actions', KLASYFIKACJA.map(c => przyciskOdslon(`couper/${c.id}`, c.id)), h('button.btn.small.ghost', { type: 'button', onclick: () => P.db.update('stan/odsloniete', Object.fromEntries(KLASYFIKACJA.map(c => [`couper/${c.id}`, true]))) }, 'Wszystkie'));
    case 'zrodla': return h('div.actions', ZRODLA.map((s, i) => przyciskOdslon(`zrodla/${s.id}`, String(i + 1))), h('button.btn.small.ghost', { type: 'button', onclick: () => P.db.update('stan/odsloniete', Object.fromEntries(ZRODLA.map(s => [`zrodla/${s.id}`, true]))) }, 'Wszystkie'));
    case 'obciazenie': case 'flagi': case 'excel': return h('div.actions', przyciskOdslon(id, id === 'excel' ? 'Wyniki i omówienie' : 'Odpowiedź'));
    case 'projekt': {
      const odp = P.odp?.projekt || {};
      const gal = st.galeria || {};
      const nGal = Object.keys(gal).filter(u => odp[u]).length;
      const glosy = Object.keys(P.odp?.glosy || {}).length;
      const wpisy = Object.entries(odp).sort((a, b) => (b[1]?.wyslano ? 1 : 0) - (a[1]?.wyslano ? 1 : 0) || kompletnosc(b[1]).gotowe - kompletnosc(a[1]).gotowe);
      return [h('div.actions',
        st.pokaz?.projekt ? h('button.btn.small.ghost', { type: 'button', onclick: () => P.db.set('stan/pokaz/projekt', null) }, 'Zdejmij projekt z ekranu') : null,
        nGal ? h(`button.btn.small.${st.galeriaWynik ? 'primary' : 'ghost'}`, { type: 'button', 'aria-pressed': String(!!st.galeriaWynik), onclick: () => P.db.set('stan/galeriaWynik', st.galeriaWynik ? null : true) }, st.galeriaWynik ? 'Wyniki głosowania: widoczne' : `Pokaż wyniki głosowania (${glosy} głosów)`) : null,
        nGal ? h('button.btn.small.ghost', { type: 'button', onclick: () => { P.db.set('stan/galeria', null); P.db.set('stan/galeriaWynik', null); P.db.set('odpowiedzi/glosy', null); } }, 'Wyczyść galerię i głosy') : null),
        h('p.muted.small', nGal ? `W galerii: ${nGal}. Uczestnicy głosują na stronie (jeden głos na osobę).` : 'Wybierz 3–4 projekty „Do galerii”, a sala zagłosuje na najlepszy.'),
        wpisy.length ? h('ul.p-subs', wpisy.map(([uid, v]) => {
          const k = kompletnosc(v);
          const w = ostrzezenia(v);
          const temat = PROJEKT.tematy[v?.temat]?.t;
          return h('li',
            h('b', P.uczestnicy?.[uid]?.nick || '?'), ' ',
            h('span.muted', `${temat || 'bez tematu'} · kroki ${k.gotowe}/${k.kroki.length}${w ? ` · uwagi: ${w}` : ''}`), ' ',
            v?.wyslano ? h('span.chip.ok', 'wysłany') : null,
            h('button.btn.small.ghost', { type: 'button', 'aria-pressed': String(st.pokaz?.projekt === uid), onclick: () => P.db.set('stan/pokaz/projekt', st.pokaz?.projekt === uid ? null : uid) }, st.pokaz?.projekt === uid ? 'Na ekranie' : 'Pokaż na ekranie'),
            h(`button.btn.small.${gal[uid] ? 'primary' : 'ghost'}`, { type: 'button', 'aria-pressed': String(!!gal[uid]), onclick: () => P.db.set(`stan/galeria/${uid}`, gal[uid] ? null : true) }, gal[uid] ? 'W galerii' : 'Do galerii'));
        })) : h('p.muted', 'Pary jeszcze nic nie zapisały.')];
    }
    case 'ai': return h('div.actions', przyciskOdslon(id, 'Odpowiedź'));
    case 'quiz': return sterowanieQuizu();
    default: return null;
  }
}

/* ───────────── quiz ───────────── */
// start pytania udostępnia też quiz wszystkim, jeśli jeszcze nie jest udostępniony
const startPytanie = i => {
  const udostepnij = aktualny() !== 'quiz' ? { etap: 'quiz', 'otwarte/quiz': true } : {};
  if (udostepnij.etap) wybrany = null;
  return P.db.update('stan', { ...udostepnij, quiz: { idx: i, qid: quizId(i), faza: 'pytanie', czas: QUIZ[i].czas }, [`quizStarty/${quizId(i)}`]: TS });
};
const ustawFaze = f => P.db.set('stan/quiz/faza', f);
let auto = store.get('lab-quiz-auto', true);

function sterowanieQuizu() {
  const q = P.stan?.quiz;
  const licznik = h('span#p-timer.timer');
  const autoBox = h('label.check', h('input', { type: 'checkbox', checked: auto, onchange: e => { auto = e.target.checked; store.set('lab-quiz-auto', auto); } }), ' Pokaż wynik automatycznie po czasie');
  if (!q?.faza) return h('div.actions', h('button.btn.primary', { type: 'button', onclick: () => startPytanie(0) }, ikona('play'), ' Rozpocznij quiz'), autoBox);
  const ost = q.idx >= QUIZ.length - 1;
  const n = Object.keys(P.odp?.quiz?.[quizId(q.idx)] || {}).length, m = Object.keys(P.online || {}).length;
  return h('div.stack',
    h('div.inline', h('b', `Pytanie ${q.idx + 1}/${QUIZ.length} · ${q.faza}`), h('span.muted', `odpowiedzi: ${n}/${m}`), q.faza === 'pytanie' ? licznik : null),
    h('div.actions',
      q.faza === 'pytanie' ? h('button.btn.primary', { type: 'button', onclick: () => ustawFaze('wynik') }, ikona('eye'), ' Pokaż wynik') : null,
      q.faza === 'wynik' && !ost ? h('button.btn.primary', { type: 'button', onclick: () => startPytanie(q.idx + 1) }, ikona('next'), ' Następne pytanie') : null,
      q.faza === 'wynik' && !ost ? h('button.btn.ghost', { type: 'button', onclick: () => ustawFaze('ranking') }, 'Ranking') : null,
      q.faza === 'ranking' && !ost ? h('button.btn.primary', { type: 'button', onclick: () => startPytanie(q.idx + 1) }, ikona('next'), ' Następne pytanie') : null,
      (q.faza === 'wynik' || q.faza === 'ranking') && ost ? h('button.btn.primary', { type: 'button', onclick: () => ustawFaze('koniec') }, 'Ranking końcowy') : null,
      h('button.btn.danger.small', { type: 'button', onclick: () => potwierdz('Zresetować quiz? Odpowiedzi z quizu zostaną usunięte.', async () => { await P.db.update('stan', { quiz: null, quizStarty: null }); await P.db.remove('odpowiedzi/quiz'); }) }, 'Reset quizu')),
    autoBox);
}

function tick() {
  const q = P.stan?.quiz;
  if (q?.faza !== 'pytanie' || !P.db) return;
  const start = P.stan?.quizStarty?.[quizId(q.idx)];
  if (!start) return;
  const zostalo = Math.max(0, Math.ceil(QUIZ[q.idx].czas - (P.db.now() - start) / 1000));
  const el = $('#p-timer');
  if (el) { el.textContent = `${zostalo} s`; el.classList.toggle('low', zostalo <= 5); }
  const wszyscy = Object.keys(P.online || {}).length;
  const n = Object.keys(P.odp?.quiz?.[quizId(q.idx)] || {}).length;
  if (auto && (zostalo === 0 || (wszyscy > 0 && n >= wszyscy)) && !P.przelaczam) {
    P.przelaczam = true;
    setTimeout(() => { ustawFaze('wynik').finally(() => { P.przelaczam = false; }); }, zostalo === 0 ? 300 : 1200);
  }
}

/* ───────────── panel boczny ───────────── */
function renderBok() {
  const side = $('#p-side');
  const tabs = [['uczestnicy', 'Ranking'], ['asystent', 'Asystent'], ['ciekawostki', 'Ciekawostki'], ['ekran', 'Ekran']];
  const aktywna = h('div.tabpanel');
  clear(side, h('div.tabs.scroll', { role: 'tablist' }, tabs.map(([id, t]) => h('button', { type: 'button', role: 'tab', id: `pt-${id}`, 'aria-selected': String(P.tab === id), onclick: () => { P.tab = id; renderBok(); $(`#pt-${id}`)?.focus(); } }, t))), aktywna);
  PANELE[P.tab](aktywna);
}

const PANELE = {
  uczestnicy(el) {
    const r = ranking(P.uczestnicy, P.odp, P.stan);
    el.append(h('ol.leader', r.map((x, i) => h('li', h('span.pos', `${i + 1}`), h('span', h(`span.online-dot${P.online?.[x.uid] ? '.on' : ''}`, { role: 'img', 'aria-label': P.online?.[x.uid] ? 'online' : 'offline' }), ' ', x.nick), h('span.pts', `${calk(x.pkt)}`)))));
    if (!r.length) el.append(h('p.muted', 'Nikt jeszcze nie dołączył.'));
  },
  asystent(el) {
    const s = P.asStatus;
    const on = s?.online && P.db.now() - (s.t || 0) < ASYSTENT_TIMEOUT_S * 1000;
    el.append(h(`p.status-pill.${on ? 'on' : 'demo'}`, h('span.dot'), on ? `Lokalny model online · ${s.model || ''}` : 'Lokalny model offline: odpowiada baza wiedzy'));
    if (!on) el.append(h('div.note', 'Uruchom na swoim Macu (Ollama musi działać):', h('pre.code-block', `python3 asystent/asystent.py --pokoj ${P.pokoj}`), 'Skrypt zapyta o PIN prowadzącego.'));
    const lista = Object.entries(P.asystent || {}).sort(([, a], [, b]) => (b.t || 0) - (a.t || 0)).slice(0, 40);
    el.append(h('ul.p-log', lista.map(([id, a]) => {
      const reczna = h('textarea', { rows: 2, placeholder: 'Odpowiedz ręcznie…', 'aria-label': 'Odpowiedź prowadzącego', id: `rec-${id}` });
      return h('li', h('p', h('b', a.nick || '?'), h('span.muted', ` · ${etapLabel(a.etap) || ''}`)), h('p', a.tekst),
        a.odpowiedz ? h('p.bot', a.odpowiedz) : h('p.muted', a.status === 'mysli' ? 'Model odpowiada…' : 'W kolejce'),
        a.status !== 'gotowe' && a.status !== 'baza' ? h('form.chat-form', { onsubmit: ev => { ev.preventDefault(); const t = reczna.value.trim(); if (t) P.db.update(`asystent/${id}`, { odpowiedz: t, status: 'gotowe', zrodlo: 'prowadzący' }); } }, reczna, h('button.btn.small.primary', { type: 'submit' }, 'Wyślij')) : null);
    })));
  },
  ciekawostki(el) {
    const ak = P.stan?.ciekawostka;
    const lista = [...CIEKAWOSTKI].sort((a, b) => (b.etap === aktualny()) - (a.etap === aktualny()));
    el.append(h('p.small.muted', 'Ciekawostka pojawia się u wszystkich jako komunikat i na ekranie przez 15 sekund.'));
    el.append(h('ul.p-log', lista.map(c => h(`li${ak?.id === c.id ? '.spot' : ''}`, h('p', h('b', c.tytul), c.etap === aktualny() ? h('span.chip.live', 'pasuje do etapu') : null), h('p.small', c.tekst),
      h('button.btn.small.ghost', { type: 'button', onclick: () => wyslijCiekawostke(c) }, ikona('spark'), ' Wyślij')))));
    const t = h('input', { maxLength: 60, placeholder: 'Tytuł', 'aria-label': 'Tytuł własnej ciekawostki' });
    const x = h('textarea', { rows: 2, maxLength: 300, placeholder: 'Treść', 'aria-label': 'Treść własnej ciekawostki' });
    el.append(h('form.card', { onsubmit: e => { e.preventDefault(); if (t.value.trim() && x.value.trim()) wyslijCiekawostke({ id: 'wlasna', tytul: t.value.trim(), tekst: x.value.trim() }); } }, h('h3', 'Własna ciekawostka'), t, x, h('div.actions', h('button.btn.small.primary', { type: 'submit' }, 'Wyślij'))));
  },
  ekran(el) {
    const tryb = P.stan?.ekran || 'auto';
    const opcje = [['auto', 'Automatycznie: bieżący etap'], ['dolacz', 'Dołączanie (link, QR, lista osób)'], ['ranking', 'Ranking']];
    el.append(h('fieldset.choices', h('legend.sr-only', 'Co pokazuje ekran'), opcje.map(([v, t]) => h('label.opt', h('input', { type: 'radio', name: 'ekran', value: v, checked: tryb === v, onchange: () => P.db.set('stan/ekran', v) }), h('span.opt-mark'), h('span.opt-text', t)))));
    el.append(h('div.actions', h('a.btn.ghost', { href: `ekran.html?pokoj=${encodeURIComponent(P.pokoj)}`, target: '_blank', rel: 'noopener' }, ikona('screen'), ' Otwórz ekran w nowym oknie')),
      h('p.small.muted', 'Ekran otwórz na projektorze (drugi monitor) i włącz pełny ekran klawiszem F lub przyciskiem.'),
      h('hr'), h('h3', 'Dane zajęć'),
      h('div.actions',
        h('button.btn.small.ghost', { type: 'button', onclick: eksport }, ikona('download'), ' Eksport wyników (JSON)'),
        h('button.btn.small.danger', { type: 'button', onclick: () => potwierdz('Wyczyścić pokój? Usuniemy odpowiedzi, uczestników i stan zajęć. Tej operacji nie da się cofnąć.', wyczysc) }, ikona('trash'), ' Wyczyść pokój')));
  },
};

const wyslijCiekawostke = c => P.db.set('stan/ciekawostka', { id: c.id, tytul: c.tytul, tekst: c.tekst, t: TS }).then(() => toast('Wysłano ciekawostkę.', 'ok'));

async function eksport() {
  const dane = { pokoj: P.pokoj, eksport: new Date().toISOString(), stan: P.stan, uczestnicy: P.uczestnicy, odpowiedzi: P.odp, asystent: P.asystent, ranking: ranking(P.uczestnicy, P.odp, P.stan) };
  const url = URL.createObjectURL(new Blob([JSON.stringify(dane, null, 2)], { type: 'application/json' }));
  const a = h('a', { href: url, download: `wyniki-${P.pokoj}-${new Date().toISOString().slice(0, 10)}.json` });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
}

async function wyczysc() {
  if (P.db.wyczysc) { await P.db.wyczysc(); }
  else for (const k of ['odpowiedzi', 'uczestnicy', 'online', 'asystent']) await P.db.remove(k);
  await P.db.set('stan', { etap: 'start', otwarte: { start: true }, ekran: 'auto' });
  wybrany = null;
  toast('Pokój wyczyszczony.', 'ok');
}

function potwierdz(tekst, akcja) {
  const d = h('dialog.modal', { 'aria-labelledby': 'dlg-t' }, h('h2#dlg-t', 'Na pewno?'), h('p', tekst),
    h('div.actions', h('button.btn.danger', { type: 'button', onclick: async () => { d.close(); await akcja(); } }, 'Tak, wykonaj'), h('button.btn.ghost', { type: 'button', autofocus: true, onclick: () => d.close() }, 'Anuluj')));
  d.addEventListener('close', () => d.remove());
  document.body.append(d); d.showModal();
}

