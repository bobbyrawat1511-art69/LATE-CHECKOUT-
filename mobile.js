// The mobile: a 1998 handset with no service. It finds a signal only when the Porter is close, and it gets messages anyway.
import * as THREE from './vendor/three.module.min.js';
import { boxG, mat } from './world.js';
import { fill, player } from './cast.js';
import { TC, tx as words } from './touch.js';
const SELF = 'YOUR NUMBER'; // these come from your own phone. Nobody else is sending them
export function makeMobile(api) {
  const { camera, scene, play, G, Po, P, W } = api, g = new THREE.Group(), body = mat({ color: 0x0c0e10 }), key = mat({ color: 0x23261f }); camera.add(g); g.visible = false;
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  add(boxG(.105, .25, .035), body, 0, 0, 0); add(boxG(.022, .07, .022), body, .036, .155, 0); for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) add(boxG(.022, .013, .006), key, -.03 + c * .03, -.03 - r * .024, .019); add(boxG(.04, .012, .006), key, 0, -.004, .019);
  const c = document.createElement('canvas'); c.width = 168; c.height = 132; const x = c.getContext('2d'), tx = new THREE.CanvasTexture(c); tx.magFilter = THREE.NearestFilter; tx.colorSpace = THREE.SRGBColorSpace; const sm = new THREE.MeshBasicMaterial({ map: tx, fog: false, color: 0x8a8a8a }); add(new THREE.PlaneGeometry(.092, .072), sm, 0, .064, .0185);
  const thumb = add(new THREE.CylinderGeometry(.017, .02, .12, 6), mat({ color: 0x241710 }), .058, -.07, .022); thumb.rotation.set(.2, 0, .5); add(boxG(.13, .1, .05), mat({ color: 0x241710 }), .02, -.13, -.03);
  const light = new THREE.PointLight(0x8fd06a, 0, 3.2, 1.6); scene.add(light);
  const M = { up: false, k: 0, inbox: [], unread: [], cur: null, calling: null, bars: 0, on: false, batt: 62, light };
  const wrap = (t, n) => { const o = []; let l = ''; for (const w of t.split(' ')) { if ((l + ' ' + w).trim().length > n) { o.push(l); l = w; } else l = (l + ' ' + w).trim(); } o.push(l); return o; };
  function draw() { x.fillStyle = M.calling && Math.sin(G.t * 9) > 0 ? '#c4dc8a' : '#9dbb62'; x.fillRect(0, 0, 168, 132); x.fillStyle = '#18220c'; for (let i = 0; i < 5; i++) { if (i < M.bars) x.fillRect(5 + i * 7, 17 - i * 3, 5, 3 + i * 3); else x.fillRect(5 + i * 7, 19, 5, 1); } x.font = '17px VT323,monospace'; x.textBaseline = 'top'; x.textAlign = 'right'; x.fillText(M.batt + '%', 163, 4); x.fillRect(0, 23, 168, 1); x.textAlign = 'left'; let L; if (M.calling) L = ['CALLING:', M.calling.from, '', TC.on ? 'MOBILE: answer' : 'C: answer']; else if (M.cur) L = ['From: ' + M.cur.from, ...wrap(M.cur.text, 19)]; else L = [M.bars ? 'SIGNAL FOUND' : 'NO SERVICE', '', M.inbox.length + ' messages']; x.font = '21px VT323,monospace'; L.slice(0, 6).forEach((t, i) => x.fillText(t, 6, 27 + i * 17)); tx.needsUpdate = true; }
  M.buzz = () => { play('buzz', { gain: .9 }); play('beep', { gain: .5, delay: .1 }); };
  M.msg = (from, text, o = {}) => { if (!M.on) return; if (from === '{n}') from = SELF; else if (from === 'UNKNOWN' && G.drawer) from = 'SURYANSH'; const m = { from: fill(from), text: fill(text), ...o }; M.inbox.push(m); M.unread.push(m); M.buzz(); if (M.up) show(); };
  const show = () => { M.cur = M.unread.shift() || null; if (M.cur) { play('tick'); const m = M.cur; m.read?.(); if (m.from === SELF && !M.told) { M.told = 1; M.onSelf?.(); } } };
  M.call = (from, o = {}) => new Promise(r => { if (!M.on) return r(false); M.calling = { from: from === '{n}' ? SELF : fill(from), t: G.t, n: o.time ?? 9, r, next: 0 }; });
  const endCall = ok => { const q = M.calling; M.calling = null; q?.r(ok); };
  M.key = () => { if (!M.on || G.nightCam || G.camUp) return; if (M.calling) { M.up = true; endCall(true); play('click'); return; } if (!M.up) { M.up = true; play('cloth', { gain: .4 }); show(); } else if (M.unread.length) show(); else { M.up = false; M.cur = null; play('cloth', { gain: .3 }); } };
  M.wantOpen = m => M.cur === m;
  M.drop = () => { M.up = false; M.cur = null; };
  let dt0 = 0, near = 0; M.tick = dt => {
    if (G.nightCam || G.camUp || G.cine || G.state !== 'play') M.up = false; M.k += ((M.up ? 1 : 0) - M.k) * (1 - Math.exp(-dt * 10)); g.visible = M.k > .02; g.position.set(.17, -.36 + M.k * .235 + Math.sin(P.bob * 7) * .004, -.42); g.rotation.set(-.12, -.22, .05); 
    const d = Po.mode === 'off' || G.state !== 'play' ? 99 : Math.hypot(P.x - Po.x, P.z - Po.z); const b = d > 20 ? 0 : Math.max(1, Math.min(5, Math.ceil((17 - d) / 3))); M.bars = Math.random() < .04 && b ? b - 1 : b; near -= dt; if (b >= 3 && near <= 0 && M.on && !M.up) { play('interf', { gain: .22 + b * .07 }); near = 2.6 - b * .35; }
    if (M.calling) { const q = M.calling; if (G.t > q.next) { q.next = G.t + 2; play('mring', { gain: .8 }); play('buzz', { gain: .8 }); } if (G.t - q.t > q.n) endCall(false); }
    light.position.copy(camera.position); light.position.y -= .2; light.intensity = M.k * .45; dt0 -= dt; if (dt0 <= 0 && g.visible) { dt0 = .12; draw(); } const s = document.getElementById('sms'); s.hidden = !(M.up && M.cur); if (!s.hidden && s.dataset.t !== M.cur.text) { s.dataset.t = M.cur.text; s.innerHTML = '<small></small><p></p>'; s.firstChild.textContent = 'From: ' + M.cur.from; s.lastChild.textContent = M.cur.text; } const el = document.getElementById('mob'); el.hidden = !M.on || M.up || G.state !== 'play' || !(M.unread.length || M.calling); if (!el.hidden) el.textContent = words(M.calling ? 'Your mobile is ringing. Press C' : `${M.unread.length} new message${M.unread.length > 1 ? 's' : ''}. Press C`);
  };
  draw(); return M;
}
