// Strona uczestnika: dołączenie, eksperyment, zadania 1–12 zgodne ze slajdami i asystent AI.

import { polacz, maFirebase, POKOJ_RE, TS } from './store.js';
import { DOMYSLNY_POKOJ, ASYSTENT_TIMEOUT_S } from './config.js';
import { ETAPY, etap, etapLabel, START, LICZBY, KLASYFIKACJA, ZRODLA, OBCIAZENIE, FLAGI, EXCEL, NAPRAW, DANE, KOLEJNOSC, kolejnoscPoprawna, NARZEDZIA, AI_ANKIETA, QUIZ, COUPER, BLEDY, FORMULY, quizId } from './content.js';
import { h, $, clear, toast, ikona, pl, proc, calk, store as trwaly, kartaStore, debounce, pulsuj } from './ui.js';
// W trybie demo sesja żyje w karcie (każda karta = osobny uczestnik), w trybie Firebase w przeglądarce.
const store = maFirebase() ? trwaly : kartaStore;
import { odsloniete, punkty, ranking, sprawdzExcel, punktyQuiz, trafieniaKolejnosci } from './wyniki.js';
import { porownanie, wykresSymulacji } from './widoki.js';
import { ikonaEtapu, skalaLiczby, mapaCoupera, lejekTSE, kartaRespondenta, skladSondazy, pasekSkladu, skalaWyniku, legendaWieku, formulyKrokPoKroku } from './wykresy.js';
import { diagnoza, liczbaOstrzezen } from './doctor.js';
import { odpowiedzBazy } from './kb.js';
import * as SIM from './sim.js';

const S = {
  db: null, solo: false, nick: '', pokoj: '',
  stanLive: {}, odp: {}, uczestnicy: {}, online: {}, asystent: {}, asStatus: null,
  widok: 'start', podazaj: true, etap: null, ui: null,
  lokalneOdp: [],
};
const main = $('#main');
S.lokalneOdp = store.get('lab-asystent-lokalne', []);

/* ───────────── stan pomocniczy ───────────── */
const uid = () => S.db?.uid;
const moje = zad => S.odp?.[zad]?.[uid()];
const zapisz = (zad, patch) => S.db.update(`odpowiedzi/${zad}/${uid()}`, patch);
const ustaw = (zad, v) => S.db.set(`odpowiedzi/${zad}/${uid()}`, v);
const stan = () => (S.solo ? stanSolo() : S.stanLive || {});
const jawne = (zad, item) => odsloniete(stan(), zad, item);
const otwarty = id => S.solo || id === 'start' || !!stan().otwarte?.[id] || stan().etap === id;

function stanSolo() {
  const m = z => S.odp?.[z]?.[uid()] || {};
  const per = (lista, z, ok) => Object.fromEntries(lista.map(x => [x.id, ok(m(z)[x.id])]));
  return {
    otwarte: Object.fromEntries(ETAPY.map(e => [e.id, true])),
    odsloniete: {
      start: false,
      liczby: per(LICZBY.pytania, 'liczby', v => v != null),
      couper: per(KLASYFIKACJA, 'couper', v => v?.p != null && v?.t != null),
      zrodla: per(ZRODLA, 'zrodla', v => v != null),
      obciazenie: !!(m('obciazenie').naj && m('obciazenie').min),
      flagi: !!m('flagi').sprawdzone,
      excel: !!m('excel').pokaz,
      napraw: !!m('napraw').t,
      dane: DANE.profile.every(x => m('dane')[x.id] != null),
      kolejnosc: !!m('kolejnosc').sprawdzone,
      narzedzia: NARZEDZIA.sytuacje.every(x => m('narzedzia')[x.id] != null),
      ai: AI_ANKIETA.sytuacje.every(x => m('ai')[x.id] != null),
    },
    quiz: S.quizSolo?.quiz, quizStarty: S.quizSolo?.starty,
  };
}

/* ───────────── start ───────────── */
init();

function init() {
  const params = new URLSearchParams(location.search);
  const zLinku = (params.get('pokoj') || '').toUpperCase();
  const sesja = store.get('lab-sesja');
  if (sesja?.nick && (!zLinku || zLinku === sesja.pokoj)) dolacz(sesja);
  else ekranDolaczenia(zLinku || sesja?.pokoj || DOMYSLNY_POKOJ, sesja?.nick || '');
}

function ekranDolaczenia(pokoj, nick) {
  document.body.classList.add('joining');
  const blad = h('p.form-error', { role: 'alert', hidden: true });
  const fNick = h('input#nick', { name: 'nick', required: true, minLength: 2, maxLength: 24, autocomplete: 'nickname', value: nick, placeholder: 'np. Ania K.' });
  const fPokoj = h('input#pokoj', { name: 'pokoj', required: true, value: pokoj, maxLength: 12, autocapitalize: 'characters', spellcheck: false, pattern: '[A-Za-z0-9]{3,12}' });
  const form = h('form.card.join-card', { novalidate: true, onsubmit: e => { e.preventDefault(); wyslij(false); } },
    h('p.eyebrow', 'Metoda reprezentacyjna · temat 10'),
    h('h1', 'Laboratorium sondaży'),
    h('p.lead', 'Ćwiczenia na żywo do prezentacji „Sondaże internetowe: rodzaje i reprezentatywność”.'),
    h('ol.how', h('li', 'Podaj pseudonim i kod pokoju ze slajdu.'), h('li', 'Strona sama przechodzi do zadania, które omawiamy. Odpowiadasz u siebie.'), h('li', 'Wyniki całej sali widać na ekranie. Przy Excelu pomaga asystent AI.')),
    h('div.field', h('label', { for: 'nick' }, 'Pseudonim'), fNick, h('small.hint', 'Widoczny w rankingu. Nie podawaj nazwiska, jeśli nie chcesz.')),
    h('div.field', h('label', { for: 'pokoj' }, 'Kod pokoju'), fPokoj, h('small.hint', 'Podają go prowadzący na slajdzie.')),
    blad,
    h('div.actions', h('button.btn.primary', { type: 'submit' }, 'Dołącz do zajęć'),
      h('button.btn.ghost', { type: 'button', onclick: () => wyslij(true) }, 'Ćwicz samodzielnie')),
    !maFirebase() ? h('p.notice', ikona('bulb'), ' Tryb demo: synchronizacja działa między kartami tej przeglądarki. Pełny tryb na żywo włącza się po wpisaniu konfiguracji Firebase (README).') : null);
  function wyslij(solo) {
    const n = fNick.value.trim(), p = fPokoj.value.trim().toUpperCase();
    blad.hidden = true;
    if (n.length < 2) { blad.textContent = 'Pseudonim musi mieć co najmniej 2 znaki.'; blad.hidden = false; fNick.focus(); return; }
    if (!solo && !POKOJ_RE.test(p)) { blad.textContent = 'Kod pokoju to 3–12 liter lub cyfr.'; blad.hidden = false; fPokoj.focus(); return; }
    dolacz({ nick: n, pokoj: solo ? 'SOLO' : p, solo });
  }
  clear(main, h('div.join-wrap', form));
  $('#stepper').hidden = true; $('#side').hidden = true; $('#sideToggle').hidden = true;
  clear($('#user')); clear($('#status'));
  (nick ? fPokoj : fNick).focus();
}

async function dolacz(sesja) {
  clear(main, h('p.loading', { role: 'status' }, 'Łączenie z pokojem…'));
  try {
    S.db = await polacz(sesja.pokoj, { solo: sesja.solo });
  } catch (e) {
    console.error(e);
    toast('Nie udało się połączyć z bazą. Sprawdź internet albo konfigurację Firebase.', 'error', 8000);
    return ekranDolaczenia(sesja.pokoj, sesja.nick);
  }
  Object.assign(S, { solo: !!sesja.solo, nick: sesja.nick, pokoj: sesja.pokoj });
  store.set('lab-sesja', sesja);
  S.db.onBlad = e => toast(`Nie udało się zapisać (${e?.code || e?.message || 'błąd'}).`, 'error');
  document.body.classList.remove('joining');
  if (!S.solo) {
    S.db.set(`uczestnicy/${uid()}`, { nick: S.nick, t: TS });
    S.db.obecnosc(`online/${uid()}`, true);
  }
  const odsw = debounce(odswiez, 30);
  S.db.on('odpowiedzi', v => { S.odp = v || {}; odsw(); });
  if (!S.solo) {
    S.db.on('stan', v => { const stary = S.stanLive?.etap; S.stanLive = v || {}; odsw(); podazajZa(stary); ciekawostka(); });
    S.db.on('uczestnicy', v => { S.uczestnicy = v || {}; odsw(); });
    S.db.on('online', v => { S.online = v || {}; });
    S.db.on('asystent', v => { S.asystent = v || {}; renderAsystent(); });
    S.db.on('asystent_status', v => { S.asStatus = v; renderAsystentStatus(); });
    S.db.onStatus(ok => { S.polaczony = ok; renderStatus(); });
  }
  zbudujSzkielet();
  const start = S.solo ? (store.get('lab-widok-solo') || 'start') : (S.stanLive?.etap || store.get('lab-widok') || 'start');
  idz(start, { cicho: true });
  setInterval(() => { renderAsystentStatus(); S.ui?.tick?.(); }, 1000);
}

function wyloguj() {
  store.del('lab-sesja');
  location.href = location.pathname + (S.solo ? '' : `?pokoj=${encodeURIComponent(S.pokoj)}`);
}

