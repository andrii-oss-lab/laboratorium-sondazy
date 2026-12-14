// Strona uczestnika: dołączenie, zadania 1–8 (z Excelem jako 4b) zgodne ze slajdami i asystent AI.

import { polacz, maFirebase, POKOJ_RE, TS } from './store.js';
import { DOMYSLNY_POKOJ, ASYSTENT_TIMEOUT_S } from './config.js';
import { ETAPY, etap, etapLabel, LICZBY, KLASYFIKACJA, ZRODLA, OBCIAZENIE, FLAGI, EXCEL, KOLEJNOSC, kolejnoscPoprawna, AI_ANKIETA, QUIZ, COUPER, BLEDY, FORMULY, PROJEKT, quizId } from './content.js';
import { h, $, clear, toast, ikona, pl, proc, calk, store as trwaly, kartaStore, debounce, parsujLiczbe } from './ui.js';
// W trybie demo sesja żyje w karcie (każda karta = osobny uczestnik), w trybie Firebase w przeglądarce.
const store = maFirebase() ? trwaly : kartaStore;
import { odsloniete, punkty, ranking, sprawdzExcel, wynikExcel, punktyQuiz, trafieniaKolejnosci } from './wyniki.js';
import { wykresSymulacji } from './widoki.js';
import { kafelek, pierscien, baner, listaRankingu, podium } from './quiz-ui.js';
import { diagnozaPytania, kompletnosc, kartaProjektu, tekstBloku } from './projekt-ui.js';
import { ikonaEtapu, skalaLiczby, mapaCoupera, lejekTSE, skladSondazy, pasekSkladu, skalaWyniku, legendaWieku, formulyKrokPoKroku, wzor } from './wykresy.js';
import { diagnoza, liczbaOstrzezen } from './doctor.js';
import { odpowiedzBazy, PYTANIA } from './kb.js';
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
// odpowiedzi odsłaniają prowadzący; w trybie solo uczestnik odsłania je sam
const jawne = (zad, item) => odsloniete(stan(), zad, item);
const otwarty = id => S.solo || id === 'start' || !!stan().otwarte?.[id] || stan().etap === id;

