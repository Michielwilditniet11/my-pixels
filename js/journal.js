import * as C from './core.js';
import { S, today, photos } from './store.js';
import { face, MOODS } from './art.js';
import { $, h, raw, A, ON, ui, go, back, ask, toast, mutate, refresh, head, sq, catChips, inCats, fmt, clock, openSheet, closeSheet, sheetHead, radio, card, toggle, icon, onHydrate } from './ui.js';
import { byId } from './habits.js';

const PROMPTS = ['What went well today?', 'What made you smile?', 'What did you learn?', 'What are you grateful for?', 'What would you do differently?', 'What gave you energy?', 'What do you want from tomorrow?'];
let leaving = false, jsort = 'new', E = null, Efor = null, gone = [], rec = null;
const entries = id => S.journal.filter(e => (e.habit || null) === id).sort((a, b) => (b.date + b.ts).localeCompare(a.date + a.ts));
const locked = () => S.settings.journal.pin && !ui.unlocked;
const row = e => h`<button class="card entry" data-act="go" data-to="#/journal/${e.habit || 'reflections'}/${e.id}"><div class="eh"><b>${fmt(e.date, { long: 1 })}</b><span class="dim">${e.date.slice(0, 4)}</span>${e.mood != null ? face(e.mood, 24) : ''}</div>${e.text ? h`<p>${e.text}</p>` : ''}${e.photos.length ? h`<div class="ph">${e.photos.slice(0, 4).map(p => h`<img data-photo="${p}" alt="">`)}</div>` : ''}</button>`;
const folder = (to, ic, title, sub, color, n) => h`<button class="folder" style="${color ? `--c:${color}` : ''}" data-act="go" data-to="${to}"><svg class="tab" viewBox="0 0 70 10" aria-hidden="true"><path d="M.500 10V8a7.500 7.500 0 0 1 7.500-7.500h50L66 9.500"/></svg><span class="ic ${color ? '' : 'grey'}">${icon(ic)}</span><span class="tx"><b>${title}</b><span>${sub}</span></span>${n ? h`<span class="dim">${n}</span>` : ''}${icon('next', 'small')}</button>`;

export function journal(id, eid) {
  if (locked()) return lockScreen();
  if (eid) return editor(id, eid);
  if (id) return folderView(id);
  const q = (ui.jq || '').trim().toLowerCase(), last = x => entries(x)[0]?.date || '';
  let hs = C.active(S).filter(inCats); if (jsort === 'name') hs = [...hs].sort((a, b) => a.name.localeCompare(b.name)); if (jsort === 'recent') hs = [...hs].sort((a, b) => last(b.id).localeCompare(last(a.id)));
  const found = q ? S.journal.filter(e => (e.text + ' ' + (byId(e.habit)?.name || '')).toLowerCase().includes(q)).sort((a, b) => b.date.localeCompare(a.date)) : [];
  return { head: head('Journal', sq('gear', 'go', 'Journal settings', 'data-to="#/settings/journal"')),
    main: h`<div class="chips" data-keep="chips"><button class="chip sqc ${ui.jq != null ? 'on' : ''}" data-act="jsearch" aria-label="Search"><i>${icon('search')}</i></button><button class="chip sqc ${jsort !== 'new' ? 'on' : ''}" data-act="jsort" aria-label="Sort"><i>${icon('sort')}</i></button>${catChips('cat')}</div>
    ${ui.jq != null ? h`<input class="field" id="jq" type="search" placeholder="Search your journal" value="${ui.jq}" data-live="jq" aria-label="Search your journal">` : ''}
    ${q ? found.length ? found.map(row) : h`<div class="empty"><p>No entries match</p></div>` : h`${ui.cats.size ? '' : folder('#/journal/reflections', 'journal', 'Reflections', entries(null)[0]?.text || 'Reflect on your day', '', entries(null).length)}${hs.map(x => folder('#/journal/' + x.id, x.icon, x.name, entries(x.id)[0]?.text || x.desc || 'No entries yet', x.color, entries(x.id).length))}`}` };
}
A.jsearch = () => { ui.jq = ui.jq == null ? '' : null; refresh(); $('#jq')?.focus(); };
A.jsort = () => openSheet(() => h`${sheetHead('Sort journal')}<div class="sheet-body">${[['new', 'My own order'], ['name', 'Name'], ['recent', 'Last written']].map(([v, l]) => h`<button class="line" data-act="jsortset" data-v="${v}"><span>${l}</span>${radio(jsort === v)}</button>`)}</div>`);
A.jsortset = d => { jsort = d.v; refresh(); closeSheet(); };