/* ───────────── szkielet: nagłówek, kroki, panel boczny ───────────── */
function zbudujSzkielet() {
  renderStatus();
  clear($('#user'),
    h('span.points', { title: 'Twoje punkty' }, h('b#pkt', '0'), ' pkt'),
    h('span.nick', S.nick),
    h('button.btn.small.ghost', { type: 'button', onclick: wyloguj }, S.solo ? 'Zakończ' : 'Zmień'));
  const nav = $('#stepper');
  nav.hidden = false;
  clear(nav, h('ol', ETAPY.map(e => h('li', h('button.step', {
    type: 'button', dataset: { id: e.id }, title: etapLabel(e.id), onclick: () => idz(e.id),
  }, e.nr ? h('span.step-num', e.krotko) : null, h('span.step-name', e.skrot))))),
  !S.solo ? h('label.follow', h('input', { type: 'checkbox', checked: S.podazaj, onchange: e => { S.podazaj = e.target.checked; if (S.podazaj && stan().etap) idz(stan().etap); } }), ' Podążaj za prowadzącym') : null);
  zbudujBok();
}

function renderStatus() {
  const el = $('#status');
  if (!S.db) return;
  const [cls, txt] = S.solo ? ['solo', 'Ćwiczenie samodzielne']
    : S.db.mode === 'demo' ? ['demo', `Tryb demo · pokój ${S.pokoj}`]
      : S.polaczony === false ? ['off', 'Brak połączenia – ponawiam…'] : ['on', `Na żywo · pokój ${S.pokoj}`];
  clear(el, h(`span.status-pill.${cls}`, { role: 'status' }, h('span.dot', { 'aria-hidden': 'true' }), txt));
}

function renderStepper() {
  const st = stan();
  for (const b of document.querySelectorAll('#stepper .step')) {
    const id = b.dataset.id;
    const otw = otwarty(id);
    b.disabled = !otw;
    b.classList.toggle('live', !S.solo && st.etap === id);
    b.classList.toggle('done', czyZrobione(id));
    if (S.widok === id) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    b.setAttribute('aria-label', `${etapLabel(id)}${!otw ? ' (jeszcze zamknięte)' : ''}${!S.solo && st.etap === id ? ' (teraz na zajęciach)' : ''}`);
  }
}
function czyZrobione(id) {
  const m = moje(id);
  if (id === 'quiz') return !!S.odp?.quiz && Object.values(S.odp.quiz).some(q => q?.[uid()]);
  if (id === 'powrot') return false;
  if (id === 'start') return moje('start2')?.y != null;
  return m != null && (typeof m !== 'object' || Object.keys(m).length > 0);
}

function podazajZa(stary) {
  const nowy = S.stanLive?.etap;
  const pierwszy = !S.mialStan;
  S.mialStan = true;
  if (!nowy || nowy === stary) return;
  if (pierwszy) { if (S.podazaj && nowy !== S.widok) idz(nowy, { cicho: true }); return; }
  if (S.podazaj && nowy !== S.widok) {
    idz(nowy, { cicho: true });
    toast(`Prowadzący otworzył: ${etapLabel(nowy)}`, 'live');
  } else if (nowy !== S.widok) toast(`Na zajęciach teraz: ${etapLabel(nowy)}`, 'live');
}

let ostatniaCiekawostka = null;
function ciekawostka() {
  const c = S.stanLive?.ciekawostka;
  if (!c?.tytul || c.t === ostatniaCiekawostka) return;
  const pierwsze = ostatniaCiekawostka === null;
  ostatniaCiekawostka = c.t;
  if (pierwsze && Date.now() - (c.t || 0) > 60000) return; // nie pokazuj starych po odświeżeniu
  toast(`${c.tytul}: ${c.tekst}`, 'fact', 12000);
}

function idz(id, { cicho = false } = {}) {
  if (!etap(id)) id = 'start';
  if (!otwarty(id)) { if (!cicho) toast('To zadanie prowadzący jeszcze nie otworzyli.', 'info'); return; }
  S.widok = id;
  store.set(S.solo ? 'lab-widok-solo' : 'lab-widok', id);
  const e = etap(id);
  const tytul = h('h2#tytul', { tabindex: -1 }, e.nr ? `Zadanie ${e.nr} · ${e.tytul}` : e.tytul);
  const body = h('div.stage-body');
  const stopka = h('p.stage-foot', { 'aria-live': 'polite' });
  clear(main, h('article.stage', { 'aria-labelledby': 'tytul' },
    h('header.stage-head',
      ikonaEtapu(id),
      h('div.stage-head-text',
        h('p.eyebrow', e.czesc),
        tytul,
        h('p.meta', h('span.chip', e.czas), e.forma ? h('span.chip', e.forma) : null,
          !S.solo && stan().etap === id ? h('span.chip.live', 'teraz na zajęciach') : null),
        e.cel ? h('p.goal', h('b', 'Po co: '), e.cel) : null)),
    body, stopka));
  S.ui = STAGES[id](body, stopka);
  odswiez();
  if (!cicho || document.activeElement === document.body) tytul.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  S.kontekstAsystenta = id;
  renderAsystentKontekst();
}

function odswiez() {
  if (!S.db) return;
  if (!S.solo && S.widok && !otwarty(S.widok)) return idz('start', { cicho: true });
  S.ui?.update?.();
  const st = stan();
  const sig = `${S.widok}|${Object.keys(st.odsloniete || {}).filter(k => k.split('/')[0] === S.widok).sort().join()}|${st.quiz?.idx}|${st.quiz?.faza}`;
  if (sig !== S.sigAnim) { if (S.sigAnim != null) pulsuj(main); S.sigAnim = sig; }
  renderStepper();
  const p = $('#pkt');
  if (p) p.textContent = calk(punkty(uid(), S.odp, stan()));
}

/* ───────────── komponenty ───────────── */
function radio(nazwa, opcje, onPick, { legend, klasa = '' } = {}) {
  const inputs = [];
  const fs = h(`fieldset.choices${klasa ? '.' + klasa : ''}`,
    legend ? h('legend.sr-only', legend) : null,
    opcje.map((o, i) => {
      const inp = h('input', { type: 'radio', name: nazwa, value: String(i), onchange: () => onPick(i) });
      inputs.push(inp);
      return h('label.opt', inp, h('span.opt-mark', { 'aria-hidden': 'true' }), h('span.opt-text', o));
    }));
  fs.sync = (wybrana, { zablokuj = false, dobra = null } = {}) => {
    inputs.forEach((inp, i) => {
      inp.checked = wybrana === i;
      inp.disabled = zablokuj;
      const l = inp.parentElement;
      l.classList.toggle('correct', dobra === i);
      l.classList.toggle('wrong', dobra != null && wybrana === i && dobra !== i);
    });
  };
  return fs;
}

const feedback = (ok, tytul, tekst) => h(`div.feedback.${ok === true ? 'ok' : ok === false ? 'bad' : 'info'}`,
  h('p.fb-title', ok === true ? ikona('check') : ok === false ? ikona('x') : ikona('bulb'), ' ', tytul),
  tekst ? h('p', tekst) : null);

const statusStopki = (el, ok, tekstOk, tekstCzeka) => {
  el.textContent = ok ? tekstOk : tekstCzeka;
};