function stanSolo() {
  const m = z => S.odp?.[z]?.[uid()] || {};
  const per = (lista, z, ok) => Object.fromEntries(lista.map(x => [x.id, ok(m(z)[x.id])]));
  return {
    otwarte: Object.fromEntries(ETAPY.map(e => [e.id, true])),
    odsloniete: {
      liczby: per(LICZBY.pytania, 'liczby', v => v != null),
      couper: per(KLASYFIKACJA, 'couper', v => v?.p != null && v?.t != null),
      zrodla: per(ZRODLA, 'zrodla', v => v != null),
      obciazenie: !!(m('obciazenie').naj && m('obciazenie').min),
      flagi: !!m('flagi').sprawdzone,
      excel: !!m('excel').pokaz,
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
  clear(nav, h('ol', ETAPY.map(e =>
    h('li', h('button.step', {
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
    b.title = !otw ? `${etapLabel(id)}: otworzy się, gdy prowadzący dojdą do tego zadania` : etapLabel(id);
  }
  // bieżący krok zawsze widoczny w pasku (na telefonie pasek się przewija)
  const nav = $('#stepper'), cur = nav?.querySelector('.step[aria-current]');
  if (nav && cur && nav.scrollWidth > nav.clientWidth) {
    const cel = cur.offsetLeft - nav.clientWidth / 2 + cur.offsetWidth / 2;
    if (Math.abs(nav.scrollLeft - cel) > cur.offsetWidth) nav.scrollTo({ left: Math.max(0, cel), behavior: 'smooth' });
  }
}
function czyZrobione(id) {
  const m = moje(id);
  if (id === 'quiz') return !!S.odp?.quiz && Object.values(S.odp.quiz).some(q => q?.[uid()]);
  if (id === 'powrot') return false;
  if (id === 'start') return true;
  if (id === 'projekt') return !!m?.wyslano;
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
    toast(`Prowadzący otworzył: ${etapLabel(nowy)}`, 'live', 3000, 'etap');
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
  const tytul = h('h2#tytul', { tabindex: -1 }, etapLabel(id));
  const body = h('div.stage-body');
  const stopka = h('p.stage-foot', { 'aria-live': 'polite' });
  clear(main, h('article.stage', { 'aria-labelledby': 'tytul' },
    h('header.stage-head',
      ikonaEtapu(id),
      h('div.stage-head-text',
        h('p.eyebrow', e.czesc),
        tytul,
        h('p.meta',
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
    const zadania = ETAPY.filter(e => e.nr);
    body.append(
      h('p.lead', `Cześć${S.nick ? `, ${S.nick}` : ''}! Wszystkie zadania z prezentacji robisz na tej stronie.`),
      h('section.card', h('h3', 'Jak to działa'),
        h('ul.plain-list',
          h('li', 'Gdy na slajdzie pojawi się „Zadanie N na stronie”, strona sama przełączy się na to zadanie (jeśli jest włączone „Podążaj za prowadzącym”).'),
          h('li', 'Odpowiedzi odsłaniają prowadzący. Za dobre odpowiedzi i za projekt ankiety dostajesz punkty, a na końcu jest ranking.'),
          h('li', 'W panelu „Asystent AI” możesz zapytać o pojęcia z prezentacji.'))),
      h('section.card', h('h3', 'Zadania na dziś'),
        h('ul.start-list', zadania.map(e => h('li', h('span.start-nr', e.krotko), h('span', h('b', e.tytul)))))));
    return {
      update() {
        statusStopki(stopka, true, S.solo ? 'Wybierz zadanie z paska u góry.' : 'Czekamy na start. Zadanie 1 otworzy się samo.', '');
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
      h('p.lead', 'Dla każdego badania: probabilistyczne czy nie? Który typ według Coupera (1–8)?'),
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
    const skladBox = h('section.card');
    let skladJ = null;
    body.append(skladBox);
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
        h('p', `Populacja: ${calk(SIM.N)} dorosłych. Struktura wieku i korzystanie z AI jak w przykładzie z arkusza 2 w Excelu. Każde kliknięcie to nowe losowanie, a wynik trafia na ekran sali.`),
        !odbl ? h('p.muted', ikona('lock'), ' Odblokuje się po odsłonięciu odpowiedzi.') : null,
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
        if (j !== skladJ) {
          skladJ = j;
          clear(skladBox, h('h3', 'Kto odpowiada w każdym sondażu?'),
            h('p.muted', 'Struktura wieku osób, które odpowiadają przy każdym sposobie doboru (wartości oczekiwane w symulatorze).'), skladSondazy({ wynik: j }));
        }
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
      // span zamiast button: fragment płynie z tekstem i łamie się jak zwykłe słowa (na telefonie też)
      const klik = () => {
        if (jawne('flagi')) return;
        const m = moje('flagi') || {};
        zapisz('flagi', { [`f/${id}`]: m.f?.[id] ? null : true });
      };
      const b = h('span.flag', { role: 'button', tabindex: '0', 'aria-pressed': 'false', onclick: klik,
        onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); klik(); } } }, cz.t);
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
          b.setAttribute('aria-disabled', String(j));
          b.tabIndex = j ? -1 : 0;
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
        h('div', h('h3', 'Plik do zadania'), h('p', 'Najpierw liczymy razem górną część arkusza. Potem sami robicie „Zadanie dla was” na dole arkusza: żółte komórki uzupełniacie formułami, a wyniki wpisujecie poniżej.')),
        h('a.btn.primary', { href: EXCEL.plik, download: '' }, ikona('download'), ` Pobierz ${EXCEL.nazwaPliku}`)),
      h('p.lead', 'Liczby sprawdzimy od razu. Odpowiedź na pytanie A/B/C i rozwiązanie pokażemy w omówieniu. Za każdy dobry wynik dostajesz punkty.'));
    const TEMATY = { 'Arkusz 1': 'Paradoks dużych danych: wybory w USA 2016', 'Arkusz 2': 'Ważenie i efekt schematu Kisha: sondaż o pracy zdalnej (n = 400)' };
    const pola = [];
    const zleLiczby = {};
    const jestLiczba = v => !String(v ?? '').trim() || Number.isFinite(parsujLiczbe(v));
    // status pola liczbowego: najpierw błąd formatu, potem wynik sprawdzenia
    const pokazStatus = id => {
      const p = pola.find(x => x.a.id === id);
      if (!p?.inp) return;
      const r = zleLiczby[id] ? null : sprawdzExcel(id, (moje('excel') || {})[id]);
      p.inp.setAttribute('aria-invalid', zleLiczby[id] ? 'true' : 'false');
      p.st.className = `field-status ${zleLiczby[id] || r === false ? 'bad' : r === true ? 'ok' : ''}`;
      clear(p.st, zleLiczby[id] ? [ikona('x'), ' to nie jest liczba'] : r === true ? [ikona('check'), ' dobrze'] : r === false ? [ikona('x'), ' jeszcze nie'] : '');
    };
    for (const g of [...new Set(EXCEL.arkusze.map(a => a.g))]) {
      const pozycje = EXCEL.arkusze.filter(a => a.g === g).map(a => {
        const st = h('span.field-status', { id: `excel-${a.id}-st` });
        const wyj = h('div.sheet-answer', { hidden: true });
        if (a.typ === 'wybor') {
          const fs = radio(`excel-${a.id}`, a.opcje, i => zapisz('excel', { [a.id]: i }), { legend: a.pytanie });
          pola.push({ a, fs, st, wyj });
          return h('div.field.sheet-field.sheet-choice', h('p.sheet-q', a.pytanie), fs, st, wyj);
        }
        const inp = h('input', { inputmode: 'decimal', autocomplete: 'off', id: `excel-${a.id}`, placeholder: a.przyklad || 'liczba',
          'aria-describedby': `excel-${a.id}-hint excel-${a.id}-st`,
          oninput: e => { zleLiczby[a.id] = !jestLiczba(e.target.value); pokazStatus(a.id); },
          onchange: e => {
            const v = e.target.value.trim();
            zleLiczby[a.id] = !jestLiczba(v);
            // zapisujemy tylko liczbę; tekst typu „asd” nie trafia do wyników
            if (!zleLiczby[a.id]) zapisz('excel', { [a.id]: v || null });
            else zapisz('excel', { [a.id]: null });
            pokazStatus(a.id);
          } });
        pola.push({ a, inp, st, wyj });
        return h('div.field.sheet-field', h('label', { for: `excel-${a.id}` }, a.pytanie),
          h('p.field-hint', { id: `excel-${a.id}-hint` }, 'Wpisz samą liczbę, z przecinkiem albo kropką.'),
          h('div.inline', inp, st), wyj);
      });
      const temat = TEMATY[g];
      body.append(h('section.card.sheet',
        h('div.sheet-head', h('p.eyebrow', g), h('h3', temat),
          h('button.btn.small.ghost', { type: 'button', onclick: () => zapytajAsystenta(`Utknąłem w zadaniu z Excela (${g}: ${temat}). Jak to policzyć krok po kroku?`) }, ikona('chat'), ' Podpowiedź')),
        h('div.sheet-grid', pozycje)));
    }
    // tryb samodzielny: uczestnik sam odsłania odpowiedzi i może zacząć zadanie od nowa
    const pokaz = S.solo ? h('button.btn.ghost', { type: 'button', onclick: () => zapisz('excel', { pokaz: true }) }, 'Pokaż poprawne odpowiedzi') : null;
    const odNowa = S.solo ? h('button.btn.ghost', { type: 'button', hidden: true, onclick: () => {
      for (const k of Object.keys(zleLiczby)) delete zleLiczby[k];
      for (const p of pola) if (p.inp) p.inp.value = '';
      ustaw('excel', null);
    } }, 'Zacznij od nowa') : null;
    const kalk = h('div');
    const fx = formulyKrokPoKroku(FORMULY);
    let fxJawne = null;
    body.append(fx.el, h('div.actions', pokaz, odNowa), kalk);
    return {
      update() {
        const m = moje('excel') || {};
        const j = jawne('excel');
        let ok = 0, gotowe = 0;
        for (const { a, inp, fs, st, wyj } of pola) {
          const r = sprawdzExcel(a.id, m[a.id]);
          if (r) ok++;
          if (r != null) gotowe++;
          if (fs) {
            // A/B/C: wynik dopiero po omówieniu, żeby nie zgadywać do skutku
            const wyb = m[a.id] == null ? null : Number(m[a.id]);
            fs.sync(wyb, { zablokuj: j, dobra: j ? a.wynik : null });
            clear(st, j ? (r ? [ikona('check'), ' dobrze'] : r === false ? [ikona('x'), ' źle'] : '') : (wyb != null ? 'zapisano' : ''));
            st.className = `field-status ${j && r === true ? 'ok' : j && r === false ? 'bad' : ''}`;
          } else {
            if (document.activeElement !== inp && !zleLiczby[a.id]) inp.value = m[a.id] ?? '';
            pokazStatus(a.id);
          }
          wyj.hidden = !j;
          if (j) clear(wyj,
            h('p.sheet-answer-head', h('span.sheet-answer-label', a.typ === 'wybor' ? 'Poprawna odpowiedź' : 'Poprawny wynik'),
              h('strong.sheet-answer-val', wynikExcel(a))),
            h('p.sheet-answer-why', h('b', 'Jak to policzyć: '), wzor(a.wyjasnienie)));
        }
        if (pokaz) pokaz.hidden = j;
        if (odNowa) odNowa.hidden = !j;
        if (j !== fxJawne) { fxJawne = j; fx.ustaw(j); }
        if (j && !kalk.firstChild) kalk.append(kalkulatorWag());
        if (!j && kalk.firstChild) clear(kalk);
        statusStopki(stopka, j ? ok === EXCEL.arkusze.length : gotowe === EXCEL.arkusze.length,
          j ? 'Wszystko się zgadza. Brawo!' : 'Wszystko wpisane. Czekamy na omówienie.',
          j ? `Poprawne: ${ok} z ${EXCEL.arkusze.length}.` : `Wpisane: ${gotowe} z ${EXCEL.arkusze.length}.`);
      },
    };
  },

  projekt(body, stopka) {
    const P = PROJEKT;
    const m0 = () => moje('projekt') || {};
    const zapiszP = patch => zapisz('projekt', patch);
    const deb = {};
    const zapiszTekst = (k, v) => { (deb[k] = deb[k] || debounce(val => zapiszP({ [k]: val }), 500))(v); };
    const krok = (n, tytul, ...kids) => h('section.card.proj-step', h('h3', h('span.tag', String(n)), ' ', tytul), kids);
    body.append(h('p.lead', 'Zaprojektujcie krótką ankietę: cztery kroki. Wszystko zapisuje się samo, a na końcu kliknijcie „Wyślij projekt”. Prowadzący pokażą wybrane projekty na ekranie, a sala zagłosuje na najlepszy.'));

    // Krok 1: temat i cel
    const cel = h('textarea#proj-cel', { rows: 2, maxLength: 200, placeholder: 'Cel badania: co chcecie sprawdzić?', oninput: e => zapiszTekst('cel', e.target.value) });
    const pop = h('input#proj-pop', { maxLength: 120, placeholder: 'np. studenci studiów stacjonarnych UEP', oninput: e => zapiszTekst('pop', e.target.value) });
    const rTemat = radio('proj-temat', P.tematy.map(t => [h('b', t.t), h('small', t.opis)]), i => { zapiszP({ temat: i }); cel.placeholder = P.tematy[i].cel; }, { legend: 'Temat badania', klasa: 'cards' });
    body.append(krok(1, 'Temat i cel', rTemat,
      h('div.field', h('label', { for: 'proj-cel' }, 'Cel badania (jedno zdanie)'), cel),
      h('div.field', h('label', { for: 'proj-pop' }, 'Populacja: kogo chcecie opisać?'), pop)));

    // Krok 2: dobór próby
    const rada = h('div');
    const opis = h('textarea#proj-opis', { rows: 2, maxLength: 300, placeholder: 'np. Opiszemy, kto odpowiedział, i porównamy strukturę z danymi dziekanatu.', oninput: e => zapiszTekst('opis', e.target.value) });
    const rDobor = radio('proj-dobor', P.dobor.map(d => [h('b', d.t), h('small', d.opis)]), i => zapiszP({ dobor: P.dobor[i].id }), { legend: 'Sposób doboru próby', klasa: 'cards' });
    body.append(krok(2, 'Dobór próby', rDobor, rada, h('div.field', h('label', { for: 'proj-opis' }, 'Jak opiszecie próbę i jej ograniczenia w pracy?'), opis)));

    // Krok 3: cztery pytania na różnych skalach, z doktorem pytań
    const pytania = P.skale.map(sk => {
      const q = h('textarea', { rows: 2, maxLength: 200, 'aria-label': `Pytanie na skali: ${sk.t}`, placeholder: `np. ${sk.przyklad}` });
      const a = sk.odp ? h('input', { maxLength: 300, 'aria-label': `Odpowiedzi na skali: ${sk.t}`, placeholder: `np. ${sk.przykladOdp}` }) : null;
      const diag = h('ul.diag', { 'aria-live': 'polite' });
      const odsw = () => clear(diag, diagnozaPytania(sk.id, q.value, a?.value).map(d => h(`li.${d.typ}`, h('b', d.tytul), ' ', d.opis)));
      q.addEventListener('input', () => { odsw(); zapiszTekst(`pyt/${sk.id}/q`, q.value); });
      a?.addEventListener('input', () => { odsw(); zapiszTekst(`pyt/${sk.id}/a`, a.value); });
      return { sk, q, a, odsw, el: h('div.proj-q', h('p.eyebrow', sk.t), h('p.small.muted', sk.opis), q, a, h('p.hint', a ? 'Odpowiedzi oddziel ukośnikiem /' : 'Pytanie otwarte: bez listy odpowiedzi.'), diag) };
    });
    body.append(krok(3, 'Cztery pytania na różnych skalach',
      h('p.muted', 'Doktor pytań sprawdza każde pytanie na bieżąco: sugestia, pytanie podwójne, brak „nie wiem”, nakładające się przedziały, niezrównoważona skala.'),
      h('div.proj-qs', pytania.map(x => x.el))));

    // Krok 4: kolejność bloków
    const lista = h('ol.order-list', { 'aria-label': 'Kolejność bloków ankiety' });
    const fbKolej = h('div');
    let kolej = null;
    const zapiszKolej = (spr = null) => zapiszP({ kolej: kolej.join(','), kolejSpr: spr });
    const przesun = (i, d) => {
      const j2 = i + d;
      if (j2 < 0 || j2 >= kolej.length) return;
      [kolej[i], kolej[j2]] = [kolej[j2], kolej[i]];
      zapiszKolej(); rysujKolej(false);
      lista.querySelectorAll('li')[j2]?.querySelector(d < 0 ? '.up' : '.down')?.focus();
    };
    const rysujKolej = spr => {
      clear(lista, kolej.map((id, i) => h(`li.order-item${spr ? (kolejnoscPoprawna[i] === id ? '.ok' : '.bad') : ''}`,
        h('span.order-num', String(i + 1)), h('span.order-text', tekstBloku(id)),
        h('span.order-btns',
          h('button.btn.small.ghost.up', { type: 'button', disabled: i === 0, 'aria-label': `Przesuń w górę: ${tekstBloku(id)}`, onclick: () => przesun(i, -1) }, '↑'),
          h('button.btn.small.ghost.down', { type: 'button', disabled: i === kolej.length - 1, 'aria-label': `Przesuń w dół: ${tekstBloku(id)}`, onclick: () => przesun(i, 1) }, '↓')))));
      const t = kolejnoscPoprawna.filter((id, i) => kolej[i] === id).length;
      clear(fbKolej, spr ? feedback(t === kolejnoscPoprawna.length, `Na właściwym miejscu: ${t} z ${kolejnoscPoprawna.length}`, t === kolejnoscPoprawna.length ? KOLEJNOSC.why : 'Popraw kolejność strzałkami i sprawdź jeszcze raz.') : null);
    };
    body.append(krok(4, 'Kolejność bloków w ankiecie', h('p.muted', 'Przesuń bloki strzałkami, a potem sprawdź.'), lista,
      h('div.actions', h('button.btn.ghost', { type: 'button', onclick: () => zapiszKolej(true) }, 'Sprawdź kolejność')), fbKolej));

    // Wysyłka: zbieramy wartości prosto z formularza, żeby nie zgubić ostatnich znaków
    const blad = h('p.form-error', { role: 'alert', hidden: true });
    const stanWysylki = h('div');
    const wyslij = h('button.btn.primary', { type: 'button', onclick: () => {
      const v = m0();
      const patch = { cel: cel.value.trim(), pop: pop.value.trim(), opis: opis.value.trim() };
      for (const x of pytania) { patch[`pyt/${x.sk.id}/q`] = x.q.value.trim(); if (x.a) patch[`pyt/${x.sk.id}/a`] = x.a.value.trim(); }
      const braki = [];
      if (v.temat == null) braki.push('temat');
      if (!v.dobor) braki.push('dobór próby');
      const pytan = pytania.filter(x => x.q.value.trim()).length;
      if (pytan < 4) braki.push(`pytania (${pytan} z 4)`);
      if (braki.length) { blad.textContent = `Uzupełnijcie: ${braki.join(', ')}.`; blad.hidden = false; return; }
      blad.hidden = true;
      zapiszP({ ...patch, wyslano: TS }).then(ok => ok && toast('Projekt wysłany.', 'ok'));
    } }, ikona('send'), ' Wyślij projekt');
    body.append(h('div.actions', wyslij), blad, stanWysylki);

    // Galeria: głosowanie na najlepszy projekt
    const galeria = h('div');
    body.append(galeria);
    let galKlucz = '';
    const rysujGalerie = () => {
      const st = stan();
      const odp = S.odp?.projekt || {};
      const lista = Object.keys(st.galeria || {}).filter(u => odp[u]);
      const glosy = S.odp?.glosy || {};
      const moj = glosy[uid()]?.na;
      const licz = u => Object.values(glosy).filter(g => g?.na === u).length;
      const wynik = !!st.galeriaWynik;
      const max = Math.max(0, ...lista.map(licz));
      const k = `${lista.join()}|${moj}|${wynik}|${wynik ? lista.map(licz).join() : ''}`;
      if (k === galKlucz) return;
      galKlucz = k;
      if (!lista.length || S.solo) return clear(galeria);
      clear(galeria, h('section.card.galeria', h('h3', 'Galeria projektów: zagłosuj na najlepszy'),
        h('p.muted', 'Jeden głos, możesz go zmienić. Na swój projekt głosować nie można.'),
        h('div.proj-grid', lista.map(u => kartaProjektu(odp[u], {
          nick: S.uczestnicy?.[u]?.nick || '', glosy: wynik ? licz(u) : null, wygrany: wynik && max > 0 && licz(u) === max,
          akcja: h(`button.btn.small.${moj === u ? 'primary' : 'ghost'}`, { type: 'button', 'aria-pressed': String(moj === u), disabled: u === uid(),
            onclick: () => ustaw('glosy', { na: u, t: TS }) }, u === uid() ? 'Wasz projekt' : moj === u ? 'Twój głos' : 'Głosuję') })))));
    };

    // Pola tekstowe wypełniamy zapisaną wartością, dopóki uczestnik ich nie dotknie
    // (dane mogą przyjść chwilę po zbudowaniu widoku).
    const dotkniete = new WeakSet();
    const pola = [[cel, v => v.cel], [pop, v => v.pop], [opis, v => v.opis],
      ...pytania.flatMap(x => [[x.q, v => v.pyt?.[x.sk.id]?.q, x], ...(x.a ? [[x.a, v => v.pyt?.[x.sk.id]?.a, x]] : [])])];
    for (const [el] of pola) el.addEventListener('input', () => dotkniete.add(el));
    let kolejWlasna = false;
    kolej = [...KOLEJNOSC.poczatek];
    rysujKolej(false);
    lista.addEventListener('click', () => { kolejWlasna = true; }, true);
    return {
      update() {
        const v = m0();
        for (const [el, get, x] of pola) {
          const w = get(v) || '';
          if (!dotkniete.has(el) && el.value !== w) { el.value = w; x?.odsw(); }
        }
        if (!kolejWlasna && typeof v.kolej === 'string') { kolej = v.kolej.split(','); rysujKolej(!!v.kolejSpr); }
        else if (v.kolejSpr && !lista.querySelector('.ok, .bad')) rysujKolej(true);
        rTemat.sync(v.temat ?? null);
        if (v.temat != null) cel.placeholder = P.tematy[v.temat].cel;
        const di = P.dobor.findIndex(d => d.id === v.dobor);
        rDobor.sync(di >= 0 ? di : null);
        clear(rada, di >= 0 ? feedback(null, P.dobor[di].t, P.dobor[di].rada) : null);
        clear(stanWysylki, v.wyslano ? feedback(true, 'Projekt wysłany', 'Możecie go jeszcze poprawić i wysłać ponownie.') : null);
        wyslij.replaceChildren(ikona('send'), v.wyslano ? ' Wyślij ponownie' : ' Wyślij projekt');
        rysujGalerie();
        const k = kompletnosc(v);
        statusStopki(stopka, k.pelny, `Gotowe kroki: ${k.gotowe} z ${k.kroki.length}${v.wyslano ? ' · projekt wysłany' : ''}.`, `Gotowe kroki: ${k.gotowe} z ${k.kroki.length}.`);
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
    const box = h('div.game.anim');
    body.append(box);
    if (S.solo) return quizSolo(box, stopka);
    let klucz = '';
    let wybrano = null;
    let ring = null;
    const odpowiedz = (idx, i) => {
      if (wybrano != null) return;
      wybrano = i;
      S.db.set(`odpowiedzi/quiz/${quizId(idx)}/${uid()}`, { a: i, t: TS });
      render(true);
    };
    const seria = idx => { let n = 0; for (let i = idx; i >= 0; i--) { const a = S.odp?.quiz?.[quizId(i)]?.[uid()]; if (a && a.a === QUIZ[i].ok) n++; else break; } return n; };
    const render = (wymus = false) => {
      const st = stan(), q = st.quiz;
      const k = `${q?.idx}|${q?.faza}`;
      const mojaOdp = q ? S.odp?.quiz?.[quizId(q.idx)]?.[uid()] : null;
      if (!wymus && k === klucz && (mojaOdp?.a ?? null) === wybrano) return;
      // animacje tylko przy nowym pytaniu albo nowej fazie, nie przy każdym odświeżeniu danych
      box.classList.toggle('anim', k !== klucz);
      klucz = k; wybrano = mojaOdp?.a ?? null; ring = null;
      if (!q || q.faza == null) {
        clear(box, h('div.g-lobby', h('p.g-kicker', 'Zadanie 6'), h('p.g-title', 'Quiz'),
          h('div.tiles.mini', [0, 1, 2, 3].map(i => kafelek(i, ''))),
          h('p.g-sub', `${QUIZ.length} pytań ze wszystkich części prezentacji. Liczy się poprawność i szybkość: od 500 do 1000 punktów.`),
          h('p.g-me', 'Grasz jako ', h('b', S.nick || 'Ty'), '. Czekamy, aż prowadzący rozpocznie quiz.')));
        return;
      }
      const r = ranking(S.uczestnicy, S.odp, st);
      const moje = r.findIndex(x => x.uid === uid());
      if (q.faza === 'ranking' || q.faza === 'koniec') {
        const koniec = q.faza === 'koniec';
        clear(box, h('div.g-head', h('span.g-pill', koniec ? 'Koniec quizu' : `Ranking po pytaniu ${q.idx + 1}`)),
          h('div.g-me-rank', h('span.g-big', moje >= 0 ? `${moje + 1}.` : '–'), h('span', `miejsce na ${r.length} · ${calk(r[moje]?.pkt || 0)} pkt`)),
          koniec ? podium(ctx()) : null,
          listaRankingu(ctx(), 5, uid()));
        return;
      }
      const pyt = QUIZ[q.idx];
      const wynik = q.faza === 'wynik';
      const start = st.quizStarty?.[quizId(q.idx)];
      const stanKafelka = i => wynik ? (i === pyt.ok ? 'right' : wybrano === i ? 'wrong' : 'dim') : wybrano == null ? '' : wybrano === i ? 'picked' : 'dim';
      if (!wynik) ring = pierscien(false);
      let dol = null;
      if (wynik) {
        const ok = wybrano === pyt.ok;
        const n = seria(q.idx);
        dol = ok ? baner('ok', 'Dobrze!', `+${punktyQuiz(mojaOdp, start, pyt.czas)} pkt${n >= 2 ? ` · seria: ${n} z rzędu` : ''}`, moje >= 0 ? `${moje + 1}. miejsce` : null)
          : baner(wybrano == null ? 'none' : 'bad', wybrano == null ? 'Czas minął' : 'Niestety nie', `Poprawna odpowiedź: ${'ABCD'[pyt.ok]}. ${pyt.a[pyt.ok]}`, moje >= 0 ? `${moje + 1}. miejsce` : null);
      } else if (wybrano != null) dol = h('p.g-wait', h('span.dots', { 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), 'Odpowiedź przyjęta. Czekamy na pozostałych…');
      clear(box,
        h('div.g-head', h('span.g-pill', `Pytanie ${q.idx + 1} z ${QUIZ.length}`), ring),
        wynik ? dol : null,
        h('h3.g-q', pyt.q),
        h('div.tiles', pyt.a.map((a, i) => kafelek(i, a, { tag: 'button', stan: stanKafelka(i),
          attrs: { type: 'button', disabled: wybrano != null || wynik, 'aria-pressed': String(wybrano === i), onclick: () => odpowiedz(q.idx, i) } }))),
        wynik ? null : dol);
    };
    const tick = () => {
      const st = stan(), q = st.quiz;
      if (!ring || !q || q.faza !== 'pytanie') return;
      const start = st.quizStarty?.[quizId(q.idx)];
      if (!start) return;
      const zostalo = Math.max(0, QUIZ[q.idx].czas - (S.db.now() - start) / 1000);
      ring.ustaw(zostalo, QUIZ[q.idx].czas);
      if (zostalo === 0 && wybrano == null) $$all('.tile', box).forEach(b => { b.disabled = true; });
    };
    return {
      update() { render(); tick(); statusStopki(stopka, true, '', ''); },
      tick,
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
    box.classList.add('anim');
    if (Q.i >= QUIZ.length) {
      Q.quiz = { idx: QUIZ.length - 1, faza: 'koniec' };
      const pk = punkty(uid(), S.odp, stan());
      clear(box, h('div.g-lobby', h('p.g-kicker', 'Koniec quizu'), h('p.g-title', `${calk(pk)} pkt`), h('p.g-sub', 'łącznie ze wszystkich zadań'),
        h('button.btn.g-btn', { type: 'button', onclick: () => { Q.i = 0; Q.quiz = null; Q.starty = {}; S.db.set('odpowiedzi/quiz', null).then(pokaz); } }, 'Zagraj jeszcze raz')));
      return;
    }
    const pyt = QUIZ[Q.i];
    Q.starty[quizId(Q.i)] = Date.now();
    Q.quiz = { idx: Q.i, faza: 'pytanie' };
    const fb = h('div');
    const kafelki = pyt.a.map((a, i) => kafelek(i, a, { tag: 'button', attrs: { type: 'button', onclick: () => {
      box.classList.remove('anim');
      kafelki.forEach((b, k) => { b.disabled = true; b.classList.add(k === pyt.ok ? 'right' : k === i ? 'wrong' : 'dim'); });
      kafelki[pyt.ok].append(h('span.tile-mark', ikona('check')));
      S.db.set(`odpowiedzi/quiz/${quizId(Q.i)}/${uid()}`, { a: i, t: Date.now() });
      Q.quiz = { idx: Q.i, faza: 'wynik' };
      box.classList.add('anim');
      clear(fb, i === pyt.ok ? baner('ok', 'Dobrze!', null) : baner('bad', 'Niestety nie', `Poprawna odpowiedź: ${'ABCD'[pyt.ok]}. ${pyt.a[pyt.ok]}`),
        h('div.g-actions', h('button.btn.g-btn', { type: 'button', onclick: () => { Q.i++; pokaz(); } }, Q.i + 1 < QUIZ.length ? 'Następne pytanie' : 'Zobacz wynik')));
      fb.querySelector('button')?.focus();
    } } }));
    clear(box, h('div.g-head', h('span.g-pill', `Pytanie ${Q.i + 1} z ${QUIZ.length}`), h('span.g-pill', 'bez limitu czasu')), h('h3.g-q', pyt.q), h('div.tiles', kafelki), fb);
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
  return h('section.card', h('h3', 'Kalkulator wag'), h('p', 'Zmień skład próby i zobacz, jak reagują wagi, wynik ważony i deff. Startowe wartości są takie jak w przykładzie z arkusza 2.'),
    suwaki.map(x => x.row), wyj);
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
    h('p#as-kontekst.muted.small'),
    lista,
    h('div.chips#as-chips'),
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

// Uczestnik nie widzi, czy odpowiada lokalny model, czy baza wiedzy (status jest tylko w panelu).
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
  const et = S.kontekstAsystenta || S.widok;
  const el = $('#as-kontekst');
  if (el) el.textContent = `Kontekst: ${etapLabel(et)}`;
  // dwa pytania podpowiadane do bieżącego etapu
  const ch = $('#as-chips');
  if (ch && ch.dataset.et !== et) {
    ch.dataset.et = et;
    const pytania = PYTANIA[et] || [];
    clear(ch, pytania.map(t => h('button.chip-btn', { type: 'button', onclick: () => zapytajAsystenta(t) }, t)));
    ch.hidden = !pytania.length;
  }
}

// Wzory w odpowiedziach: √(…) i √x rysujemy z kreską nad całym wyrażeniem pod pierwiastkiem.
const wzoryTekst = s => wzor(s);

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
          : w.status === 'mysli' ? [...wzoryTekst(w.odpowiedz || ''), h('span.typing', { 'aria-label': 'pisze' }, ' ●●●')]
            : wzoryTekst(w.odpowiedz || w.odp || ''),
        h('small.src', w.zrodlo || (w.status === 'baza' ? 'baza wiedzy' : w.status === 'gotowe' ? `lokalny model${w.model ? ' · ' + w.model : ''}` : ''))),
    ]));
  if (blisko) lista.scrollTop = lista.scrollHeight;
}
