import test from 'node:test'; import assert from 'node:assert/strict';
import * as C from '../js/core.js';
const T = '2026-12-26';
const mk = (o = {}) => { const S = C.defaults(T); Object.assign(S.habits[0], { created: '2026-12-01' }, o); return S; };
const fill = (S, ks, n = 1) => { S.logs.water ||= {}; ks.forEach(k => S.logs.water[k] = n); };
const range = (a, b) => { const o = []; for (let k = a; k <= b; k = C.add(k, 1)) o.push(k); return o; };

test('dates cross months, years and clock changes', () => {
  assert.equal(C.add('2026-12-31', 1), '2027-01-01'); assert.equal(C.add('2028-02-28', 1), '2028-02-29');
  assert.equal(C.diff('2026-03-01', '2026-04-01'), 31); assert.equal(C.dow('2026-12-26'), 5);
});
test('day start keeps late nights on the previous day', () => {
  const S = mk(); S.settings.dayStart = 4;
  assert.equal(C.todayKey(S, new Date(2026, 11, 26, 2)), '2026-12-25'); assert.equal(C.todayKey(S, new Date(2026, 11, 26, 4)), '2026-12-26');
});
test('an unfinished today does not break a streak, a missed yesterday does', () => {
  let S = mk(); fill(S, range('2026-12-20', '2026-12-25')); assert.equal(C.streaks(S, S.habits[0], T).now, 6);
  S = mk(); fill(S, range('2026-12-20', '2026-12-24')); const r = C.streaks(S, S.habits[0], T); assert.equal(r.now, 0); assert.equal(r.best, 5);
});
test('freezes and skips protect a streak without adding to it', () => {
  const S = mk(); fill(S, [...range('2026-12-18', '2026-12-20'), ...range('2026-12-24', T)]);
  S.freezes = [{ from: '2026-12-21', to: '2026-12-22' }]; S.skips.water = { '2026-12-23': 1 };
  assert.equal(C.streaks(S, S.habits[0], T).now, 6);
});
test('days off the schedule are ignored', () => {
  const S = mk({ schedule: { type: 'days', days: [0, 2, 4], times: 3 } }); fill(S, ['2026-12-21', '2026-12-23', '2026-12-25']);
  assert.equal(C.streaks(S, S.habits[0], T).now, 3);
});
test('weekly habits count weeks, and the open week does not break them', () => {
  const S = mk({ created: '2026-12-07', schedule: { type: 'weekly', days: [], times: 2 } }); fill(S, ['2026-12-07', '2026-12-09', '2026-12-14', '2026-12-20', '2026-12-22']);
  assert.deepEqual(C.streaks(S, S.habits[0], T), { now: 2, best: 2, unit: 'weeks' });
});
test('goals above one need the full count', () => {
  const S = mk({ goal: 8 }); fill(S, ['2026-12-25'], 7); assert.equal(C.done(S, S.habits[0], '2026-12-25'), false);
  S.logs.water['2026-12-25'] = 8; assert.equal(C.done(S, S.habits[0], '2026-12-25'), true);
});
test('strength turns automatic on day 66 and fades after a miss', () => {
  const S = mk({ created: '2026-10-01' }); const days = range('2026-10-01', C.add('2026-10-01', 65)); fill(S, days);
  const p = C.strength(S, S.habits[0], days.at(-1)); assert.ok(p.at(-1).v >= 85 && p.at(-2).v < 85, p.at(-1).v + ' ' + p.at(-2).v);
  assert.equal(C.level(p.at(-1).v).name, 'Automatic'); assert.equal(C.daysToReach(0, 85), 66);
  const q = C.strength(S, S.habits[0], C.add(days.at(-1), 3)); assert.ok(q.at(-1).v < p.at(-1).v);
});
test('completion rate', () => {
  const S = mk({ created: '2026-12-21' }); fill(S, ['2026-12-21', '2026-12-22']);
  assert.equal(C.rate(S, S.habits, '2026-12-01', '2026-12-31', T), 2 / 5); assert.equal(C.rate(S, S.habits, '2025-01-01', '2025-12-31', T), null);
});
test('badges and outfits', () => {
  const S = mk(); fill(S, range('2026-12-01', '2026-12-20')); const e = C.earned(S, T);
  assert.ok(e.includes('stamp:2026-12') && e.includes('streak:0') && e.includes('showing:0') && e.includes('stamps:0')); assert.ok(!e.includes('start'));
  e.forEach(b => S.badges[b] = T); assert.equal(C.outfitOpen(S, C.OUTFITS.find(o => o.id === 'music')), true); assert.equal(C.outfitOpen(S, C.OUTFITS[1]), false);
  assert.equal(C.OUTFITS.length, 18);
});
test('left matches the reference screenshot: 7 days, 2% on 25 December', () => {
  const l = C.left(mk(), 'year', new Date(2026, 11, 25, 22, 53)); assert.equal(l.n, 365); assert.equal(l.left, 7); assert.equal(l.pct, 2);
  assert.equal(C.left(mk(), 'life'), null);
  const S = mk(); S.profile.birth = '1990-12-27'; S.settings.left.lifeUnit = 'years'; assert.equal(C.left(S, 'life', new Date(2026, 11, 26)).used, 35);
});
test('old backups gain new settings and keep their own', () => {
  const m = C.migrate({ settings: { theme: 'dark' }, habits: [] }, C.defaults(T)); assert.equal(m.settings.theme, 'dark'); assert.equal(m.settings.pet.name, 'Pip'); assert.equal(m.habits.length, 0);
});
test('calendar export', () => {
  const S = mk({ reminders: ['08:30'], name: 'Run, then rest', schedule: { type: 'days', days: [0, 4], times: 3 } }); const s = C.ics(S, T);
  assert.match(s, /DTSTART:20261228T083000/); assert.match(s, /BYDAY=MO,FR/); assert.match(s, /SUMMARY:Run\\, then rest/);
});
test('ideas: unique, valid, varied, and never repeat a habit you have', async () => {
  const { HABIT_ICONS } = await import('../js/art.js'); const S = mk(), all = C.IDEAS.flatMap(g => g.items.map(i => [g, i])), names = all.map(([, i]) => i[0].toLowerCase());
  assert.equal(new Set(names).size, names.length);
  for (const [g, i] of all) { const h = C.ideaHabit(g, i, T); assert.ok(HABIT_ICONS.includes(h.icon), h.icon); assert.match(h.color, /^#[0-9a-f]{6}$/); assert.ok(h.name.length <= 40 && h.goal >= 1); assert.ok(S.categories.some(c => c.id === g.cat) || C.IDEA_CATS[g.cat], g.cat); }
  const first = C.nextIdeas(S, 3); assert.equal(new Set(first.map(([g]) => g.group)).size, 3); assert.ok(!first.some(([, i]) => i[0] === 'Drink water'));
  for (const [g, i] of all) if (!C.hasIdea(S, i[0])) S.habits.push(C.ideaHabit(g, i, T)); assert.equal(C.nextIdeas(S, 3).length, 0);
});
test('changing a goal or schedule leaves earlier days as they were', () => {
  const S = mk(), old = S.habits[0]; fill(S, range('2026-12-01', '2026-12-25'));
  let h = S.habits[0] = C.revise(S, old, { ...old, goal: 8 }, T); assert.equal(h.past.length, 1);
  assert.equal(C.streaks(S, h, T).now, 25); assert.equal(C.done(S, h, '2026-12-25'), true); S.logs.water[T] = 1; assert.equal(C.done(S, h, T), false);
  assert.equal(C.revise(S, h, { ...h, goal: 5 }, T).past.length, 1); assert.equal(C.revise(S, h, { ...h, name: 'x' }, T).past.length, 1);
  h = S.habits[0] = C.revise(S, old, { ...old, schedule: { type: 'weekly', days: [], times: 3 } }, T); const s = C.streaks(S, h, T); assert.equal(s.unit, 'weeks'); assert.ok(s.now <= 1);
  assert.equal(C.rate(S, [h], '2026-12-01', '2026-12-25', T), 1); assert.equal(C.revise(mk({ created: T }), { ...old, created: T }, { ...old, created: T, goal: 3 }, T).past.length, 0);
});
test('fast date maths agrees with the calendar from 1950 to 2059', () => {
  let k = '1950-01-01'; const d = new Date(1950, 0, 1, 12); for (let i = 0; i < 40000; i++) { assert.equal(k, C.key(d)); assert.equal(C.dow(k), (d.getDay() + 6) % 7); k = C.add(k, 1); d.setDate(d.getDate() + 1); }
  assert.equal(C.isKey('2026-02-30'), false); assert.equal(C.isKey('2026-02-28'), true); assert.equal(C.isKey('junk'), false);
});
test('daily text: a different real passage each day for over a year', async () => {
  const { PASSAGES } = await import('../js/stoic.js'), n = PASSAGES.length; assert.ok(n >= 366);
  assert.equal(new Set(PASSAGES.map(p => p[0])).size, n); assert.equal(new Set(PASSAGES.map(p => p[1])).size, n); assert.equal(PASSAGES[C.passageIndex('2026-12-26', n)][0], '2.1');
  assert.equal(new Set(PASSAGES.map(p => p[2])).size, n); for (const [id, t, r] of PASSAGES) { assert.match(r, /^[A-Z][^|\u2014]{15,99}[.?!]$/, id); assert.match(id, /^([2-9]|1[0-2])\.\d+$/); assert.match(t, /^["A-Z][\s\S]*[.?!]["']?$/, id); assert.doesNotMatch(t, /[\[\]+*_]|Illustration|Gutenberg|  /, id); assert.ok(t.length > 55 && t.length < 2000, id); }
  assert.equal(new Set(Array.from({ length: 366 }, (_, i) => C.passageIndex(C.add('2027-01-01', i), n))).size, 366); assert.ok(C.passageIndex('2020-01-01', n) >= 0);
});
test('ideas: a long list, each in a real group', () => { assert.ok(C.IDEAS.flatMap(g => g.items).length >= 85); assert.equal(new Set(C.IDEAS.map(g => g.group)).size, C.IDEAS.length); });
