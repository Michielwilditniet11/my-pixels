// Everything is kept on this device: habits and entries in localStorage, photos in IndexedDB.
import * as C from './core.js';
const KEY = 'my-pixels';
const now = () => C.key(new Date());
let seen = null;
function load() { try { seen = localStorage.getItem(KEY); const s = JSON.parse(seen); if (s) return clean(C.migrate(s, C.defaults(now()))); } catch (e) { console.warn('Could not read saved data', e); try { localStorage.setItem(KEY + '-broken', localStorage.getItem(KEY)); } catch {} } return C.defaults(now()); }
// Backups come from files, so check anything that ends up in styles or loops.
export function clean(S) {
  const hex = (c, d) => /^#[0-9a-f]{6}$/i.test(c) ? c : d, isKey = C.isKey, safe = v => /^[\w-]{1,64}$/.test(String(v)), base = C.defaults(now()).settings;
  const goal = g => Math.min(999, Math.max(1, Math.round(+g) || 1));
  const plan = s => { const days = Array.isArray(s?.days) ? [...new Set(s.days.map(Number))].filter(d => Number.isInteger(d) && d >= 0 && d < 7) : []; return { type: ['daily', 'days', 'weekly'].includes(s?.type) ? s.type : 'daily', days: days.length ? days : [0, 1, 2, 3, 4, 5, 6], times: Math.min(7, Math.max(1, Math.round(+s?.times) || 3)) }; };
  const T = S.settings, one = (o, b, k, ok) => { if (!ok.includes(o[k])) o[k] = b[k]; }, range = (o, k, lo, hi, d) => { o[k] = Number.isFinite(+o[k]) ? Math.min(hi, Math.max(lo, Math.round(+o[k]))) : d; };
  one(T, base, 'theme', ['light', 'dark', 'system']); one(T, base, 'font', ['pixel', 'plain']); one(T, base, 'pixel', ['rounded', 'square', 'dot']); one(T, base, 'checkIcon', ['square', 'circle']); one(T, base, 'weekStart', [0, 5, 6]);
  one(T.behavior, base.behavior, 'view', ['grid', 'week', 'list']); one(T.behavior, base.behavior, 'sort', ['manual', 'name', 'streak', 'strength']); one(T.left, base.left, 'view', ['day', 'week', 'month', 'year', 'life']); one(T.left, base.left, 'lifeUnit', ['weeks', 'months', 'years']); one(T.pet, base.pet, 'look', ['cat', 'classic']); one(T.pet, base.pet, 'activity', ['full', 'calm', 'still']);
  range(T, 'dayStart', 0, 12, 0); range(T.sounds, 'volume', 0, 100, 60); range(S.profile, 'lifespan', 1, 130, 80);
  S.habits = S.habits.filter(h => h && safe(h.id) && h.name).map(h => ({ ...h, id: String(h.id), name: String(h.name), desc: String(h.desc || ''), icon: String(h.icon || 'star'), unit: String(h.unit || ''), color: hex(h.color, '#4fafe2'), goal: goal(h.goal), schedule: plan(h.schedule),
    past: (Array.isArray(h.past) ? h.past : []).filter(p => p && isKey(p.until)).map(p => ({ until: p.until, goal: goal(p.goal), schedule: plan(p.schedule) })).sort((a, b) => a.until.localeCompare(b.until)),
    seg: ['morning', 'afternoon', 'evening'].includes(h.seg) ? h.seg : 'any', cats: Array.isArray(h.cats) ? h.cats.map(String) : [], reminders: (Array.isArray(h.reminders) ? h.reminders : []).filter(r => /^\d\d:\d\d$/.test(r)), created: isKey(h.created) ? h.created : now(), archived: !!h.archived }));
  S.categories = S.categories.filter(c => c && safe(c.id) && c.name).map(c => ({ id: String(c.id), name: String(c.name), icon: String(c.icon || 'star'), color: hex(c.color, '#4fafe2') }));
  for (const l of Object.values(S.logs)) for (const k of Object.keys(l)) if (!isKey(k) || !(l[k] > 0)) delete l[k];
  const ids = new Set(S.habits.map(h => h.id));
  S.journal = S.journal.filter(e => e && safe(e.id) && isKey(e.date)).map(e => ({ ...e, id: String(e.id), ts: String(e.ts || ''), habit: ids.has(e.habit) ? e.habit : null, mood: [0, 1, 2, 3, 4].includes(e.mood) ? e.mood : null, text: String(e.text || ''), photos: Array.isArray(e.photos) ? e.photos.filter(safe).map(String) : [] }));
  S.freezes = S.freezes.filter(f => f && isKey(f.from) && (!f.to || isKey(f.to))); S.settings.left.color = hex(S.settings.left.color, '');
  if (S.profile.birth && !isKey(S.profile.birth)) S.profile.birth = '';
  return S;
}
export let S = load();
export const replace = s => { S = clean(C.migrate(s, C.defaults(now()))); save(); };
// Another open copy of the app may have saved since we last looked: take its version instead of overwriting it
export function sync() { const cur = localStorage.getItem(KEY); if (!cur || cur === seen) return false; S = load(); return true; }
export function save() { try { const t = JSON.stringify(S); localStorage.setItem(KEY, t); seen = t; return true; } catch (e) { dispatchEvent(new CustomEvent('save-failed')); return false; } }
export const today = () => C.todayKey(S);

let db; const open = () => db ||= new Promise((ok, no) => { const r = indexedDB.open(KEY, 1); r.onupgradeneeded = () => r.result.createObjectStore('photos'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = async (mode, fn) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction('photos', mode), r = fn(t.objectStore('photos')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); };
export const photos = { get: id => tx('readonly', s => s.get(id)), put: (id, b) => tx('readwrite', s => s.put(b, id)), del: id => tx('readwrite', s => s.delete(id)), keys: () => tx('readonly', s => s.getAllKeys()), clear: () => tx('readwrite', s => s.clear()) };
export async function backup() {
  const pics = {}; for (const e of S.journal) for (const id of e.photos) { const b = await photos.get(id); if (b) pics[id] = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); }); }
  return JSON.stringify({ app: 'my-pixels', saved: new Date().toISOString(), data: S, photos: pics });
}
export async function restore(text) {
  const f = JSON.parse(text); if (f?.app !== 'my-pixels' || !f.data || !Array.isArray(f.data.habits)) throw new Error('not a backup');
  const next = clean(C.migrate(f.data, C.defaults(now()))); // throws before anything is overwritten
  for (const [id, url] of Object.entries(f.photos || {})) if (/^data:image\/[\w.+-]+;base64,/.test(url)) await photos.put(id, await (await fetch(url)).blob());
  S = next; if (!save()) throw new Error('no space');
  // Tidying up the replaced journal's photos may fail without making the restore itself a failure
  try { const used = new Set(S.journal.flatMap(e => e.photos)); for (const id of await photos.keys()) if (!used.has(id)) await photos.del(id); } catch {}
}