/* ───────────── etapy ───────────── */
const STAGES = {
  start(body, stopka) {
    // Krok 1: dobrowolna ankieta (można pominąć). Krok 2: dwa pytania do wszystkich.
    const krok1 = h('section.card');
    const krok2 = h('section.card', { hidden: true });
    const wynik = h('div');
    body.append(h('p.lead', 'Zanim zaczniemy: krótka ankieta. Jest dobrowolna i nie ma za nią punktów.'), krok1, krok2, wynik);
    let formularz = false;
    const wybory = {};
    const pokazFormularz = () => {
      const pola = START.dobrowolna.map(q => {
        const r = radio(`dobr-${q.id}`, q.o, i => { wybory[q.id] = i; }, { legend: q.t, klasa: 'seg' });
        return h('div', h('p.strong', { 'aria-hidden': 'true' }, q.t), r);
      });
      const blad = h('p.form-error', { role: 'alert', hidden: true });
      clear(krok1, h('h3', `${START.tytul} (dobrowolna)`), h('p.muted', '6 pytań, ok. 2 minut.'),
        h('form.survey-pick', { onsubmit: e => {
          e.preventDefault();
          const brak = START.dobrowolna.filter(q => wybory[q.id] == null);
          if (brak.length) { blad.textContent = `Brakuje odpowiedzi: ${brak.length}.`; blad.hidden = false; return; }
          // zapisujemy tylko to, co analizujemy (minimalizacja danych); pytania tła służą jako kamuflaż
          ustaw('start', { udzial: true, y: wybory.y, k: wybory.k, t: TS }).then(ok => ok && toast('Dziękujemy za wypełnienie ankiety!', 'ok'));
        } }, pola, blad, h('div.actions', h('button.btn.primary', { type: 'submit' }, 'Wyślij ankietę'), h('button.btn.ghost', { type: 'button', onclick: () => { formularz = false; ustaw('start', { udzial: false, t: TS }); } }, 'Jednak pomijam'))));
    };
    const renderKrok1 = m => {
      if (formularz && !m?.udzial) return;
      if (m?.udzial === true) return clear(krok1, h('h3', `${START.tytul} (dobrowolna)`), feedback(true, 'Dziękujemy, ankieta wysłana.', null));
      if (m?.udzial === false) return clear(krok1, h('h3', `${START.tytul} (dobrowolna)`), h('p', 'W porządku, ankietę pominięto.'),
        jawne('start') ? null : h('button.btn.small.ghost', { type: 'button', onclick: () => { formularz = true; pokazFormularz(); } }, 'Jednak wypełnię'));
      clear(krok1, h('h3', `${START.tytul} (dobrowolna)`),
        h('p', '6 krótkich pytań o to, jak korzystasz z internetu, ok. 1–2 minut. Możesz ją pominąć.'),
        h('div.actions', h('button.btn.primary', { type: 'button', onclick: () => { formularz = true; pokazFormularz(); } }, 'Wypełnię'),
          h('button.btn.ghost', { type: 'button', onclick: () => ustaw('start', { udzial: false, t: TS }) }, 'Nie, dziękuję')));
    };
    const rY = radio('k2-y', START.opcjeY, i => zapisz('start2', { y: i }), { legend: START.pytanie, klasa: 'seg' });
    const rK = radio('k2-k', START.opcjeK, i => zapisz('start2', { k: i }), { legend: START.kontrolne, klasa: 'seg' });
    krok2.append(h('p.eyebrow', 'Pytanie do wszystkich'), h('h3', 'Dwa pytania, 10 sekund. Odpowiadają wszyscy na sali.'),
      h('div.stack', h('div', h('p.strong', START.pytanie), rY), h('div', h('p.strong', START.kontrolne), rK)));
    return {
      update() {
        const m = moje('start');
        const m2 = moje('start2') || {};
        const j = jawne('start');
        renderKrok1(m);
        const otwarty2 = S.solo ? m?.udzial != null : !!stan().krok2;
        krok2.hidden = !otwarty2;
        rY.sync(m2.y ?? null, { zablokuj: j }); rK.sync(m2.k ?? null, { zablokuj: j });
        clear(wynik);
        if (j && !S.solo) wynik.append(h('div.card', porownanie(ctx())));
        else if (S.solo && m2.y != null && m2.k != null) wynik.append(feedback(null, 'Na czym polega ten eksperyment?', START.wyjasnienie));
        const gotowe = m2.y != null && m2.k != null;
        statusStopki(stopka, gotowe, S.solo ? 'Gotowe.' : 'Dziękujemy! Wyniki całej sali pokażemy na końcu zajęć.',
          otwarty2 ? 'Odpowiedz na dwa pytania do wszystkich.' : m?.udzial != null ? 'Za chwilę prowadzący zadadzą jeszcze jedno pytanie do wszystkich.' : 'Zdecyduj, czy chcesz wypełnić krótką ankietę.');
      },
    };
  },

  liczby(body, stopka) {
    body.append(h('p.lead', 'Przy każdym pytaniu wybierz jeden przedział. Odpowiedź odsłonimy po głosowaniu.'));
    const wiersze = LICZBY.pytania.map(q => {
      const r = radio(`liczby-${q.id}`, LICZBY.przedzialy, i => zapisz('liczby', { [q.id]: i }), { legend: q.tekst, klasa: 'row4' });
      const fb = h('div');
      const wyn = h('div');
      body.append(h('section.card.question', h('h3', h('span.tag', q.id), ' ', q.tekst), r, fb, wyn));
      return { q, r, fb, wyn };
    });
    return {
      update() {
        const m = moje('liczby') || {};
        for (const { q, r, fb, wyn } of wiersze) {
          const j = jawne('liczby', q.id);
          r.sync(m[q.id] ?? null, { zablokuj: j, dobra: j ? q.dobra : null });
          clear(fb); clear(wyn);
          if (j) {
            fb.append(feedback(m[q.id] === q.dobra, `${q.wynik} (${q.zrodlo})`, q.komentarz));
            wyn.append(skalaLiczby(q, { glosy: S.solo ? null : glosyLiczby(q.id), moja: m[q.id] ?? null }));
            if (!S.solo) wyn.append(h('details.class-results', h('summary', 'Jak głosowała sala (słupki)'), wynikiEtapuJeden('liczby', q.id)));
          }
        }
        const n = Object.keys(m).length;
        statusStopki(stopka, n === 3, 'Wszystkie odpowiedzi zapisane.', `Odpowiedzi: ${n} z 3.`);
      },
    };
  },

  couper(body, stopka) {
    const mapaBox = h('div');
    body.append(
      h('p.lead', 'Dla każdego badania: probabilistyczne czy nie? Który typ według Coupera (1–8)? Pracujcie w parach.'),
      h('details.cheat', { open: true }, h('summary', 'Ściąga: typologia Coupera (2000). Po omówieniu badania pojawią się na mapie.'), mapaBox));
    const wiersze = KLASYFIKACJA.map(c => {
      const prob = radio(`z2p-${c.id}`, ['Probabilistyczne', 'Nieprobabilistyczne'], i => zapisz('couper', { [`${c.id}/p`]: i === 0 }), { legend: `Badanie ${c.id}: rodzaj doboru`, klasa: 'seg' });
      const sel = h('select', { 'aria-label': `Badanie ${c.id}: typ Coupera`, onchange: e => zapisz('couper', { [`${c.id}/t`]: e.target.value ? Number(e.target.value) : null }) },
        h('option', { value: '' }, 'Typ Coupera…'),
        h('optgroup', { label: 'Nieprobabilistyczne' }, COUPER.filter(t => !t.prob).map(t => h('option', { value: t.t }, `${t.t}. ${t.nazwa}`))),
        h('optgroup', { label: 'Probabilistyczne' }, COUPER.filter(t => t.prob).map(t => h('option', { value: t.t }, `${t.t}. ${t.nazwa}`))));
      const fb = h('div');
      body.append(h('section.card.question.case', h('h3', h('span.tag', c.id), ' ', c.opis), h('div.case-controls', prob, sel), fb));
      return { c, prob, sel, fb };
    });
    return {
      update() {
        const m = moje('couper') || {};
        let n = 0;
        for (const { c, prob, sel, fb } of wiersze) {
          const a = m[c.id] || {};
          const j = jawne('couper', c.id);
          if (a.p != null && a.t != null) n++;
          prob.sync(a.p == null ? null : a.p ? 0 : 1, { zablokuj: j, dobra: j ? (c.prob ? 0 : 1) : null });
          if (document.activeElement !== sel) sel.value = a.t ?? '';
          sel.disabled = j;
          sel.classList.toggle('correct', j && Number(a.t) === c.typ);
          sel.classList.toggle('wrong', j && a.t != null && Number(a.t) !== c.typ);
          clear(fb);
          if (j) fb.append(feedback(a.p === c.prob && Number(a.t) === c.typ, c.klucz, c.why));
        }
        const przyp = {};
        for (const { c } of wiersze) if (jawne('couper', c.id)) (przyp[c.typ] = przyp[c.typ] || []).push(c.id);
        clear(mapaBox, mapaCoupera({ przypisania: przyp }));
        statusStopki(stopka, n === KLASYFIKACJA.length, 'Wszystkie badania sklasyfikowane.', `Sklasyfikowane: ${n} z ${KLASYFIKACJA.length}.`);
      },
    };
  },

  zrodla(body, stopka) {
    const lejekBox = h('div');
    body.append(h('p.lead', 'Gdzie gubimy populację? Pokrycie, dobór, braki odpowiedzi czy pomiar? Po omówieniu numery sytuacji trafią w odpowiednie miejsce lejka.'), lejekBox);
    const wiersze = ZRODLA.map((s, k) => {
      const r = radio(`zrodla-${s.id}`, BLEDY, i => zapisz('zrodla', { [s.id]: i }), { legend: s.opis, klasa: 'row4' });
      const fb = h('div');
      body.append(h('section.card.question', h('h3', h('span.tag', String(k + 1)), ' ', s.opis), r, fb));
      return { s, r, fb };
    });
    return {
      update() {
        const m = moje('zrodla') || {};
        for (const { s, r, fb } of wiersze) {
          const j = jawne('zrodla', s.id);
          r.sync(m[s.id] ?? null, { zablokuj: j, dobra: j ? s.dobra : null });
          clear(fb);
          if (j) fb.append(feedback(m[s.id] === s.dobra, s.klucz, s.why));
        }
        const przyp = {};
        ZRODLA.forEach((x, k) => { if (jawne('zrodla', x.id)) (przyp[x.dobra] = przyp[x.dobra] || []).push(String(k + 1)); });
        clear(lejekBox, lejekTSE({ przypisania: przyp }));
        const n = Object.keys(m).length;
        statusStopki(stopka, n === ZRODLA.length, 'Wszystkie odpowiedzi zapisane.', `Odpowiedzi: ${n} z ${ZRODLA.length}.`);
      },
    };
  },

  obciazenie(body, stopka) {
    body.append(h('p.lead', `Trzy sondaże zadają to samo pytanie: ${OBCIAZENIE.pytanie} Ułóżcie je od najbardziej do najmniej obciążonego.`),
      h('div.grid-3', OBCIAZENIE.sondaze.map(s => h('div.card.survey', h('p.eyebrow', `Sondaż ${s.id}`), h('p.survey-n', `N = ${calk(s.n)}`), h('p', s.opis)))));
    const rNaj = radio('obciazenie-naj', ['A', 'B', 'C'], i => zapisz('obciazenie', { naj: 'ABC'[i] }), { legend: 'Najbardziej obciążony', klasa: 'seg' });
    const rMin = radio('obciazenie-min', ['A', 'B', 'C'], i => zapisz('obciazenie', { min: 'ABC'[i] }), { legend: 'Najmniej obciążony', klasa: 'seg' });
    const fb = h('div');
    body.append(h('section.card.question.grid-2',
      h('div', h('h3', 'Najbardziej obciążony'), rNaj),
      h('div', h('h3', 'Najmniej obciążony'), rMin)), fb);

    // Część 2: sprawdzenie w symulatorze
    const simBox = h('section.card.sim-z4');
    body.append(simBox);
    let wynik = null;
    const uruchom = () => {
      wynik = Object.fromEntries(['A', 'B', 'C'].map(id => [id, SIM.sondazZ4(id)]));
      ustaw('symulacje', { A: wynik.A.est, B: wynik.B.est, C: wynik.C.est, t: TS });
      rysujSim();
    };
    const rysujSim = () => {
      const odbl = jawne('obciazenie');
      clear(simBox,
        h('h3', 'Sprawdź w symulatorze'),
        h('p', `Populacja: ${calk(SIM.N)} dorosłych. Struktura wieku i korzystanie z AI jak w arkuszu 3 w Excelu. Każde kliknięcie to nowe losowanie, a wynik trafia na ekran sali.`),
        !odbl ? h('p.muted', ikona('lock'), ' Odblokuje się po odsłonięciu odpowiedzi.') : null,
        odbl ? h('div.sub-block', h('h4', 'Kto odpowiada w każdym sondażu?'), h('p.muted', 'Wartości oczekiwane dla mechanizmów doboru z tego zadania: struktura wieku odpowiadających i wynik na tle prawdy.'), skladSondazy()) : null,
        odbl ? h('button.btn.primary', { type: 'button', onclick: uruchom }, ikona('play'), wynik ? ' Przeprowadź jeszcze raz' : ' Przeprowadź trzy sondaże') : null,
        odbl && wynik ? h('div.sim-results',
          h('div.grid-3', ['A', 'B', 'C'].map(id => {
            const w = wynik[id];
            return h('div.stat', h('p.eyebrow', `Sondaż ${id}`), h('p.stat-big', proc(w.est)),
              h('p.muted', `odpowiedzi: ${calk(w.n)} · błąd ${w.blad >= 0 ? '+' : ''}${pl(w.blad * 100, 1)} pkt`));
          })),
          wykresSymulacji([{ A: wynik.A.est, B: wynik.B.est, C: wynik.C.est }]),
          h('p.note', `Prawda w populacji: ${proc(SIM.PRAWDA)}. Na ekranie widać wyniki wszystkich osób: A trafia zawsze w to samo, ale złe miejsce.`)) : null);
    };
    // Część 3: laboratorium swobodne
    body.append(laboratoriumSwobodne());
    return {
      update() {
        const m = moje('obciazenie') || {};
        const j = jawne('obciazenie');
        rNaj.sync(m.naj ? 'ABC'.indexOf(m.naj) : null, { zablokuj: j, dobra: j ? 0 : null });
        rMin.sync(m.min ? 'ABC'.indexOf(m.min) : null, { zablokuj: j, dobra: j ? 2 : null });
        clear(fb);
        if (j) fb.append(feedback(m.naj === 'A' && m.min === 'C', OBCIAZENIE.klucz, OBCIAZENIE.why));
        rysujSim();
        statusStopki(stopka, !!(m.naj && m.min), j ? 'Teraz uruchom symulację i porównaj z resztą sali.' : 'Głos zapisany. Czekamy na odsłonięcie odpowiedzi.', 'Wybierz najbardziej i najmniej obciążony sondaż.');
      },
    };
  },

  flagi(body, stopka) {
    body.append(h('p.lead', 'Kliknij każdy fragment notki, który jest czerwoną flagą. Potem zaznacz, czego w niej brakuje. Szukajcie co najmniej pięciu.'));
    const spany = {};
    const fragment = cz => {
      const id = cz.f || cz.n;
      if (!id) return cz.t;
      const b = h('button.flag', { type: 'button', 'aria-pressed': 'false', onclick: () => {
        if (jawne('flagi')) return;
        const m = moje('flagi') || {};
        zapisz('flagi', { [`f/${id}`]: m.f?.[id] ? null : true });
      } }, cz.t);
      spany[id] = b;
      return b;
    };
    const notka = h('div.card.article',
      h('p.eyebrow', 'Fikcyjny przykład'),
      h('h3.article-title', FLAGI.naglowek.map(fragment)),
      h('p', FLAGI.tresc.map(fragment)));
    const braki = FLAGI.braki.map(b => {
      const inp = h('input', { type: 'checkbox', onchange: e => zapisz('flagi', { [`b/${b.id}`]: e.target.checked || null }) });
      return { b, inp, l: h('label.check', inp, ' ', b.t) };
    });
    const sprawdz = S.solo ? h('button.btn.primary', { type: 'button', onclick: () => zapisz('flagi', { sprawdzone: true }) }, 'Sprawdź') : null;
    const fb = h('div');
    body.append(...[notka, h('fieldset.card.question', h('legend', 'Czego brakuje w notce?'), h('div.checks', braki.map(x => x.l))), sprawdz, fb].filter(Boolean));
    return {
      update() {
        const m = moje('flagi') || {};
        const j = jawne('flagi');
        let n = 0;
        for (const [id, b] of Object.entries(spany)) {
          const zazn = !!m.f?.[id];
          b.setAttribute('aria-pressed', String(zazn));
          b.disabled = j;
          const flaga = !!FLAGI.flagi[id];
          if (zazn) n++;
          b.classList.toggle('found', j && flaga && zazn);
          b.classList.toggle('missed', j && flaga && !zazn);
          b.classList.toggle('wrong', j && !flaga && zazn);
        }
        for (const { b, inp, l } of braki) {
          inp.checked = !!m.b?.[b.id]; inp.disabled = j;
          l.classList.toggle('correct', j && b.brak);
          l.classList.toggle('wrong', j && !b.brak && inp.checked);
        }
        if (sprawdz) sprawdz.hidden = j;
        clear(fb);
        if (j) {
          fb.append(h('div.feedback.info', h('p.fb-title', ikona('bulb'), ' Flagi'),
            h('ul.plain', Object.entries(FLAGI.flagi).map(([id, f]) => h(`li.${m.f?.[id] ? 'ok' : 'miss'}`, m.f?.[id] ? ikona('check') : ikona('x'), ' ', h('b', `${f.nr === 'bonus' ? 'Bonus' : f.nr + '.'} ${f.nazwa}: `), f.opis)),
              Object.entries(FLAGI.neutralne).filter(([id]) => m.f?.[id]).map(([, t]) => h('li.miss', ikona('x'), ' ', h('b', 'To nie był błąd: '), t)),
              h('li', h('b', '5. '), FLAGI.podsumowanie))));
        }
        statusStopki(stopka, n >= 5, `Zaznaczone fragmenty: ${n}.`, `Zaznaczone fragmenty: ${n}.`);
      },
    };
  },

  excel(body, stopka) {
    body.append(
      h('div.card.download',
        h('div', h('h3', 'Plik do zadania'), h('p', 'Żółte komórki uzupełniacie formułami. Nazwy funkcji polskiego Excela są w arkuszu „Instrukcja”. Pracujcie w parach.')),
        h('a.btn.primary', { href: EXCEL.plik, download: '' }, ikona('download'), ' Pobierz Sondaze_zadanie_studenci.xlsx')),
      h('p.lead', 'Zgłoś wyniki z arkuszy. Sprawdzimy je od razu; poprawne wartości i wnioski pokażemy w omówieniu.'));
    const TEMATY = { 'Arkusz 1 · 3 min': 'Paradoks dużych danych', 'Arkusz 2 · 4 min': 'Dobór kwotowy', 'Arkusz 3 · 8 min': 'Wagi i efekt schematu (sondaż o AI, N = 500)', 'Bonus dla szybszych': 'Czyszczenie danych' };
    const pola = [];
    for (const g of [...new Set(EXCEL.arkusze.map(a => a.g))]) {
      const pozycje = EXCEL.arkusze.filter(a => a.g === g).map(a => {
        const inp = h('input', { inputmode: 'decimal', autocomplete: 'off', id: `excel-${a.id}`, 'aria-describedby': `excel-${a.id}-st`,
          onchange: e => zapisz('excel', { [a.id]: e.target.value.trim() || null }) });
        const st = h('span.field-status', { id: `excel-${a.id}-st` });
        const wyj = h('p.note', { hidden: true });
        pola.push({ a, inp, st, wyj });
        return h('div.field.sheet-field', h('label', { for: `excel-${a.id}` }, a.pytanie), h('div.inline', inp, st), wyj);
      });
      const temat = TEMATY[g];
      body.append(h('section.card.sheet',
        h('div.sheet-head', h('p.eyebrow', g), h('h3', temat),
          h('button.btn.small.ghost', { type: 'button', onclick: () => zapytajAsystenta(`Utknąłem w zadaniu z Excela (${g}: ${temat}). Jak to policzyć krok po kroku?`) }, ikona('chat'), ' Podpowiedź')),
        h('div.sheet-grid', pozycje)));
    }
    const pokaz = S.solo ? h('button.btn.ghost', { type: 'button', onclick: () => zapisz('excel', { pokaz: true }) }, 'Pokaż omówienie') : null;
    const kalk = h('div');
    const fx = formulyKrokPoKroku(FORMULY);
    let fxJawne = null;
    body.append(fx.el, h('div.actions', pokaz), kalk);
    return {
      update() {
        const m = moje('excel') || {};
        const j = jawne('excel');
        let ok = 0;
        for (const { a, inp, st, wyj } of pola) {
          if (document.activeElement !== inp) inp.value = m[a.id] ?? '';
          const r = sprawdzExcel(a.id, m[a.id]);
          if (r) ok++;
          st.className = `field-status ${r === true ? 'ok' : r === false ? 'bad' : ''}`;
          clear(st, r === true ? [ikona('check'), ' dobrze'] : r === false ? [ikona('x'), ' jeszcze nie'] : '');
          wyj.hidden = !j;
          if (j) wyj.textContent = `Wynik: ${a.fmt === 'proc' ? pl(a.wynik, 1) + '%' : a.fmt === 'dec' ? pl(a.wynik, 2) : calk(a.wynik)}. ${a.wyjasnienie}`;
        }
        if (pokaz) pokaz.hidden = j;
        if (j !== fxJawne) { fxJawne = j; fx.ustaw(j); }
        if (j && !kalk.firstChild) kalk.append(kalkulatorWag());
        statusStopki(stopka, ok === EXCEL.arkusze.length, 'Wszystko się zgadza. Brawo!', `Poprawne: ${ok} z ${EXCEL.arkusze.length}.`);
      },
    };
  },

  napraw(body, stopka) {
    body.append(h('p.lead', 'Popraw trzy pytania. Doktor pytań podpowiada na bieżąco, a prowadzący mogą pokazać Wasze poprawki na ekranie.'));
    const karty = NAPRAW.map(q => {
      const fq = h('textarea', { rows: 2, maxLength: 300, 'aria-label': `Twoja wersja pytania ${q.id}` });
      const fa = h('input', { maxLength: 200, placeholder: 'Odpowiedzi oddziel ukośnikiem /', 'aria-label': `Odpowiedzi do pytania ${q.id}` });
      const diag = h('ul.diag', { 'aria-live': 'polite' });
      const odsw = () => clear(diag, diagnoza(fq.value, fa.value).map(d => h(`li.${d.typ}`, h('b', d.tytul), ' ', d.opis)));
      fq.addEventListener('input', odsw); fa.addEventListener('input', odsw);
      const fb = h('div');
      body.append(h('section.card.question.fix',
        h('div.fix-before', h('p.eyebrow', `Pytanie ${q.id} · przed`), h('p.bad', `„${q.pytanie}”`), h('p.muted', q.odp)),
        h('div.fix-after', h('p.eyebrow', 'Po poprawce'), fq, fa, diag), fb));
      return { q, fq, fa, diag, fb, odsw };
    });
    const wyslij = h('button.btn.primary', { type: 'button', onclick: () => {
      const v = { t: TS };
      for (const k of karty) v[k.q.id] = { q: k.fq.value.trim().slice(0, 300), a: k.fa.value.trim().slice(0, 200) };
      if (!karty.some(k => k.fq.value.trim())) return toast('Wpisz poprawioną wersję co najmniej jednego pytania.', 'info');
      ustaw('napraw', v).then(ok => ok && toast('Poprawki wysłane.', 'ok'));
    } }, ikona('send'), ' Wyślij poprawki');
    body.append(h('div.actions', wyslij), h('details.card.doctor', h('summary', 'Doktor pytań do Twojej własnej ankiety (np. do pracy dyplomowej)'), doktor()));
    let zaladowane = false;
    return {
      update() {
        const m = moje('napraw');
        const j = jawne('napraw');
        if (m && !zaladowane) { for (const k of karty) { k.fq.value = m[k.q.id]?.q || ''; k.fa.value = m[k.q.id]?.a || ''; k.odsw(); } zaladowane = true; }
        if (!zaladowane) { karty.forEach(k => k.odsw()); zaladowane = true; }
        for (const k of karty) { clear(k.fb); if (j) k.fb.append(feedback(null, k.q.diagnoza, k.q.lepiej)); }
        wyslij.textContent = ''; wyslij.append(ikona('send'), m ? ' Wyślij ponownie' : ' Wyślij poprawki');
        statusStopki(stopka, !!m, 'Poprawki wysłane.', 'Poprawki nie zostały jeszcze wysłane.');
      },
    };
  },

  dane(body, stopka) {
    body.append(h('p.lead', 'Sprawdzasz dane z ankiety internetowej. Przy każdej osobie zdecyduj: zostawić odpowiedzi czy usunąć je z analizy.'),
      h('p.notice', ikona('bulb'), ' ', DANE.kontekst));
    const karty = DANE.profile.map(x => {
      const r = radio(`dane-${x.id}`, DANE.opcje, i => zapisz('dane', { [x.id]: i }), { legend: `Respondent ${x.id}`, klasa: 'seg' });
      const fb = h('div');
      body.append(h('section.card.question.case.resp-card', h('h3', h('span.tag', x.id), ' Respondent ', x.id), kartaRespondenta(x), h('p.resp-opis', x.opis), r, fb));
      return { x, r, fb };
    });
    const wniosek = h('div');
    body.append(wniosek);
    return {
      update() {
        const m = moje('dane') || {};
        const j = jawne('dane');
        for (const { x, r, fb } of karty) {
          const dobra = x.usun ? 1 : 0;
          r.sync(m[x.id] ?? null, { zablokuj: j, dobra: j ? dobra : null });
          clear(fb);
          if (j) fb.append(feedback(m[x.id] === dobra, x.usun ? 'Usuń' : 'Zostaw', x.why));
        }
        clear(wniosek, j ? feedback(null, 'Wniosek', DANE.wniosek) : null);
        const n = Object.keys(m).length;
        statusStopki(stopka, n === DANE.profile.length, j ? 'Porównaj swoje decyzje z kluczem.' : 'Decyzje zapisane. Czekamy na omówienie.', `Zdecydowano: ${n} z ${DANE.profile.length}.`);
      },
    };
  },

  kolejnosc(body, stopka) {
    body.append(h('p.lead', 'Ułóż bloki ankiety do pracy dyplomowej we właściwej kolejności. Użyj strzałek, aby przesuwać bloki w górę i w dół.'));
    const lista = h('ol.order-list', { 'aria-label': 'Kolejność bloków ankiety' });
    const fb = h('div');
    const sprawdz = S.solo ? h('button.btn.primary', { type: 'button', onclick: () => zapisz('kolejnosc', { sprawdzone: true }) }, 'Sprawdź') : null;
    body.append(h('div.card', lista), h('div.actions', sprawdz), fb);
    const tekst = id => KOLEJNOSC.bloki.find(b => b.id === id)?.t || id;
    let kolej = null;
    const zapiszKolej = () => zapisz('kolejnosc', { o: kolej.join(',') });
    const przesun = (i, d) => {
      const j2 = i + d;
      if (j2 < 0 || j2 >= kolej.length) return;
      [kolej[i], kolej[j2]] = [kolej[j2], kolej[i]];
      zapiszKolej();
      rysuj();
      lista.querySelectorAll('li')[j2]?.querySelector(d < 0 ? '.up' : '.down')?.focus();
    };
    const rysuj = () => {
      const j = jawne('kolejnosc');
      clear(lista, kolej.map((id, i) => h(`li.order-item${j ? (kolejnoscPoprawna[i] === id ? '.ok' : '.bad') : ''}`,
        h('span.order-num', String(i + 1)), h('span.order-text', tekst(id)),
        j ? h('span.order-mark', kolejnoscPoprawna[i] === id ? ikona('check') : ikona('x'))
          : h('span.order-btns',
            h('button.btn.small.ghost.up', { type: 'button', disabled: i === 0, 'aria-label': `Przesuń w górę: ${tekst(id)}`, onclick: () => przesun(i, -1) }, '↑'),
            h('button.btn.small.ghost.down', { type: 'button', disabled: i === kolej.length - 1, 'aria-label': `Przesuń w dół: ${tekst(id)}`, onclick: () => przesun(i, 1) }, '↓')))));
    };
    return {
      update() {
        const m = moje('kolejnosc') || {};
        const j = jawne('kolejnosc');
        if (!kolej || j) kolej = typeof m.o === 'string' ? m.o.split(',') : [...KOLEJNOSC.poczatek];
        rysuj();
        if (sprawdz) sprawdz.hidden = j;
        clear(fb);
        if (j) {
          const t = trafieniaKolejnosci(kolej.join(','));
          fb.append(feedback(t === kolejnoscPoprawna.length, `Na właściwym miejscu: ${t} z ${kolejnoscPoprawna.length}`, KOLEJNOSC.why),
            h('div.card', h('h3', 'Poprawna kolejność'), h('ol', kolejnoscPoprawna.map(id => h('li', tekst(id))))));
        }
        statusStopki(stopka, !!m.o, 'Kolejność zapisana.', 'Przesuń bloki strzałkami. Każda zmiana zapisuje się sama.');
      },
    };
  },

  narzedzia(body, stopka) {
    body.append(h('p.lead', 'Do każdej sytuacji dobierz darmowe narzędzie ze slajdu.'));
    const wiersze = NARZEDZIA.sytuacje.map((x, k) => {
      const sel = h('select', { 'aria-label': `Sytuacja ${k + 1}: narzędzie`, onchange: e => zapisz('narzedzia', { [x.id]: e.target.value === '' ? null : Number(e.target.value) }) },
        h('option', { value: '' }, 'Wybierz narzędzie…'), NARZEDZIA.opcje.map((o, i) => h('option', { value: i }, o)));
      const fb = h('div');
      body.append(h('section.card.question', h('h3', h('span.tag', String(k + 1)), ' ', x.opis), sel, fb));
      return { x, sel, fb };
    });
    body.append(h('p.note', NARZEDZIA.uwaga));
    return {
      update() {
        const m = moje('narzedzia') || {};
        const j = jawne('narzedzia');
        for (const { x, sel, fb } of wiersze) {
          if (document.activeElement !== sel) sel.value = m[x.id] ?? '';
          sel.disabled = j;
          sel.classList.toggle('correct', j && m[x.id] === x.dobra);
          sel.classList.toggle('wrong', j && m[x.id] != null && m[x.id] !== x.dobra);
          clear(fb);
          if (j) fb.append(feedback(m[x.id] === x.dobra, NARZEDZIA.opcje[x.dobra], x.why));
        }
        const n = Object.keys(m).length;
        statusStopki(stopka, n === NARZEDZIA.sytuacje.length, 'Wszystkie sytuacje mają narzędzie.', `Wybrano: ${n} z ${NARZEDZIA.sytuacje.length}.`);
      },
    };
  },

  ai(body, stopka) {
    body.append(h('p.lead', 'Czy takie użycie AI pomaga w badaniu, czy szkodzi jakości danych?'));
    const wiersze = AI_ANKIETA.sytuacje.map((x, k) => {
      const r = radio(`ai-${x.id}`, AI_ANKIETA.opcje, i => zapisz('ai', { [x.id]: i }), { legend: x.opis, klasa: 'seg' });
      const fb = h('div');
      body.append(h('section.card.question', h('h3', h('span.tag', String(k + 1)), ' ', x.opis), r, fb));
      return { x, r, fb };
    });
    return {
      update() {
        const m = moje('ai') || {};
        const j = jawne('ai');
        for (const { x, r, fb } of wiersze) {
          r.sync(m[x.id] ?? null, { zablokuj: j, dobra: j ? x.dobra : null });
          clear(fb);
          if (j) fb.append(feedback(m[x.id] === x.dobra, AI_ANKIETA.opcje[x.dobra], x.why));
        }
        const n = Object.keys(m).length;
        statusStopki(stopka, n === AI_ANKIETA.sytuacje.length, 'Odpowiedzi zapisane.', `Odpowiedzi: ${n} z ${AI_ANKIETA.sytuacje.length}.`);
      },
    };
  },

  quiz(body, stopka) {
    const box = h('div.quiz');
    body.append(box);
    if (S.solo) return quizSolo(box, stopka);
    let klucz = '';
    let wybrano = null;
    const odpowiedz = (idx, i) => {
      if (wybrano != null) return;
      wybrano = i;
      S.db.set(`odpowiedzi/quiz/${quizId(idx)}/${uid()}`, { a: i, t: TS });
      render(true);
    };
    const licznik = h('p.timer', { 'aria-live': 'off' });
    const render = (wymus = false) => {
      const st = stan(), q = st.quiz;
      const k = `${q?.idx}|${q?.faza}`;
      const mojaOdp = q ? S.odp?.quiz?.[quizId(q.idx)]?.[uid()] : null;
      if (!wymus && k === klucz && (mojaOdp?.a ?? null) === wybrano) return;
      klucz = k; wybrano = mojaOdp?.a ?? null;
      if (!q || q.faza == null) {
        clear(box, h('div.card.center-block', h('p.big-number', `${QUIZ.length}`), h('p', 'pytań ze wszystkich części prezentacji'), h('p.muted', 'Gramy indywidualnie. Liczy się poprawność i szybkość: od 500 do 1000 punktów za dobrą odpowiedź.')));
        return;
      }
      if (q.faza === 'ranking' || q.faza === 'koniec') {
        const r = ranking(S.uczestnicy, S.odp, st);
        const moje = r.findIndex(x => x.uid === uid());
        clear(box, h('div.card.center-block', h('p.eyebrow', q.faza === 'koniec' ? 'Koniec quizu' : 'Ranking'),
          h('p.big-number', moje >= 0 ? `${moje + 1}.` : '–'), h('p', `miejsce na ${r.length} · ${calk(r[moje]?.pkt || 0)} pkt`)),
          h('div.card', h('h3', 'Czołówka'), h('ol.leader', r.slice(0, 5).map(x => h(`li${x.uid === uid() ? '.me' : ''}`, h('span', x.nick), h('span', `${calk(x.pkt)} pkt`))))));
        return;
      }
      const pyt = QUIZ[q.idx];
      const wynik = q.faza === 'wynik';
      const przyciski = pyt.a.map((a, i) => h(`button.qa.qa${i}`, {
        type: 'button', disabled: wybrano != null || wynik, 'aria-pressed': String(wybrano === i), onclick: () => odpowiedz(q.idx, i),
        class: wynik ? (i === pyt.ok ? 'right' : wybrano === i ? 'wrong' : 'dim') : '',
      }, h('b', 'ABCD'[i]), h('span', a)));
      const start = st.quizStarty?.[quizId(q.idx)];
      clear(box,
        h('div.quiz-head', h('p.eyebrow', `Pytanie ${q.idx + 1} z ${QUIZ.length}`), wynik ? null : licznik),
        h('h3.quiz-q', pyt.q),
        h('div.quiz-answers', przyciski),
        wynik ? feedback(wybrano === pyt.ok, wybrano === pyt.ok ? `Dobrze! +${punktyQuiz(mojaOdp, start, pyt.czas)} pkt` : wybrano == null ? 'Brak odpowiedzi' : 'Niestety nie', `Poprawna odpowiedź: ${'ABCD'[pyt.ok]}. ${pyt.a[pyt.ok]}`)
          : wybrano != null ? h('p.muted.center', 'Odpowiedź przyjęta. Czekamy na pozostałych…') : null);
    };
    return {
      update() { render(); },
      tick() {
        const st = stan(), q = st.quiz;
        if (!q || q.faza !== 'pytanie') return;
        const start = st.quizStarty?.[quizId(q.idx)];
        if (!start) return;
        const zostalo = Math.max(0, Math.ceil(QUIZ[q.idx].czas - (S.db.now() - start) / 1000));
        licznik.textContent = `${zostalo} s`;
        licznik.classList.toggle('low', zostalo <= 5);
        if (zostalo === 0 && wybrano == null) $$all('.qa', box).forEach(b => { b.disabled = true; });
      },
    };
  },

  powrot(body, stopka) {
    const box = h('div');
    body.append(box);
    return {
      update() {
        const st = stan();
        const r = ranking(S.solo ? { [uid()]: { nick: S.nick } } : S.uczestnicy, S.odp, st);
        const moje = r.findIndex(x => x.uid === uid());
        clear(box,
          !S.solo && jawne('start') ? h('div.card', porownanie(ctx())) : h('div.card', h('p', S.solo ? START.wyjasnienie : 'Prowadzący zaraz pokażą wynik eksperymentu z początku zajęć: ochotnicy kontra cała sala.')),
          h('div.card.center-block', h('p.eyebrow', 'Twój wynik'), h('p.big-number', `${calk(r[moje]?.pkt || 0)} pkt`), !S.solo ? h('p', `${moje + 1}. miejsce na ${r.length}`) : null),
          h('div.card', h('h3', 'Najważniejsze zdanie z zajęć'), h('p.lead', 'O reprezentatywności decyduje dobór próby, a nie internet ani liczba odpowiedzi.'),
            h('p', 'Chcesz poćwiczyć jeszcze raz? Wybierz „Ćwicz samodzielnie” na ekranie startowym.')));
        statusStopki(stopka, true, 'Dziękujemy za udział!', '');
      },
    };
  },
};
const $$all = (s, root) => [...root.querySelectorAll(s)];

