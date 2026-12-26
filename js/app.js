import { S, today, sync } from './store.js';
import { $, h, raw, A, HOLD, ON, ui, route, noteRoute, refresh, onDraw, hydrate, award, mutate, toast, keepFocus, icon } from './ui.js';
import { habits, ideas, stoic, editor, draftInput, dropDraft } from './habits.js';
import { leftScreen } from './left.js';
import { journal, entryInput, dropEntry, relock } from './journal.js';
import { analytics } from './analytics.js';
import { settings, badges, catInput, tick } from './settings.js';

const SCREENS = { habits, ideas, stoic, habit: editor, left: leftScreen, journal, analytics, settings, badges };
const TABS = [['habits', 'Habits', 'habits'], ['left', 'Left', 'left'], ['journal', 'Journal', 'journal'], ['analytics', 'Analytics', 'chart'], ['settings', 'Settings', 'gear']];
const owner = { habit: 'habits', ideas: 'habits', stoic: 'habits', badges: 'settings' };
const TIPS = {
  habits: [['.check', 'Check in', 'Tap when you have done it. Hold to set a number.'], ['.gridtap', 'Your year in pixels', 'Each square is a day. Tap the grid to fix past days.']],
  left: [['.life', 'Time in pixels', 'Dark squares are the time you still have.'], ['#lunit', 'Zoom in or out', 'Switch between your day, week, month, year and life.']],
  analytics: [['#atype', 'Analytics type', 'Tap here to switch between habits and categories.'], ['#apick', 'Pick one', 'Choose which habit or category to look at.']],
};
let last = '', key = '';
function theme() {
  const st = S.settings, d = document.documentElement, dark = st.theme === 'dark' || (st.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  d.dataset.theme = dark ? 'dark' : 'light'; d.dataset.font = st.font; $('meta[name=theme-color]').content = dark ? '#161616' : '#ffffff';
}
function draw() {
  theme(); let [r, ...args] = route(); if (!SCREENS[r]) [r, args] = ['habits', []];
  const now = location.hash, same = now === last, keep = {}; key = r;
  document.querySelectorAll('#app [data-keep]').forEach(e => { keep[e.dataset.keep] = e.scrollLeft; });
  const main = $('#main'), y = main.scrollTop, focus = same ? keepFocus($('#app')) : () => {};
  const v = SCREENS[r](...args);
  $('#head').innerHTML = v.head.raw; main.innerHTML = v.main.raw; $('#foot').innerHTML = v.foot?.raw || ''; $('#foot').hidden = !v.foot; main.className = 's-' + r;
  $('#nav').innerHTML = TABS.map(([id, l, ic]) => { const on = (owner[r] || r) === id; return h`<button data-act="go" data-to="#/${id}" class="${on ? 'on' : ''}" ${on ? raw('aria-current="page"') : ''}>${icon(ic)}<span>${l}</span></button>`.raw; }).join('');
  main.scrollTop = same ? y : 0;
  document.querySelectorAll('#app [data-keep]').forEach(e => { const k = e.dataset.keep; e.scrollLeft = same && k in keep ? keep[k] : k === 'chips' ? 0 : k === 'year' ? yearScroll(e) : 1e6; });
  focus(); last = now; hydrate(document); hideTip(); coach();
}
const yearScroll = e => { const w = (new Date() - new Date(new Date().getFullYear(), 0, 1)) / 6048e5; return !ui.year || ui.year === new Date().getFullYear() ? w * 12 - e.clientWidth + 40 : 0; };
onDraw(draw);
// While searching, only the results are redrawn; replacing the box itself confuses phone keyboards
function results(box) {
  const [r, ...args] = route(), t = document.createElement('template'); t.innerHTML = SCREENS[r](...args).main.raw;
  while (box.nextSibling) box.nextSibling.remove(); let n = t.content.getElementById(box.id)?.nextSibling; while (n) { const x = n.nextSibling; box.parentNode.append(n); n = x; } hydrate($('#main'));
}

function coach() {
  const box = $('#coach'), steps = TIPS[key], n = S.tips[key] || 0; box.innerHTML = ''; if (!steps || n >= steps.length || !S.settings.pet.in.onboarding || route().length > 1) return;
  const [sel, title, text] = steps[n], t = $(sel); if (!t) return; const r = t.getBoundingClientRect(), W = Math.min(innerWidth, 480), off = (innerWidth - W) / 2, below = r.bottom + 170 < innerHeight, cx = r.left + r.width / 2, w = 218, x = Math.max(off + 8, Math.min(off + W - w - 8, cx - w / 2));
  box.innerHTML = h`<div class="coach ${below ? 'below' : 'above'}" role="dialog" aria-label="${title}" style="left:${x}px;width:${w}px;${below ? `top:${r.bottom + 9}px` : `bottom:${innerHeight - Math.max(r.top, 180) + 9}px`};--ax:${Math.max(16, Math.min(w - 16, cx - x))}px"><div><b>${title}</b><button data-act="tipend" aria-label="Close tips">${icon('x')}</button></div><p>${text}</p><footer><span>${n + 1}/${steps.length}</span><button data-act="tipnext"><i></i>${n + 1 < steps.length ? 'Next' : 'Got it'}${icon('next')}</button></footer></div>`.raw;
}
A.tipnext = () => { mutate(() => { S.tips[key] = (S.tips[key] || 0) + 1; }); }; A.tipend = () => mutate(() => { S.tips[key] = 99; });

// ---- events: one listener per kind ----
let hold, held = false;
document.addEventListener('pointerdown', e => { held = false; const t = e.target.closest('[data-hold]'); if (t) hold = setTimeout(() => { held = true; navigator.vibrate?.(15); HOLD[t.dataset.hold](t.dataset); }, 450); });
for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, () => clearTimeout(hold));
$('#main').addEventListener('scroll', () => { clearTimeout(hold); hideTip(); $('#coach').innerHTML = ''; }, { passive: true });
document.addEventListener('contextmenu', e => { if (e.target.closest('[data-hold]')) e.preventDefault(); });
document.addEventListener('click', e => { if (held) { held = false; e.preventDefault(); return; } const t = e.target.closest('[data-act]'); if (!t || t.disabled) return; A[t.dataset.act]?.(t.dataset, t); });
document.addEventListener('submit', e => e.preventDefault());
document.addEventListener('input', e => { const t = e.target, d = t.dataset; if (d.live) { ui[d.live] = t.value; results(t); } else if (d.d) draftInput(t); else if (d.e) entryInput(t); else if (d.cat) catInput(t); });
document.addEventListener('change', e => { const t = e.target, d = t.dataset; if (d.on) ON[d.on](t); else if (d.d) draftInput(t, true); });

