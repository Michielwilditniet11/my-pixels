// Pure logic: dates, schedules, streaks, strength, badges. No DOM, no storage.
const p2 = n => String(n).padStart(2, '0');
export const key = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const date = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
// Days are counted as whole numbers and remembered, which keeps years of history fast on a phone
const nums = new Map(), strs = new Map();
const num = k => { let n = nums.get(k); if (n === undefined) { const [y, m, d] = k.split('-').map(Number); nums.set(k, n = Date.UTC(y, m - 1, d) / 864e5); } return n; };
const str = n => { let k = strs.get(n); if (!k) strs.set(n, k = new Date(n * 864e5).toISOString().slice(0, 10)); return k; };
export const isKey = k => typeof k === 'string' && /^(19|2\d)\d\d-\d\d-\d\d$/.test(k) && str(num(k)) === k;
export const add = (k, n) => str(num(k) + n);
export const diff = (a, b) => num(b) - num(a);
export const dow = k => ((num(k) + 3) % 7 + 7) % 7; // Monday = 0, also before 1970
export const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
export const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export function defaults(todayKey) {
  return {
    v: 1, created: todayKey,
    profile: { name: '', birth: '', lifespan: 80 },
    settings: {
      theme: 'light', font: 'pixel', pixel: 'rounded', checkIcon: 'square',
      grid: { offSchedule: true, overGoal: true, monthLines: false },
      info: { streak: true, goal: true, time: true, reminder: true, journal: true, categories: true },
      sounds: { checkin: 'pop', success: 'fanfare', volume: 60, haptics: true },
      weekStart: 0, clock24: true, hemisphere: 'north',
      dayStart: 0, segments: { morning: 5, afternoon: 12, evening: 18 },
      notify: { on: false, smart: true, icon: 'square' },
      behavior: { tap: 'add', doneLast: false, hideDone: false, undo: true, group: false, view: 'grid', sort: 'manual' },
      menu: { calendar: true, analytics: true, journal: true, skip: true, edit: true, archive: true, delete: true },
      pet: { on: true, look: 'cat', name: 'Pip', outfit: 'none', activity: 'full', seasonal: 'auto', motion: 'system', in: { home: true, onboarding: true, dialogs: true, toasts: true } },
      left: { view: 'year', lifeUnit: 'months', color: '', show: 'left' },
      journal: { prompts: true, moods: true, salt: '', pin: '' },
    },
    categories: [
      { id: 'fitness', name: 'Fitness', icon: 'dumbbell', color: '#f4953b' },
      { id: 'health', name: 'Health', icon: 'heart', color: '#d34e4f' },
      { id: 'nutrition', name: 'Nutrition', icon: 'bowl', color: '#25af62' },
      { id: 'mind', name: 'Mind', icon: 'brain', color: '#9a59b5' },
      { id: 'home', name: 'Home', icon: 'home', color: '#2680bc' },
    ],
    habits: [{
      id: 'water', name: 'Drink water', desc: 'Tap ✓ after you drink a glass of water', icon: 'drop', color: '#4fafe2',
      goal: 1, unit: '', schedule: { type: 'daily', days: [0, 1, 2, 3, 4, 5, 6], times: 3 }, seg: 'any',
      cats: ['fitness', 'health', 'nutrition'], reminders: [], created: todayKey, archived: false, sample: true,
    }],
    logs: {}, skips: {}, journal: [], freezes: [], badges: {}, tips: {}, hideSetup: false, hideIdeas: false, lastBackup: '',
  };
}
// Fill in anything an older save or backup doesn't have yet.
export function migrate(saved, base) {
  const merge = (b, s) => {
    if (s === undefined || s === null) return b;
    if (Array.isArray(b) || typeof b !== 'object') return typeof s === typeof b && Array.isArray(s) === Array.isArray(b) ? s : b;
    if (typeof s !== 'object' || Array.isArray(s)) return b;
    const o = { ...s }; for (const k of Object.keys(b)) o[k] = merge(b[k], s[k]); return o;
  };
  return merge(base, saved);
}

