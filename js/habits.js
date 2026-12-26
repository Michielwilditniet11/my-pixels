import * as C from './core.js';
import { S, today, save } from './store.js';
import { pet, logo, HABIT_ICONS, COLORS } from './art.js';
import { play } from './sound.js';
import { PASSAGES } from './stoic.js';
import { $, h, raw, A, HOLD, ON, ui, selDay, go, back, openSheet, closeSheet, sheetHead, ask, toast, mutate, refresh, settle, head, sq, radio, catChips, inCats, grid, habitCell, schedText, fmt, clock, orderedDays, icon } from './ui.js';

export const byId = id => S.habits.find(x => x.id === id);
const SEG = { morning: 'sun', afternoon: 'cup', evening: 'moon', any: 'alarm' };
export const setupSteps = () => [
  { name: 'Add your details', ok: !!(S.profile.name || S.profile.birth), go: '#/settings/profile' },
  { name: 'Create your own habit', ok: S.habits.some(x => !x.sample), go: '#/habit/new' },
  { name: 'Set a reminder', ok: S.habits.some(x => x.reminders.length), go: '#/settings/notifications' },
  { name: 'Install on your phone', ok: !!S.tips.installed, go: '#/settings/install' },
];
export const wordmark = () => { const c = ['#f4953b', '#d34e4f', '#75c25a', '#4fafe2', '#9a59b5', '#c91487']; return h`<span class="wm" aria-label="My Pixels"><b>MY</b>&nbsp;${[...'PIXELS'].map((l, i) => h`<b style="color:${c[i]}">${l}</b>`)}</span>`; };

const ideaRow = (g, it) => { const [name, desc, ic, color] = it, on = C.hasIdea(S, name), sc = it[4]; return h`<button class="line idea" style="--c:${color}" data-act="addidea" data-name="${name}" ${on ? raw('disabled') : ''} aria-label="${on ? 'Already added' : 'Add'}: ${name}"><i class="mini">${icon(ic)}</i><span>${name}<small>${[desc, it[5] > 1 && `${it[5]} ${it[6]}`, sc.type === 'weekly' ? `${sc.times}x a week` : sc.type === 'days' ? 'Weekdays' : 'Every day'].filter(Boolean).join(' · ')}</small></span>${icon(on ? 'check' : 'plus')}</button>`; };
function ideaCard() {
  const xs = C.nextIdeas(S, 3); if (!xs.length) return '';
  return h`<section class="card pad ideas"><div class="card-h"><h2>Ideas for you</h2><button class="xx" data-act="hideideas" aria-label="Hide ideas">${icon('x')}</button></div><hr>${xs.map(([g, it]) => ideaRow(g, it))}<button class="btn" data-act="go" data-to="#/ideas">See all ideas</button></section>`;
}
export const ideas = () => ({ head: head('Ideas', '', '#/habits'), main: h`<div class="chips" data-keep="chips">${['', ...C.IDEAS.map(g => g.group)].map(g => h`<button class="chip plain ${(ui.ideas || '') === g ? 'on' : ''}" data-act="ideagroup" data-g="${g}" aria-pressed="${String((ui.ideas || '') === g)}">${g || 'All'}</button>`)}</div><p class="note">Tap one to add it. You can change its goal, days or name afterwards.</p>${C.IDEAS.filter(g => !ui.ideas || g.group === ui.ideas).map(g => h`<section class="card pad"><h2>${g.group}</h2><hr>${g.items.map(it => ideaRow(g, it))}</section>`)}` });
A.ideagroup = d => { ui.ideas = d.g; refresh(); $('#main').scrollTop = 0; };

