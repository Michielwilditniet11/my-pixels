import { S } from './store.js';
let ctx;
// [frequency, start, length] notes; every sound is made on the spot
export const CHECKIN = { pop: ['Pop', 'sine', [[420, 0, .07], [640, .04, .08]], [12]], click: ['Click', 'square', [[1100, 0, .02]], [8]], coin: ['Coin', 'square', [[988, 0, .07], [1319, .07, .2]], [10, 30, 20]], chime: ['Chime', 'triangle', [[880, 0, .3], [1320, .06, .35]], [20]], blip: ['Blip', 'square', [[520, 0, .05], [780, .05, .05]], [10, 20, 10]], none: ['None', 'sine', [], []] };
export const SUCCESS = { fanfare: ['Fanfare', 'square', [[523, 0, .1], [659, .1, .1], [784, .2, .1], [1047, .3, .35]], [30, 40, 30, 40, 90]], level: ['Level up', 'square', [[392, 0, .07], [523, .07, .07], [659, .14, .07], [784, .21, .07], [1047, .28, .07], [1319, .35, .25]], [20, 20, 20, 20, 60]], sparkle: ['Sparkle', 'triangle', [[1319, 0, .15], [1568, .08, .15], [2093, .16, .4]], [15, 50, 40]], none: ['None', 'sine', [], []] };
export function play(kind, name = S.settings.sounds[kind]) {
  const s = (kind === 'success' ? SUCCESS : CHECKIN)[name]; if (!s) return;
  if (S.settings.sounds.haptics && s[3].length) navigator.vibrate?.(s[3]);
  const vol = S.settings.sounds.volume / 100; if (!vol || !s[2].length) return;
  try { ctx ||= new AudioContext(); ctx.resume(); const t0 = ctx.currentTime + .01;
    for (const [f, at, len] of s[2]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = s[1]; o.frequency.value = f; g.gain.setValueAtTime(0, t0 + at); g.gain.linearRampToValueAtTime(vol * (s[1] === 'square' ? .08 : .25), t0 + at + .008); g.gain.exponentialRampToValueAtTime(.0001, t0 + at + len); o.connect(g).connect(ctx.destination); o.start(t0 + at); o.stop(t0 + at + len + .02); }
  } catch {}
}