export const todayKey = (S, now = new Date()) => key(new Date(now.getTime() - S.settings.dayStart * 36e5));
export const count = (S, h, k) => S.logs[h.id]?.[k] || 0;
// A habit's goal or schedule can change. h.past keeps the old rules, so each day is judged by the rule it had then.
export const ruleAt = (h, k) => { if (h.past) for (const p of h.past) if (k <= p.until) return p; return h; };
export const goalAt = (h, k) => ruleAt(h, k).goal;
const shape = r => r.goal + r.schedule.type + (r.schedule.type === 'days' ? [...r.schedule.days].sort() : r.schedule.type === 'weekly' ? r.schedule.times : '');
export function revise(S, old, next, today) {
  const until = add(today, -1), past = old.past || [];
  if (shape(old) === shape(next) || start(S, old) > until || past.at(-1)?.until === until) return { ...next, past };
  return { ...next, past: [...past, { until, goal: old.goal, schedule: structuredClone(old.schedule) }] };
}
export const ratio = (S, h, k) => count(S, h, k) / goalAt(h, k);
export const done = (S, h, k) => count(S, h, k) >= goalAt(h, k);
export const frozen = (S, k) => S.freezes.some(f => k >= f.from && (!f.to || k <= f.to));
export const skipped = (S, h, k) => !!S.skips[h.id]?.[k];
export const onDay = (h, k) => { const s = ruleAt(h, k).schedule; return s.type !== 'days' || s.days.includes(dow(k)); };
export const excused = (S, h, k) => frozen(S, k) || skipped(S, h, k);
export function start(S, h) { const ks = Object.keys(S.logs[h.id] || {}); return ks.reduce((a, b) => b < a ? b : a, h.created); }
export const weekOf = (S, k) => add(k, -((dow(k) - S.settings.weekStart + 7) % 7));
export const active = S => S.habits.filter(h => !h.archived);

// One entry per thing that can extend or break a streak: a scheduled day, or a whole week for "x per week".
function units(S, h, today) {
  const out = [], weekly = h.schedule.type === 'weekly'; let from = start(S, h);
  // Weeks and days can't be added up, so a streak starts over when a habit moves between the two
  for (const p of h.past || []) if ((p.schedule.type === 'weekly') !== weekly && p.until >= from) from = add(p.until, 1);
  if (from > today) return out;
  if (weekly) {
    for (let w = weekOf(S, from); w <= today; w = add(w, 7)) {
      let n = 0, ex = 0;
      for (let i = 0; i < 7; i++) { const k = add(w, i); if (k > today) break; if (done(S, h, k)) n++; else if (excused(S, h, k)) ex++; }
      const r = ruleAt(h, add(w, 6)).schedule, times = r.type === 'weekly' ? r.times : h.schedule.times, ok = n >= times;
      out.push({ k: w, ok, open: !ok && add(w, 6) >= today, excused: !ok && n + ex >= times });
    }
  } else for (let k = from; k <= today; k = add(k, 1)) {
    const ok = done(S, h, k); if (!ok && !onDay(h, k)) continue;
    out.push({ k, ok, open: !ok && k === today, excused: !ok && excused(S, h, k) });
  }
  return out;
}
export function streaks(S, h, today) {
  let run = 0, best = 0;
  for (const u of units(S, h, today)) { if (u.ok) best = Math.max(best, ++run); else if (!u.open && !u.excused) run = 0; }
  return { now: run, best, unit: h.schedule.type === 'weekly' ? 'weeks' : 'days' };
}

// Strength climbs with every scheduled day kept and fades with every one missed.
// Half-life of 24 days, so a daily habit kept perfectly turns "automatic" on about day 66.
export const LEVELS = [{ at: 0, name: 'Building' }, { at: 40, name: 'Stable' }, { at: 65, name: 'Strong' }, { at: 85, name: 'Automatic' }];
const KEEP = 0.5 ** (1 / 24);
export const level = v => LEVELS.findLast(l => v >= l.at - 1e-9);
export function strength(S, h, today) {
  const pts = []; let s = 0;
  const from = start(S, h); if (from > today) return pts;
  for (let k = from; k <= today; k = add(k, 1)) {
    let x = null; const sc = ruleAt(h, k).schedule;
    if (sc.type === 'weekly') {
      let n = 0; const span = Math.min(7, diff(from, k) + 1);
      for (let i = 0; i < span; i++) if (done(S, h, add(k, -i))) n++;
      x = Math.min(1, n / Math.max(1, sc.times * span / 7)); if (excused(S, h, k)) x = null;
    } else if (onDay(h, k) || done(S, h, k)) { x = Math.min(1, ratio(S, h, k)); if (x < 1 && (excused(S, h, k) || k === today)) x = x > 0 && k === today ? x : null; }
    if (x !== null) s = s * KEEP + (1 - KEEP) * x;
    pts.push({ k, v: s * 100 });
  }
  return pts;
}
export const daysToReach = (v, target) => v >= target ? 0 : Math.ceil(Math.log((100 - target) / (100 - v)) / Math.log(KEEP) - 1e-9);

