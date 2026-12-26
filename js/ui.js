// Small UI kit: safe templates, navigation, sheets, toasts, shared rows.
import * as C from './core.js';
import { S, save, today } from './store.js';
import { icon, pet, badge } from './art.js';
import { play } from './sound.js';

export const $ = (s, r = document) => r.querySelector(s);
export const raw = s => ({ raw: s });
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = s => String(s).replace(/[&<>"']/g, c => ESC[c]);
const val = v => v == null || v === false || v === true ? '' : Array.isArray(v) ? v.map(val).join('') : typeof v === 'object' ? v.raw : esc(v);
// Everything dropped into h`...` is escaped unless it is itself h`...`
export const h = (s, ...v) => raw(s.reduce((a, x, i) => a + val(v[i - 1]) + x));

export const A = {};       // click actions, by data-act
export const HOLD = {};    // long-press actions, by data-hold
export const ON = {};      // input handlers, by data-on
export const ui = { day: null, cats: new Set(), q: null, seg: 'all', unlocked: false };
export const selDay = () => ui.day && ui.day <= today() ? ui.day : today();

// ---- navigation ----
export const route = () => (location.hash.replace(/^#\/?/, '') || 'habits').split('/').map(s => { try { return decodeURIComponent(s); } catch { return s; } });
const trail = [location.hash];
export const go = async to => { while (sheets.length) await closeSheet(); if (location.hash !== to) location.hash = to; };
export const back = parent => { if (trail.length > 1) history.back(); else location.replace(parent); };
export function noteRoute() { if (trail.at(-2) === location.hash) trail.pop(); else if (trail.at(-1) !== location.hash) trail.push(location.hash); }
A.go = d => { $('#toasts').replaceChildren(); return go(d.to); };
A.back = d => back(d.to || '#/habits');

let draw = () => {}; export const onDraw = f => { draw = f; };
export const refresh = () => { draw(); sheets.at(-1)?.draw(); };

// ---- sheets: the phone's Back button closes them ----
const sheets = []; let waiters = [], closing = null;
// Screens are redrawn after a change; this puts focus back on the same control (keyboards, screen readers, typing)
export function keepFocus(root) {
  const f = document.activeElement; if (!f || !root.contains(f) || f === root) return () => {};
  const at = [...f.attributes].filter(a => a.name === 'id' || (a.name.startsWith('data-') && a.name !== 'data-val')); if (!at.length) return () => {};
  const sel = f.localName + at.map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join(''), i = [...root.querySelectorAll(sel)].indexOf(f); let pos; try { pos = [f.selectionStart, f.selectionEnd]; } catch {}
  return () => { const n = root.querySelectorAll(sel)[i]; if (!n || n === document.activeElement) return; n.focus({ preventScroll: true }); if (pos?.[0] != null) try { n.setSelectionRange(...pos); } catch {} };
}
export function openSheet(view, { cls = '', onClose } = {}) {
  $('#toasts').replaceChildren();
  const el = document.createElement('div'); el.className = 'sheet-wrap ' + cls;
  el.innerHTML = '<div class="shade" data-act="close"></div><section class="sheet" role="dialog" aria-modal="true" tabindex="-1"></section>';
  const box = el.lastChild, s = { el, onClose, from: document.activeElement, draw() { const y = $('.sheet-body', box)?.scrollTop || 0, focus = keepFocus(box); box.innerHTML = view().raw; const b = $('.sheet-body', box); if (b) b.scrollTop = y; focus(); hydrate(box); } };
  $('#sheets').append(el); sheets.push(s); s.draw(); history.pushState({ sheet: sheets.length }, ''); box.focus({ preventScroll: true }); requestAnimationFrame(() => el.classList.add('in'));
}
// A second tap while one is closing must not go back twice
export const closeSheet = () => !sheets.length ? Promise.resolve() : closing ||= new Promise(ok => { waiters.push(() => { closing = null; ok(); }); history.back(); });
A.close = () => closeSheet();
addEventListener('popstate', e => {
  while (sheets.length > (e.state?.sheet || 0)) { const s = sheets.pop(); s.el.classList.remove('in'); s.el.inert = true; setTimeout(() => s.el.remove(), 200); s.onClose?.(); s.from?.isConnected && s.from.focus({ preventScroll: true }); }
  waiters.splice(0).forEach(f => f());
});
addEventListener('keydown', e => { if (e.key === 'Escape' && sheets.length) closeSheet(); });
export const sheetHead = (title, extra = '') => h`<div class="sheet-head"><h2>${title}</h2>${extra}<button class="sq" data-act="close" aria-label="Close">${icon('x')}</button></div>`;
export function ask(title, text, yes, fn, danger = true) {
  let used = false; A['ask-yes'] = async () => { if (used) return; used = true; await closeSheet(); fn(); };
  openSheet(() => h`<div class="dlg">${S.settings.pet.on && S.settings.pet.in.dialogs ? pet(S, today(), { size: 72 }) : ''}<h2>${title}</h2><p>${text}</p><div class="row2"><button class="btn" data-act="close">Cancel</button><button class="btn ${danger ? 'danger' : 'dark'}" data-act="ask-yes">${yes}</button></div></div>`, { cls: 'center' });
}

// ---- toasts ----
export function toast(msg, action) {
  const box = $('#toasts'), t = document.createElement('div'); t.className = 'toast';
  t.innerHTML = h`${S.settings.pet.on && S.settings.pet.in.toasts ? pet(S, today(), { size: 30 }) : ''}<span>${msg}</span>${action ? h`<button>${action[0]}</button>` : ''}`.raw;
  box.replaceChildren(t); const end = setTimeout(() => t.remove(), action ? 4500 : 2600);
  if (action) $('button', t).onclick = () => { clearTimeout(end); t.remove(); action[1](); };
}
addEventListener('save-failed', () => toast('Storage is full. Remove some data or free up space.'));

// ---- changing data ----
export function mutate(fn) { fn(); save(); const fresh = award(); refresh(); if (fresh.length) celebrate(fresh); }
export function award() { const t = today(), fresh = C.earned(S, t).filter(b => !S.badges[b]); fresh.forEach(b => { S.badges[b] = t; }); if (fresh.length) save(); return fresh; }
function celebrate(ids) {
  setTimeout(() => { play('success');
    const outfits = C.OUTFITS.filter(o => ids.some(b => o.need === b || (typeof o.need === 'number' && b.startsWith('stamp:') && +b.slice(-2) === o.need)));
    openSheet(() => h`<div class="dlg party">${S.settings.pet.on && S.settings.pet.in.dialogs ? pet(S, today(), { size: 88, mood: 'happy' }) : ''}<h2>${ids.length > 1 ? `${ids.length} new badges` : 'New badge'}</h2>
      <div class="won">${ids.slice(0, 6).map(b => { const i = C.badgeInfo(b); return h`<figure>${badge(b, true, 68)}<figcaption>${i.name}<small>${i.sub}</small></figcaption></figure>`; })}</div>
      ${outfits.length ? h`<p>Unlocked: ${outfits.map(o => o.name).join(', ')}</p>` : ''}<button class="btn dark" data-act="close">Nice</button></div>`, { cls: 'center' });
  }, 350);
}
export const getPath = p => p.split('.').reduce((o, k) => o?.[k], S);
export const setPath = (p, v) => { const ks = p.split('.'), l = ks.pop(); ks.reduce((o, k) => o[k] ??= {}, S)[l] = v; };
A.set = d => mutate(() => setPath(d.path, JSON.parse(d.val)));
// Leaving a text field saves it, but waits before redrawing: redrawing at once would swallow the tap that left it
let pressing = false, timer; addEventListener('pointerdown', () => { pressing = true; }, true); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { pressing = false; }, true);
export function settle() { clearTimeout(timer); timer = setTimeout(() => { const f = document.activeElement; if (pressing) settle(); else if (f?.matches('input, textarea, select')) f.addEventListener('blur', settle, { once: true }); else mutate(() => {}); }, 60); }
ON.bind = el => { if (el.type === 'color') return mutate(() => setPath(el.dataset.path, el.value)); setPath(el.dataset.path, el.value); save(); settle(); };

// ---- shared bits ----
export const head = (title, btns = '', parent) => h`${parent ? h`<button class="sq" data-act="back" data-to="${parent}" aria-label="Back">${icon('back')}</button>` : ''}<h1>${title}</h1><div class="btns">${btns}</div>`;
export const sq = (ic, act, label, data = '') => h`<button class="sq" data-act="${act}" aria-label="${label}" title="${label}" ${raw(data)}>${icon(ic)}</button>`;
export const radio = on => h`<span class="radio ${on ? 'on' : ''}"></span>`;
export const card = (title, body, { note, right } = {}) => h`<section class="card pad"><div class="card-h"><h2>${title}</h2>${right ? h`<span class="dim">${right}</span>` : ''}</div>${note ? h`<p class="note">${note}</p>` : ''}<hr>${body}</section>`;
export const radios = (path, opts) => h`<div role="radiogroup">${opts.map(([v, l, sub]) => { const on = getPath(path) === v; return h`<button class="line" role="radio" aria-checked="${String(on)}" data-act="set" data-path="${path}" data-val="${JSON.stringify(v)}"><span>${l}${sub ? h`<small>${sub}</small>` : ''}</span>${radio(on)}</button>`; })}</div>`;
export const toggle = (label, path, sub) => { const on = !!getPath(path); return h`<button class="line" role="switch" aria-checked="${String(on)}" data-act="set" data-path="${path}" data-val="${String(!on)}"><span>${label}${sub ? h`<small>${sub}</small>` : ''}</span><i class="switch ${on ? 'on' : ''}"></i></button>`; };
export const fmt = (k, o = {}) => { const d = C.date(k), m = C.MONTHS[d.getMonth()].slice(0, 3); return o.long ? `${C.DAYS[C.dow(k)]} ${d.getDate()} ${C.MONTHS[d.getMonth()]}` : `${d.getDate()} ${m} ${d.getFullYear()}`; };
export const clock = t => { if (S.settings.clock24) return t; const [a, b] = t.split(':'); return `${+a % 12 || 12}:${b} ${+a < 12 ? 'AM' : 'PM'}`; };
export const catChips = act => S.categories.map(c => h`<button class="chip ${ui.cats.has(c.id) ? 'on' : ''}" data-act="${act}" data-id="${c.id}" aria-pressed="${String(ui.cats.has(c.id))}"><i>${icon(c.icon)}</i>${c.name}</button>`);
A.cat = d => { ui.cats.has(d.id) ? ui.cats.delete(d.id) : ui.cats.add(d.id); refresh(); };
export const inCats = x => !ui.cats.size || x.cats.some(c => ui.cats.has(c));
export const orderedDays = () => Array.from({ length: 7 }, (_, i) => (i + S.settings.weekStart) % 7);
export function schedText(x) { const s = x.schedule; if (s.type === 'weekly') return `${s.times}x/w`; if (s.type === 'days' && s.days.length < 7) return s.days.length === 5 && [0, 1, 2, 3, 4].every(d => s.days.includes(d)) ? 'Weekdays' : [...s.days].sort().map(d => C.DAYS[d].slice(0, 2)).join(' '); return `${x.goal}x/d`; }

// Pixel grid. cell(k) says how to paint a day: {r: 0..1 done, over, off, ex}
export function grid(cell, { from, to, now = today(), sel, tips } = {}) {
  const P = 12, N = 10, w0 = C.weekOf(S, from), cols = Math.floor(C.diff(w0, to) / 7) + 1, r = { rounded: 2.5, square: 0, dot: 5 }[S.settings.pixel], g = S.settings.grid; let o = '', months = '', lines = '';
  for (let c = 0; c < cols; c++) for (let i = 0; i < 7; i++) {
    const k = C.add(w0, c * 7 + i); if (tips && (k < from || k > to)) continue; const x = c * P, y = i * P, v = k <= now ? cell(k) : { r: 0 };
    if (k.endsWith('-01')) { months += `<text x="${x}" y="${7 * P + 11}">${C.MONTHS[+k.slice(5, 7) - 1].slice(0, 3)}</text>`; if (g.monthLines && c) lines += `<path d="M${x + P - 1} -1V${y - 1}H${x - 1}V${7 * P - 1}"/>`; }
    const box = (cls, extra = '') => `<rect class="${cls}" x="${x}" y="${y}" width="${N}" height="${N}" rx="${r}"${extra}/>`;
    const tip = tips ? ` data-tip="${esc(tips(k, v))}"` : '';
    o += box('t' + (g.offSchedule && v.off && !v.r ? ' off' : '') + (v.ex && !v.r ? ' ex' : ''), v.r ? '' : tip);
    if (v.r) o += box(v.over && g.overGoal ? 'f over' : 'f', (v.r < 1 ? ` opacity="${(.25 + .55 * v.r).toFixed(2)}"` : '') + tip);
    else if (k === now) o += `<rect class="f" x="${x + 3}" y="${y + 3}" width="4" height="4" pointer-events="none"/>`;
    if (sel === k && sel !== now) o += `<rect class="sel" x="${x + .5}" y="${y + .5}" width="${N - 1}" height="${N - 1}" rx="${r}"/>`;
  }
  const W = cols * P - 2;
  return h`<div class="grid"><div class="gd" aria-hidden="true">${orderedDays().map(d => h`<span>${C.DAYS[d][0]}</span>`)}</div><div class="gs" ${tips ? raw('data-keep="year"') : ''}>${raw(`<svg width="${W}" height="${7 * P + 14}" viewBox="0 0 ${W} ${7 * P + 14}">${o}<g class="ml">${lines}</g><g class="mt">${months}</g></svg>`)}</div></div>`;
}
export const habitCell = x => k => { const n = C.count(S, x, k), goal = C.goalAt(x, k); return { goal, r: Math.min(1, n / goal), over: n > goal, off: !C.onDay(x, k) || k < x.created, ex: C.excused(S, x, k), n }; };

export function download(name, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); }
export async function shareFile(name, blob, title) {
  const f = new File([blob], name, { type: blob.type });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], title }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  download(name, blob); toast('Saved to your downloads'); return true;
}
export let hydrate = () => {}; export const onHydrate = f => { hydrate = f; };
export { icon };