function folderView(id) {
  const x = byId(id), es = entries(x ? id : null);
  return { head: head(x ? x.name : 'Reflections', sq('plus', 'go', 'New entry', `data-to="#/journal/${x ? id : 'reflections'}/new"`), '#/journal'),
    main: es.length ? h`${es.map(row)}` : h`<div class="empty">${icon('journal', 'huge')}<p>${x ? 'Nothing written yet' : 'Reflect on your day'}</p><button class="btn dark" data-act="go" data-to="#/journal/${x ? id : 'reflections'}/new">Write something</button></div>` };
}
function editor(id, eid) {
  if (Efor !== id + eid) { const e = S.journal.find(y => y.id === eid); E = e ? structuredClone(e) : { id: C.uid(), habit: byId(id) ? id : null, date: today(), ts: new Date().toTimeString().slice(0, 5), mood: null, text: '', photos: [] }; Efor = id + eid; gone = []; }
  const old = S.journal.some(y => y.id === E.id), x = byId(E.habit), J = S.settings.journal, voice = window.SpeechRecognition || window.webkitSpeechRecognition;
  return { head: head(old ? 'Entry' : 'New entry', old ? sq('trash', 'edel', 'Delete entry') : '', '#/journal/' + id),
    main: h`<section class="card pad"><div class="card-h"><h2>${x ? x.name : 'Reflections'}</h2><input class="field date" type="date" value="${E.date}" max="${today()}" data-e="date" aria-label="Date"></div><hr>
    ${J.moods ? h`<div class="moods" role="radiogroup" aria-label="Mood">${MOODS.map((m, i) => h`<button class="${E.mood === i ? 'on' : ''}" role="radio" aria-checked="${String(E.mood === i)}" data-act="mood" data-v="${i}">${face(i, 34)}<small>${m}</small></button>`)}</div>` : ''}
    <textarea class="field" data-e="text" rows="9" placeholder="${J.prompts && !x ? PROMPTS[C.dow(E.date)] : 'Write anything'}" aria-label="Entry">${E.text}</textarea>
    <div class="row2"><label class="btn"><input type="file" accept="image/*" multiple data-on="pics" hidden>${icon('image')}Photo</label>${voice ? h`<button class="btn ${rec ? 'danger' : ''}" data-act="voice">${icon('mic')}${rec ? 'Stop' : 'Dictate'}</button>` : ''}</div>
    ${E.photos.length ? h`<div class="ph big">${E.photos.map(p => h`<span><img data-photo="${p}" alt="Photo in this entry"><button data-act="unpic" data-id="${p}" aria-label="Remove photo">${icon('x')}</button></span>`)}</div>` : ''}</section>`,
    foot: h`<button class="btn dark wide" data-act="esave">Save entry</button>` };
}
export const entryInput = el => { if (el.value || el.dataset.e === 'text') E[el.dataset.e] = el.value; };
A.mood = d => { E.mood = E.mood === +d.v ? null : +d.v; refresh(); };
export function dropEntry() { rec?.stop(); rec = null; if (E) { const kept = new Set(S.journal.flatMap(e => e.photos)); [...E.photos, ...gone].forEach(p => { if (!kept.has(p)) photos.del(p).catch(() => {}); }); } E = null; Efor = null; gone = []; leaving = false; }
A.esave = () => { if (!E || leaving) return; if (E.date > today()) E.date = today(); E.text = E.text.trim(); if (!E.text && !E.photos.length && E.mood == null) return toast('Write something first'); leaving = true; const e = E, i = S.journal.findIndex(y => y.id === e.id);
  if (i < 0) S.journal.push(e); else S.journal[i] = e; back('#/journal'); setTimeout(() => { mutate(() => {}); toast('Saved'); }, 60); };