// ---- today's Marcus Aurelius ----
const passage = k => { const [id, text, rule] = PASSAGES[C.passageIndex(k, PASSAGES.length)], [b, s] = id.split('.'); return { text, rule, ref: `Meditations, book ${b}, section ${s}` }; };
const stoicCard = () => h`<section class="card stoic"><button class="open" data-act="stoic"><span class="wi">${icon('book')}<b>Marcus Aurelius</b></span><q class="read">${passage(today()).text}</q><small>Read today’s text and principle</small></button><button class="xx" data-act="stoicoff" aria-label="Hide until tomorrow">${icon('x')}</button></section>`;
export function stoic() {
  const t = today(), k = ui.stoic && ui.stoic < t ? ui.stoic : t, p = passage(k);
  return { head: head('Marcus Aurelius', '', '#/habits'), main: h`<section class="card pad"><div class="card-h"><h2>${k === t ? 'Today' : fmt(k, { long: 1 })}</h2></div><hr><blockquote class="read big">${p.text}</blockquote><p class="note">${p.ref}</p><div class="rule"><h3>${k === t ? 'Live by this today' : 'The principle of that day'}</h3><p class="read">${p.rule}</p></div></section><p class="note">Translated by George Long, 1862. In his older English, thou and thee mean you, and thy means your. The principle is a modern takeaway written for this app, not a quote.</p>`,
    foot: h`<div class="row2 pn"><button class="btn" data-act="stoicday" data-k="${C.add(k, -1)}">${icon("back")}Earlier</button><button class="btn" data-act="stoicday" data-k="${C.add(k, 1)}" ${k === t ? raw('disabled') : ''}>Later${icon("next")}</button></div>` };
}
A.stoic = () => { ui.stoic = null; go('#/stoic'); };
A.stoicoff = () => { mutate(() => { S.stoicOff = today(); }); toast('Hidden until tomorrow', ['Undo', () => mutate(() => { S.stoicOff = ''; })]); };
A.stoicday = d => { ui.stoic = d.k; refresh(); $('#main').scrollTop = 0; };
A.hideideas = () => { mutate(() => { S.hideIdeas = true; }); toast('Hidden. Find them again under New habit.'); };
A.addidea = d => { for (const g of C.IDEAS) { const it = g.items.find(i => i[0] === d.name); if (!it || C.hasIdea(S, d.name)) continue;
  const x = C.ideaHabit(g, it, today()), extra = C.IDEA_CATS[g.cat], newCat = extra && !S.categories.some(c => c.id === g.cat);
  mutate(() => { if (newCat) S.categories.push({ ...extra }); S.habits.push(x); });
  toast(`${x.name} added`, ['Undo', () => mutate(() => { S.habits = S.habits.filter(y => y.id !== x.id); delete S.logs[x.id]; if (newCat && !S.habits.some(y => y.cats.includes(g.cat))) S.categories = S.categories.filter(c => c.id !== g.cat); })]); return; } };

