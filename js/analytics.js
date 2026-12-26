import * as C from './core.js';
import { S, today } from './store.js';
import { badge, iconPaths } from './art.js';
import { h, raw, esc, A, ui, openSheet, closeSheet, sheetHead, refresh, sq, radio, grid, habitCell, fmt, icon, shareFile } from './ui.js';

const pct = v => v == null ? '–' : Math.round(v * 100) + '%';
function subject() {
  const hs = C.active(S), an = ui.an ||= { type: 'habit' };
  if (an.type === 'cat') { const c = S.categories.find(x => x.id === an.id) || S.categories[0]; if (!c) return null; return { type: 'cat', id: c.id, name: c.name, icon: c.icon, color: c.color, sub: null, hs: hs.filter(x => x.cats.includes(c.id)) }; }
  const x = S.habits.find(y => y.id === an.id) || hs[0]; return x ? { type: 'habit', id: x.id, name: x.name, icon: x.icon, color: x.color, sub: x.desc, hs: [x] } : null;
}
const pool = t => t === 'cat' ? S.categories : C.active(S);
const cellFor = s => s.type === 'habit' ? habitCell(s.hs[0]) : k => { const due = s.hs.filter(x => C.onDay(x, k) && C.start(S, x) <= k || C.done(S, x, k)); return { r: due.length ? due.reduce((a, x) => a + Math.min(1, C.ratio(S, x, k)), 0) / due.length : 0, off: !due.length, n: due.filter(x => C.done(S, x, k)).length, of: due.length }; };

const bars = (rows, label) => { const W = 320, H = 130, L = 30, B = 20, T = 10, st = (W - L) / rows.length, bw = Math.min(16, st * .6), y = v => T + (H - T - B) * (1 - v);
  return h`<svg class="plot" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">${raw([0, .5, 1].map(v => `<path class="gl" d="M${L} ${y(v)}H${W}"/><text x="${L - 5}" y="${y(v) + 3}" text-anchor="end">${v * 100}%</text>`).join('') + rows.map((r, i) => { const x = L + st * i + (st - bw) / 2, v = r.v || 0, hh = y(0) - y(v), R = Math.min(4, hh, bw / 2);
    return `<g class="hit" tabindex="0" data-tip="${esc(r.full)}: ${pct(r.v)}">${hh > .5 ? `<path fill="var(--c)" d="M${x} ${y(0)}V${y(v) + R}q0 ${-R} ${R} ${-R}h${bw - 2 * R}q${R} 0 ${R} ${R}V${y(0)}z"/>` : ''}<rect x="${L + st * i}" y="${T}" width="${st}" height="${H - T}" fill="transparent"/><text x="${x + bw / 2}" y="${H - 5}" text-anchor="middle">${r.l}</text></g>`; }).join(''))}</svg>
  <details><summary>Show as table</summary><table>${rows.map(r => h`<tr><th>${r.full}</th><td>${pct(r.v)}</td></tr>`)}</table></details>`; };