function ctx() { return { stan: stan(), odp: S.odp, uczestnicy: S.uczestnicy, online: S.online }; }
function glosyLiczby(item) {
  const c = [0, 0, 0, 0];
  Object.values(S.odp?.liczby || {}).forEach(v => { if (Number.isInteger(v?.[item])) c[v[item]]++; });
  return c;
}
function wynikiEtapuJeden(zad, item) {
  const q = LICZBY.pytania.find(x => x.id === item);
  const c = glosyLiczby(item);
  const n = c.reduce((a, b) => a + b, 0);
  return h('div.bars', c.map((v, i) => h(`div.bar-row${i === q.dobra ? '.hi' : ''}`, h('span.bar-label', LICZBY.przedzialy[i]), h('span.bar-track', h('span.bar-fill', { style: { width: `${n ? (v / n) * 100 : 0}%` } })), h('span.bar-value', `${n ? Math.round((v / n) * 100) : 0}%`))));
}

/* ───────────── quiz samodzielny ───────────── */
function quizSolo(box, stopka) {
  S.quizSolo = S.quizSolo || { i: 0, quiz: null, starty: {} };
  const Q = S.quizSolo;
  const pokaz = () => {
    if (Q.i >= QUIZ.length) {
      Q.quiz = { idx: QUIZ.length - 1, faza: 'koniec' };
      const pk = punkty(uid(), S.odp, stan());
      clear(box, h('div.card.center-block', h('p.eyebrow', 'Koniec quizu'), h('p.big-number', `${calk(pk)} pkt`), h('p', 'łącznie ze wszystkich zadań'),
        h('button.btn.ghost', { type: 'button', onclick: () => { Q.i = 0; Q.quiz = null; Q.starty = {}; S.db.set('odpowiedzi/quiz', null).then(pokaz); } }, 'Zagraj jeszcze raz')));
      return;
    }
    const pyt = QUIZ[Q.i];
    Q.starty[quizId(Q.i)] = Date.now();
    Q.quiz = { idx: Q.i, faza: 'pytanie' };
    const fb = h('div');
    const przyciski = pyt.a.map((a, i) => h(`button.qa.qa${i}`, { type: 'button', onclick: () => {
      przyciski.forEach((b, k) => { b.disabled = true; b.classList.add(k === pyt.ok ? 'right' : k === i ? 'wrong' : 'dim'); });
      S.db.set(`odpowiedzi/quiz/${quizId(Q.i)}/${uid()}`, { a: i, t: Date.now() });
      Q.quiz = { idx: Q.i, faza: 'wynik' };
      clear(fb, feedback(i === pyt.ok, i === pyt.ok ? 'Dobrze!' : 'Niestety nie', `Poprawna odpowiedź: ${'ABCD'[pyt.ok]}. ${pyt.a[pyt.ok]}`),
        h('button.btn.primary', { type: 'button', onclick: () => { Q.i++; pokaz(); } }, Q.i + 1 < QUIZ.length ? 'Następne pytanie' : 'Zobacz wynik'));
      fb.querySelector('button')?.focus();
    } }, h('b', 'ABCD'[i]), h('span', a)));
    clear(box, h('div.quiz-head', h('p.eyebrow', `Pytanie ${Q.i + 1} z ${QUIZ.length}`)), h('h3.quiz-q', pyt.q), h('div.quiz-answers', przyciski), fb);
  };
  pokaz();
  return { update() { statusStopki(stopka, false, '', 'Tryb samodzielny: pytania bez limitu czasu.'); } };
}