function list(k) {
  const B = S.settings.behavior, q = (ui.q || '').trim().toLowerCase(), t = today();
  let xs = C.active(S).filter(inCats).filter(x => !q || (x.name + ' ' + x.desc).toLowerCase().includes(q));
  if (ui.seg === 'due') xs = xs.filter(x => C.onDay(x, k)); else if (ui.seg !== 'all') xs = xs.filter(x => x.seg === ui.seg);
  if (B.hideDone) xs = xs.filter(x => !C.done(S, x, k));
  const s = { name: (a, b) => a.name.localeCompare(b.name), streak: (a, b) => b.v - a.v, strength: (a, b) => b.v - a.v }[B.sort];
  if (s) xs = xs.map(x => ({ x, name: x.name, v: B.sort === 'streak' ? C.streaks(S, x, t).now : B.sort === 'strength' ? C.strength(S, x, t).at(-1)?.v || 0 : 0 })).sort(s).map(o => o.x);
  if (B.doneLast) xs = [...xs.filter(x => !C.done(S, x, k)), ...xs.filter(x => C.done(S, x, k))];
  return xs;
}
function info(x) {
  const I = S.settings.info, st = C.streaks(S, x, today()), sep = raw('<em></em>'), g = [];
  if (I.goal) g.push(h`<span>${schedText(x)}</span>`);
  const mid = [I.time && x.seg !== 'any' && icon(SEG[x.seg]), I.reminder && icon(x.reminders.length ? 'alarm' : 'alarmoff'), I.journal && S.journal.some(e => e.habit === x.id) && icon('journal')].filter(Boolean); if (mid.length) g.push(mid);
  const cs = I.categories ? S.categories.filter(c => x.cats.includes(c.id)) : []; if (cs.length) g.push(cs.map(c => icon(c.icon)));
  if (!I.streak && !g.length) return '';
  return h`<div class="info">${I.streak ? h`<span class="fl" title="Current streak">${icon('flame')}${st.now}${st.unit === 'weeks' ? 'w' : ''}</span>` : ''}<span class="sp"></span>${g.map((p, i) => [i ? sep : '', p])}</div>`;
}
function checkBtn(x, k) {
  const n = C.count(S, x, k), goal = C.goalAt(x, k), ok = n >= goal;
  return h`<button class="check ${ok ? 'ok' : ''} ${S.settings.checkIcon}" style="--p:${Math.min(100, n / goal * 100)}%" data-act="check" data-hold="adjust" data-id="${x.id}" aria-label="${ok ? 'Done' : 'Check in'}: ${x.name}${goal > 1 ? `, ${n} of ${goal}` : ''}">${goal > 1 && !(ok && n === goal) ? h`<span>${n}/${goal}</span>` : icon('check')}</button>`;
}
function cardFor(x, k) {
  const v = S.settings.behavior.view, t = today();
  const week = () => h`<div class="wk">${Array.from({ length: 7 }, (_, i) => C.add(t, i - 6)).map(d => { const c = habitCell(x)(d); return h`<button class="${c.r >= 1 ? 'on' : c.r ? 'part' : ''} ${c.off ? 'off' : ''} ${d === k ? 'sel' : ''}" data-act="pixel" data-id="${x.id}" data-k="${d}" aria-label="${fmt(d, { long: 1 })}: ${c.r >= 1 ? 'done' : 'not done'}"><small>${C.DAYS[C.dow(d)][0]}</small>${+d.slice(8)}</button>`; })}</div>`;
  return h`<article class="card habit" style="--c:${x.color}"><div class="top"><button class="ic" data-act="menu" data-id="${x.id}" aria-label="Options for ${x.name}">${icon(x.icon)}</button><button class="tx" data-act="menu" data-id="${x.id}" tabindex="-1"><b>${x.name}</b>${x.desc ? h`<span>${x.desc}</span>` : ''}</button>${checkBtn(x, k)}</div>
  ${v === 'list' ? '' : info(x)}${v === 'grid' ? h`<div class="gridtap" data-act="cal" data-id="${x.id}">${grid(habitCell(x), { from: C.add(t, -7 * 41), to: t, sel: k })}</div>` : v === 'week' ? week() : ''}</article>`;
}
export function habits() {
  const k = selDay(), t = today(), B = S.settings.behavior, xs = list(k), P = S.settings.pet, steps = setupSteps(), n = steps.filter(s => s.ok).length, pr = C.dayProgress(S, k), fz = C.frozen(S, t);
  let body;
  if (!C.active(S).length) body = h`<div class="empty">${P.on ? pet(S, t, { size: 96 }) : ''}<p>No habits yet</p><button class="btn dark" data-act="go" data-to="#/habit/new">Create a habit</button></div>`;
  else if (!xs.length) body = h`<div class="empty"><p>Nothing matches these filters</p><button class="btn" data-act="clearf">Show everything</button></div>`;
  else if (B.group) body = ['morning', 'afternoon', 'evening', 'any'].map(s => { const g = xs.filter(x => x.seg === s); return g.length ? h`<h3 class="sec">${s === 'any' ? 'Any time' : s}</h3>${g.map(x => cardFor(x, k))}` : ''; });
  else body = xs.map(x => cardFor(x, k));
  const rings = [15, 11.5, 8, 4.5].map((r, i) => { const on = pr.all && pr.done / pr.all > (3 - i) / 4; return `<circle cx="18" cy="18" r="${r}" class="${on ? 'on' : ''}"/>`; }).join('');
  return {
    head: h`<button class="brand" data-act="top" aria-label="My Pixels, scroll to top">${logo(30)}${wordmark()}</button><div class="btns"><button class="av" data-act="go" data-to="#/settings/profile" aria-label="Your details">${S.profile.name ? S.profile.name[0] : icon('user')}</button><button class="sq dark ${fz ? 'frozen' : ''}" data-act="go" data-to="#/settings/freeze" aria-label="Streak freeze${fz ? ', on' : ''}">${icon('snow')}</button><button class="sq dark" data-act="go" data-to="#/habit/new" aria-label="New habit">${icon('plus')}</button></div>`,
    main: h`<div class="chips" data-keep="chips"><button class="chip sqc ${ui.q !== null ? 'on' : ''}" data-act="search" aria-label="Search"><i>${icon('search')}</i></button><button class="chip sqc ${B.sort !== 'manual' ? 'on' : ''}" data-act="sort" aria-label="Sort"><i>${icon('sort')}</i></button><button class="chip sqc ${ui.seg !== 'all' ? 'on' : ''}" data-act="segs" aria-label="Filter by schedule"><i>${icon('calendar')}</i></button>${catChips('cat')}</div>
    ${ui.q !== null ? h`<input class="field" id="q" type="search" placeholder="Search habits" value="${ui.q}" data-live="q" aria-label="Search habits">` : ''}
    ${fz ? h`<button class="card banner" data-act="go" data-to="#/settings/freeze">${icon('snow')}<span>Streaks are frozen</span>${icon('next')}</button>` : ''}
    ${!S.hideSetup && n < 4 ? h`<div class="card setup">${P.on && P.in.home ? pet(S, t, { size: 40 }) : ''}<button class="su" data-act="go" data-to="#/settings/setup"><span>Complete setup</span><span class="bar"><i style="width:${n * 25}%"></i></span></button><div><button class="xx" data-act="hidesetup" aria-label="Hide setup">${icon('x')}</button><b>${n}/4</b></div></div>` : P.on && P.in.home && C.active(S).length ? h`<div class="stroll">${pet(S, t, { size: 40, mood: pr.all && pr.done === pr.all ? 'happy' : '' })}<span>${pr.all === 0 ? 'Nothing due. Rest up!' : pr.done === pr.all ? 'All done. Well played!' : `${pr.all - pr.done} to go ${k === t ? 'today' : 'on this day'}`}</span></div>` : ''}
    ${B.stoic && S.stoicOff !== t && ui.q === null && !ui.cats.size && ui.seg === 'all' ? stoicCard() : ''}${body}${!S.hideIdeas && ui.q === null && !ui.cats.size && ui.seg === 'all' ? ideaCard() : ''}`,
    foot: h`<div class="days" data-keep="days">${Array.from({ length: 45 }, (_, i) => C.add(t, i - 44)).map(d => h`<button class="day ${d === k ? 'on' : ''}" data-act="day" data-k="${d}" aria-pressed="${String(d === k)}"><i>${+d.slice(8)}</i><span>${C.DAYS[C.dow(d)].slice(0, 3)}<small>${C.MONTHS[+d.slice(5, 7) - 1].slice(0, 3)} ${d.slice(0, 4)}</small></span></button>`)}</div><span class="vr"></span><button class="rings" data-act="ringtap" aria-label="${pr.done} of ${pr.all} done">${raw(`<svg viewBox="0 0 36 36">${rings}</svg>`)}</button><button class="sq big" data-act="view" aria-label="Change layout">${icon({ grid: 'full', week: 'week', list: 'list' }[B.view])}</button>`,
  };
}
A.top = () => $('#main').scrollTo({ top: 0, behavior: 'smooth' });
A.day = d => { ui.day = d.k === today() ? null : d.k; refresh(); };
A.view = () => mutate(() => { const v = ['grid', 'week', 'list'], b = S.settings.behavior; b.view = v[(v.indexOf(b.view) + 1) % 3]; });
A.ringtap = () => { const k = selDay(), p = C.dayProgress(S, k); ui.day = null; refresh(); $('.days').scrollLeft = 1e6; toast(k === today() ? `${p.done} of ${p.all} done today` : 'Back to today'); };
A.hidesetup = () => mutate(() => { S.hideSetup = true; });
A.clearf = () => { ui.cats.clear(); ui.q = null; ui.seg = 'all'; mutate(() => { S.settings.behavior.hideDone = false; }); };
A.search = () => { ui.q = ui.q === null ? '' : null; refresh(); $('#q')?.focus(); };
A.sort = () => openSheet(() => h`${sheetHead('Sort habits')}<div class="sheet-body">${[['manual', 'My own order', 'Change it in Manage habits'], ['name', 'Name'], ['streak', 'Longest current streak'], ['strength', 'Strongest first']].map(([v, l, s]) => h`<button class="line" data-act="set" data-path="settings.behavior.sort" data-val="${JSON.stringify(v)}"><span>${l}${s ? h`<small>${s}</small>` : ''}</span>${radio(S.settings.behavior.sort === v)}</button>`)}</div>`);
A.segs = () => openSheet(() => h`${sheetHead('Show')}<div class="sheet-body">${[['all', 'All habits'], ['due', 'Scheduled this day'], ['morning', 'Morning'], ['afternoon', 'Afternoon'], ['evening', 'Evening'], ['any', 'Any time']].map(([v, l]) => h`<button class="line" data-act="seg" data-v="${v}"><span>${l}</span>${radio(ui.seg === v)}</button>`)}</div>`);
A.seg = d => { ui.seg = d.v; refresh(); closeSheet(); };

