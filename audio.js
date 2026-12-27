// Sound. Real recordings from snd/ and voices from voice/ first; every effect also has a synthesised version that plays until (or if) the file is missing.
import { makeMusic } from './music.js';
let ctx, master, wet, sfx, noiseB, brownB;
const buf = {};
export const A = { ready: false, vol: 0.9 };
const R = Math.random;
const listener = { x: 0, y: 1.6, z: 0 };

// Sounds are made a few at a time while the menu is open, or the moment one is needed. Nothing blocks the start.
const PHONE = typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches, SR = PHONE ? 22050 : 44100, defs = {};
const mk = (ch, n, sr) => { try { return new AudioBuffer({ numberOfChannels: ch, length: Math.floor(n), sampleRate: sr }); } catch (e) { return ctx ? ctx.createBuffer(ch, Math.floor(n), sr) : null; } };
const render = (name, dur, fn) => { defs[name] = [dur, fn]; };
function bake(name) { const q = defs[name]; if (!q) return buf[name]; const n = Math.floor(q[0] * SR), b = mk(1, n, SR); if (!b) return null; q[1](b.getChannelData(0), SR, n); buf[name] = b; delete defs[name]; return b; }
export const baked = () => Object.keys(buf).length + ' ready, ' + Object.keys(defs).length + ' to go';
export function bakeAll() { const k = Object.keys(defs)[0]; if (!k) return; const go = window.requestIdleCallback || (f => setTimeout(f, 24)); go(() => { bake(k); bakeAll(); }, { timeout: 200 }); }
const lp = (d, a) => { let y = 0; for (let i = 0; i < d.length; i++) { y += a * (d[i] - y); d[i] = y; } };
const hp = (d, a) => { let y = 0; for (let i = 0; i < d.length; i++) { y += a * (d[i] - y); d[i] -= y; } };
const norm = (d, g = 0.9) => { let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); if (m) for (let i = 0; i < d.length; i++) d[i] *= g / m; };