/* ───────────── laboratorium swobodne (symulator) ───────────── */
function laboratoriumSwobodne() {
  const SHOW = 2000;
  const maska = new Uint8Array(SHOW);
  const metoda = h('select#lab-m', Object.entries(SIM.METODY).map(([k, m]) => h('option', { value: k }, m.nazwa)));
  metoda.value = 'link';
  const n = h('input#lab-n', { type: 'range', min: 100, max: 10000, step: 100, value: 1000 });
  const sila = h('input#lab-s', { type: 'range', min: 1, max: 5, step: 0.5, value: 2 });
  const waz = h('input#lab-w', { type: 'checkbox' });
  const nOut = h('output', { for: 'lab-n' }), sOut = h('output', { for: 'lab-s' });
  const opis = h('p.muted');
  const canvas = h('canvas.pop', { width: 600, height: 300, role: 'img', 'aria-label': 'Populacja: kropki to osoby, obwódką zaznaczone są osoby w próbie' });
  const wyniki = h('dl.stats');
  const hist = h('div.hist');
  let pi = null;
  const przelicz = () => { pi = SIM.probsFor(metoda.value, Number(n.value), Number(sila.value)); };
  const jeden = () => {
    if (!pi) przelicz();
    const r = SIM.jednaProba(pi, waz.checked, maska);
    rysuj();
    const st = (k, v, t) => h('div', { title: t || null }, h('dt', k), h('dd', v));
    clear(wyniki,
      st('Wynik sondażu', proc(r.est)), st('Prawda', proc(SIM.PRAWDA)),
      st('Błąd', `${r.blad >= 0 ? '+' : ''}${pl(r.blad * 100, 1)} pkt`),
      st('Margines błędu', `±${pl(r.margines * 100, 1)} pkt`, 'Klasyczny margines 95% (z deff po ważeniu)'),
      st('ρ (korelacja udziału z cechą)', pl(r.rho, 3)),
      st('Wart tyle, co próba losowa', `${calk(r.nEff)} os.`, 'Liczba osób z prostej próby losowej o takim samym błędzie'));
  };
  const rysuj = () => {
    const g = canvas.getContext('2d');
    const W = canvas.clientWidth || 600, H = canvas.clientHeight || 300, d = devicePixelRatio || 1;
    canvas.width = W * d; canvas.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
    const cols = Math.ceil(Math.sqrt(SHOW * W / H)), rows = Math.ceil(SHOW / cols), c = Math.min(W / cols, H / rows), r = c * 0.32;
    for (let i = 0; i < SHOW; i++) {
      const x = (i % cols) * c + c / 2, y = Math.floor(i / cols) * c + c / 2;
      g.beginPath(); g.arc(x, y, r, 0, 7);
      g.fillStyle = SIM.ai[i] ? '#17795A' : '#C9D6CF'; g.fill();
      if (maska[i]) { g.lineWidth = 1.6; g.strokeStyle = '#D98E04'; g.beginPath(); g.arc(x, y, r + 1.6, 0, 7); g.stroke(); }
    }
  };
  const powtorz = async btn => {
    btn.disabled = true;
    if (!pi) przelicz();
    const res = await SIM.powtorz(pi, waz.checked, 200, p => { btn.textContent = `Liczę… ${Math.round(p * 100)}%`; });
    btn.disabled = false; btn.textContent = 'Powtórz 200 razy';
    const pokr = res.filter(r => r.pokrywa).length / res.length;
    const vals = res.map(r => r.est);
    clear(hist, histogram(vals), h('p.note', `Margines błędu objął prawdę w ${proc(pokr, 0)} powtórzeń (powinien w ok. 95%). ${pokr < 0.8 ? 'Większa próba tylko zawęża margines wokół złego wyniku.' : 'Tak działa próba bez obciążenia.'}`));
  };
  const zmiana = () => {
    nOut.textContent = calk(Number(n.value)); sOut.textContent = `×${pl(Number(sila.value), 1)}`;
    opis.textContent = SIM.METODY[metoda.value].opis;
    sila.disabled = metoda.value === 'losowa';
    przelicz(); jeden(); clear(hist);
  };
  [metoda, n, sila, waz].forEach(el => el.addEventListener('input', debounce(zmiana, 120)));
  const btnPow = h('button.btn.ghost', { type: 'button', onclick: e => powtorz(e.currentTarget) }, 'Powtórz 200 razy');
  const det = h('details.card.lab',
    h('summary', 'Laboratorium swobodne: sam ustaw sondaż (wzór Menga w praktyce)'),
    h('div.lab-grid',
      h('div.lab-controls',
        h('div.field', h('label', { for: 'lab-m' }, 'Sposób doboru'), metoda, opis),
        h('div.field', h('label', { for: 'lab-n' }, 'Liczba odpowiedzi: ', nOut), n),
        h('div.field', h('label', { for: 'lab-s' }, 'Siła samoselekcji: ', sOut), sila),
        h('label.check', waz, ' Ważenie według wieku (poststratyfikacja)'),
        h('div.actions', h('button.btn.primary', { type: 'button', onclick: jeden }, 'Nowe losowanie'), btnPow)),
      h('div', canvas, h('p.legend', h('span.sw.ai'), ' korzysta z AI ', h('span.sw.no'), ' nie korzysta ', h('span.sw.in'), ' w próbie'), wyniki)),
    hist);
  det.addEventListener('toggle', () => { if (det.open && !pi) zmiana(); });
  return det;
}