// Share of scheduled days kept in a date range; null when nothing was due.
export function rate(S, hs, from, to, today, pick = () => true) {
  let due = 0, ok = 0;
  for (const h of hs) {
    const a = start(S, h) > from ? start(S, h) : from, b = to < today ? to : today;
    let need = 0, n = 0;
    for (let k = a; k <= b; k = add(k, 1)) {
      if (!pick(k)) continue; const s = ruleAt(h, k).schedule, d = done(S, h, k);
      if (s.type === 'weekly') { if (d) n++; if (d || !excused(S, h, k)) need += s.times / 7; continue; }
      if (!onDay(h, k) || (!d && (excused(S, h, k) || k === today))) continue; due++; if (d) ok++;
    }
    due += need; ok += Math.min(n, need);
  }
  return due > 0 ? ok / due : null;
}
export const total = (S, h) => Object.values(S.logs[h.id] || {}).reduce((a, b) => a + b, 0);
export function dayProgress(S, k) {
  const hs = active(S).filter(h => start(S, h) <= k && (onDay(h, k) || done(S, h, k)) && !excused(S, h, k));
  // "x per week" habits stop counting as due once the week's target is met
  const due = hs.filter(h => { const s = ruleAt(h, k).schedule; return s.type !== 'weekly' || done(S, h, k) || weekCount(S, h, k) < s.times; });
  return { done: due.filter(h => done(S, h, k)).length, all: due.length };
}
export function weekCount(S, h, k) { const w = weekOf(S, k); let n = 0; for (let i = 0; i < 7; i++) if (done(S, h, add(w, i))) n++; return n; }