A.edel = () => ask('Delete this entry?', 'The text and its photos are removed for good.', 'Delete', () => { if (!E || leaving) return; leaving = true; const id = E.id; gone.push(...E.photos); S.journal = S.journal.filter(e => e.id !== id); E.photos = []; back('#/journal'); setTimeout(() => mutate(() => {}), 60); });
A.unpic = d => { gone.push(d.id); E.photos = E.photos.filter(p => p !== d.id); refresh(); };
ON.pics = async el => { for (const f of [...el.files]) { try { const b = await createImageBitmap(f), s = Math.min(1, 1600 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = b.width * s; c.height = b.height * s; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .85)), id = C.uid(); await photos.put(id, blob); if (!E) return; E.photos.push(id); } catch { toast('That photo could not be added'); } } refresh(); };
A.voice = () => { if (rec) { rec.stop(); return; } const R = window.SpeechRecognition || window.webkitSpeechRecognition; rec = new R(); rec.continuous = !/Android/.test(navigator.userAgent); /* Android repeats words in continuous mode */ rec.lang = navigator.language;
  rec.onresult = e => { if (!E) return; for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) E.text = (E.text ? E.text.trimEnd() + ' ' : '') + e.results[i][0].transcript.trim(); refresh(); };
  rec.onerror = e => { if (e.error !== 'no-speech' && e.error !== 'aborted') toast(e.error === 'not-allowed' ? 'Allow the microphone to dictate' : 'Dictation is not available right now'); }; rec.onend = () => { rec = null; if (E) refresh(); }; try { rec.start(); } catch { rec = null; } refresh(); };

const urls = new Map();
onHydrate(root => root.querySelectorAll('img[data-photo]').forEach(async i => { const id = i.dataset.photo; try { if (!urls.has(id)) { const b = await photos.get(id); if (!b) return i.remove(); urls.set(id, URL.createObjectURL(b)); } i.src = urls.get(id); } catch { i.remove(); } }));

// ---- PIN lock: keeps people out of the screen; it does not encrypt what's stored ----
let pin = '', first = null, mode = null, bad = '';
const digest = async (p, salt) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + p)))].map(b => b.toString(16).padStart(2, '0')).join('');
const pad = title => h`<div class="pin">${icon('lock', 'huge')}<h2>${title}</h2><div class="dots" aria-label="${pin.length} of 4 digits">${[0, 1, 2, 3].map(i => h`<i class="${pin.length > i ? 'on' : ''}"></i>`)}</div><p class="note" role="alert">${bad}</p><div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => h`<button data-act="pin" data-n="${n}">${n}</button>`)}<span></span><button data-act="pin" data-n="0">0</button><button data-act="pin" data-n="x" aria-label="Delete digit">${icon('back')}</button></div></div>`;
const lockScreen = () => { mode = 'open'; return { head: head('Journal'), main: pad('Enter your PIN') }; };
A.pin = async d => { bad = ''; if (d.n === 'x') pin = pin.slice(0, -1); else if (pin.length < 4) pin += d.n; refresh(); if (pin.length < 4 || d.n === 'x') return; const p = pin; pin = '';
  if (mode === 'open') { if (await digest(p, S.settings.journal.salt) === S.settings.journal.pin) ui.unlocked = true; else bad = 'Wrong PIN. Try again.'; refresh(); }
  else if (!first) { first = p; refresh(); } else if (first === p) { const salt = C.uid() + C.uid(), hash = await digest(p, salt); await closeSheet(); mutate(() => { S.settings.journal.salt = salt; S.settings.journal.pin = hash; }); ui.unlocked = true; toast('Journal locked with your PIN'); } else { first = null; bad = 'Those did not match. Start again.'; refresh(); } };
A.setpin = () => { pin = ''; first = null; bad = ''; mode = 'set'; openSheet(() => h`${sheetHead('Journal lock')}<div class="sheet-body">${pad(first ? 'Repeat your PIN' : 'Choose a PIN')}</div>`, { onClose: () => { pin = ''; } }); };
A.unpin = () => ask('Turn off the lock?', 'Anyone using this phone could then open your journal.', 'Turn off', () => mutate(() => { S.settings.journal.pin = ''; }));
export const relock = () => { pin = ''; if (ui.unlocked) { ui.unlocked = false; return true; } };
export const journalSettings = () => locked() ? lockScreen().main : h`${card('Writing', h`${toggle('Mood faces', 'settings.journal.moods')}${toggle('Daily prompts', 'settings.journal.prompts', 'A question to start Reflections')}`)}${card('Journal lock', S.settings.journal.pin ? h`<button class="line" data-act="setpin"><span>Change PIN</span>${icon('next')}</button><button class="line" data-act="unpin"><span>Turn off lock</span>${icon('next')}</button>` : h`<button class="line" data-act="setpin"><span>Set a PIN</span>${icon('next')}</button>`, { note: 'Asks for a PIN when you open the journal. Backups are not covered by the lock, and a forgotten PIN cannot be reset.' })}`;