function histogram(vals) {
  const lo = 0.2, hi = 0.9, B = 35, c = Array(B).fill(0);
  vals.forEach(v => { const k = Math.min(B - 1, Math.max(0, Math.floor(((v - lo) / (hi - lo)) * B))); c[k]++; });
  const m = Math.max(...c), W = 600, H = 150;
  const ns = 'http://www.w3.org/2000/svg';
  const el = (t, a, txt) => { const e = document.createElementNS(ns, t); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); if (txt) e.textContent = txt; return e; };
  const svg = el('svg', { viewBox: `0 0 ${W} ${H + 22}`, class: 'histogram', role: 'img', 'aria-label': `Rozkład 200 wyników na tle prawdy ${proc(SIM.PRAWDA)}` });
  c.forEach((v, i) => svg.append(el('rect', { x: (i * W) / B + 1, y: H - (v / m) * H, width: W / B - 2, height: (v / m) * H, class: 'hbar' })));
  const xt = ((SIM.PRAWDA - lo) / (hi - lo)) * W;
  svg.append(el('line', { x1: xt, x2: xt, y1: 0, y2: H, class: 'truth' }));
  for (let t = 0.3; t < 0.9; t += 0.1) svg.append(el('text', { x: ((t - lo) / (hi - lo)) * W, y: H + 18, 'text-anchor': 'middle', class: 'axis' }, `${Math.round(t * 100)}%`));
  return svg;
}