// ---- Milestones ----
export const STAMP_DAYS = 20;
export const SERIES = [
  { id: 'showing', name: 'Showing up', art: 'grid', shape: 'square', unit: 'days', tiers: [10, 50, 100, 250, 500, 1000], about: 'Days with at least one check-in' },
  { id: 'strength', name: 'Strength', art: 'bolt', shape: 'shield', unit: '', tiers: [40, 65, 85], labels: ['Stable', 'Strong', 'Automatic'], about: 'How strong your strongest habit has become' },
  { id: 'streak', name: 'Streak', art: 'flame', shape: 'hex', unit: 'days', tiers: [7, 30, 100, 365], about: 'Longest run on a single habit' },
  { id: 'journal', name: 'Journal', art: 'pen', shape: 'card', unit: 'days', tiers: [7, 30, 100, 200], about: 'Days you wrote something down' },
  { id: 'stamps', name: 'Stamp collector', art: 'gem', shape: 'card', unit: 'stamps', tiers: [1, 6, 12, 24], about: `Months with ${STAMP_DAYS} or more active days` },
];
export function activeDays(S) {
  const s = new Set(), ids = new Set(S.habits.map(h => h.id));
  for (const [id, l] of Object.entries(S.logs)) if (ids.has(id)) for (const [k, n] of Object.entries(l)) if (n > 0) s.add(k);
  return s;
}
export function progress(S, today) {
  const days = activeDays(S), months = {};
  for (const k of days) months[k.slice(0, 7)] = (months[k.slice(0, 7)] || 0) + 1;
  const stamps = Object.keys(months).filter(m => months[m] >= STAMP_DAYS).sort();
  const jdays = new Set(S.journal.map(e => e.date));
  let str = 0, streak = 0;
  for (const h of S.habits) {
    for (const p of strength(S, h, today)) str = Math.max(str, p.v);
    const b = streaks(S, h, today); streak = Math.max(streak, b.unit === 'weeks' ? b.best * 7 : b.best);
  }
  const steps = [
    { name: 'Create a habit', ok: S.habits.length > 0, go: '#/habit/new' },
    { name: 'Check in once', ok: days.size >= 1, go: '#/habits' },
    { name: 'Check in on 3 days', ok: days.size >= 3, go: '#/habits' },
    { name: 'Write in your journal', ok: S.journal.length > 0, go: '#/journal' },
  ];
  return { value: { showing: days.size, strength: str, streak, journal: jdays.size, stamps: stamps.length }, months, stamps, steps };
}
export const tierName = (s, i) => s.labels ? s.labels[i] : `${s.tiers[i]} ${s.unit}`;
// Ids of every badge the data has earned: "start", "streak:0", "stamp:2026-12"
export function earned(S, today, P = progress(S, today)) {
  const out = P.steps.every(s => s.ok) ? ['start'] : [];
  for (const s of SERIES) s.tiers.forEach((t, i) => { if (P.value[s.id] >= t - 1e-9) out.push(`${s.id}:${i}`); });
  return out.concat(P.stamps.map(m => 'stamp:' + m));
}
export function badgeInfo(id) {
  if (id === 'start') return { name: 'Getting started', sub: 'First badge' };
  const [a, b] = id.split(':');
  if (a === 'stamp') { const [y, m] = b.split('-'); return { name: `${MONTHS[m - 1]} stamp`, sub: y }; }
  const s = SERIES.find(x => x.id === a); return { name: s.name, sub: tierName(s, +b) };
}
export const OUTFITS = [
  ['tee', 'Pixel tee', 'start'], ['crown', 'Crown', 'showing:5'], ['cape', 'Superhero cape', 'strength:2'], ['wings', 'Flying cape', 'streak:3'],
  ['detective', 'Detective hat', 'journal:3'], ['astronaut', 'Astronaut helmet', 'stamps:3'],
  ['ninja', 'Ninja headband', 1], ['shades', 'Cool sunglasses', 2], ['hardhat', 'Hard hat', 3], ['rain', 'Rain hat', 4], ['dj', 'DJ headphones', 5], ['goggles', 'Swim goggles', 6],
  ['pirate', 'Pirate hat', 7], ['chef', 'Chef hat', 8], ['wizard', 'Wizard hat', 9], ['magic', 'Magic hat', 10], ['podcast', 'Podcast headphones', 11], ['music', 'Music headphones', 12],
].map(([id, name, need]) => ({ id, name, need }));
export function outfitOpen(S, o) {
  if (typeof o.need === 'string') return !!S.badges[o.need];
  return Object.keys(S.badges).some(b => b.startsWith('stamp:') && +b.slice(-2) === o.need);
}
export function outfitHint(o) { if (typeof o.need === 'number') return `${MONTHS[o.need - 1]} stamp`; const i = badgeInfo(o.need); return o.need === 'start' ? i.name : `${i.name} · ${i.sub}`; }

