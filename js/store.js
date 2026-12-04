// Warstwa danych na żywo. Ten sam interfejs ma dwie implementacje:
//  • Firebase Realtime Database (gdy w config.js jest firebaseConfig),
//  • tryb lokalny: demo (karty jednej przeglądarki przez BroadcastChannel)
//    albo solo (ćwiczenie samodzielne, bez synchronizacji).
// Ścieżki są względne wobec pokoje/{KOD}.

import { FIREBASE, FIREBASE_SDK } from './config.js';

export const maFirebase = () => !!(FIREBASE && FIREBASE.databaseURL);
export const POKOJ_RE = /^[A-Z0-9]{3,12}$/;
export const TS = { '.sv': 'timestamp' };

export async function polacz(pokoj, { solo = false } = {}) {
  if (solo) return lokalny('SOLO', true);
  if (maFirebase()) return firebase(pokoj);
  return lokalny(pokoj, false);
}

/* ───────────────────────── Firebase ───────────────────────── */
async function firebase(pokoj) {
  const base = `https://www.gstatic.com/firebasejs/${FIREBASE_SDK}`;
  const [appM, authM, dbM] = await Promise.all([
    import(`${base}/firebase-app.js`),
    import(`${base}/firebase-auth.js`),
    import(`${base}/firebase-database.js`),
  ]);
  const app = appM.initializeApp(FIREBASE);
  const auth = authM.getAuth(app);
  await auth.authStateReady();
  if (!auth.currentUser) await authM.signInAnonymously(auth);
  const uid = auth.currentUser.uid;
  const db = dbM.getDatabase(app);
  const R = p => dbM.ref(db, `pokoje/${pokoj}${p ? '/' + p : ''}`);
  let offset = 0;
  dbM.onValue(dbM.ref(db, '.info/serverTimeOffset'), s => { offset = s.val() || 0; });
  const api = {
    mode: 'firebase', uid, pokoj, onBlad: null,
    on: (p, cb) => dbM.onValue(R(p), s => cb(s.val()), e => api.onBlad?.(e)),
    get: p => dbM.get(R(p)).then(s => s.val()),
    set: (p, v) => guard(api, dbM.set(R(p), v)),
    update: (p, v) => guard(api, dbM.update(R(p), v)),
    push: async (p, v) => { const r = dbM.push(R(p)); const ok = await guard(api, dbM.set(r, v)); return ok === null ? null : r.key; },
    remove: p => guard(api, dbM.remove(R(p))),
    now: () => Date.now() + offset,
    onStatus: cb => dbM.onValue(dbM.ref(db, '.info/connected'), s => cb(!!s.val())),
    obecnosc(p, v) {
      dbM.onValue(dbM.ref(db, '.info/connected'), async s => {
        if (!s.val()) return;
        try { await dbM.onDisconnect(R(p)).remove(); await dbM.set(R(p), v); } catch (e) { api.onBlad?.(e); }
      });
    },
    async zostanProwadzacym(pin) {
      const moj = dbM.ref(db, `prowadzacy/${pokoj}/${uid}`);
      try { await dbM.set(moj, pin); return true; } catch { /* PIN jeszcze nieustawiony albo błędny */ }
      try { await dbM.set(dbM.ref(db, `klucze/${pokoj}`), pin); await dbM.set(moj, pin); return true; } catch { return false; }
    },
  };
  return api;
}
const guard = (api, pr) => pr.then(() => true).catch(e => { api.onBlad?.(e); return null; });

