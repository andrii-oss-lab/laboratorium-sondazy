// Zadanie 6 „Zaprojektuj ankietę”: wspólne elementy dla uczestnika, ekranu i panelu.
// Projekt w bazie: { temat, cel, pop, dobor, opis, pyt: { nom|por|licz|otw: { q, a } }, kolej, narz, ust, link, wyslano }

import { h, ikona } from './ui.js';
import { PROJEKT, KOLEJNOSC, kolejnoscPoprawna } from './content.js';
import { diagnoza } from './doctor.js';

const opcje = a => String(a || '').split('/').map(s => s.trim()).filter(Boolean);

// Dodatkowe uwagi zależne od rodzaju skali (oprócz ogólnego „doktora pytań”)
export function sprawdzSkale(id, q, a) {
  const out = [];
  const W = (typ, tytul, opis) => out.push({ typ, tytul, opis });
  if (!String(q || '').trim()) return out;
  const o = opcje(a);
  if (id === 'nom') {
    if (o.length < 2) W('w', 'Za mało kategorii', 'Skala nominalna potrzebuje co najmniej dwóch kategorii. Dodaj też „inne”, jeśli lista nie jest pełna.');
    else if (o.some(x => /\d+\s*[–-]\s*\d+/.test(x))) W('i', 'To raczej skala ilościowa', 'Przedziały liczbowe mają porządek. Przenieś je do pytania ilościowego.');
    else if (!o.some(x => /inn|nie wiem|nie dotyczy/i.test(x))) W('i', 'Brak „inne”', 'Jeśli lista nie obejmuje wszystkich możliwości, dodaj „inne”.');
  }
  if (id === 'por') {
    const bezNw = o.filter(x => !/nie wiem|trudno powiedzieć|nie dotyczy/i.test(x));
    if (bezNw.length && bezNw.length < 4) W('w', 'Za krótka skala', 'Skala porządkowa ma zwykle 5 stopni (np. od „zdecydowanie się nie zgadzam” do „zdecydowanie się zgadzam”).');
    else if (bezNw.length % 2 === 0 && bezNw.length) W('i', 'Parzysta liczba stopni', 'Bez środka skali respondent musi się opowiedzieć. To świadoma decyzja, nie błąd.');
  }
  if (id === 'licz') {
    if (o.length && !o.some(x => /\d/.test(x))) W('w', 'Brak liczb', 'Pytanie ilościowe ma odpowiedź liczbową albo przedziały liczbowe.');
  }
  if (id === 'otw' && o.length > 1) W('w', 'Pytanie otwarte z listą', 'Pytanie otwarte nie ma listy odpowiedzi: respondent pisze sam.');
  return out;
}

// Diagnoza jednego pytania projektu: doktor pytań + uwagi do skali
export function diagnozaPytania(skala, q, a) {
  const s = PROJEKT.skale.find(x => x.id === skala);
  const ogolne = diagnoza(q, s?.odp ? a : '').filter(d => !(skala === 'otw' && /nie wiem|Jedna odpowiedź/.test(d.tytul)));
  const dodatkowe = sprawdzSkale(skala, q, a);
  const widziane = new Set();
  const all = [...dodatkowe, ...ogolne].filter(d => !widziane.has(d.tytul) && widziane.add(d.tytul));
  if (dodatkowe.some(d => d.typ === 'w')) return all.filter(d => d.typ !== 'ok');
  return all;
}

export function kompletnosc(v = {}) {
  const pytan = PROJEKT.skale.filter(s => String(v.pyt?.[s.id]?.q || '').trim()).length;
  const kroki = [
    v.temat != null && String(v.cel || '').trim().length > 0,
    !!v.dobor,
    pytan === 4,
    typeof v.kolej === 'string',
    v.narz != null,
  ];
  return { pytan, kroki, gotowe: kroki.filter(Boolean).length, pelny: v.temat != null && !!v.dobor && pytan === 4 };
}

const trafienia = o => (typeof o === 'string' ? kolejnoscPoprawna.filter((id, i) => o.split(',')[i] === id).length : 0);
export const ostrzezenia = v => PROJEKT.skale.reduce((n, s) => n + diagnozaPytania(s.id, v.pyt?.[s.id]?.q, v.pyt?.[s.id]?.a).filter(d => d.typ === 'w').length, 0);

// Karta projektu na ekran, do galerii i do panelu
export function kartaProjektu(v = {}, { nick = '', duzy = false, glosy = null, wygrany = false, akcja = null } = {}) {
  const temat = PROJEKT.tematy[v.temat];
  const dob = PROJEKT.dobor.find(d => d.id === v.dobor);
  const tr = trafienia(v.kolej);
  const ostr = ostrzezenia(v);
  const rozmiar = duzy === true ? '.duzy' : duzy ? `.${duzy}` : '';
  return h(`section.result-card.proj-card${rozmiar}${wygrany ? '.wygrany' : ''}`,
    h('div.proj-top',
      h('p.eyebrow', temat ? temat.t : 'Temat nie wybrany'),
      nick ? h('span.chip', nick) : null,
      ostr ? h('span.chip.uwagi', `uwagi doktora: ${ostr}`) : null,
      wygrany ? h('span.chip.live', ikona('spark'), 'najwięcej głosów') : null),
    v.cel ? h('p.proj-cel', v.cel) : null,
    h('p.proj-meta', v.pop ? [h('b', 'Populacja: '), v.pop, ' · '] : null, h('b', 'Dobór: '), dob ? dob.t : '–'),
    h('ol.proj-pyt', PROJEKT.skale.map(s => {
      const p = v.pyt?.[s.id] || {};
      if (!String(p.q || '').trim()) return h('li.puste', h('span.proj-skala', s.t), ' –');
      const w = diagnozaPytania(s.id, p.q, p.a).filter(d => d.typ === 'w').length;
      return h('li', h('span.proj-skala', s.t), ' ', p.q,
        s.odp && p.a ? h('small.proj-odp', opcje(p.a).join(' · ')) : null,
        w ? h('span.proj-warn', `${w} ${w === 1 ? 'uwaga' : 'uwagi'}`) : h('span.proj-ok', ikona('check'), ' ok'));
    })),
    h('p.proj-meta',
      h('b', 'Kolejność bloków: '), `${tr} z ${kolejnoscPoprawna.length} na miejscu`,
      ' · ', h('b', 'Narzędzie: '), v.narz != null ? PROJEKT.narzedzia[v.narz] : '–'),
    v.link ? h('p.proj-link', ikona('send'), ' ', v.link) : null,
    glosy != null ? h('p.proj-glosy', h('b', String(glosy)), ` ${glosy === 1 ? 'głos' : glosy % 10 >= 2 && glosy % 10 <= 4 && (glosy % 100 < 10 || glosy % 100 >= 20) ? 'głosy' : 'głosów'}`) : null,
    akcja);
}

export const tekstBloku = id => KOLEJNOSC.bloki.find(b => b.id === id)?.t || id;