function defineSounds() {
  render('bell', 2.6, (d, s) => { const f = [2093, 3520, 5250, 6980, 9100], a = [1, .6, .4, .22, .12]; for (let i = 0; i < d.length; i++) { const t = i / s; let v = 0; f.forEach((q, k) => v += a[k] * Math.sin(6.283 * q * t) * Math.exp(-t * (2 + k * 1.7))); d[i] = v + (t < .004 ? R() - .5 : 0); } norm(d, .8); });
  render('ring', 2, (d, s) => { for (let i = 0; i < d.length; i++) { const t = i / s, on = t < 1.7 ? 1 : Math.exp(-(t - 1.7) * 14), am = Math.max(0, Math.sin(6.283 * 21 * t)); d[i] = on * (.35 + .65 * am) * (Math.sin(6.283 * 1180 * t) + .7 * Math.sin(6.283 * 1493 * t) + .4 * Math.sin(6.283 * 2875 * t) + .2 * Math.sin(6.283 * 4310 * t)); } norm(d, .8); });
  render('knock', .5, (d, s) => { for (let i = 0; i < d.length; i++) { const t = i / s; d[i] = Math.sin(6.283 * (92 + 50 * Math.exp(-t * 60)) * t) * Math.exp(-t * 19) + .5 * Math.sin(6.283 * 340 * t) * Math.exp(-t * 55) + (R() - .5) * Math.exp(-t * 120); } norm(d); });
  render('pound', .9, (d, s) => { let y = 0; for (let i = 0; i < d.length; i++) { const t = i / s; y += .15 * ((R() * 2 - 1) - y); d[i] = Math.tanh(3 * (Math.sin(6.283 * (52 + 60 * Math.exp(-t * 40)) * t) * Math.exp(-t * 8) + y * 2 * Math.exp(-t * 11) + .4 * Math.sin(6.283 * 210 * t) * Math.exp(-t * 28))); } norm(d); });
  render('drag', 1.25, (d, s) => { let y = 0, g = 0; for (let i = 0; i < d.length; i++) { const t = i / s, e = Math.min(1, t * 7) * Math.min(1, (1.25 - t) * 5), grit = .55 + .45 * Math.sin(6.283 * (27 + 9 * Math.sin(t * 5)) * t); if (R() < .003) g = 1; g *= .994; y += .16 * ((R() * 2 - 1) - y); d[i] = e * (y * grit * (1 + g * 1.5) + .22 * Math.sin(6.283 * (64 + 6 * Math.sin(t * 9)) * t)); } norm(d); });
  for (let k = 0; k < 4; k++) render('step' + k, .28, (d, s) => { let y = 0; const f = 70 + k * 9; for (let i = 0; i < d.length; i++) { const t = i / s; y += .25 * ((R() * 2 - 1) - y); d[i] = Math.sin(6.283 * f * t) * Math.exp(-t * 30) + y * (Math.exp(-t * 45) + .35 * Math.exp(-Math.abs(t - .09) * 70)); } norm(d, .8); });
  for (let k = 0; k < 3; k++) render('squelch' + k, .4, (d, s) => { let y = 0; for (let i = 0; i < d.length; i++) { const t = i / s; y += (.08 + .25 * Math.abs(Math.sin(t * (30 + k * 11)))) * ((R() * 2 - 1) - y); d[i] = y * Math.exp(-t * 11) * (.6 + .4 * Math.sin(t * 160)) + .5 * Math.sin(6.283 * 48 * t) * Math.exp(-t * 22); } norm(d); });
  render('creak', 1.9, (d, s) => { let ph = 0; for (let i = 0; i < d.length; i++) { const t = i / s, f = 95 + 50 * Math.sin(t * 2.3) + 34 * Math.sin(t * 7.1); ph += f / s; const p = ph % 1, e = Math.min(1, t * 4) * Math.min(1, (1.9 - t) * 2); d[i] = e * Math.exp(-p * 9) * Math.sin(6.283 * (780 + 200 * Math.sin(t * 3)) * p / Math.max(f, 1)) * (.7 + .3 * R()); } norm(d, .7); });
  render('slam', .8, (d, s) => { let y = 0; for (let i = 0; i < d.length; i++) { const t = i / s; y += .3 * ((R() * 2 - 1) - y); d[i] = Math.tanh(2.6 * (Math.sin(6.283 * 74 * t) * Math.exp(-t * 14) + y * 1.6 * Math.exp(-t * 20))); } norm(d); });
  render('click', .08, (d, s) => { for (let i = 0; i < d.length; i++) { const t = i / s; d[i] = (R() - .5) * Math.exp(-t * 190) + .5 * Math.sin(6.283 * 2100 * t) * Math.exp(-t * 120); } norm(d, .6); });
  render('tick', .05, (d, s) => { for (let i = 0; i < d.length; i++) { const t = i / s; d[i] = Math.sin(6.283 * 3300 * t) * Math.exp(-t * 200) + (R() - .5) * Math.exp(-t * 320); } norm(d, .6); });
  render('alarm', 1, (d, s) => { for (let i = 0; i < d.length; i++) { const t = i / s, am = Math.sin(6.283 * 15 * t) > 0 ? 1 : .25; d[i] = am * (Math.sin(6.283 * 2350 * t) + .7 * Math.sin(6.283 * 3190 * t) + .4 * Math.sin(6.283 * 5420 * t)); } norm(d, .7); });
  render('heart', .5, (d, s) => { for (let i = 0; i < d.length; i++) { const t = i / s, h = (q, a) => t > q ? a * Math.sin(6.283 * (52 - 16 * (t - q)) * (t - q)) * Math.exp(-(t - q) * 17) : 0; d[i] = h(0, 1) + h(.17, .75); } norm(d); });
  render('breath', 1.7, (d, s) => { let y = 0, z = 0; for (let i = 0; i < d.length; i++) { const t = i / s, e = t < .75 ? Math.sin(t / .75 * 3.14) : t > .85 ? Math.sin((t - .85) / .85 * 3.14) * .8 : 0; y += .3 * ((R() * 2 - 1) - y); z += .05 * (y - z); d[i] = (y - z) * e; } norm(d, .6); });
  render('cloth', .5, (d, s) => { let y = 0; for (let i = 0; i < d.length; i++) { const t = i / s; y += .35 * ((R() * 2 - 1) - y); d[i] = y * Math.sin(t / .5 * 3.14) * (.6 + .4 * Math.sin(t * 60)); } norm(d, .6); });
  render('paper', .4, (d, s) => { for (let i = 0; i < d.length; i++) { const t = i / s; d[i] = (R() - .5) * Math.sin(t / .4 * 3.14) * (R() < .3 ? 1 : .2); } hp(d, .2); norm(d, .4); });
  render('pen', 1.1, (d, s) => { for (let i = 0; i < d.length; i++) { const t = i / s; d[i] = (R() - .5) * Math.max(0, Math.sin(t * 27) + .3) * Math.min(1, (1.1 - t) * 6); } lp(d, .4); hp(d, .15); norm(d, .5); });
  render('whisper', 2.4, (d, s) => { let a = 0, b = 0; for (let i = 0; i < d.length; i++) { const t = i / s, syl = Math.pow(Math.max(0, Math.sin(t * 13 + 2 * Math.sin(t * 3.1))), .7), q = .22 + .18 * Math.sin(t * 9); a += q * ((R() * 2 - 1) - a); b += .07 * (a - b); d[i] = (a - b) * syl * Math.sin(t / 2.4 * 3.14); } norm(d, .7); });
  // stings: the loud ones
  render('sting', 2.8, (d, s) => { const fs = [233, 247, 466, 494, 698, 740, 1108, 1175, 1568, 1661]; let y = 0; for (let i = 0; i < d.length; i++) { const t = i / s; let v = 0; for (let k = 0; k < fs.length; k++) { const f = fs[k] * (1 + .035 * Math.sin(t * 38 + k)) * (1 + .06 * Math.exp(-t * 6)); v += ((f * t) % 1 - .5); } y += .5 * ((R() * 2 - 1) - y); d[i] = Math.tanh(v * .8) * Math.exp(-t * 1.5) + y * 1.5 * Math.exp(-t * 7) + 1.3 * Math.sin(6.283 * 44 * t) * Math.exp(-t * 3); } norm(d); });
  render('sting2', 2.2, (d, s) => { let ph = 0; for (let i = 0; i < d.length; i++) { const t = i / s, f = 1500 * Math.exp(-t * .5) + 260 * Math.sin(t * 90); ph += f / s; const sc = Math.sin(6.283 * ph) + .8 * Math.sin(6.283 * ph * 1.51) + .7 * ((ph * .5) % 1 - .5); d[i] = Math.tanh(2.4 * sc * (.7 + .3 * R())) * Math.exp(-t * 1.7) + Math.sin(6.283 * 38 * t) * Math.exp(-t * 2.5); } norm(d); });
  render('low', 5, (d, s) => { for (let i = 0; i < d.length; i++) { const t = i / s; d[i] = Math.sin(6.283 * (46 - t * 3.4) * t) * Math.min(1, t * 1.5) * Math.exp(-t * .55) + .35 * Math.sin(6.283 * (69 - t * 4) * t) * Math.exp(-t); } norm(d); });
  render('riser', 3, (d, s) => { let y = 0; for (let i = 0; i < d.length; i++) { const t = i / s, u = t / 3; y += (.03 + .5 * u) * ((R() * 2 - 1) - y); d[i] = u * u * (y + .5 * Math.sin(6.283 * (120 + 500 * u * u) * t) * Math.sin(t * 40)); } norm(d); });
  render('burst', 1.6, (d, s) => { let y = 0; for (let i = 0; i < d.length; i++) { const t = i / s; if (R() < .02 * Math.exp(-t * 3)) y += (R() - .5) * 4; y += .4 * ((R() * 2 - 1) * Math.exp(-t * 4) - y); d[i] = Math.tanh(3 * y + 2 * Math.sin(6.283 * 60 * t) * Math.exp(-t * 9)); } norm(d); });
  render('pop', .6, (d, s) => { for (let i = 0; i < d.length; i++) { const t = i / s; d[i] = (R() - .5) * Math.exp(-t * 60) + (R() < .01 ? (R() - .5) * Math.exp(-t * 6) : 0) + .4 * Math.sin(6.283 * 3900 * t) * Math.exp(-t * 26); } norm(d); });
  render('thunder', 5, (d, s) => { let y = 0; for (let i = 0; i < d.length; i++) { const t = i / s; y += .018 * ((R() * 2 - 1) - y); d[i] = y * (Math.exp(-t * .9) + .8 * Math.exp(-Math.abs(t - .8) * 3) + .6 * Math.exp(-Math.abs(t - 1.7) * 4)); } norm(d); });
  render('whistle', 3.2, (d, s) => { const n = [[0, 1319], [.3, 1568], [.6, 1760], [1.1, 1568], [1.4, 1319], [1.8, 1175], [2.1, 1319]]; let ph = 0; for (let i = 0; i < d.length; i++) { const t = i / s; let f = 0, st = 0; for (const q of n) if (t >= q[0]) { f = q[1]; st = q[0]; } ph += f * (1 + .008 * Math.sin(t * 34)) / s; d[i] = Math.sin(6.283 * ph) * Math.min(1, (t - st) * 25) * Math.min(1, (3.2 - t) * 2) + (R() - .5) * .05; } norm(d, .4); });
  render('laugh', 1.1, (d, s) => { for (let i = 0; i < d.length; i++) { const t = i / s, p = (t * 6) % 1, f = 420 - t * 90; let v = 0; for (let h = 1; h < 9; h++) v += Math.sin(6.283 * f * h * t) / h * (h === 2 || h === 3 ? 1.6 : .7); d[i] = (v * .6 + (R() - .5) * .5) * Math.exp(-p * 5) * Math.min(1, p * 20) * (1 - t / 1.1); } lp(d, .4); norm(d, .5); });
  render('buzz', .7, (d, s) => { for (let i = 0; i < d.length; i++) { const t = i / s, on = t < .28 || (t > .4 && t < .68) ? 1 : 0; d[i] = on * Math.tanh(3 * Math.sin(6.283 * 155 * t)) * (.8 + .2 * Math.sin(6.283 * 27 * t)); } lp(d, .12); norm(d, .7); });
  render('beep', .5, (d, s) => { for (let i = 0; i < d.length; i++) { const t = i / s, on = (t % .16) < .09 && t < .42; d[i] = on ? Math.sign(Math.sin(6.283 * 1950 * t)) : 0; } lp(d, .35); norm(d, .4); });
  render('mring', 1.5, (d, s) => { const n = [988, 1175, 880, 1319, 932, 1245, 831, 1109]; for (let i = 0; i < d.length; i++) { const t = i / s, k = Math.floor(t / .11); d[i] = k < 13 && t % .11 < .09 ? Math.sign(Math.sin(6.283 * n[k % 8] * t)) : 0; } lp(d, .4); norm(d, .4); });
  render('interf', 1.1, (d, s) => { for (let i = 0; i < d.length; i++) { const t = i / s, b = (t * 7) % 1 < .5 && (t < .45 || t > .6) ? 1 : 0; d[i] = b * Math.sign(Math.sin(6.283 * 217 * t)) * (.6 + .4 * R()); } lp(d, .3); norm(d, .5); });
  render('bite', .7, (d, s) => { let y = 0; for (let i = 0; i < d.length; i++) { const t = i / s; y += (.12 + .3 * Math.abs(Math.sin(t * 60))) * ((R() * 2 - 1) - y); d[i] = y * Math.exp(-t * 6) * 1.4 + (R() < .015 * Math.exp(-t * 5) ? (R() - .5) * 3 : 0); } lp(d, .5); norm(d); });
  render('sob', 3.4, (d, s) => { let y = 0, ph = 0; for (let i = 0; i < d.length; i++) { const t = i / s, k = (t % 1.1) / 1.1, e = Math.pow(Math.sin(Math.min(1, k * 1.4) * 3.14), 2) * (k < .72 ? 1 : 0), f = 330 + 90 * Math.sin(k * 3.14) + 14 * Math.sin(t * 38); ph += f / s; let v = 0; for (let h = 1; h < 7; h++) v += Math.sin(6.283 * ph * h) / h * (h === 3 ? 1.6 : .6); y += .3 * ((R() * 2 - 1) - y); d[i] = e * (v * .35 + y * .8); } norm(d, .6); });
  render('skitter', 1.6, (d, s) => { let y = 0; for (let i = 0; i < d.length; i++) { const t = i / s, p = (t * 15 + .3 * Math.sin(t * 9)) % 1; y += .4 * ((R() * 2 - 1) - y); d[i] = y * Math.exp(-p * 16) + .5 * Math.sin(6.283 * 140 * t) * Math.exp(-p * 24); } norm(d); });
  render('crack', .9, (d, s) => { for (let i = 0; i < d.length; i++) { const t = i / s; let v = 0; for (const q of [0, .07, .13, .22, .36, .41, .58]) if (t > q) v += (R() - .5) * Math.exp(-(t - q) * 190) + .5 * Math.sin(6.283 * 900 * (t - q)) * Math.exp(-(t - q) * 120); d[i] = v; } norm(d); });
  render('screech', 1.8, (d, s) => { let ph = 0, y = 0; for (let i = 0; i < d.length; i++) { const t = i / s, f = 620 + 480 * Math.sin(t * 5) * Math.exp(-t) + 160 * Math.sin(t * 171) + 90 * (R() - .5); ph += f / s; let v = 0; for (let h = 1; h < 8; h++) v += Math.sin(6.283 * ph * h + h) * (h > 2 && h < 6 ? 1 : .45); y += .5 * ((R() * 2 - 1) - y); d[i] = Math.tanh(1.6 * v + y * 2) * Math.min(1, t * 22) * Math.exp(-t * 1.1); } norm(d); });
  render('static', 2, (d) => { for (let i = 0; i < d.length; i++) d[i] = (R() * 2 - 1) * (R() < .02 ? 1 : .3); norm(d, .5); });
}
defineSounds();
// ---- Ghost sounds v2: these replace the older ones with the same name ----
// A throat: boosts the pitches a real mouth and throat would. f = [pitch, strength] pairs.
function throat(d, s, f, q = 7) {
  const src = Float32Array.from(d); d.fill(0);
  for (const [hz, amt] of f) {
    const w = 6.283 * Math.min(hz, s * .45) / s, a = Math.sin(w) / (2 * q), c = 2 * Math.cos(w); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < src.length; i++) { const x = src[i], y = (a * (x - x2) + c * y1 - (1 - a) * y2) / (1 + a); x2 = x1; x1 = x; y2 = y1; y1 = y; d[i] += y * amt; }
  }
}
const ends = (d, s, a = .01, b = .06) => { const n = d.length; for (let i = 0; i < n; i++) d[i] *= Math.min(1, i / (a * s), (n - 1 - i) / (b * s)); };