function strengthCard(x) {
  const t = today(), p = C.strength(S, x, t); if (!p.length) return ''; const v = p.at(-1).v, lv = C.level(v), nx = C.LEVELS.find(l => l.at > v + 1e-9), wk = p.at(-8)?.v;
  const W = 320, H = 190, L = 66, B = 20, T = 8, R = 8, ahead = Math.max(0, C.daysToReach(v, 90)), pn = p.length - 1, days = pn + Math.min(ahead, Math.max(30, 80 - pn)), X = i => L + (W - L - R) * i / Math.max(1, days), Y = n => T + (H - T - B) * (1 - n / 100), KEEP = .5 ** (1 / 24);
  let proj = `M${X(pn)} ${Y(v)}`; for (let i = 1; i <= days - pn; i++) proj += `L${X(pn + i).toFixed(1)} ${Y(100 - (100 - v) * KEEP ** i).toFixed(1)}`;
  const step = Math.max(1, Math.ceil(p.length / 60)), slices = p.filter((_, i) => i % step === 0 || i === pn), sw = Math.max(4, (X(pn) - X(0)) / Math.max(1, slices.length - 1));
  return h`<section class="card pad"><div class="card-h"><h2>Strength</h2><button class="xx" data-act="strinfo" aria-label="About strength">${icon('info')}</button></div><div class="hero"><b>${v.toFixed(1)}</b><span class="dim">/100</span></div>
  <div class="lvls">${C.LEVELS.map((l, i) => { const end = C.LEVELS[i + 1]?.at ?? 100; return h`<i><u style="width:${Math.max(0, Math.min(1, (v - l.at) / (end - l.at))) * 100}%"></u></i>`; })}</div><div class="card-h small"><span>${lv.name}${wk != null ? h` <span class="dim">${v >= wk ? '+' : ''}${(v - wk).toFixed(1)} this week</span>` : ''}</span><span class="dim">${nx ? `${nx.name} in ${C.daysToReach(v, nx.at)} days` : 'Top level'}</span></div>
  <svg class="plot" viewBox="0 0 ${W} ${H}" role="img" aria-label="Strength over time, now ${v.toFixed(1)} of 100">${raw(C.LEVELS.slice(1).map(l => `<path class="gl" d="M${L} ${Y(l.at)}H${W - R}"/><text x="${L - 6}" y="${Y(l.at) + 3}" text-anchor="end">${l.name}</text>`).join('') + `<path class="gl" d="M${L} ${Y(0)}H${W - R}"/><path class="ln pj" d="${proj}"/><path class="ln" d="M${p.map((q, i) => `${X(i).toFixed(1)} ${Y(q.v).toFixed(1)}`).join('L')}"/><circle cx="${X(pn)}" cy="${Y(v)}" r="6" fill="var(--card)"/><circle cx="${X(pn)}" cy="${Y(v)}" r="4" fill="var(--c)"/>`
    + slices.map(q => { const i = C.diff(p[0].k, q.k); return `<g class="hit ch" data-tip="${esc(fmt(q.k))}: ${q.v.toFixed(1)}"><path d="M${X(i)} ${T}V${Y(0)}"/><rect x="${X(i) - sw / 2}" y="${T}" width="${sw}" height="${H - T - B}" fill="transparent"/></g>`; }).join('')
    + `<text x="${L}" y="${H - 5}">Day 1</text><text x="${W - R}" y="${H - 5}" text-anchor="end">Day ${days + 1}</text>`)}</svg>${ahead ? h`<p class="note">Dashed: where you are heading if you keep every day from here.</p>` : ''}</section>`;
}
export function milestoneCard() {
  const P = C.progress(S, today()), n = Object.keys(S.badges).length, ok = P.steps.filter(s => s.ok).length, next = P.steps.find(s => !s.ok);
  const near = C.SERIES.map(s => { const i = s.tiers.findIndex(t => P.value[s.id] < t - 1e-9); return i < 0 ? null : { s, i, v: P.value[s.id], t: s.tiers[i] }; }).filter(Boolean).sort((a, b) => b.v / b.t - a.v / a.t).slice(0, next ? 1 : 3);
  return h`<section class="card"><button class="mrow" data-act="go" data-to="#/badges"><span>Milestones</span><span class="dim">${n} badge${n === 1 ? '' : 's'}</span>${icon('next')}</button>${next ? h`<div class="mbody"><div class="card-h"><span>${n ? 'Next up' : 'Your first badge'}</span><span class="dim">${ok}/4 steps</span></div><div class="fb"><div><b class="bigN">${4 - ok}</b> <span class="dim">step${ok === 3 ? '' : 's'} to go</span><p>Getting started</p></div>${badge('start', false, 62)}</div><span class="bar"><i style="width:${ok * 25}%"></i></span><button class="nxt" data-act="go" data-to="${next.go}"><i></i><span>${next.name}</span>${icon('next')}</button></div>` : ''}
  ${near.map(({ s, i, v, t }) => h`<div class="mnear">${badge(`${s.id}:${i}`, false, 34)}<div><span>${s.name} · ${C.tierName(s, i)}</span><span class="bar"><i style="width:${v / t * 100}%"></i></span></div><span class="dim">${Math.floor(v)}/${t}</span></div>`)}</section>`;
}
export function analytics() {
  const s = subject(), t = today(), yNow = +t.slice(0, 4), type = ui.an.type;
  const btns = h`<button class="sq" id="atype" data-act="antype" aria-label="Switch to ${type === 'cat' ? 'habits' : 'categories'}">${icon(type === 'cat' ? 'list' : 'doc')}</button><button class="sq wide2" id="apick" data-act="anpick" aria-label="Choose" ${s ? '' : raw('disabled')}>${icon(s?.icon || 'star')}${icon('down')}</button><button class="sq" data-act="anstep" data-n="-1" aria-label="Previous">${icon('back')}</button><button class="sq" data-act="anstep" data-n="1" aria-label="Next">${icon('next')}</button>`;
  const hd = h`<h1 class="sm">Analytics</h1><div class="btns">${btns}</div>`;
  if (!s) return { head: hd, main: h`<div class="empty"><p>Create a habit to see its numbers</p><button class="btn dark" data-act="go" data-to="#/habit/new">Create a habit</button></div>` };
  const y = ui.year || yNow, from = `${y}-01-01`, to = `${y}-12-31`, x = s.hs[0], hab = s.type === 'habit', cell = cellFor(s);
  const st = hab ? C.streaks(S, x, t) : null, tot = s.hs.reduce((a, q) => a + C.total(S, q), 0), unit = st?.unit === 'weeks' ? 'weeks' : 'days';
  let perfect = 0; if (!hab) for (let k = from; k <= to && k <= t; k = C.add(k, 1)) { const c = cell(k); if (c.of && c.n === c.of) perfect++; }
  const tiles = hab ? [[C.diff(C.start(S, x), t) + 1, 'Habit age (days)', 'calendar'], [st.now, `Streak (${unit})`, 'flame'], [tot, x.unit ? `Total ${x.unit}` : 'Total check-ins', 'check'], [st.best, `Best streak (${unit})`, 'trophy']] : [[s.hs.length, 'Habits', 'habits'], [pct(C.rate(S, s.hs, from, to, t)), `Kept in ${y}`, 'target'], [tot, 'Total check-ins', 'check'], [perfect, `Full days in ${y}`, 'trophy']];
  const first = [yNow, ...S.habits.map(q => +C.start(S, q).slice(0, 4))].reduce((a, b) => Math.min(a, b)), years = Array.from({ length: Math.max(7, yNow - first + 1) }, (_, i) => yNow - i).reverse();
  const months = C.MONTHS.map((m, i) => ({ l: m[0], full: m, v: C.rate(S, s.hs, `${y}-${String(i + 1).padStart(2, '0')}-01`, C.key(new Date(y, i + 1, 0, 12)), t) }));
  const wd = Array.from({ length: 7 }, (_, i) => (i + S.settings.weekStart) % 7).map(d => ({ l: C.DAYS[d].slice(0, 2), full: C.DAYS[d], v: C.rate(S, s.hs, from, to, t, k => C.dow(k) === d) }));
  return { head: hd, main: h`<div class="stack" style="--c:${s.color}"><div class="card habit"><div class="top"><span class="ic">${icon(s.icon)}</span><span class="tx"><b>${s.name}</b><span>${s.sub ?? `${s.hs.length} habit${s.hs.length === 1 ? '' : 's'}`}</span></span><button class="xx" data-act="anshare" aria-label="Share as picture">${icon('share')}</button></div></div>
    <div class="card gpad">${grid(cell, { from, to, tips: (k, v) => `${fmt(k)}: ${k > t ? 'still to come' : hab ? `${v.n}/${x.goal}` : v.of ? `${v.n} of ${v.of}` : 'nothing due'}` })}</div>
    <div class="tiles">${tiles.map(([n, l, ic]) => h`<div class="card tile">${icon(ic)}<b>${n}</b><span>${l}</span></div>`)}</div>
    ${milestoneCard()}${hab ? strengthCard(x) : ''}
    <section class="card pad"><div class="card-h"><h2>Kept by month</h2><span class="dim">${y} · ${pct(C.rate(S, s.hs, from, to, t))}</span></div>${bars(months, `Share of scheduled days kept each month of ${y}`)}</section>
    <section class="card pad"><div class="card-h"><h2>Kept by weekday</h2><span class="dim">${y}</span></div>${bars(wd, `Share of scheduled days kept per weekday in ${y}`)}</section></div>`,
    foot: h`<div class="years" data-keep="years">${years.map(q => h`<button class="${q === y ? 'on' : ''}" data-act="year" data-y="${q}" aria-pressed="${String(q === y)}">${q}</button>`)}</div>` };
}
A.year = d => { ui.year = +d.y; refresh(); };
A.antype = () => { ui.an = { type: ui.an.type === 'cat' ? 'habit' : 'cat' }; refresh(); };
A.anstep = d => { const l = pool(ui.an.type), s = subject(); if (!s || !l.length) return; ui.an.id = l[(l.findIndex(x => x.id === s.id) + +d.n + l.length) % l.length].id; refresh(); };
A.anpick = () => openSheet(() => h`${sheetHead(ui.an.type === 'cat' ? 'Categories' : 'Habits')}<div class="sheet-body">${pool(ui.an.type).map(x => h`<button class="line" data-act="anset" data-id="${x.id}"><span class="wi"><i class="mini" style="--c:${x.color}">${icon(x.icon)}</i>${x.name}</span>${radio(subject()?.id === x.id)}</button>`)}</div>`);
A.anset = d => { ui.an.id = d.id; refresh(); closeSheet(); };
A.strinfo = () => openSheet(() => h`${sheetHead('About strength')}<div class="sheet-body"><p class="body">Strength goes up each day you keep a habit and slips back a little when you miss one, so a single bad day never sends you to zero.</p><p class="body">Kept every day, a habit turns stable after ${C.daysToReach(0, 40)} days, strong after ${C.daysToReach(0, 65)} and automatic after ${C.daysToReach(0, 85)}.</p></div>`);
A.anshare = async () => {
  await document.fonts.ready; const s = subject(), t = today(), y = ui.year || +t.slice(0, 4), cell = cellFor(s), c = document.createElement('canvas'), x = c.getContext('2d'), P = 22, w0 = C.weekOf(S, `${y}-01-01`), cols = Math.floor(C.diff(w0, `${y}-12-31`) / 7) + 1; c.width = cols * P + 96; c.height = 420;
  x.fillStyle = '#f2f2f2'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(20, 20, c.width - 40, 380, 24); x.fill();
  x.globalAlpha = .18; x.fillStyle = s.color; x.beginPath(); x.roundRect(48, 46, 84, 84, 18); x.fill(); x.globalAlpha = 1;
  const im = new Image(); im.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round">${iconPaths(s.icon)}</svg>`); await im.decode().catch(() => {}); x.drawImage(im, 64, 62, 52, 52);
  x.fillStyle = '#000'; x.font = '36px Pixel'; x.fillText(s.name, 156, 84, c.width - 360); x.font = '24px Pixel'; x.fillStyle = '#666'; x.fillText(`${y} · ${pct(C.rate(S, s.hs, `${y}-01-01`, `${y}-12-31`, t))} kept`, 156, 122); x.textAlign = 'right'; x.fillText('My Pixels', c.width - 48, 84); x.textAlign = 'left';
  for (let i = 0; i < cols * 7; i++) { const k = C.add(w0, i); if (k.slice(0, 4) !== String(y)) continue; const X = 48 + Math.floor(i / 7) * P, Y = 156 + i % 7 * P, r = k <= t ? cell(k).r : 0; const sqr = a => { x.globalAlpha = a; x.fillStyle = s.color; x.beginPath(); x.roundRect(X, Y, P - 4, P - 4, 5); x.fill(); x.globalAlpha = 1; }; sqr(.18); if (r) sqr(r < 1 ? .25 + .55 * r : 1); if (k.endsWith('-01')) { x.fillStyle = '#666'; x.font = '18px Pixel'; x.fillText(C.MONTHS[+k.slice(5, 7) - 1].slice(0, 3), X, 156 + 7 * P + 24); } }
  c.toBlob(b => shareFile(`${s.name.replace(/[^\p{L}\p{N}]+/gu, '-')}-${y}.png`, b, s.name), 'image/png');
};