// ---- checking in ----
export function setCount(x, k, n) {
  const was = C.count(S, x, k), before = C.dayProgress(S, k); n = Math.max(0, Math.min(9999, n));
  mutate(() => { const l = S.logs[x.id] ||= {}; if (n) l[k] = n; else delete l[k]; if (n && S.skips[x.id]) delete S.skips[x.id][k]; });
  const after = C.dayProgress(S, k); if (n > was) play(after.all && after.done === after.all && before.done < before.all ? 'success' : 'checkin');
  return was;
}
A.check = d => { const x = byId(d.id), k = selDay(), n = C.count(S, x, k), goal = C.goalAt(x, k), once = goal === 1 || S.settings.behavior.tap === 'complete';
  const next = once ? (n >= goal ? 0 : goal) : n + 1, was = setCount(x, k, next);
  if (S.settings.behavior.undo) toast(next === 0 ? `${x.name} cleared` : next >= goal ? `${x.name} done` : `${x.name} ${next}/${goal}`, ['Undo', () => setCount(x, k, was)]); };
A.pixel = d => { const x = byId(d.id), n = C.count(S, x, d.k); if (d.k <= today()) setCount(x, d.k, n >= C.goalAt(x, d.k) ? 0 : n + 1); };
A.step = d => { const x = byId(d.id); setCount(x, d.k, C.count(S, x, d.k) + +d.n); };
HOLD.adjust = d => A.menu(d);
A.menu = d => { const k = selDay(); openSheet(() => { const x = byId(d.id); if (!x) return h``; const M = S.settings.menu, n = C.count(S, x, k), sk = C.skipped(S, x, k), it = (on, ic, l, act, cls = '') => on ? h`<button class="line ${cls}" data-act="${act}" data-id="${x.id}" data-k="${k}"><span class="wi">${icon(ic)}${l}</span>${icon('next', 'dimi')}</button>` : '';
  return h`<div style="--c:${x.color}">${sheetHead(x.name)}<div class="sheet-body"><div class="stepper"><button class="sq" data-act="step" data-n="-1" data-id="${x.id}" data-k="${k}" aria-label="One less" ${n ? '' : raw('disabled')}>${icon('minus')}</button><div><b>${n}<small>/${C.goalAt(x, k)}${x.unit ? ' ' + x.unit : ''}</small></b><span class="dim">${k === today() ? 'Today' : fmt(k, { long: 1 })}</span></div><button class="sq" data-act="step" data-n="1" data-id="${x.id}" data-k="${k}" aria-label="One more">${icon('plus')}</button></div>
  ${it(M.calendar, 'calendar', 'Edit past days', 'cal')}${it(M.analytics, 'chart', 'Analytics', 'to-an')}${it(M.journal, 'journal', 'Journal', 'to-jr')}${it(M.skip, 'skip', sk ? 'Undo skip' : 'Skip this day', 'skipday')}${it(M.edit, 'pen', 'Edit habit', 'to-ed')}${it(M.archive, 'archive', 'Archive', 'arch')}${it(M.delete, 'trash', 'Delete', 'del', 'red')}</div></div>`; }); };