/* ───────────────────────── Tryb lokalny ───────────────────────── */
function lokalny(pokoj, solo) {
  const KEY = solo ? 'lab-solo:v2' : `lab-demo:v2:${pokoj}`;
  let data = {};
  try { data = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { data = {}; }
  const kanal = !solo && 'BroadcastChannel' in window ? new BroadcastChannel(KEY) : null;
  const sluchacze = new Set();
  const czesci = p => String(p || '').split('/').filter(Boolean);
  const pobierz = parts => parts.reduce((o, k) => (o == null ? undefined : o[k]), data);
  const rozwiazTS = v => {
    if (v && typeof v === 'object') {
      if (v['.sv'] === 'timestamp') return Date.now();
      const o = Array.isArray(v) ? [] : {};
      for (const k of Object.keys(v)) o[k] = rozwiazTS(v[k]);
      return o;
    }
    return v;
  };
  const ustaw = (parts, v) => {
    if (!parts.length) { data = v && typeof v === 'object' ? v : {}; return; }
    const sciezka = [data];
    let o = data;
    for (const k of parts.slice(0, -1)) {
      if (o[k] == null || typeof o[k] !== 'object') o[k] = {};
      o = o[k]; sciezka.push(o);
    }
    const last = parts[parts.length - 1];
    if (v == null) delete o[last]; else o[last] = v;
    // jak w RTDB: puste obiekty znikają
    for (let i = sciezka.length - 1; i > 0; i--) {
      if (Object.keys(sciezka[i]).length) break;
      delete sciezka[i - 1][parts[i - 1]];
    }
  };
  const powiadom = () => {
    for (const l of sluchacze) {
      const v = pobierz(czesci(l.p));
      const s = JSON.stringify(v ?? null);
      if (s !== l.last) { l.last = s; l.cb(JSON.parse(s)); }
    }
  };
  let tZapisu = 0;
  const utrwal = () => {
    clearTimeout(tZapisu);
    tZapisu = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* brak miejsca lub tryb prywatny */ } }, 120);
  };
  const zastosuj = op => {
    if (op.t === 'set') ustaw(czesci(op.p), op.v);
    else if (op.t === 'update') for (const [k, v] of Object.entries(op.v)) ustaw(czesci(op.p + '/' + k), v);
    else if (op.t === 'reset') data = op.v || {};
    powiadom(); utrwal();
  };
  const zapisz = op => { op = { ...op, v: rozwiazTS(op.v) }; zastosuj(op); kanal?.postMessage(op); return Promise.resolve(true); };
  if (kanal) kanal.onmessage = e => zastosuj(e.data);

  // demo: każda karta to osobny uczestnik; solo: stały identyfikator, żeby postęp przetrwał
  let uid = solo ? 'ja' : '';
  if (!solo) try { uid = sessionStorage.getItem('lab-uid') || ''; } catch { uid = ''; }
  if (!uid) { uid = 'u' + Math.random().toString(36).slice(2, 10); try { sessionStorage.setItem('lab-uid', uid); } catch { /* ignoruj */ } }

  let licznik = 0;
  const api = {
    mode: solo ? 'solo' : 'demo', uid, pokoj, onBlad: null,
    on(p, cb) {
      const l = { p, cb, last: undefined };
      sluchacze.add(l);
      queueMicrotask(() => { const v = pobierz(czesci(p)); l.last = JSON.stringify(v ?? null); cb(v == null ? null : JSON.parse(l.last)); });
      return () => sluchacze.delete(l);
    },
    get: p => Promise.resolve(structuredClone(pobierz(czesci(p)) ?? null)),
    set: (p, v) => zapisz({ t: 'set', p, v }),
    update: (p, v) => zapisz({ t: 'update', p, v }),
    push: async (p, v) => {
      const key = Date.now().toString(36).padStart(9, '0') + (licznik++).toString(36).padStart(3, '0') + Math.random().toString(36).slice(2, 6);
      await zapisz({ t: 'set', p: `${p}/${key}`, v });
      return key;
    },
    remove: p => zapisz({ t: 'set', p, v: null }),
    now: () => Date.now(),
    onStatus: cb => { cb(true); return () => {}; },
    obecnosc(p, v) {
      api.set(p, v);
      addEventListener('pagehide', () => api.remove(p));
    },
    async zostanProwadzacym(pin) {
      const k = data.__klucz;
      if (!k) { await api.set('__klucz', pin); return true; }
      return k === pin;
    },
    wyczysc: () => zapisz({ t: 'reset', v: {} }),
  };
  return api;
}