// ---- Ideas: ready-made habits. This file is public, so nothing personal belongs here. ----
const daily = { type: 'daily', days: [0, 1, 2, 3, 4, 5, 6], times: 3 }, perWeek = n => ({ ...daily, type: 'weekly', times: n });
export const IDEA_CATS = { pets: { id: 'pets', name: 'Pets', icon: 'paw', color: '#8a6748' } };
export const IDEAS = [
  { group: 'Cat care', cat: 'pets', items: [
    ['Play with the cat', '10 minutes of chasing something', 'paw', '#cf6b2d'], ['Scoop the litter box', '', 'sparkle', '#2c9f9a'],
    ['Fresh water for the cat', 'Rinse the bowl and refill it', 'bowl', '#4fafe2'], ['Brush the cat', 'A few minutes is plenty', 'heart', '#c91487', perWeek(2)]] },
  { group: 'Body', cat: 'health', items: [
    ['Drink water', 'Tap once per glass', 'drop', '#4fafe2', daily, 8, 'glasses'], ['Go for a walk', '20 minutes or more', 'run', '#25af62'],
    ['Work out', '', 'dumbbell', '#f4953b', perWeek(3)], ['Stretch', '5 minutes', 'leaf', '#75c25a'], ['Eat fruit or veg', '', 'apple', '#d34e4f']] },
  { group: 'Mind', cat: 'mind', items: [
    ['Read', '10 pages', 'book', '#9a59b5'], ['Write a reflection', 'A few lines in the journal', 'journal', '#6c6fc9'],
    ['Phone away before bed', '30 minutes earlier', 'phoneoff', '#4a4a4a'], ['Go to bed on time', '', 'bed', '#2680bc']] },
  { group: 'Home', cat: 'home', items: [
    ['Tidy up', '10 minutes', 'home', '#17a086'], ['Check my spending', '', 'money', '#f5b73c', perWeek(1)], ['Call someone I like', '', 'smile', '#c91487', perWeek(1)]] },
];
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
export const ideaHabit = (g, [name, desc, icon, color, schedule = daily, goal = 1, unit = ''], today) => ({ id: uid(), name, desc, icon, color, goal, unit, schedule: structuredClone(schedule), seg: 'any', cats: [g.cat], reminders: [], created: today, archived: false });
export const hasIdea = (S, name) => S.habits.some(h => same(h.name, name));
// One from each group first, then a second from each, so the short list stays varied
export function nextIdeas(S, n) {
  const out = []; for (let i = 0; out.length < n && i < 9; i++) for (const g of IDEAS) if (g.items[i] && !hasIdea(S, g.items[i][0])) out.push([g, g.items[i]]);
  return out.slice(0, n);
}

// ---- Left ----
export function left(S, view, now = new Date()) {
  const y = now.getFullYear(), m = now.getMonth(), mid = new Date(y, m, now.getDate());
  const make = (n, used, cols, unit) => { used = Math.max(0, Math.min(n, used)); return { n, used, left: n - used, cols, unit, pct: Math.round((n - used) / n * 100) }; };
  if (view === 'day') return make(144, Math.floor((now - mid) / 6e5), 12, '10-min blocks');
  if (view === 'week') { const off = (now.getDay() + 6 - S.settings.weekStart + 7) % 7; return make(168, off * 24 + now.getHours(), 12, 'hours'); }
  if (view === 'month') return make(new Date(y, m + 1, 0).getDate(), now.getDate() - 1, 7, 'days');
  if (view === 'year') { const n = diff(`${y}-01-01`, `${y + 1}-01-01`); return make(n, diff(`${y}-01-01`, key(now)), 20, 'days'); }
  if (!S.profile.birth) return null;
  const b = date(S.profile.birth), span = S.profile.lifespan, u = S.settings.left.lifeUnit;
  let mo = (y - b.getFullYear()) * 12 + m - b.getMonth(); if (now.getDate() < b.getDate()) mo--;
  if (u === 'years') return make(span, Math.floor(mo / 12), 10, 'years');
  if (u === 'weeks') return make(span * 52, Math.floor(diff(S.profile.birth, key(now)) / 365.2425 * 52), 52, 'weeks');
  return make(span * 12, mo, 30, 'months');
}

// ---- Calendar export: repeating reminders any calendar app can ring ----
const WD = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
export const rrule = h => h.schedule.type === 'days' ? `FREQ=WEEKLY;BYDAY=${[...h.schedule.days].sort().map(d => WD[d]).join(',')}` : 'FREQ=DAILY';
export function firstDue(h, k) { for (let i = 0; i < 7 && !onDay(h, k); i++) k = add(k, 1); return k; }
export function ics(S, today, stamp = new Date()) {
  const t = s => s.replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n');
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//My Pixels//EN'];
  for (const h of active(S)) for (const r of h.reminders) {
    const d = firstDue(h, today).replace(/-/g, '');
    L.push('BEGIN:VEVENT', `UID:${h.id}-${r.replace(':', '')}@mypixels`, `DTSTAMP:${stamp.toISOString().replace(/[-:]|\.\d+/g, '')}`,
      `DTSTART:${d}T${r.replace(':', '')}00`, 'DURATION:PT10M', `RRULE:${rrule(h)}`, `SUMMARY:${t(h.name)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${t(h.name)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
  }
  return L.concat('END:VCALENDAR', '').join('\r\n');
}