/* ───────────── kalkulator wag (po omówieniu Excela) ───────────── */
function kalkulatorWag() {
  const P = [25, 35, 40], Y = [70, 45, 15];
  let n = [250, 175, 75];
  const wyj = h('div');
  const suwaki = SIM.WIEK.map((w, i) => {
    const s = h('input', { type: 'range', min: 10, max: 600, step: 5, value: n[i], 'aria-label': `Liczba osób w próbie, wiek ${w}` });
    const o = h('output');
    s.addEventListener('input', () => { n[i] = Number(s.value); licz(); });
    return { s, o, row: h('div.field', h('label', `Wiek ${w}: `, o, ` (populacja ${P[i]}%, z AI ${Y[i]}%)`), s) };
  });
  const licz = () => {
    const N = n.reduce((a, b) => a + b, 0);
    const p = n.map(x => x / N), w = P.map((x, i) => x / 100 / p[i]);
    const bez = n.reduce((s, x, i) => s + x * Y[i], 0) / N;
    const zW = n.reduce((s, x, i) => s + x * w[i] * Y[i], 0) / n.reduce((s, x, i) => s + x * w[i], 0);
    const sw = n.reduce((s, x, i) => s + x * w[i], 0), sw2 = n.reduce((s, x, i) => s + x * w[i] * w[i], 0);
    const deff = N * sw2 / (sw * sw);
    suwaki.forEach((x, i) => { x.o.textContent = `${n[i]} os. · waga ${pl(w[i], 2)}`; });
    const st = (k, v) => h('div', h('dt', k), h('dd', v));
    const prawda = P.reduce((a, x, i) => a + (x / 100) * (Y[i] / 100), 0);
    clear(wyj,
      h('div.sklad.kw',
        h('div.sk-head', h('span'), h('span', 'Struktura wieku'), h('span', 'Odsetek „tak”')),
        h('div.sk-row', h('div.sk-lab', h('b', 'Twoja próba'), h('small', `${calk(N)} osób`)), pasekSkladu(p),
          skalaWyniku([{ v: bez / 100, klasa: 'raw', etykieta: 'bez wag' }, { v: zW / 100, klasa: 'final', etykieta: 'z wagami' }], { prawda })),
        h('div.sk-row', h('div.sk-lab', h('b', 'Populacja'), h('small', 'GUS')), pasekSkladu(P.map(x => x / 100)), skalaWyniku([], { prawda })),
        h('div.sk-foot', legendaWieku(), h('p.legend', h('span.sw.raw'), ' bez wag ', h('span.sw.final'), ' z wagami ', h('span.sw.truth'), ` prawda ${pl(prawda * 100, 1)}%`))),
      h('dl.stats', st('Bez wag', `${pl(bez, 1)}%`), st('Z wagami', `${pl(zW, 1)}%`), st('deff', pl(deff, 2)), st('n efektywne', calk(N / deff))),
      h('p.note', 'Wagi przywracają strukturę populacji, ale im bardziej próba od niej odbiega, tym większe deff i mniejsze n efektywne.'));
  };
  licz();
  return h('section.card', h('h3', 'Kalkulator wag'), h('p', 'Zmień skład próby i zobacz, jak reagują wagi, wynik ważony i deff. Startowe wartości są takie jak w arkuszu 3.'),
    suwaki.map(x => x.row), wyj);
}