// Wet, rattling breath with something growling under it
render('gbreath', 2.1, (d, s) => {
  let ph = 0, jit = 0; for (let i = 0; i < d.length; i++) { const t = i / s, inn = t < .85, e = Math.pow(Math.sin(3.14 * (inn ? t / .85 : Math.min(1, (t - .85) / 1.2))), .8);
    if (i % 90 === 0) jit = R() - .5; ph += (inn ? 58 : 44 - 8 * t) * (1 + jit * .5) / s; const pulse = Math.exp(-(ph % 1) * 9); d[i] = e * ((R() - .5) * (.35 + pulse * 1.3) + pulse * (inn ? .3 : .75)); }
  throat(d, s, [[210, 1], [640, .9], [1150, .7], [2500, .45]], 4); norm(d, 1); for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * 2.4); norm(d, .85); ends(d, s, .03, .1);
});
// Two voices whispering over each other, one of them running backwards
render('whisper', 2.6, (d, s) => {
  const n = d.length, b = new Float32Array(n); const voice = (o, sp, sh) => { for (let i = 0; i < n; i++) { const t = i / s, syl = Math.pow(Math.max(0, Math.sin(t * sp + sh + 1.8 * Math.sin(t * 2.7 + sh))), 1.5); o[i] = (R() - .5) * syl; } };
  voice(d, 12, 0); throat(d, s, [[900, .7], [1900, 1], [3300, .9], [5600, .5]], 5); voice(b, 8.5, 2); throat(b, s, [[480, 1], [1350, .8], [2500, .5]], 6); b.reverse();
  for (let i = 0; i < n; i++) d[i] += b[i] * 1.1; norm(d, .8); ends(d, s, .15, .3);
});
// Crying that keeps cracking, with a gasp between sobs. Loops cleanly.
render('sob', 4.4, (d, s) => {
  let ph = 0; for (let i = 0; i < d.length; i++) { const t = i / s, k = (t % 1.1) / 1.1, n = Math.floor(t / 1.1), cry = k < .62 ? Math.sin(k / .62 * 3.14) : 0, gasp = k > .7 && k < .95 ? Math.sin((k - .7) / .25 * 3.14) : 0;
    const broken = Math.sin(t * 61 + n) > .55 ? .5 : 1, f = (400 - 120 * k + n * 22 + 16 * Math.sin(t * 36)) * broken; ph += f / s; d[i] = cry * ((1 - 2 * (ph % 1)) * .8 + (R() - .5) * .5) * (.65 + .35 * Math.sin(t * 52)) + gasp * (R() - .5) * 1.1; }
  throat(d, s, [[520, 1], [1180, .9], [2700, .6], [3600, .3]], 5); norm(d, .7); ends(d, s);
});
// A scream made of three throats that do not agree
render('screech', 2.1, (d, s) => {
  const p = [0, 0, 0], m = [1, 1.06, .497]; let j = 0; for (let i = 0; i < d.length; i++) { const t = i / s; if (i % 60 === 0) j = R() - .5;
    const f = (t < .16 ? 380 + 5200 * t : 1210 - 330 * t) * (1 + .05 * Math.sin(t * 47) + j * .13); let v = 0; for (let k = 0; k < 3; k++) { p[k] += f * m[k] / s; v += 1 - 2 * (p[k] % 1); }
    d[i] = (v * (.55 + .45 * Math.sin(6.283 * 73 * t)) + (R() - .5) * 2.2) * Math.min(1, t * 30) * Math.exp(-t * .9); }
  throat(d, s, [[950, 1], [1700, .9], [2900, 1], [4200, .5]], 3); norm(d, 1); for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * 2.6); norm(d, .9); ends(d, s, .003, .25);
});
// The grab: a tiny silence, then a shriek and a hit you feel in your chest
render('sting2', 2.4, (d, s) => {
  let a = 0, b = 0; for (let i = 0; i < d.length; i++) { const t = i / s - .05; if (t < 0) continue; const f = 1750 * Math.exp(-t * .75) + 190 * Math.sin(t * 83) + 260 * (R() - .5); a += f / s; b += f * 1.059 / s;
    const cry = (1 - 2 * (a % 1)) + (1 - 2 * (b % 1)) + (R() - .5) * 1.4; d[i] = Math.tanh(cry * 1.8) * Math.exp(-t * 1.9) + 1.7 * Math.sin(6.283 * (31 * t + 2.6 * (1 - Math.exp(-t * 14)))) * Math.exp(-t * 2.2); }
  norm(d, .95); ends(d, s, .001, .2);
});
// Fingers and knees on floorboards, wet. Loops.
render('skitter', 1.6, (d, s) => {
  for (let h = 0; h < 30; h++) { const at = Math.floor((h / 30 + (R() - .5) * .018 + .012) * d.length * .95), f = 170 + R() * 420, g = .5 + R() * .5, wet = R() < .35; for (let i = 0; i < s * .09 && at + i < d.length; i++) { const t = i / s; d[Math.max(0, at) + i] += g * (Math.sin(6.283 * f * t) * Math.exp(-t * 75) + (R() - .5) * Math.exp(-t * 240) * 1.6 + (wet ? (R() - .5) * Math.sin(t * 900) * Math.exp(-t * 48) * .7 : 0)); } }
  norm(d); ends(d, s, .002, .02);
});
// A neck turning too far
render('crack', 1.15, (d, s) => {
  for (const [q, g] of [[0, .5], [.05, .7], [.09, .5], [.17, .9], [.21, .6], [.33, .7], [.37, 1], [.58, 1.4]]) for (let i = Math.floor(q * s); i < d.length; i++) { const t = i / s - q; if (t > .2) break; d[i] += g * ((R() - .5) * Math.exp(-t * 170) * 1.6 + Math.sin(6.283 * (620 - q * 420) * t) * Math.exp(-t * 85) + .8 * Math.sin(6.283 * 105 * t) * Math.exp(-t * 32)); }
  norm(d, .95);
});
// The suitcase he drags: weight, a chain, and a groan inside it
render('drag', 1.25, (d, s) => {
  let y = 0, ph = 0, c = 0; for (let i = 0; i < d.length; i++) { const t = i / s, e = Math.min(1, t * 7) * Math.min(1, (1.25 - t) * 5); y += .13 * ((R() * 2 - 1) - y); if (R() < 14 / s) c = 1; c *= Math.exp(-55 / s); ph += (71 - 17 * t + 4 * Math.sin(t * 23)) / s;
    const moan = Math.exp(-(ph % 1) * 5) * Math.sin(3.14 * t / 1.25); d[i] = e * (y * 1.5 * (.6 + .4 * Math.sin(6.283 * 24 * t)) + moan * .42 + c * .16 * (Math.sin(6.283 * 2730 * t) + Math.sin(6.283 * 4110 * t))) + .7 * Math.sin(6.283 * 47 * t) * Math.exp(-t * 13); }
  norm(d); ends(d, s, .002, .05);
});
// Dread: a deep note that slowly goes out of tune with itself, and something moaning far away
render('low', 5, (d, s) => {
  let a = 0, b = 0, m = 0; for (let i = 0; i < d.length; i++) { const t = i / s, f = 47 - 3 * t; a += f / s; b += f * (1.03 + .012 * t) / s; m += (128 - 13 * t + 3 * Math.sin(t * 11)) / s; const e = Math.min(1, t * 1.6) * Math.exp(-t * .5);
    d[i] = e * (Math.sin(6.283 * a) + .8 * Math.sin(6.283 * b) + .3 * Math.sin(12.566 * b)) + .26 * Math.sin(3.14 * t / 5) * (Math.sin(6.283 * m) + .6 * Math.sin(12.566 * m) + .5 * Math.sin(25.13 * m)); }
  norm(d); ends(d, s, .01, .4);
});
export function initAudio() {
  if (ctx) { ctx.resume(); return; }
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.002;
  master = ctx.createGain(); master.gain.value = A.vol; master.connect(comp); comp.connect(ctx.destination);
  sfx = ctx.createGain(); sfx.connect(master);
  const sr = SR;
  noiseB = mk(1, sr * 3, sr); { const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1; }
  brownB = mk(1, sr * 6, sr); { const d = brownB.getChannelData(0); let y = 0; for (let i = 0; i < d.length; i++) { y = (y + 0.02 * (R() * 2 - 1)) / 1.02; d[i] = y * 3.5; } for (let i = 0; i < 4000; i++) d[i] = d[i] * i / 4000 + d[d.length - 4000 + i] * (1 - i / 4000); }
  // corridor reverb
  const ch = PHONE ? 1 : 2, rs = ctx.sampleRate, ir = ctx.createBuffer(ch, Math.floor(rs * (PHONE ? 1.4 : 2.2)), rs);
  for (let c = 0; c < ch; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < d.length; i++) { const t = i / rs; y += (0.5 * Math.exp(-t * 1.2) + 0.05) * ((R() * 2 - 1) - y); d[i] = y * Math.exp(-t * 3.1); } }
  const conv = ctx.createConvolver(); conv.buffer = ir; wet = ctx.createGain(); wet.gain.value = 0.55; wet.connect(conv); conv.connect(master);

  A.ready = true; bakeAll(); loadReal(); const wake = () => { if (ctx.state !== 'running' && !held) ctx.resume(); }; for (const e of ['touchend', 'pointerup', 'keydown']) addEventListener(e, wake, { passive: true }); bed(); score = makeMusic(ctx, sfx, wet, noiseB); window.SCORE = score; setInterval(() => { musicTick(); if (ctx.state === 'running') score.tick(); }, 50);
}

