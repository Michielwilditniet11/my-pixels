// Everything is kept on this device: habits and entries in localStorage, photos in IndexedDB.
import * as C from './core.js';
const KEY = 'my-pixels';
const now = () => C.key(new Date());
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) return clean(C.migrate(s, C.defaults(now()))); } catch (e) { console.warn('Could not read saved data', e); try { localStorage.setItem(KEY + '-broken', localStorage.getItem(KEY)); } catch {} } return C.defaults(now()); }
// Backups come from files, so check anything that ends up in styles or loops.
export function clean(S) {
  const hex = (c, d) => /^#[0-9a-f]{6}$/i.test(c) ? c : d, isKey = k => /^\d{4}-\d\d-\d\d$/.test(k);
  S.habits = S.habits.filter(h => h && h.id && h.name).map(h => ({ ...h, id: String(h.id), name: String(h.name), desc: String(h.desc || ''), icon: String(h.icon || 'star'), unit: String(h.unit || ''), color: hex(h.color, '#4fafe2'), goal: Math.min(999, Math.max(1, Math.round(+h.goal) || 1)),
    schedule: { type: ['daily', 'days', 'weekly'].includes(h.schedule?.type) ? h.schedule.type : 'daily', days: Array.isArray(h.schedule?.days) && h.schedule.days.length ? h.schedule.days.map(Number).filter(d => d >= 0 && d < 7) : [0, 1, 2, 3, 4, 5, 6], times: Math.min(7, Math.max(1, +h.schedule?.times || 3)) },
    seg: ['morning', 'afternoon', 'evening'].includes(h.seg) ? h.seg : 'any', cats: Array.isArray(h.cats) ? h.cats.map(String) : [], reminders: (Array.isArray(h.reminders) ? h.reminders : []).filter(r => /^\d\d:\d\d$/.test(r)), created: isKey(h.created) ? h.created : now(), archived: !!h.archived }));
  S.categories = S.categories.filter(c => c && c.id && c.name).map(c => ({ id: String(c.id), name: String(c.name), icon: String(c.icon || 'star'), color: hex(c.color, '#4fafe2') }));
  for (const l of Object.values(S.logs)) for (const k of Object.keys(l)) if (!isKey(k) || !(l[k] > 0)) delete l[k];
  S.journal = S.journal.filter(e => e && e.id && isKey(e.date)).map(e => ({ ...e, text: String(e.text || ''), photos: Array.isArray(e.photos) ? e.photos.map(String) : [] }));
  S.freezes = S.freezes.filter(f => f && isKey(f.from)); S.settings.left.color = hex(S.settings.left.color, '');
  if (S.profile.birth && !isKey(S.profile.birth)) S.profile.birth = '';
  return S;
}
export let S = load();
export const replace = s => { S = clean(C.migrate(s, C.defaults(now()))); save(); };
export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch (e) { dispatchEvent(new CustomEvent('save-failed')); return false; } }
export const today = () => C.todayKey(S);

let db; const open = () => db ||= new Promise((ok, no) => { const r = indexedDB.open(KEY, 1); r.onupgradeneeded = () => r.result.createObjectStore('photos'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = async (mode, fn) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction('photos', mode), r = fn(t.objectStore('photos')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); };
export const photos = { get: id => tx('readonly', s => s.get(id)), put: (id, b) => tx('readwrite', s => s.put(b, id)), del: id => tx('readwrite', s => s.delete(id)), clear: () => tx('readwrite', s => s.clear()) };
export async function backup() {
  const pics = {}; for (const e of S.journal) for (const id of e.photos) { const b = await photos.get(id); if (b) pics[id] = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); }); }
  return JSON.stringify({ app: 'my-pixels', saved: new Date().toISOString(), data: S, photos: pics });
}
export async function restore(text) {
  const f = JSON.parse(text); if (f?.app !== 'my-pixels' || !f.data || !Array.isArray(f.data.habits)) throw new Error('not a backup');
  const next = clean(C.migrate(f.data, C.defaults(now()))); // throws before anything is overwritten
  for (const [id, url] of Object.entries(f.photos || {})) if (/^data:image\/[\w.+-]+;base64,/.test(url)) await photos.put(id, await (await fetch(url)).blob());
  S = next; if (!save()) throw new Error('no space');
}