/* ───────────── doktor pytań (wolny) ───────────── */
function doktor() {
  const q = h('textarea#dq', { rows: 2, maxLength: 400, placeholder: 'Wpisz pytanie z własnej ankiety' });
  const a = h('input#da', { maxLength: 300, placeholder: 'Odpowiedzi oddziel ukośnikiem /' });
  const out = h('ul.diag', { 'aria-live': 'polite' });
  const run = () => clear(out, diagnoza(q.value, a.value).map(d => h(`li.${d.typ}`, h('b', d.tytul), ' ', d.opis)));
  q.addEventListener('input', run); a.addEventListener('input', run); run();
  return h('div.doctor-body', h('div.field', h('label', { for: 'dq' }, 'Pytanie'), q), h('div.field', h('label', { for: 'da' }, 'Odpowiedzi'), a), out);
}

/* ───────────── panel boczny: asystent AI ───────────── */
function zbudujBok() {
  const side = $('#side');
  side.hidden = false;
  const lista = h('div#as-lista.chat', { 'aria-live': 'polite' });
  const pole = h('textarea#as-pole', { rows: 2, maxLength: 500, placeholder: 'Zapytaj np. jak policzyć wagę albo deff…', 'aria-label': 'Pytanie do asystenta' });
  pole.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); wyslijAsystent(); } });
  const fab = $('#sideToggle');
  const szeroki = () => matchMedia('(min-width: 1181px)').matches;
  const ustawZwiniety = z => {
    document.body.classList.toggle('side-zwiniety', z);
    trwaly.set('lab-bok-zwiniety', z);
    if (szeroki()) fab.setAttribute('aria-expanded', String(!z));
  };
  clear(side, h('section.tabpanel#panel-asystent', { 'aria-labelledby': 'as-tytul' },
    h('div.side-head', h('h2#as-tytul.side-title', 'Asystent AI'),
      h('button.btn.ghost.side-hide', { type: 'button', 'aria-controls': 'side', onclick: () => { ustawZwiniety(true); fab.focus(); } }, 'Zwiń')),
    h('div#as-status'), h('p#as-kontekst.muted.small'),
    lista,
    h('div.chips', ['Jak policzyć wagę?', 'Jak policzyć deff?', 'Co to jest ρ we wzorze Menga?', 'Jaka formuła na margines błędu?'].map(t => h('button.chip-btn', { type: 'button', onclick: () => zapytajAsystenta(t) }, t))),
    h('form.chat-form', { onsubmit: e => { e.preventDefault(); wyslijAsystent(); } }, pole, h('button.btn.primary', { type: 'submit', 'aria-label': 'Wyślij pytanie' }, ikona('send')))));
  fab.hidden = false;
  ustawZwiniety(!!trwaly.get('lab-bok-zwiniety', false));
  fab.onclick = () => {
    if (szeroki()) { ustawZwiniety(false); $('#as-pole')?.focus(); return; }
    const otw = document.body.classList.toggle('side-open'); fab.setAttribute('aria-expanded', String(otw)); if (otw) $('#as-pole')?.focus();
  };
  addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('side-open')) { document.body.classList.remove('side-open'); fab.setAttribute('aria-expanded', 'false'); fab.focus(); } });
  renderAsystent(); renderAsystentStatus();
}

const asystentOnline = () => !S.solo && S.asStatus?.online && S.db && (S.db.now() - (S.asStatus.t || 0)) < ASYSTENT_TIMEOUT_S * 1000;

function renderAsystentStatus() {
  const el = $('#as-status');
  if (!el) return;
  const on = asystentOnline();
  const txt = on ? `Lokalny model online${S.asStatus.model ? ` · ${S.asStatus.model}` : ''}` : 'Odpowiada wbudowana baza wiedzy';
  if (el.dataset.txt === txt) return;
  el.dataset.txt = txt;
  clear(el, h(`span.status-pill.${on ? 'on' : 'demo'}`, h('span.dot', { 'aria-hidden': 'true' }), txt));
}
function renderAsystentKontekst() {
  const el = $('#as-kontekst');
  if (el) el.textContent = `Kontekst: ${etapLabel(S.kontekstAsystenta || S.widok)}`;
}

function zapytajAsystenta(tekst) {
  const pole = $('#as-pole');
  if (!pole) return;
  document.body.classList.add('side-open');
  document.body.classList.remove('side-zwiniety');
  pole.value = tekst;
  wyslijAsystent();
}

async function wyslijAsystent() {
  const pole = $('#as-pole');
  const tekst = pole.value.trim();
  if (tekst.length < 3) return;
  pole.value = '';
  const etapId = S.kontekstAsystenta || S.widok;
  if (S.widok === 'quiz' && !S.solo && stan().quiz?.faza === 'pytanie') { toast('W trakcie quizu asystent milczy :)', 'info'); return; }
  if (asystentOnline()) {
    const id = await S.db.push('asystent', { uid: uid(), nick: S.nick, etap: etapId, tekst: tekst.slice(0, 500), t: TS, status: 'nowe' });
    if (id) setTimeout(() => {
      const a = S.asystent?.[id];
      if (a && a.status !== 'gotowe') {
        S.lokalneOdp.push({ id: 'fb' + id, po: id, tekst: '', odp: odpowiedzBazy(tekst, etapId), zrodlo: 'baza (model nie zdążył)', t: Date.now() });
        store.set('lab-asystent-lokalne', S.lokalneOdp.slice(-30)); renderAsystent();
      }
    }, 60000);
  } else {
    const odp = odpowiedzBazy(tekst, etapId);
    if (!S.solo) S.db.push('asystent', { uid: uid(), nick: S.nick, etap: etapId, tekst: tekst.slice(0, 500), t: TS, status: 'baza', odpowiedz: odp });
    else { S.lokalneOdp.push({ id: 'l' + Date.now(), tekst, odp, zrodlo: 'baza wiedzy', t: Date.now() }); store.set('lab-asystent-lokalne', S.lokalneOdp.slice(-30)); }
  }
  renderAsystent();
}

function renderAsystent() {
  const lista = $('#as-lista');
  if (!lista) return;
  const zBazy = Object.entries(S.asystent || {}).filter(([, a]) => a?.uid === uid()).map(([id, a]) => ({ id, ...a, t: a.t || 0 }));
  const lokalne = S.solo ? S.lokalneOdp : S.lokalneOdp.filter(x => x.po && S.asystent?.[x.po]?.uid === uid());
  const wpisy = [...zBazy, ...lokalne].sort((a, b) => (a.t || 0) - (b.t || 0)).slice(-20);
  const blisko = lista.scrollHeight - lista.scrollTop - lista.clientHeight < 60;
  clear(lista, !wpisy.length ? h('p.muted.small', 'Asystent tłumaczy krok po kroku i nie podaje gotowych wyników zadań. Lokalny model działa na komputerze prowadzącego.') : null,
    wpisy.map(w => [
      w.tekst ? h('div.msg.me', w.tekst) : null,
      h('div.msg.bot',
        w.status === 'nowe' ? h('span.typing', 'W kolejce do modelu…')
          : w.status === 'mysli' ? [w.odpowiedz || '', h('span.typing', { 'aria-label': 'pisze' }, ' ●●●')]
            : (w.odpowiedz || w.odp || ''),
        h('small.src', w.zrodlo || (w.status === 'baza' ? 'baza wiedzy' : w.status === 'gotowe' ? `lokalny model${w.model ? ' · ' + w.model : ''}` : ''))),
    ]));
  if (blisko) lista.scrollTop = lista.scrollHeight;
}