// ---- recordings ----------------------------------------------------------
const REAL = {'breath':['breath0'],'cackle':['cackle0'],'click':['click0'],'cough':['cough0','cough1','cough2'],'creak':['creak0','creak1','creak2','creak3'],'crow':['crow0','crow1'],'cry':['cry0','cry1'],'drip0':['drip0'],'drip1':['drip1'],'drip2':['drip2'],'drip3':['drip3'],'drop':['drop0'],'evil':['evil0'],'gbreath':['gbreath0','gbreath1'],'giggle':['giggle0','giggle1'],'glass':['glass0','glass1','glass2'],'grav0':['grav0'],'grav1':['grav1'],'grav2':['grav2'],'grav3':['grav3'],'grav4':['grav4'],'groan':['groan0','groan1'],'howl':['howl0'],'knock':['knock0','knock1','knock2'],'leaf0':['leaf0'],'leaf1':['leaf1'],'leaf2':['leaf2'],'leaf3':['leaf3'],'leaf4':['leaf4'],'pound':['pound0'],'pour':['pour0'],'scrape':['scrape0'],'slam':['slam0','slam1'],'snore':['snore0'],'squelch0':['squelch0'],'squelch1':['squelch1'],'squelch2':['squelch2'],'squelch3':['squelch3'],'step0':['step0'],'step1':['step1'],'step2':['step2'],'step3':['step3'],'step4':['step4'],'step5':['step5'],'thunder':['thunder0','thunder1','thunder2'],'tick':['tick0','tick1'],'tile0':['tile0'],'tile1':['tile1'],'tile2':['tile2'],'tile3':['tile3'],'tile4':['tile4'],'tired':['tired0'],'toll':['toll0'],'wade0':['wade0'],'wade1':['wade1'],'wade2':['wade2'],'wade3':['wade3'],'wail':['wail0','wail1'],'yowl':['yowl0','yowl1']}, LOOPS = {rain:4.2,roof:4.2,wind:4.7444,gale:4.2,crickets:4.2,fire:4.2,flies:4.2,alarm:2.4};
// some sounds are better as a recording with the old synthesised body underneath
const MIX = { slam: .7, pound: .8, drag: .8, screech: .8, gbreath: .45, thunder: .5 }, LVL = { step: .8, tile: .75, grav: .8, leaf: .8, tick: .55, click: .5, breath: .8, gbreath: 1.1, thunder: 1.2, knock: 1.05, scrape: .55, yowl: .5, alarm: .5 }, ALSO = { drag: 'scrape', screech: 'yowl' };
const rec = {}, getting = {}; const fetchBuf = (key, url) => getting[key] ??= fetch(url).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(a => new Promise((y, n) => { const p = ctx.decodeAudioData(a, y, n); p?.catch?.(n); })).then(b => rec[key] = b).catch(() => { rec[key] = null; });
async function loadReal() { const all = [...new Set(Object.values(REAL).flat()), ...Object.keys(LOOPS).map(k => 'L_' + k)]; let i = 0; const go = async () => { while (i < all.length) { const k = all[i++]; await fetchBuf(k, 'snd/' + k + '.mp3'); if (k === 'L_rain' || k === 'L_wind' || k === 'L_roof') bedReal(); } }; for (let n = 0; n < 4; n++) go(); }
const realOf = name => { const v = REAL[ALSO[name] || name]; if (!v) return null; const b = rec[v[Math.floor(R() * v.length)]] || rec[v[0]]; return b || null; };
export const loops = () => Object.keys(LOOPS);
// ---- playback -----------------------------------------------------------
export function play(name, o = {}) {
  if (name === 'breath' && o.rate < .8 && !o.muffle) name = 'gbreath'; if (name === 'breath' && (o.gain ?? 1) >= .9 && REAL.tired && R() < .5) name = 'tired';
  if (ctx && !o.synth) { const lk = LOOPS[name] && o.loop && rec['L_' + name], r = lk || (name !== 'alarm' || !o.loop ? realOf(name) : null); if (r) { const base = name.replace(/\d$/, ''), real = playBuf(r, { ...o, gain: (o.gain ?? 1) * (LVL[ALSO[name] || base] ?? .9), loopLen: lk ? LOOPS[name] : 0 }); if (!MIX[name] || lk) return real; const syn = play(name, { ...o, synth: 1, gain: (o.gain ?? 1) * MIX[name] }); return { stop(t) { real.stop(t); syn.stop(t); }, move(p) { real.move(p); syn.move(p); }, gain(v) { real.gain(v); syn.gain(v); } }; } if (name === 'tired') name = 'breath'; }
  if (!ctx || !(buf[name] || bake(name))) return { stop() { }, move() { }, gain() { } };
  return playBuf(buf[name], o);
}
function playBuf(b, o) {
  const s = ctx.createBufferSource(); s.buffer = b; if (o.loopLen) { s.loopStart = .1; s.loopEnd = .1 + o.loopLen; } s.playbackRate.value = (o.rate || 1) * (o.vary ? 1 + (R() - .5) * o.vary : 1); s.loop = !!o.loop;
  const g = ctx.createGain(); g.gain.value = o.gain ?? 1; s.connect(g); let out = g;
  if (o.muffle) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.muffle; g.connect(f); out = f; }
  let pan;
  if (o.at) {
    pan = ctx.createPanner(); pan.panningModel = PHONE ? 'equalpower' : 'HRTF'; pan.distanceModel = 'inverse'; pan.refDistance = o.ref || 1.6; pan.rolloffFactor = o.roll ?? 1.1; setP(pan, o.at); out.connect(pan); out = pan;
  }
  out.connect(sfx); const w = ctx.createGain(); w.gain.value = o.wet ?? .5; out.connect(w); w.connect(wet);
  s.start(ctx.currentTime + (o.delay || 0));
  return { stop(t = .05) { try { g.gain.setTargetAtTime(0, ctx.currentTime, t); s.stop(ctx.currentTime + t * 6); } catch (e) { } }, move(p) { pan && setP(pan, p); }, gain(v) { g.gain.setTargetAtTime(v, ctx.currentTime, .08); } };
}
function setP(p, a) { const y = a.y ?? 1.2; if (p.positionX) { p.positionX.value = a.x; p.positionY.value = y; p.positionZ.value = a.z; } else p.setPosition(a.x, y, a.z); }
export function setListener(p, fx, fy, fz) {
  if (!ctx) return; const l = ctx.listener; Object.assign(listener, p);
  if (l.positionX) { l.positionX.value = p.x; l.positionY.value = p.y; l.positionZ.value = p.z; l.forwardX.value = fx; l.forwardY.value = fy; l.forwardZ.value = fz; }
  else { l.setPosition(p.x, p.y, p.z); l.setOrientation(fx, fy, fz, 0, 1, 0); }
}
// ---- recorded voices -----------------------------------------------------
// fx: dry (your own head), near (in the room), phone, tape. The file for a line is fetched just before it is needed.
let VO = {}, voiceVol = 1, talk = null; export const setVoices = m => { VO = m; }; export const setVoiceVolume = v => { voiceVol = v; }; export const hasVoice = id => !!VO[id] && voiceVol > 0 && rec['v_' + id] !== null; export const voiceDur = id => VO[id] || 0;
export const preVoice = ids => { if (ctx && voiceVol > 0) for (const i of ids) if (VO[i]) fetchBuf('v_' + i, 'voice/' + i + '.mp3'); };
export const levelNow = () => { if (!talk) return 0; const a = talk.an, d = talk.d; a.getByteTimeDomainData(d); let m = 0; for (let i = 0; i < d.length; i += 4) m = Math.max(m, Math.abs(d[i] - 128)); return Math.min(1, m / 60); };
export function speak(id, fx, o = {}) { // returns null when there is no recording, so the letters can blip instead
  const b = rec['v_' + id]; if (!ctx || !b || !voiceVol) return null; hush(); const s = ctx.createBufferSource(), g = ctx.createGain(), an = ctx.createAnalyser(); s.buffer = b; an.fftSize = 256; g.gain.value = 1.15 * voiceVol; let n = s; const add = (t, f, q, gn) => { const k = ctx.createBiquadFilter(); k.type = t; k.frequency.value = f; if (q) k.Q.value = q; if (gn) k.gain.value = gn; n.connect(k); n = k; };
  if (fx === 'phone') { add('highpass', 420, .7); add('lowpass', 2700, .8); add('peaking', 1500, 1, 7); } else if (fx === 'tape') { add('highpass', 180); add('lowpass', 4200); add('peaking', 1200, .8, 4); } else if (fx === 'dry') add('lowshelf', 200, 0, 2);
  if (fx === 'phone' || fx === 'tape') { const w = ctx.createWaveShaper(), c = new Float32Array(257); for (let i = 0; i < 257; i++) { const x = i / 128 - 1; c[i] = Math.tanh(x * 2.2) * .8; } w.curve = c; n.connect(w); n = w; }
  if (o.slow) s.playbackRate.value = .55 + o.slow * .45; n.connect(g); g.connect(an); let out = g; if (o.at) { const p = ctx.createPanner(); p.panningModel = PHONE ? 'equalpower' : 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 2.4; p.rolloffFactor = .7; setP(p, o.at); g.connect(p); out = p; } out.connect(master); const w = ctx.createGain(); w.gain.value = { dry: .07, near: .5, phone: .05, tape: .25 }[fx] ?? .1; out.connect(w); w.connect(wet); s.start(); talk = { s, g, an, d: new Uint8Array(256) }; const me = talk; s.onended = () => { if (talk === me) talk = null; }; return { dur: b.duration / s.playbackRate.value };
}
export function hush() { if (!talk) return; const k = talk; talk = null; try { k.g.gain.setTargetAtTime(0, ctx.currentTime, .025); k.s.stop(ctx.currentTime + .15); } catch (e) { } }
// One short blip per letter, pitched per speaker. No recorded speech.
const TONE = { ARJUN: [215, 'triangle'], YOUNG: [250, 'triangle'], BISHT: [128, 'square'], MEERA: [395, 'triangle'], COL: [108, 'square'], LEELA: [178, 'triangle'], NIKHIL: [240, 'square'], FARAH: [205, 'square'], OMKAR: [275, 'triangle'], KIRAN: [232, 'triangle'], DEV: [262, 'square'] };
export function blip(who, fx) { if (!ctx) return; const [f, w] = TONE[who] || [200, 'triangle'], t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); let n = g; o.type = fx === 'phone' || fx === 'tape' ? 'square' : w; o.frequency.setValueAtTime(f * (.94 + R() * .14), t); o.frequency.exponentialRampToValueAtTime(f * .86, t + .05); const v = (w === 'square' ? .055 : .15) * (fx === 'near' ? .5 : 1); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .06); o.connect(g); if (fx === 'phone' || fx === 'tape') { const h = ctx.createBiquadFilter(); h.type = 'bandpass'; h.frequency.value = 1500; h.Q.value = .8; g.connect(h); const k = ctx.createGain(); k.gain.value = 2.6; h.connect(k); n = k; } n.connect(master); const q = ctx.createGain(); q.gain.value = .18; n.connect(q); q.connect(wet); o.start(t); o.stop(t + .07); }