const tip = $('#tip'); const hideTip = () => tip.classList.remove('in');
function showTip(t) { tip.textContent = t.dataset.tip; const r = t.getBoundingClientRect(), w = tip.offsetWidth, H = tip.offsetHeight; tip.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + 'px'; tip.style.top = (r.top - H - 6 > 4 ? r.top - H - 6 : r.bottom + 6) + 'px'; tip.classList.add('in'); }
document.addEventListener('pointerover', e => { const t = e.target.closest?.('[data-tip]'); t ? showTip(t) : hideTip(); });
document.addEventListener('focusin', e => { const t = e.target.closest?.('[data-tip]'); if (t) showTip(t); });

addEventListener('hashchange', () => { noteRoute(); const r = route(); if (r[0] !== 'habit' && r[0] !== 'ideas') dropDraft(); if (r[0] !== 'journal' || !r[2]) dropEntry(); if (r[0] !== 'journal' && !(r[0] === 'settings' && r[1] === 'journal')) relock(); draw(); });
let day = today();
const check = () => { if (today() !== day) { day = today(); ui.day = null; refresh(); } else if (route()[0] === 'left' && ['day', 'week'].includes(S.settings.left.view)) refresh(); tick(); };
// Leaving the app locks the journal. An open entry keeps its text and comes back after the PIN. Choosing a photo also hides the app, so that doesn't count.
let picking = false, reg = null; document.addEventListener('click', e => { if (e.target.type === 'file') picking = true; }, true); for (const n of ['change', 'cancel', 'pointerdown']) document.addEventListener(n, () => { picking = false; }, true);
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (!picking && relock()) refresh(); } else { if (sync()) refresh(); check(); reg?.update().catch(() => {}); } });
addEventListener('storage', () => { if (sync()) refresh(); });
setInterval(check, 30000); addEventListener('resize', () => coach());
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => refresh());

award(); draw(); check(); document.fonts.ready.then(() => coach());
navigator.storage?.persist?.();
if ('serviceWorker' in navigator && (location.hostname !== 'localhost' || location.search.includes('offline'))) { if (navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', () => toast('A new version is ready', ['Reload', () => location.reload()])); navigator.serviceWorker.register('sw.js').then(r => { reg = r; }).catch(() => {}); }