A['to-an'] = d => { ui.an = { type: 'habit', id: d.id }; go('#/analytics'); };
A['to-jr'] = d => go('#/journal/' + d.id); A['to-ed'] = d => go('#/habit/' + d.id);
A.skipday = d => { mutate(() => { const s = S.skips[d.id] ||= {}; if (s[d.k]) delete s[d.k]; else s[d.k] = 1; }); toast(S.skips[d.id][d.k] ? 'Skipped. Your streak is safe.' : 'Skip removed'); };
A.arch = async d => { await closeSheet(); const x = byId(d.id); mutate(() => { x.archived = true; }); toast(`${x.name} archived`, ['Undo', () => mutate(() => { x.archived = false; })]); };
A.del = async d => { const x = byId(d.id); await closeSheet(); ask(`Delete ${x.name}?`, 'Its check-ins are removed for good. Journal entries stay under Reflections. Archive it instead if you may want it back.', 'Delete', () => { mutate(() => { S.habits = S.habits.filter(y => y !== x); delete S.logs[x.id]; delete S.skips[x.id]; S.journal.forEach(e => { if (e.habit === x.id) e.habit = null; }); }); if (location.hash.startsWith('#/habit/')) go('#/habits'); }); };
// month calendar for fixing past days
A.cal = d => { let m = selDay().slice(0, 7); A['cal-m'] = e => { const [y, mo] = m.split('-').map(Number), n = new Date(y, mo - 1 + +e.n, 1, 12); m = C.key(n).slice(0, 7); refresh(); };
  const view = () => { const x = byId(d.id); if (!x) return h``; const t = today(), first = m + '-01', days = new Date(+m.slice(0, 4), +m.slice(5), 0).getDate(), lead = C.diff(C.weekOf(S, first), first);
    return h`<div style="--c:${x.color}">${sheetHead(x.name)}<div class="sheet-body"><div class="calh"><button class="sq" data-act="cal-m" data-n="-1" aria-label="Previous month">${icon('back')}</button><b>${C.MONTHS[+m.slice(5) - 1]} ${m.slice(0, 4)}</b><button class="sq" data-act="cal-m" data-n="1" aria-label="Next month" ${m >= t.slice(0, 7) ? raw('disabled') : ''}>${icon('next')}</button></div>
    <div class="cal">${orderedDays().map(i => h`<small>${C.DAYS[i].slice(0, 2)}</small>`)}${Array(lead).fill(h`<span></span>`)}${Array.from({ length: days }, (_, i) => { const k = C.add(first, i), c = habitCell(x)(k); return h`<button class="${c.r >= 1 ? 'on' : c.r ? 'part' : ''} ${!C.onDay(x, k) ? 'off' : ''} ${c.ex ? 'ex' : ''} ${k === t ? 'now' : ''}" ${k > t ? raw('disabled') : ''} data-act="pixel" data-id="${x.id}" data-k="${k}" aria-label="${fmt(k)}: ${c.n} of ${c.goal}">${i + 1}${c.goal > 1 && c.n ? h`<em>${c.n}</em>` : ''}</button>`; })}</div><p class="note">Tap a day to change it${x.goal > 1 ? '. Each tap adds one; tap a finished day to clear it' : ''}.</p></div></div>`; };
  openSheet(view); };