// ---- beds: rain, drone, chase music --------------------------------------
const B = {};
function loopNoise(b, type, f, q, gain) { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ctx.createGain(); g.gain.value = gain; s.connect(fl); fl.connect(g); g.connect(sfx); s.start(); return { g, f: fl }; }
function bed() {
  B.rain = loopNoise(noiseB, 'lowpass', 900, .3, 0); B.rain2 = loopNoise(noiseB, 'bandpass', 3800, .5, 0); B.wind = loopNoise(brownB, 'bandpass', 240, 1.2, 0);
  const dg = ctx.createGain(); dg.gain.value = 0; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 180; f.Q.value = 5; dg.connect(sfx); f.connect(dg);
  for (const q of [36.7, 37.1, 55.3, 77.9]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = q; const g = ctx.createGain(); g.gain.value = q > 60 ? .12 : .3; o.connect(g); g.connect(f); o.start(); }
  const l = ctx.createOscillator(); l.frequency.value = .07; const lg = ctx.createGain(); lg.gain.value = 90; l.connect(lg); lg.connect(f.frequency); l.start();
  B.drone = { g: dg, f };
  const cg = ctx.createGain(); cg.gain.value = 0; cg.connect(master); B.chase = cg;
  // held dissonant strings, used as danger rises
  const tg = ctx.createGain(); tg.gain.value = 0; const tf = ctx.createBiquadFilter(); tf.type = 'bandpass'; tf.frequency.value = 1300; tf.Q.value = .8; tf.connect(tg); tg.connect(sfx); const tw = ctx.createGain(); tw.gain.value = .5; tg.connect(tw); tw.connect(wet);
  for (const q of [622, 659, 932, 988, 1319, 1397]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = q; const v = ctx.createOscillator(); v.frequency.value = 5 + R() * 3; const vg = ctx.createGain(); vg.gain.value = 7; v.connect(vg); vg.connect(o.frequency); v.start(); const g = ctx.createGain(); g.gain.value = .12; o.connect(g); g.connect(tf); o.start(); }
  B.tension = tg;
}
// once the recordings arrive, real rain and wind replace the filtered noise
function bedReal() { const put = (k, name, f) => { const b = rec['L_' + name]; if (!b || !B[k] || B[k].real) return; const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = .1; s.loopEnd = .1 + LOOPS[name]; B[k].f.disconnect(); const g = ctx.createGain(); g.gain.value = f; if (k === 'wind') s.connect(g); else { const fl = B[k].f; s.connect(fl); fl.connect(g); } g.connect(B[k].g); B[k].real = 1; s.start(0, R() * 2); }; put('rain', 'rain', 1.3); put('rain2', 'roof', 1.1); put('wind', 'wind', 1.5); }
const tgt = (p, v, t = .6) => p.setTargetAtTime(v, ctx.currentTime, t);
export function setBed({ rain, hiss, wind, drone, tension, muffle }, t = .6) {
  if (!ctx) return;
  if (rain != null) tgt(B.rain.g.gain, rain, t); if (hiss != null) tgt(B.rain2.g.gain, hiss, t); if (wind != null) tgt(B.wind.g.gain, wind, t);
  if (drone != null) tgt(B.drone.g.gain, drone, t); if (tension != null) tgt(B.tension.gain, tension, t); if (muffle != null) tgt(B.rain.f.frequency, muffle, t);
}
let chaseOn = 0, nextT = 0, stepN = 0;
export function chaseMusic(level) { if (!ctx) return; if (level && !chaseOn) { nextT = ctx.currentTime + .02; stepN = 0; } chaseOn = level; tgt(B.chase.gain, level ? .5 * level : 0, level ? .05 : .7); }
function tone(type, f, t, d, g, cut) { const o = ctx.createOscillator(), a = ctx.createGain(), l = ctx.createBiquadFilter(); o.type = type; o.frequency.value = f; l.type = 'lowpass'; l.frequency.setValueAtTime(cut, t); l.frequency.exponentialRampToValueAtTime(Math.max(90, cut * .2), t + d); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(l); l.connect(a); a.connect(B.chase); o.start(t); o.stop(t + d + .02); }
function musicTick() {
  if (!chaseOn || ctx.state !== 'running') return; const sp = 60 / 148 / 4; if (nextT < ctx.currentTime - .3) nextT = ctx.currentTime;
  while (nextT < ctx.currentTime + .16) {
    const b = [41.2, 41.2, 43.65, 41.2, 41.2, 61.7, 58.3, 43.65], i = stepN % 16, bar = Math.floor(stepN / 16) % 4;
    tone('sawtooth', b[i % 8] * (bar === 3 ? 1.06 : 1), nextT, sp * .95, .55, 900); tone('square', b[i % 8] * 2, nextT, sp * .6, .16, 1500);
    if (i % 4 === 0) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(150, nextT); o.frequency.exponentialRampToValueAtTime(38, nextT + .11); g.gain.setValueAtTime(1.1, nextT); g.gain.exponentialRampToValueAtTime(.001, nextT + .2); o.connect(g); g.connect(B.chase); o.start(nextT); o.stop(nextT + .22); }
    if (i % 4 === 2) { const s = ctx.createBufferSource(), g = ctx.createGain(), h = ctx.createBiquadFilter(); s.buffer = noiseB; h.type = 'highpass'; h.frequency.value = 5000; g.gain.setValueAtTime(.35, nextT); g.gain.exponentialRampToValueAtTime(.001, nextT + .06); s.connect(h); h.connect(g); g.connect(B.chase); s.start(nextT, R()); s.stop(nextT + .08); }
    if (i === 0 || i === 6 || i === 11) for (const f of [1245, 1319, 1865]) tone('sawtooth', f * (bar % 2 ? 1.06 : 1), nextT, sp * 1.7, .16, 5200);
    stepN++; nextT += sp;
  }
}
let score = null, musVol = .8; export function music(name, lv) { score?.set(name, lv * musVol); } export const setMusicVolume = v => { musVol = v; menuGain(); };
export function setVolume(v) { A.vol = v; menuGain(); if (master) tgt(master.gain, v, .05); }
let held = false; export function suspend(p) { held = !!p; if (ctx) p ? ctx.suspend() : ctx.resume(); }

