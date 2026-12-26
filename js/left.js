import * as C from './core.js';
import { S, today } from './store.js';
import { COLORS } from './art.js';
import { h, raw, A, openSheet, sheetHead, mutate, head, sq, radio, radios, card, icon, shareFile, toast } from './ui.js';

const VIEWS = [['day', 'Day', 'sun'], ['week', 'Week', 'week'], ['month', 'Month', 'calendar'], ['year', 'Year', 'left'], ['life', 'Life', 'hourglass']];
const ink = () => S.settings.left.color || (document.documentElement.dataset.theme === 'dark' ? '#f2f2f2' : '#050505');
export function leftScreen() {
  const L = S.settings.left, d = C.left(S, L.view), v = VIEWS.find(x => x[0] === L.view), show = L.show === 'left';
  return {
    head: head('Left', sq('gear', 'go', 'Configure Left', 'data-to="#/settings/left"')),
    main: d ? h`<div class="life v-${L.view}" style="--n:${d.cols};--ink:${ink()}" role="img" aria-label="${d.left} of ${d.n} ${d.unit} left">${raw(Array.from({ length: d.n }, (_, i) => `<i${(i >= d.used) === show ? ' class="on"' : ''}></i>`).join(''))}</div>`
      : h`<div class="empty"><p>Add your birth date to see your life in pixels</p><button class="btn dark" data-act="go" data-to="#/settings/profile">Add birth date</button></div>`,
    foot: h`<div class="leftbar"><div class="stat" id="lstat"><i>${icon(v[2])}</i><span>${d ? h`${d.left} ${d.unit.replace('10-min ', '')} left<small>${d.pct}% remaining</small>` : h`Life<small>Needs a birth date</small>`}</span></div><button class="stat" data-act="lview" id="lunit"><i>${icon('down')}</i><span>${v[1]}</span></button><button class="swatch" id="lcol" style="background:${ink()}" data-act="lcolor" aria-label="Pixel color"></button></div>`,
  };
}
A.lview = () => openSheet(() => h`${sheetHead('Show me')}<div class="sheet-body">${VIEWS.map(([v, l, ic]) => h`<button class="line" data-act="lset" data-v="${v}"><span class="wi">${icon(ic)}${l}</span>${radio(S.settings.left.view === v)}</button>`)}</div>`);
A.lset = async d => { mutate(() => { S.settings.left.view = d.v; }); A.close(); };
A.lcolor = () => openSheet(() => h`${sheetHead('Pixel color')}<div class="sheet-body"><div class="sw">${['', ...COLORS].map(c => h`<button style="background:${c || 'var(--ink)'}" class="${S.settings.left.color === c ? 'on' : ''}" data-act="set" data-path="settings.left.color" data-val="${JSON.stringify(c)}" aria-label="${c || 'Black and white'}"></button>`)}<label class="any" title="Any color"><input type="color" value="${S.settings.left.color || '#000000'}" data-on="bind" data-path="settings.left.color" aria-label="Pick any color">${icon('palette')}</label></div></div>`);
export const leftSettings = () => h`${card('Show', radios('settings.left.show', [['left', 'Time left', 'Dark squares are still to come'], ['lived', 'Time lived', 'Dark squares have passed']]))}${card('Life view', radios('settings.left.lifeUnit', [['weeks', 'Weeks'], ['months', 'Months'], ['years', 'Years']]))}
<button class="card row" data-act="go" data-to="#/settings/profile"><span>Birth date and lifespan</span>${icon('next')}</button><button class="card row" data-act="lcolor"><span>Pixel color</span>${icon('next')}</button><button class="card row" data-act="wall"><span>Save as wallpaper</span>${icon('image')}</button>`;
A.wall = async () => {
  const d = C.left(S, S.settings.left.view); if (!d) return toast('Add your birth date first');
  await document.fonts.ready; const c = document.createElement('canvas'), W = c.width = 1080, H = c.height = 2340, x = c.getContext('2d'), dark = document.documentElement.dataset.theme === 'dark', show = S.settings.left.show === 'left';
  x.fillStyle = dark ? '#0d0d0d' : '#f2f2f2'; x.fillRect(0, 0, W, H);
  const rows = Math.ceil(d.n / d.cols), p = Math.min(940 / d.cols, 1300 / rows), ox = (W - p * d.cols) / 2, oy = Math.max(620, (H - p * rows) / 2 + 80);
  for (let i = 0; i < d.n; i++) { x.fillStyle = (i >= d.used) === show ? ink() : dark ? '#2b2b2b' : '#d6d6d6'; x.beginPath(); x.roundRect(ox + i % d.cols * p, oy + Math.floor(i / d.cols) * p, p * .87, p * .87, p * .16); x.fill(); }
  x.fillStyle = dark ? '#aaa' : '#555'; x.font = '42px Pixel'; x.textAlign = 'center'; x.fillText(`${d.left} ${d.unit} left`, W / 2, oy + rows * p + 90);
  c.toBlob(b => shareFile(`left-${S.settings.left.view}-${today()}.png`, b, 'Left'), 'image/png');
};