// ---- create / edit ----
let D = null, Dfor = null;
export function editor(id) {
  if (Dfor !== id) { const x = byId(id); D = x ? structuredClone(x) : { id: C.uid(), name: '', desc: '', icon: 'star', color: COLORS[S.habits.length % COLORS.length], goal: 1, unit: '', schedule: { type: 'daily', days: [0, 1, 2, 3, 4, 5, 6], times: 3 }, seg: 'any', cats: [], reminders: [], created: today(), archived: false }; Dfor = id; }
  const isNew = !byId(id), sc = D.schedule;
  const o = (f, cur, xs) => h`<div class="segs">${xs.map(([v, l]) => h`<button class="${cur === v ? 'on' : ''}" aria-pressed="${String(cur === v)}" data-act="ed" data-f="${f}" data-v="${v}">${l}</button>`)}</div>`;
  return {
    head: head(isNew ? 'New habit' : 'Edit habit', '', '#/habits'),
    main: h`<div class="form" style="--c:${D.color}">${isNew ? h`<button class="card row" data-act="go" data-to="#/ideas"><span>Need ideas?</span>${icon('sparkle')}</button>` : ''}<section class="card pad"><div class="prev"><span class="ic">${icon(D.icon)}</span><input class="field" data-d="name" value="${D.name}" maxlength="40" placeholder="Habit name" aria-label="Habit name" autocomplete="off"></div><input class="field" data-d="desc" value="${D.desc}" maxlength="120" placeholder="Description (optional)" aria-label="Description" autocomplete="off"></section>
    <section class="card pad"><h2>Color</h2><hr><div class="sw">${COLORS.map(c => h`<button style="background:${c}" class="${D.color === c ? 'on' : ''}" data-act="ed" data-f="color" data-v="${c}" aria-label="Color ${c}"></button>`)}<label class="any ${COLORS.includes(D.color) ? '' : 'on'}" title="Any color"><input type="color" value="${D.color}" data-d="color" aria-label="Pick any color">${icon('palette')}</label></div></section>
    <section class="card pad"><h2>Icon</h2><hr><div class="ics">${HABIT_ICONS.map(i => h`<button class="${D.icon === i ? 'on' : ''}" data-act="ed" data-f="icon" data-v="${i}" aria-label="${i}">${icon(i)}</button>`)}</div></section>
    <section class="card pad"><h2>Goal per day</h2><hr><div class="goal"><button class="sq" data-act="ed" data-f="goal" data-v="-1" aria-label="Less" ${D.goal > 1 ? '' : raw('disabled')}>${icon('minus')}</button><input class="field num" type="number" inputmode="numeric" min="1" max="999" value="${D.goal}" data-d="goal" aria-label="Goal per day"><button class="sq" data-act="ed" data-f="goal" data-v="1" aria-label="More">${icon('plus')}</button><input class="field" data-d="unit" value="${D.unit}" maxlength="12" placeholder="Unit, e.g. ml" aria-label="Unit"></div></section>
    <section class="card pad"><h2>Schedule</h2><hr>${o('type', sc.type, [['daily', 'Every day'], ['days', 'Set days'], ['weekly', 'Per week']])}${sc.type === 'days' ? h`<div class="segs tight">${orderedDays().map(i => h`<button class="${sc.days.includes(i) ? 'on' : ''}" aria-pressed="${String(sc.days.includes(i))}" data-act="ed" data-f="wd" data-v="${i}" aria-label="${C.DAYS[i]}">${C.DAYS[i].slice(0, 2)}</button>`)}</div>` : sc.type === 'weekly' ? h`<p class="note">Any days you like, this many per week:</p>${o('times', String(sc.times), [1, 2, 3, 4, 5, 6].map(n => [String(n), n]))}` : ''}</section>
    <section class="card pad"><h2>Time of day</h2><hr>${o('seg', D.seg, [['any', 'Any'], ['morning', 'Morning'], ['afternoon', 'Midday'], ['evening', 'Evening']])}</section>
    <section class="card pad"><h2>Categories</h2><hr><div class="segs wrap">${S.categories.map(c => h`<button class="${D.cats.includes(c.id) ? 'on' : ''}" aria-pressed="${String(D.cats.includes(c.id))}" data-act="ed" data-f="cat" data-v="${c.id}">${icon(c.icon)}${c.name}</button>`)}</div></section>
    <section class="card pad"><h2>Reminders</h2><hr>${D.reminders.map((r, i) => h`<div class="rem"><input class="field" type="time" value="${r}" data-d="rem" data-i="${i}" aria-label="Reminder ${i + 1}"><button class="sq" data-act="ed" data-f="unrem" data-v="${i}" aria-label="Remove reminder">${icon('x')}</button></div>`)}${D.reminders.length < 6 ? h`<button class="btn" data-act="ed" data-f="rem">${icon('plus')}Add a time</button>` : ''}<p class="note">To hear these when the app is closed, add them to your calendar under Settings, Notifications.</p></section>
    </div>`,
    foot: h`<button class="btn dark wide" data-act="savehabit">${isNew ? 'Create habit' : 'Save changes'}</button>`,
  };
}
A.ed = ({ f, v }) => { const s = D.schedule, tog = (a, x) => a.includes(x) ? a.filter(y => y !== x) : [...a, x];
  if (f === 'goal') D.goal = Math.max(1, Math.min(999, D.goal + +v)); else if (f === 'type') s.type = v; else if (f === 'times') s.times = +v; else if (f === 'wd') { const n = tog(s.days, +v); if (n.length) s.days = n; } else if (f === 'cat') D.cats = tog(D.cats, v); else if (f === 'rem') D.reminders.push('09:00'); else if (f === 'unrem') D.reminders.splice(+v, 1); else D[f] = v; refresh(); };
export function draftInput(el, final) { const f = el.dataset.d; if (f === 'goal') D.goal = Math.max(1, Math.min(999, Math.round(+el.value) || 1)); else if (f === 'rem') { if (el.value) D.reminders[+el.dataset.i] = el.value; } else D[f] = el.value; if (final && f === 'color') refresh(); else if (final && f === 'goal') settle(); }
A.savehabit = () => { if (!D) return; D.name = D.name.trim(); D.desc = D.desc.trim(); D.unit = D.unit.trim(); if (!D.name) { toast('Give your habit a name first'); $('[data-d=name]')?.focus(); return; }
  D.reminders = [...new Set(D.reminders)].sort(); let x = D; delete x.sample; const i = S.habits.findIndex(y => y.id === x.id), changed = i >= 0 && (x = C.revise(S, S.habits[i], x, today())).past.length > (S.habits[i].past?.length || 0); dropDraft(); back('#/habits'); setTimeout(() => { mutate(() => { if (i < 0) S.habits.push(x); else S.habits[i] = x; }); toast(i < 0 ? `${x.name} added` : changed ? 'Saved. Earlier days keep their old goal.' : 'Saved'); }, 60); };
export const dropDraft = () => { D = null; Dfor = null; };