// ---- menu and pause music. It has its own output, because pausing freezes everything in the main one.
let mc, mg, ms, mode = '', offT = 0;
function menuGain(t = .25) { if (mg) mg.gain.setTargetAtTime(mode ? A.vol * musVol * (mode === 'pause' ? .45 : .6) : 0, mc.currentTime, t); }
export function menuMusic(name) { // 'menu', 'pause' or '' for silence
  if (!mc) {
    if (!name) return; try { mc = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const sr = mc.sampleRate, nb = mc.createBuffer(1, sr * 2, sr), nd = nb.getChannelData(0), len = Math.floor(sr * 1.8), ir = mc.createBuffer(1, len, sr), d = ir.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = R() * 2 - 1;
    let y = 0; for (let i = 0; i < len; i++) { y += .3 * ((R() * 2 - 1) - y); d[i] = y * Math.exp(-i / sr * 3.2); }
    mg = mc.createGain(); mg.gain.value = 0; mg.connect(mc.destination); const cv = mc.createConvolver(), wt = mc.createGain(); cv.buffer = ir; wt.gain.value = .5; wt.connect(cv); cv.connect(mg); ms = makeMusic(mc, mg, wt, nb);
    setInterval(() => { if (mode && mc.state === 'running') ms.tick(); }, 60);
    const wake = () => { if (mode && !document.hidden && mc.state !== 'running') mc.resume(); }; for (const e of ['pointerdown', 'touchend', 'pointerup', 'keydown']) addEventListener(e, wake, { passive: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) mc.suspend(); else wake(); });
  }
  if (name === mode) return; mode = name; clearTimeout(offT);
  if (name) { ms.set(name, 1); if (!document.hidden) mc.resume()?.catch?.(() => { }); menuGain(.5); } else { menuGain(.18); offT = setTimeout(() => { if (!mode) { ms.set('', 0); mc.suspend(); } }, 1100); }
}
export const menuState = () => ({ mode, state: mc?.state, gain: mg?.gain.value });
