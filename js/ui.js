// Drobne narzędzia interfejsu wspólne dla wszystkich stron.

// h('div.klasa#id', {atrybuty}, ...dzieci) – tekst zawsze trafia przez textContent (bez XSS).
export function h(sel, attrs, ...kids) {
  if (attrs == null || typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs)) { kids.unshift(attrs); attrs = {}; }
  const [, tag = 'div', rest = ''] = sel.match(/^([a-z0-9-]*)(.*)$/i);
  const el = document.createElement(tag || 'div');
  for (const m of rest.matchAll(/([.#])([\w-]+)/g)) m[1] === '.' ? el.classList.add(m[2]) : (el.id = m[2]);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.classList.add(...String(v).split(/\s+/).filter(Boolean));
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  append(el, kids);
  return el;
}
const append = (el, kids) => {
  for (const k of kids.flat(Infinity)) {
    if (k == null || k === false) continue;
    el.append(k instanceof Node ? k : document.createTextNode(String(k)));
  }
};
export const $ = (s, root = document) => root.querySelector(s);
export const $$ = (s, root = document) => [...root.querySelectorAll(s)];
export const clear = (el, ...kids) => { el.replaceChildren(); append(el, kids); return el; };

export const pl = (x, d = 1) => Number(x).toLocaleString('pl-PL', { minimumFractionDigits: d, maximumFractionDigits: d });
export const proc = (x, d = 1) => `${pl(x * 100, d)}%`;
export const calk = x => Math.round(x).toLocaleString('pl-PL');
export const parsujLiczbe = s => {
  const t = String(s ?? '').trim().replace(/\s/g, '').replace('%', '').replace(',', '.');
  return t === '' ? NaN : Number(t);
};

export const ikona = name => {
  const P = {
    check: 'M5 12.5l4.5 4.5L19 7.5',
    x: 'M6 6l12 12M18 6L6 18',
    lock: 'M7 11V8a5 5 0 0110 0v3M6 11h12v9H6z',
    send: 'M4 12l16-8-6 16-3-7-7-1z',
    spark: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6',
    chat: 'M4 5h16v11H9l-5 4z',
    eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z',
    play: 'M8 5v14l11-7z',
    next: 'M6 5v14l9-7zM17 5v14',
    users: 'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21v-1a6 6 0 0112 0v1M16 3.5a4 4 0 010 7.5M22 21v-1a6 6 0 00-4-5.6',
    download: 'M12 3v12M7 10l5 5 5-5M4 20h16',
    screen: 'M3 4h18v12H3zM8 20h8M12 16v4',
    trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
    up: 'M12 19V5M5 12l7-7 7 7',
    bulb: 'M9 18h6M10 21h4M12 3a6 6 0 00-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0012 3z',
    // ikony etapów
    clip: 'M9 4h6v3H9zM9 5.5H6v15h12v-15h-3M9 12h6M9 16h4',
    percent: 'M19 5L5 19M7.5 9.5a2 2 0 100-4 2 2 0 000 4zM16.5 18.5a2 2 0 100-4 2 2 0 000 4z',
    grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
    funnel: 'M3 4h18l-7 8.5V19l-4 2v-8.5z',
    table: 'M4 5h16v14H4zM4 10h16M4 14.5h16M10 5v14',
    target: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 16.5a4.5 4.5 0 100-9 4.5 4.5 0 000 9zM12 12h.01',
    flag: 'M5 21V4M5 4h12l-2.5 4.5L17 13H5',
    sheet: 'M5 3h14v18H5zM5 9h14M5 15h14M11 3v18',
    list: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
    wrench: 'M14.5 6.5a4 4 0 00-5.2 5.2L3.5 17.5l3 3 5.8-5.8a4 4 0 005.2-5.2l-2.6 2.6-2.7-.4-.4-2.7z',
    toolbox: 'M3 8h18v11H3zM8.5 8V5h7v3M3 13h18M10 13v2h4v-2',
    chip: 'M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4',
    trophy: 'M8 4h8v5a4 4 0 01-8 0zM8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 13v4M9 21h6M10 17h4',
    chart: 'M4 20V11M10 20V5M16 20v-6M21 20H3',
  };
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); svg.classList.add('ico');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', P[name] || ''); svg.append(p);
  return svg;
};

// Komunikaty „toast” ogłaszane czytnikom ekranu przez aria-live.
export function toast(tekst, typ = 'info', ms = 4200) {
  let box = $('#toasts');
  if (!box) { box = h('div#toasts', { 'aria-live': 'polite', role: 'status' }); document.body.append(box); }
  const t = h(`div.toast.${typ}`, tekst);
  box.append(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, ms);
}

// Poziome słupki z etykietami: [{label, value, hi, note}]
export function slupki(items, { max, format = v => v, ariaLabel } = {}) {
  const m = max ?? Math.max(1, ...items.map(i => i.value));
  return h('div.bars', { role: 'list', 'aria-label': ariaLabel },
    items.map(i => h(`div.bar-row${i.hi ? '.hi' : ''}${i.lo ? '.lo' : ''}`, { role: 'listitem' },
      h('span.bar-label', i.label),
      h('span.bar-track', h('span.bar-fill', { style: { width: `${Math.max(0, Math.min(100, (i.value / m) * 100))}%` } })),
      h('span.bar-value', format(i.value), i.note ? h('small', ' ', i.note) : null))));
}

// Kod QR jako SVG (biblioteka qrcode-generator, MIT).
export async function qrSvg(tekst, rozmiar = 240) {
  const { default: qrcode } = await import('./vendor/qrcode.js');
  const qr = qrcode(0, 'M'); qr.addData(tekst); qr.make();
  const n = qr.getModuleCount(), m = 2, s = n + m * 2;
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${s} ${s}`); svg.setAttribute('width', rozmiar); svg.setAttribute('height', rozmiar);
  svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', `Kod QR: ${tekst}`); svg.classList.add('qr');
  svg.setAttribute('shape-rendering', 'crispEdges');
  const bg = document.createElementNS(svg.namespaceURI, 'rect'); bg.setAttribute('width', s); bg.setAttribute('height', s); bg.setAttribute('fill', '#fff');
  const p = document.createElementNS(svg.namespaceURI, 'path'); p.setAttribute('d', d); p.setAttribute('fill', '#0E2A24');
  svg.append(bg, p);
  return svg;
}

const magazyn = typ => ({
  get(k, d = null) { try { const v = window[typ].getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { window[typ].setItem(k, JSON.stringify(v)); } catch { /* brak miejsca lub tryb prywatny */ } },
  del(k) { try { window[typ].removeItem(k); } catch { /* ignoruj */ } },
});
export const store = magazyn('localStorage');
// pamięć jednej karty: w trybie demo każda karta to osobny uczestnik
export const kartaStore = magazyn('sessionStorage');

export const linkUczestnika = pokoj => {
  const u = new URL('./', location.href);
  u.search = `?pokoj=${encodeURIComponent(pokoj)}`;
  return u.toString();
};

export const policz = (obj, f = () => true) => Object.values(obj || {}).filter(f).length;
export const debounce = (fn, ms = 400) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

// Krótka animacja (słupki rosną, karty się pojawiają) przy zmianie zadania albo odsłonięciu odpowiedzi.
export function pulsuj(el) {
  if (!el) return;
  el.classList.remove('enter');
  void el.offsetWidth;
  el.classList.add('enter');
  clearTimeout(el._tEnter);
  el._tEnter = setTimeout(() => el.classList.remove('enter'), 1200);
}
