// The lodge: geometry, doors, lights and props. Units are metres. Corridor runs along -z from the lobby.
import * as THREE from './vendor/three.module.min.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
export const H = 2.7, OUT = 300; // OUT: where the road outside is parked
export const REG = {
  hall: [-1.1, 1.1, -22, 0], lobby: [-4, 4, 0, 7], r101: [-6.2, -1.2, -8, -3], cup: [-2.7, -1.2, -11, -9.4], r102: [-6.2, -1.2, -17, -12],
  r103: [1.2, 6.2, -8, -3], r104: [1.2, 6.2, -17, -12], staff: [4.1, 7.6, 1.9, 5.5], out: [OUT - 30, OUT + 30, -10, 60],
};
// what the camera bothers to draw: each room is its own layer
export const LAYER = { r101: 1, r102: 2, r103: 3, r104: 4, staff: 5, cup: 6, hall: 7, lobby: 7, out: 8 };
const inside = (x, z) => { for (const k of ['r101', 'r102', 'r103', 'r104', 'staff', 'cup', 'out']) { const r = REG[k]; if (x > r[0] + .02 && x < r[1] - .02 && z > r[2] - .02 && z < r[3] + .02) return k; } return ''; };
const layerOf = (x, z) => inside(x, z);
export function region(x, z) { for (const k in REG) { const r = REG[k]; if (x >= r[0] - .12 && x <= r[1] + .12 && z >= r[2] && z <= r[3]) { if ((k === 'hall' || k === 'lobby') && (x < r[0] - .06 || x > r[1] + .06)) continue; return k; } } return 'hall'; }

const snapV = `#include <project_vertex>
 if(gl_Position.w>.2){vec2 q=vec2(380.,214.);gl_Position.xy=floor(gl_Position.xy/gl_Position.w*q+.5)/q*gl_Position.w;}`;
export function mat(o, snap = true) { const m = new THREE.MeshLambertMaterial(o); if (snap) m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', snapV); }; m.customProgramCacheKey = () => snap ? 's' : 'n'; return m; }
export function boxG(w, h, d, s) { const g = new THREE.BoxGeometry(w, h, d); if (s) { const u = g.attributes.uv, D = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) u.setXY(f * 4 + i, u.getX(f * 4 + i) * D[f][0] / s, u.getY(f * 4 + i) * D[f][1] / s); } return g; }

export function buildWorld(T) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x010101); scene.fog = new THREE.FogExp2(0x020302, .085);
  const W = { scene, T, col: [], doors: {}, p: {}, lights: {}, mats: {} }, st = new Map();
  const M = W.mats = {
    wall: mat({ map: T.wall }, false), plaster: mat({ map: T.plaster }, false), tile: new THREE.MeshPhongMaterial({ map: T.tile, shininess: 38, specular: 0x3a3a33 }), wood: new THREE.MeshPhongMaterial({ map: T.wood, shininess: 22, specular: 0x241c14 }),
    carpet: mat({ map: T.carpet }, false), ceil: mat({ map: T.plaster, color: 0x8d8878 }, false), mud: mat({ map: T.mud }), dark: mat({ color: 0x120d0a }), furn: mat({ map: T.wood, color: 0xa88f78 }), brass: new THREE.MeshPhongMaterial({ color: 0x9a7a32, shininess: 70, specular: 0xbfa766 }),
    sheet: mat({ map: T.sheet, side: 2 }), blanket: mat({ map: T.cloth('#3a4a52', '#1d262b') }), cloth: mat({ map: T.cloth('#6a3a2a', '#2c140e') }), black: mat({ color: 0x050505 }), white: mat({ color: 0xb8b2a0 }), glow: new THREE.MeshBasicMaterial({ color: 0xffd08a }), note: mat({ map: T.note }), skin: mat({ color: 0x8b8876 }),
    page: mat({ map: T.page }), news: mat({ map: T.news }), photo: mat({ map: T.photo }), petal: mat({ color: 0x8a4a12, side: 2 }), enamel: mat({ color: 0x9da39a }), red: new THREE.MeshBasicMaterial({ color: 0xff2010 }), rust: mat({ color: 0x5a3018 }),
  };
  W.mud = on => { M.wall.map = on ? T.wallMud : T.wall; M.ceil.color.setHex(on ? 0x5d5344 : 0x8d8878); };
  let curR = ''; const S = (g, m, x, y, z, ry = 0, rx = 0, rz = 0) => { g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1))); const k = curR; if (!st.has(m)) st.set(m, {}); (st.get(m)[k] ??= []).push(g); };
  const C = (x0, x1, z0, z1) => { const c = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), on: true, tall: true }; W.col.push(c); return c; };
  // static box standing on y, optional collider
  const P = (m, w, h, d, x, y, z, ry = 0, c = 0, s = 1.2) => { curR = layerOf(x, z); S(boxG(w, h, d, s), m, x, y + h / 2, z, ry); curR = ''; if (c) { const q = Math.abs(Math.sin(ry)) > .5; C(x - (q ? d : w) / 2, x + (q ? d : w) / 2, z - (q ? w : d) / 2, z + (q ? w : d) / 2).tall = h > 1.4; } };
  // free (moving) mesh
  const D = (g, m, x, y, z, par = scene) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; par.add(o); return o; };
  W.D = D; W.C = C;
  const cyl = (r, h, n = 8, r2) => new THREE.CylinderGeometry(r2 ?? r, r, h, n);

  const wallZ = (x, z0, z1, gaps = [], h = H, m = M.wall) => { let a = z0; for (const [g0, g1] of [...gaps, [z1, z1]]) { if (g0 > a) { S(boxG(.12, h, g0 - a, h), m, x, h / 2, (a + g0) / 2); C(x - .06, x + .06, a, g0); } if (g1 > g0) S(boxG(.12, h - 2.1, g1 - g0, h), m, x, 2.1 + (h - 2.1) / 2, (g0 + g1) / 2); a = g1; } };
  const wallX = (z, x0, x1, gaps = [], h = H, m = M.wall, gh = 2.1) => { let a = x0; for (const [g0, g1] of [...gaps, [x1, x1]]) { if (g0 > a) { S(boxG(g0 - a, h, .12, h), m, (a + g0) / 2, h / 2, z); C(a, g0, z - .06, z + .06); } if (g1 > g0) S(boxG(g1 - g0, h - gh, .12, h), m, (g0 + g1) / 2, gh + (h - gh) / 2, z); a = g1; } };
  const flat = (m, x0, x1, z0, z1, y, up, s = 2) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, 1, 1), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) * (x1 - x0) / s, u.getY(i) * (z1 - z0) / s); S(g, m, (x0 + x1) / 2, y, (z0 + z1) / 2, 0, up ? -Math.PI / 2 : Math.PI / 2); };

  // --- corridor
  flat(M.wood, -1.1, 1.1, -22, 0, 0, true); flat(M.ceil, -1.1, 1.1, -22, 0, H, false);
  { const g = new THREE.PlaneGeometry(1.3, 21.6), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setY(i, u.getY(i) * 21.6 / 1.3); S(g, M.carpet, 0, .012, -11, 0, -Math.PI / 2); }
  const DZ = [[-13.7, -12.7], [-4.7, -3.7]];
  wallZ(-1.16, -22, 0, [DZ[0], [-10.7, -9.7], DZ[1]]); wallZ(1.16, -22, 0, DZ); wallX(-22.06, -1.2, 1.2, [], H, M.plaster);
  for (const z of [-1.5, -8.6, -18.2]) { P(M.dark, 2.2, .12, .16, 0, H - .12, z); }
  // --- lobby
  flat(M.tile, -4, 4, 0, 7, 0, true, 2.4); flat(M.ceil, -4, 4, 0, 7, 3, false);
  wallX(0, -4, 4, [[-1.1, 1.1]], 3, M.wall, 2.45); wallX(7.06, -4, 4, [[-.55, .55]], 3); wallZ(-4.06, 0, 7, [], 3); wallZ(4.06, 0, 7, [[3.2, 4.2]], 3);
  for (const s of [-1, 1]) P(M.furn, .14, 2.45, .2, s * 1.13, 0, .02); P(M.furn, 2.4, .16, .2, 0, 2.42, .02);
  // --- rooms
  for (const [k, l] of [['r101', 1], ['r102', 1], ['r103', 0], ['r104', 0]]) { const [x0, x1, z0, z1] = REG[k]; flat(M.wood, x0, x1, z0, z1, 0, true); flat(M.ceil, x0, x1, z0, z1, H, false); wallX(z0 - .06, x0, x1); wallX(z1 + .06, x0, x1); wallZ(l ? x0 - .06 : x1 + .06, z0, z1); }
  { const [x0, x1, z0, z1] = REG.cup; flat(M.wood, x0, x1, z0, z1, 0, true); flat(M.ceil, x0, x1, z0, z1, 2.4, false); wallX(z0 - .06, x0, x1, [], H, M.plaster); wallX(z1 + .06, x0, x1, [], H, M.plaster); wallZ(x0 - .06, z0, z1, [], H, M.plaster); for (const y of [.5, 1.1, 1.7]) { P(M.furn, .34, .04, 1.5, -2.5, y, -10.2); for (let i = 0; i < 4; i++) P(M.sheet, .28, .1 + (i % 2) * .08, .3, -2.5, y + .04, -10.75 + i * .36); } C(-2.7, -2.3, -11, -9.4); }
  { const [x0, x1, z0, z1] = REG.staff; flat(M.wood, x0, x1, z0, z1, 0, true); flat(M.ceil, x0, x1, z0, z1, 2.5, false); wallX(z0 - .06, x0, x1, [], H, M.plaster); wallX(z1 + .06, x0, x1, [], H, M.plaster); wallZ(x1 + .06, z0, z1, [], H, M.plaster); }

  // --- doors
  const door = (id, x, z, ax, w, base, dir, num, m2) => {
    const g = new THREE.Group(); g.position.set(ax === 'z' ? x : x - w / 2, 0, ax === 'z' ? z + w / 2 : z); g.rotation.y = base; const mt = m2 || mat({ map: T.door(num) }, false), sd = mat({ color: 0x2a1810 }); const me = new THREE.Mesh(new THREE.BoxGeometry(w, 2.1, .05), m2 ? m2 : [sd, sd, sd, sd, mt, mt]); me.position.set(w / 2, 1.05, 0); me.castShadow = true; me.receiveShadow = true; g.add(me);
    if (!m2) for (const s of [-1, 1]) { const k = new THREE.Mesh(new THREE.SphereGeometry(.035, 6, 5), M.brass); k.position.set(w - .1, 1, s * .06); g.add(k); }
    scene.add(g); const c = ax === 'z' ? C(x - .06, x + .06, z - w / 2, z + w / 2) : C(x - w / 2, x + w / 2, z - .06, z + .06);
    return W.doors[id] = { id, x, z, ax, g, me, base, dir, c, open: false, ang: 0, target: 0, speed: 2, locked: true, shake: 0 };
  };
  W.makeDoor = door; const q = Math.PI / 2;
  door('r101', -1.16, -4.2, 'z', 1, q, 1, '101'); door('r102', -1.16, -13.2, 'z', 1, q, 1, '102'); door('r103', 1.16, -4.2, 'z', 1, q, -1, '103'); door('r104', 1.16, -13.2, 'z', 1, q, -1, '104');
  const slat = mat({ map: T.slats, alphaTest: .5, side: 2 }, false); door('cup', -1.16, -10.2, 'z', 1, q, -1, '', slat).locked = false; // cupboard door opens outwards
  door('front', 0, 7.06, 'x', 1.1, 0, 1, ''); W.doors.front.locked = false;
  const bd = door('staff', 4.06, 3.7, 'z', 1, q, -1, '', mat({ map: T.wall }, false));
  // key board on the hidden door
  { const b = D(boxG(.62, .5, .04), M.furn, .5, 1.5, -.05, bd.g); W.p.keys = {}; ['r101', 'r102', 'r103', 'r104', 'staff'].forEach((k, i) => { const h = D(new THREE.BoxGeometry(.02, .05, .03), M.brass, .27 + i * .115, 1.62, -.085, bd.g); if (k !== 'staff') { const kg = new THREE.Group(); kg.position.set(.27 + i * .115, 1.61, -.1); bd.g.add(kg); D(new THREE.TorusGeometry(.018, .005, 4, 8), M.brass, 0, -.01, 0, kg); D(new THREE.BoxGeometry(.009, .07, .006), M.brass, 0, -.06, 0, kg); D(new THREE.BoxGeometry(.04, .055, .008), M.red.clone(), 0, -.125, 0, kg).material = mat({ color: 0x7a5a2a }); W.p.keys[k] = kg; } }); }
  W.p.frontMud = D(boxG(1.4, 2.4, .3, 1.4), M.mud, 0, 1.2, 7.32); W.p.sky = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), new THREE.MeshBasicMaterial({ map: T.sky, fog: false })); W.p.sky.position.set(0, 1.7, 11); W.p.sky.rotation.y = Math.PI; W.p.sky.visible = false; scene.add(W.p.sky);

  W.void = C(-.7, .7, 7.05, 7.6);
  // --- lobby furniture
  P(M.furn, .72, .98, 3.2, 1.95, 0, 3.8, 0, 1); P(M.furn, .84, .06, 3.36, 1.95, .98, 3.8);
  const p = W.p; p.book = D(boxG(.34, .035, .5), M.dark, 1.98, 1.06, 4.0); { const pg = D(new THREE.PlaneGeometry(.46, .3), M.page, 0, .02, 0, p.book); pg.rotation.set(-q, 0, q); p.page = pg; }
  p.bell = new THREE.Group(); p.bell.position.set(1.8, 1.04, 4.75); scene.add(p.bell); D(cyl(.07, .02, 10), M.dark, 0, .01, 0, p.bell); { const dm = D(new THREE.SphereGeometry(.06, 10, 5, 0, 6.3, 0, 1.57), M.brass, 0, .02, 0, p.bell); D(cyl(.008, .03, 5), M.brass, 0, .09, 0, p.bell); }
  const phone = (x, y, z, ry) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g); D(new THREE.CylinderGeometry(.07, .13, .1, 4, 1).rotateY(.785), M.black, 0, .05, 0, g); const d = D(cyl(.05, .015, 10), M.white, .04, .085, 0, g); d.rotation.z = -.5; const r = new THREE.Group(); r.position.y = .13; g.add(r); D(boxG(.035, .03, .22), M.black, 0, .01, 0, r); D(cyl(.03, .04, 7), M.black, 0, -.01, .1, r); D(cyl(.03, .04, 7), M.black, 0, -.01, -.1, r); g.rec = r; return g; };
  p.phone = phone(1.95, 1.04, 3.05, 0);
  p.note = D(boxG(.16, .004, .2), M.note, 1.72, 1.045, 3.5); p.note.rotation.y = .3;
  D(cyl(.06, .03, 8), M.brass, 2.1, 1.055, 5.15); D(cyl(.012, .26, 5), M.brass, 2.1, 1.18, 5.15); { const s = D(cyl(.09, .1, 8, .05), M.glow, 2.1, 1.34, 5.15); s.castShadow = false; p.lampS = s; }
  p.bag = D(boxG(.42, .26, .22), M.cloth, -2.9, .58, 3.1); p.clip = D(boxG(.14, .004, .14), M.news, -2.9, .73, 3.1); p.clip.rotation.y = .4;
  P(M.cloth, .85, .42, 2, -3.45, 0, 3.6, 0, 1); P(M.cloth, .22, .9, 2, -3.85, 0, 3.6); P(M.cloth, .85, .6, .18, -3.45, 0, 2.55); P(M.cloth, .85, .6, .18, -3.45, 0, 4.65); P(M.furn, .5, .4, 1, -2.35, 0, 4.4, 0, 1);
  P(M.dark, .3, .35, .3, -3.5, 0, .6, 0, 1); for (let i = 0; i < 9; i++) S(new THREE.PlaneGeometry(.07, .9), M.petal, -3.5 + Math.sin(i) * .1, .75, .6 + Math.cos(i) * .1, i * .7, .35);
  for (const z of [1.7, 5.7]) { P(M.furn, .08, 1.3, 1.1, -3.98, .95, z); for (let i = 0; i < 9; i++) P(M.dark, .1, .03, .94, -3.98, 1.05 + i * .13, z); }
  // wall clock
  { const g = new THREE.Group(); g.position.set(2.5, 2.05, .1); scene.add(g); D(boxG(.62, .95, .1), M.furn, 0, -.12, 0, g); const f = D(new THREE.CircleGeometry(.24, 20), mat({ map: T.dial, emissive: 0x1a160e }), 0, .04, .056, g); const hd = (w, l, z) => { const h = new THREE.Group(); h.position.set(0, .04, z); g.add(h); D(new THREE.BoxGeometry(w, l, .008), M.black, 0, l / 2 - .02, 0, h); return h; }; p.hh = hd(.022, .13, .064); p.mh = hd(.014, .2, .07); p.pend = new THREE.Group(); p.pend.position.set(0, -.2, .058); g.add(p.pend); D(new THREE.BoxGeometry(.01, .24, .005), M.brass, 0, -.12, 0, p.pend); D(new THREE.CircleGeometry(.045, 10), M.brass, 0, -.26, .004, p.pend); }
  p.setClock = m => { p.hh.rotation.z = -(m / 720) * 6.283; p.mh.rotation.z = -(m / 60) * 6.283; };
  // portraits
  const frD = mat({ color: 0x120d0a }, false), frB = mat({ color: 0x8a6c2c }, false); p.pics = []; const pic = (x, y, z, ry, k, tilt = 0, sc = 1) => { const g = new THREE.Group(), w = .56 * sc, h = (k % 2 ? .7 : .42) * sc; g.position.set(x, y, z); g.rotation.set(0, ry, tilt, 'YXZ'); scene.add(g); D(boxG(w + .08, h + .08, .03), k % 3 ? frD : frB, 0, 0, 0, g); const n = mat({ map: T.art(k, 0) }, false), f = mat({ map: T.art(k, 1) }, false), me = D(new THREE.PlaneGeometry(w, h), n, 0, 0, .03, g); p.pics.push({ g, me, n, f, k }); };
  pic(-1.08, 1.58, -1.9, q, 1); pic(1.08, 1.6, -2.4, -q, 0, .04, 1.2); pic(1.08, 1.6, -7.0, -q, 2, 0, 1.45); pic(-1.08, 1.55, -7.9, q, 3, -.05); pic(1.08, 1.6, -9.9, -q, 5, 0, .95); pic(-1.08, 1.62, -15.9, q, 4, .11, 1.1); pic(1.08, 1.6, -16.4, -q, 7); pic(-1.08, 1.5, -18.9, q, 6, -.16); pic(-2.5, 1.75, .09, 0, 6, 0, 1.6); pic(2.2, 1.7, 6.97, Math.PI, 2, .03, 1.5);
  // corridor sconces
  p.sconce = []; for (const z of [-6, -15]) { D(boxG(.06, .2, .1), M.brass, -1.07, 1.95, z); const s = D(cyl(.07, .14, 7, .04), M.glow.clone(), -1, 2.05, z); s.castShadow = false; p.sconce.push(s); }

  // --- room 101: the Colonel
  const bed = (x, z, w, l, along, b = M.blanket) => { const a = along === 'x'; P(M.furn, a ? l : w, .32, a ? w : l, x, 0, z, 0, 1); P(M.sheet, a ? l - .06 : w - .06, .16, a ? w - .06 : l - .06, x, .32, z); P(b, a ? l * .7 : w, .05, a ? w : l * .7, x + (a ? .28 : 0), .47, z + (a ? 0 : .3)); P(M.furn, a ? .08 : w, .95, a ? w : .08, x - (a ? l / 2 : 0), 0, z - (a ? 0 : l / 2)); };
  bed(-5.1, -7.35, 1.05, 2.05, 'x'); P(M.sheet, .4, .12, .7, -5.8, .48, -7.35); P(M.furn, .45, .5, .45, -5.9, 0, -6.5, 0, 1);
  p.bodyLump = new THREE.Group(); p.bodyLump.position.set(-5, .5, -7.35); scene.add(p.bodyLump); D(new THREE.SphereGeometry(.5, 8, 6).scale(1.5, .34, .42), M.blanket, .1, .05, 0, p.bodyLump);
  p.mudBody = new THREE.Group(); p.mudBody.position.copy(p.bodyLump.position); p.mudBody.visible = false; scene.add(p.mudBody); for (const [r, sx, sy, sz, x, z] of [[.5, .95, .3, .5, -.1, 0], [.16, 1, .8, 1, -.72, 0], [.4, 1.5, .24, .24, .6, .12], [.4, 1.5, .24, .24, .6, -.14], [.3, 1.2, .3, .25, -.15, .26]]) D(new THREE.SphereGeometry(r, 7, 5).scale(sx, sy, sz), M.mud, x, .03, z, p.mudBody);
  p.watch101 = D(cyl(.03, .012, 8), M.brass, -5.05, .62, -7.02); p.watch101.visible = false;
  P(M.cloth, .8, .42, .8, -4.3, 0, -4.6, 0, 1); P(M.cloth, .8, 1.15, .18, -3.95 + .0, 0, -4.6, q); for (const z of [-4.98, -4.22]) P(M.cloth, .8, .62, .12, -4.3, 0, z);
  P(M.furn, .08, 1.3, 1.1, -6.16, .95, -4.6); for (let i = 0; i < 9; i++) P(M.dark, .1, .03, .94, -6.15, 1.05 + i * .13, -4.6);
  for (const z of [-6.45, -6.62]) P(M.black, .28, .09, .1, -4.4, 0, z); P(M.furn, .6, 1.95, 1.1, -1.75, 0, -7.2, 0, 1); p.lamp101 = D(cyl(.08, .14, 7, .05), M.glow.clone(), -5.9, .62, -6.5); p.lamp101.castShadow = false;
  p.slip = D(boxG(.12, .004, .16), M.note, -1.65, .01, -4.35);
  // --- room 102: the teacher
  bed(-5.6, -12.75, 1, 2, 'x'.length ? 'x' : 'z'); P(M.furn, 1.3, .74, .65, -4.4, 0, -15.1, 0, 1); P(M.furn, .42, .45, .42, -4.4, 0, -15.85, 0, 1); P(M.furn, .42, .5, .05, -4.4, .45, -16.05);
  p.candle = new THREE.Group(); p.candle.position.set(-4.75, .74, -15.1); scene.add(p.candle); D(cyl(.09, .015, 9), M.enamel, 0, .01, 0, p.candle); D(cyl(.024, .13, 7), M.white, 0, .075, 0, p.candle); for (let i = 0; i < 4; i++) { const n = D(new THREE.BoxGeometry(.035, .004, .004), M.brass, .05 * Math.cos(i * 1.4), .02, .05 * Math.sin(i * 1.4), p.candle); n.rotation.y = i; } D(new THREE.BoxGeometry(.03, .004, .004), M.brass, .025, .07, 0, p.candle); p.flame = D(new THREE.ConeGeometry(.013, .05, 5), new THREE.MeshBasicMaterial({ color: 0xffc860 }), 0, .17, 0, p.candle); p.flame.castShadow = false;
  p.exbook = D(boxG(.2, .02, .27), M.page, -4.2, .755, -15.05); p.exbook.rotation.y = .2;
  p.chalk = [mat({ map: T.chalk, emissive: 0x15160f }, false)]; for (const [w, x, y, z, ry] of [[4.6, -6.19, 1.55, -14.5, q], [4.6, -3.7, 1.55, -16.99, 0], [4.6, -3.7, 1.55, -12.01, Math.PI], [3, -1.23, 1.55, -15.3, -q]]) { const c = D(new THREE.PlaneGeometry(w, 2.1), p.chalk[0], x, y, z); c.rotation.y = ry; c.castShadow = false; }
  // --- room 103: the honeymooners
  bed(5, -6.6, 1.7, 2.1, 'z', M.cloth); P(M.sheet, .6, .12, .35, 4.6, .48, -7.4); P(M.sheet, .6, .12, .35, 5.4, .48, -7.4); P(M.furn, 1.5, .8, .45, 3.6, 0, -3.3, 0, 1); { const mir = D(new THREE.PlaneGeometry(.8, .8), new THREE.MeshPhongMaterial({ color: 0x0c1012, shininess: 120, specular: 0x8a9aa0 }), 3.6, 1.35, -3.02); mir.rotation.y = Math.PI; }
  for (let i = 0; i < 70; i++) { const a = i * 2.4, r = Math.sqrt(i) * .3; S(new THREE.PlaneGeometry(.05, .035), M.petal, 3.6 + Math.cos(a) * r * .8, .008 + (i % 5) * .002, -5.6 + Math.sin(a) * r * .8, a, -q); }
  p.cam = new THREE.Group(); p.cam.position.set(4.7, .6, -6); p.cam.rotation.y = -.7; scene.add(p.cam); D(boxG(.12, .14, .3), M.black, 0, 0, 0, p.cam); D(cyl(.045, .1, 8), M.dark, 0, .01, .2, p.cam).rotation.x = q; D(new THREE.BoxGeometry(.015, .015, .015), M.red, .05, .075, .12, p.cam);
  p.past = new THREE.Group(); scene.add(p.past); p.past.visible = false; { const m = D(new THREE.SphereGeometry(2.6, 14, 9).scale(1.25, 1, .8), M.mud, 4.3, .5, -9.0, p.past); const a = m.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const n = 1 + .12 * Math.sin(i * 7.3) * Math.cos(i * 3.1); a.setXYZ(i, a.getX(i) * n, a.getY(i) * n, a.getZ(i) * n); } m.geometry.computeVertexNormals(); }
  P(M.furn, .6, 1.95, 1.05, 5.88, 0, -3.72, 0, 1); P(M.furn, .6, 1.95, 1.05, -1.6, 0, -16.35, 0, 1); for (const [x, z, s] of [[-2.06, -7.2, 1], [-1.91, -16.35, 1], [5.57, -3.72, 1], [5.54, -12.65, 1]]) for (const o of [-.26, .26]) { P(M.dark, .02, 1.7, .44, x, .12, z + o); P(M.brass, .03, .1, .02, x - .01, .95, z + o * .18); }
  for (let i = 0; i < 6; i++) P(M.cloth, .1, 2.5, .2, -3.9 + (i % 2) * .05, .1, 5.0 + i * .22);
  // --- room 104: the salesman
  bed(5.5, -15.6, 1.05, 2.05, 'z'); p.pillow = D(boxG(.6, .13, .38), M.sheet, 5.5, .55, -16.35); p.bundle = D(boxG(.2, .13, .17), M.enamel, 5.5, .55, -16.4); p.bundle.visible = false; P(M.enamel, .5, .18, .4, 1.6, .75, -16.6, 0, 1); P(M.enamel, .1, .75, .1, 1.6, 0, -16.6); P(M.furn, 1, .74, .55, 3.4, 0, -16.6, 0, 1); P(M.furn, .6, 1.9, 1, 5.85, 0, -12.65, 0, 1);
  p.sample = D(boxG(.8, .16, .55), M.cloth, 3.3, .08, -14.4); p.sample.rotation.y = .3; p.card = D(boxG(.09, .003, .055), M.note, 3.3, .17, -14.4);
  p.tape = new THREE.Group(); p.tape.position.set(3.2, .74, -16.6); scene.add(p.tape); D(boxG(.28, .06, .18), M.dark, 0, .03, 0, p.tape); D(new THREE.BoxGeometry(.012, .012, .012), M.red, .11, .066, .05, p.tape); D(boxG(.1, .012, .065), M.white, -.04, .066, 0, p.tape);
  p.clocks = []; const cols = [0x7a2a22, 0x2a4a5a, 0x6a6a5a, 0x4a5a34, 0x8a6a2a]; const face = mat({ map: T.dial, emissive: 0x15130d });
  W.clockMesh = i => { const g = new THREE.Group(), m = mat({ color: cols[i % 5] }); D(cyl(.075, .05, 10), m, 0, .09, 0, g).rotation.x = q; D(new THREE.CircleGeometry(.064, 12), face, 0, .09, .027, g); for (const s of [-1, 1]) { D(new THREE.SphereGeometry(.028, 6, 4), M.brass, s * .045, .18, 0, g); D(new THREE.BoxGeometry(.012, .04, .012), m, s * .045, .015, 0, g); } for (const [w, l, z] of [[.009, .035, .03], [.006, .05, .032]]) { const h = new THREE.Group(); h.position.set(0, .09, z); h.rotation.z = i * 2.1 * (w * 100); D(new THREE.BoxGeometry(w, l, .002), M.black, 0, l / 2, 0, h); g.add(h); } return g; };
  const cp = [[5.2, .53, -15.4], [5.75, .53, -15.1], [5.4, .53, -14.85], [2.2, 0, -15.4], [2.6, 0, -13.9], [3.9, 0, -14.7], [4.2, 0, -13.5], [2.9, .16, -14.3], [3.7, .16, -14.5], [1.55, .93, -16.6], [3.7, .74, -16.65], [2.98, .74, -16.7], [4.6, 0, -16.3], [1.7, 0, -14.6], [4.7, 0, -12.4], [3.2, 0, -12.5]]; cp.forEach((c, i) => { const g = W.clockMesh(i); g.position.set(...c); g.rotation.y = i * 1.9; scene.add(g); p.clocks.push(g); });
  // --- staff room
  bed(5.0, 2.45, .85, 1.75, 'x', M.cloth); P(M.furn, .8, .74, .5, 4.95, 0, 5.2, 0, 1); p.phone2 = phone(5.05, .74, 5.2, q); p.kettle = D(cyl(.08, .13, 8, .05), M.enamel, 4.7, .81, 5.3); p.pback = D(boxG(.12, .03, .17), M.red.clone(), 5, .54, 2.45); p.pback.material = mat({ color: 0x4a5a6a }); p.watchM = D(cyl(.022, .01, 8), M.brass, 5.25, .745, 5.08); p.photo = D(boxG(.15, .11, .004), M.photo, 4.72, 1.45, 1.92); p.letter = D(boxG(.14, .004, .2), M.note, 5.4, .53, 2.3);
  for (let i = 0; i < 9; i++) { const m = new THREE.SphereGeometry(.75 + (i % 3) * .3, 8, 6); S(m, M.mud, 7.3 - (i % 2) * .25, .15 + Math.floor(i / 3) * .8, 2.2 + (i % 3) * 1.45, i); } C(6.45, 7.7, 1.9, 5.5);

  // --- dressing: the lodge as people left it
  const shelfy = (x, z, ry) => { P(M.furn, .9, .04, .26, x, .78, z, ry); for (const s of [-1, 1]) P(M.furn, .05, .78, .22, x + (ry ? 0 : s * .4), 0, z + (ry ? s * .4 : 0), ry); };
  shelfy(.95, -8.4, q); C(.82, 1.1, -8.85, -7.95).tall = false; S(cyl(.05, .24, 7, .075), M.enamel, .95, .94, -8.3); { const stem = mat({ color: 0x2a2a14 }), fl = mat({ color: 0x5a2a18 }); for (let i = 0; i < 7; i++) { const a = i * .9, r = .03 + (i % 3) * .02, h = .24 + (i % 3) * .06; S(cyl(.004, h, 4), stem, .95 + Math.cos(a) * r, 1.04 + h / 2, -8.3 + Math.sin(a) * r, 0, Math.sin(a) * .25, -Math.cos(a) * .25); S(new THREE.SphereGeometry(.026, 5, 4), fl, .95 + Math.cos(a) * (r + h * .24), 1.04 + h, -8.3 + Math.sin(a) * (r + h * .24)); } }
  // a coat stand that is only a coat stand
  p.coat = new THREE.Group(); p.coat.position.set(.82, 0, -11.6); scene.add(p.coat); D(cyl(.02, 1.85, 6), M.dark, 0, .92, 0, p.coat); D(cyl(.16, .04, 8), M.dark, 0, .02, 0, p.coat); D(new THREE.CylinderGeometry(.09, .24, 1.0, 8, 1).scale(1, 1, .6), mat({ map: T.jacket, color: 0x4a3f3c }), 0, 1.2, 0, p.coat); for (const s of [-1, 1]) D(cyl(.05, .66, 6, .06), mat({ map: T.jacket, color: 0x4a3f3c }), s * .2, 1.24, 0, p.coat).rotation.z = s * .16; D(cyl(.13, .1, 9, .12), M.dark, 0, 1.86, 0, p.coat); C(.7, 1.1, -11.8, -11.4).tall = false;
  const rm = mat({ color: 0x7a1a14 }); for (let i = 0; i < 3; i++) { P(M.dark, .02, .06, .02, -1.06, 1.42, -8.75 - i * .3); S(cyl(.09, .2, 8, .12), rm, -1.0, 1.28, -8.75 - i * .3); }
  // wheelchair at the end of the hall
  p.wheel = new THREE.Group(); p.wheel.position.set(-.55, 0, -20.6); p.wheel.rotation.y = .5; scene.add(p.wheel); for (const s of [-1, 1]) { D(new THREE.TorusGeometry(.29, .018, 5, 16), M.dark, s * .26, .3, 0, p.wheel).rotation.y = q; D(boxG(.03, .5, .03), M.enamel, s * .24, .78, -.22, p.wheel); D(boxG(.03, .03, .4), M.enamel, s * .24, .68, .02, p.wheel); } D(boxG(.46, .05, .44), M.cloth, 0, .47, 0, p.wheel); D(boxG(.46, .48, .04), M.cloth, 0, .74, -.22, p.wheel); D(boxG(.4, .03, .16), M.enamel, 0, .1, .36, p.wheel);
  for (const z of [-3, -11.5, -18.8]) { S(cyl(.006, .4, 4), M.dark, .25, 2.5, z); S(new THREE.SphereGeometry(.05, 7, 5), M.enamel, .25, 2.27, z); }
  for (let i = 0; i < 5; i++) P(M.note, .14, .004, .19, -.6 + (i * .53) % 1.2, .016, -9 - i * 2.3, i * 1.3);
  // lobby: television, fan, luggage trolley, calendar, rug, coat pegs
  P(M.furn, .95, .55, .5, -3.35, 0, 6.6, 0, 1); { const g = p.tv = new THREE.Group(); g.position.set(-3.35, .55, 6.6); g.rotation.y = Math.PI - .35; scene.add(g); D(boxG(.66, .52, .44), M.dark, 0, .27, 0, g); for (const s of [-1, 1]) D(cyl(.006, .5, 4), M.brass, s * .1, .74, -.05, g).rotation.z = -s * .45; const c = document.createElement('canvas'); c.width = 64; c.height = 48; const tx = new THREE.CanvasTexture(c); tx.magFilter = THREE.NearestFilter; tx.colorSpace = THREE.SRGBColorSpace; p.tvC = c.getContext('2d'); p.tvT = tx; p.tvS = D(new THREE.PlaneGeometry(.46, .38), new THREE.MeshBasicMaterial({ map: tx }), -.06, .28, .226, g); p.tvS.castShadow = false; p.tvC.fillStyle = '#050606'; p.tvC.fillRect(0, 0, 64, 48); for (let i = 0; i < 2; i++) D(cyl(.022, .02, 7), M.brass, .24, .38 - i * .09, .225, g).rotation.x = q; }
  p.fan = new THREE.Group(); p.fan.position.set(-.8, 2.78, 3.6); scene.add(p.fan); D(cyl(.07, .12, 8), M.dark, 0, .04, 0, p.fan); D(cyl(.012, .2, 5), M.dark, 0, .15, 0, p.fan); for (let i = 0; i < 3; i++) { const b = new THREE.Group(); b.rotation.y = i * 2.094; p.fan.add(b); D(boxG(.8, .012, .14), M.furn, .48, 0, 0, b); }
  { const g = p.trolley = new THREE.Group(); g.position.set(-3.3, 0, 1.0); scene.add(g); D(boxG(.62, .05, 1.0), M.cloth, 0, .2, 0, g); for (const x of [-.28, .28]) for (const z of [-.46, .46]) { D(cyl(.016, 1.35, 6), M.brass, x, .88, z, g); D(new THREE.SphereGeometry(.05, 6, 5), M.black, x, .07, z, g); } for (const z of [-.46, .46]) D(boxG(.58, .03, .03), M.brass, 0, 1.56, z, g); D(boxG(.03, .03, .94), M.brass, 0, 1.58, 0, g); C(-3.65, -2.95, .5, 1.5).tall = false; }
  { const c = D(new THREE.PlaneGeometry(.4, .53), mat({ map: T.calendar }), 3.98, 1.75, 5.6); c.rotation.y = -q; p.cal = c; } { const g = new THREE.PlaneGeometry(2.6, 2.6), u = g.attributes.uv; S(g, M.carpet, -1.3, .013, 4.2, 0, -q); }
  P(M.cloth, .8, .4, .8, -1.2, 0, 6.35, 0, 1); P(M.cloth, .8, .55, .16, -1.2, .4, 6.68); for (let i = 0; i < 4; i++) P(M.news, .22, .02, .3, -2.35, .4 + i * .02, 4.3 + (i % 2) * .05, i * .4);
  // rooms
  P(M.furn, .5, .5, .03, -3.2, 1.35, -3.04); for (let i = 0; i < 5; i++) P(M.brass, .04, .09, .02, -3.36 + i * .08, 1.5, -3.07); { const g = p.cane = new THREE.Group(), wd = mat({ color: 0x8a5a2c }); g.position.set(-5.41, 0, -6.31); g.rotation.z = .445; scene.add(g); D(cyl(.017, .86, 7), wd, 0, .45, 0, g); D(cyl(.022, .05, 7), M.brass, 0, .025, 0, g); D(cyl(.023, .035, 7), M.brass, 0, .85, 0, g); const h = D(new THREE.TorusGeometry(.055, .017, 6, 12, Math.PI), wd, .055, .88, 0, g); h.castShadow = true; } // medals; his walking stick leans on the bedside table
  for (let i = 0; i < 9; i++) P([M.cloth, M.blanket, M.dark][i % 3], .2 + (i % 3) * .03, .045, .28, -2.2 + (i > 4 ? .5 : 0), (i % 5) * .045, -16.4, i * .5); S(new THREE.SphereGeometry(.15, 10, 8), M.blanket, -5.4, 1.0, -16.5); P(M.furn, .5, .82, .4, -5.4, 0, -16.5, 0, 1);
  const cd = mat({ map: T.cards, side: 2 }); for (let i = 0; i < 18; i++) S(new THREE.PlaneGeometry(.07, .1), cd, 3.0 + Math.sin(i * 5) * .7, .01 + i * .0006, -4.9 + Math.cos(i * 3) * .6, 0, -q, i * 1.7); for (const [x, z] of [[1.7, -7.4], [2.15, -7.5]]) { P(M.blanket, .36, .56, .26, x, 0, z, .3, 1); P(M.cloth, .3, .16, .1, x, .16, z + .17, .3); }
  pic(2.6, 1.6, -12.03, Math.PI, 6, .03, 1.1); pic(4.3, 1.6, -12.03, Math.PI, 0, -.04, 1.1);

  // --- things that move or appear
  p.sheets = []; for (let i = 0; i < 7; i++) { const g = new THREE.PlaneGeometry(1.0, 2.0, 5, 8); const s = D(g, M.sheet, (i % 2 ? .5 : -.5), 1.6, -12.2 + i * 1.5); s.visible = false; s.userData.b = g.attributes.position.array.slice(); p.sheets.push(s); }
  const suit = (a, b) => mat({ map: T.case(a, b) }); W.caseMat = [suit('#4a2f1c', '#2a180e'), suit('#33291f', '#5a4326'), suit('#3a1d1d', '#1d0f0c'), suit('#2c3230', '#4f4430')];
  { const f = () => [p.stray, p.caseM, p.handM, p.rain, p.sky, p.jeep, ...p.sheets].forEach(o => { o.userData.free = true; }); setTimeout(f, 0); }
  p.stray = D(boxG(.66, .46, .2), W.caseMat[1], .75, .23, -20.8); p.stray.rotation.y = .3; p.stray.visible = false;
  p.caseM = new THREE.Group(); p.caseM.visible = false; scene.add(p.caseM); D(boxG(.62, .44, .19), W.caseMat[0], 0, .22, 0, p.caseM); D(new THREE.PlaneGeometry(.2, .1), mat({ map: T.tag }), .05, .28, .1, p.caseM); p.caseM.position.set(-1.25, 0, 2.2);

  // --- blood: a little, mostly dry
  p.gore = new THREE.Group(); p.gore2 = new THREE.Group(); scene.add(p.gore, p.gore2); p.gore.visible = p.gore2.visible = false; const bm = {}; W.decal = (k, w, h, x, y, z, ry = 0, par = p.gore, floor) => { bm[k] ??= mat({ map: T[k], transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }, false); const o = D(new THREE.PlaneGeometry(w, h), bm[k], x, y, z, par); o.castShadow = false; floor ? o.rotation.set(-q, 0, ry) : o.rotation.y = ry; return o; };
  for (const [z, y, s] of [[-12.2, 1.25, 1], [-11.6, 1.05, 1], [-20.2, 1.4, -1], [-19.6, 1.1, -1], [-5.6, 1.2, -1]]) W.decal('hand', .22, .44, s * -1.09, y, z, s * q); W.decal('smear', .7, 5, .2, .018, -18, 0, p.gore, 1); W.decal('hand', .24, .48, -1.235, 1.2, -14.4, -q); W.decal('hand', .24, .48, -1.235, 1.05, -14.1, -q); W.decal('pool', .8, .8, -5.7, .615, -7.35, 0, p.gore, 1); W.decal('pool', 1, 1, 5, .53, -6.3, 1, p.gore, 1); W.decal('pool', .36, .3, 1.6, .935, -16.6, 0, p.gore, 1); W.decal('smear', .5, 1.6, 1.32, .8, -16.95, 0);
  for (const [side, z, y] of [[-1, -2.7, 1.1], [1, -5.4, 1.3], [-1, -6.6, .95], [1, -7.95, 1.15], [1, -11.0, .9], [-1, -14.5, 1.25], [1, -15.3, 1.0], [-1, -17.3, 1.35], [1, -19.0, 1.1]]) W.decal('hand', .22, .5, side * 1.09, y, z, -side * q, p.gore2);
  // these two are on doors, so they belong to the door and swing with it
  p.doorHands = [W.decal('hand', .22, .5, .4, 1.25, -.032, Math.PI, W.doors.r103.g), W.decal('hand', .22, .5, .62, 1.1, .032, 0, W.doors.cup.g)]; W.decal('smear', .9, 7, -.1, .02, -7, .05, p.gore2, 1); W.decal('pool', 1.1, 1.1, -1.25, .022, 2.2, 0, p.gore2, 1); for (const y of [1.2, .9]) W.decal('hand', .22, .44, 4.14, y, 2.75, q, p.gore2);
  { const h = p.handM = new THREE.Group(), sk = mat({ color: 0x4a4438 }); D(boxG(.09, .035, .1), sk, 0, 0, 0, h); for (let i = 0; i < 4; i++) { const f = D(cyl(.011, .1, 5, .008), sk, -.032 + i * .021, .015, .09, h); f.rotation.x = 1.2 + i * .08; } D(cyl(.012, .08, 5), sk, .055, .01, .03, h).rotation.z = 1.1; D(cyl(.034, .03, 7), mat({ color: 0x4a0606 }), 0, 0, -.06, h).rotation.x = q; h.visible = false; scene.add(h); }

  // --- outside: the road, the scar, the lodge front
  const X = OUT; { const g = new THREE.PlaneGeometry(80, 90, 40, 45).rotateX(-q), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i); let y = Math.abs(x) < 3 ? 0 : (x < 0 ? (-x - 3) * .75 : -(x - 3) * .6) + Math.sin(i * 3.7) * .25; a.setY(i, y); } const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 26, u.getY(i) * 30); g.computeVertexNormals(); S(g, M.mud, X, -.02, 22); }
  const tm = mat({ map: T.leaves, alphaTest: .4, side: 2 }); for (let i = 0; i < 64; i++) { const side = i % 3 ? 1 : -1, x = side > 0 ? 4 + (i * 1.7) % 22 : -(4.5 + (i * 2.3) % 20), z = -4 + (i * 5.3) % 58; if (side < 0 && z > 12 && z < 34) continue; const s = 6 + (i % 5) * 1.3, y = x < 0 ? (-x - 3) * .75 : -(x - 3) * .6; for (const r of [0, q]) S(new THREE.PlaneGeometry(s * .7, s), tm, X + x, y + s / 2 - .3, z, r + i); }
  P(M.plaster, 11, 3.1, .3, X, 0, -.2, 0, 1, 3); S(boxG(12.4, .1, 5, 1.5), mat({ map: T.tin }), X, 3.7, .3, 0, .28); P(M.furn, 1.5, .22, 1.4, X, 0, .8); for (const s of [-1, 1]) { P(M.furn, .14, 2.9, .14, X + s * 2.1, 0, 2.1, 0, 1); P(M.dark, 1.2, 1.1, .1, X + s * 3.6, 1, -.02); } { const s = D(new THREE.PlaneGeometry(2.6, .62), mat({ map: T.sign, emissive: 0x2a2412 }), X, 2.75, 2.16); } p.exDoor = D(new THREE.BoxGeometry(1.1, 2.1, .08), mat({ map: T.door('') }), X, 1.05, -.02);
  p.exLamp = D(new THREE.SphereGeometry(.1, 8, 6), M.glow, X + .9, 2.35, .15); p.exLamp.castShadow = false;
  C(X - 6, X - 2.9, -2, 70); C(X + 2.9, X + 6, -2, 70); C(X - 6, X + 6, 47, 50);
  { const g = p.jeep = new THREE.Group(), b = mat({ color: 0x3a4a3c }), gl = mat({ color: 0x0c1012 }); g.position.set(X + 1.1, 0, 9); g.rotation.y = .12; scene.add(g); D(boxG(1.6, .6, 3.4), b, 0, .75, 0, g); D(boxG(1.5, .65, 1.7), b, 0, 1.35, .5, g); D(boxG(1.52, .4, .05), gl, 0, 1.42, -.37, g); D(boxG(1.54, .36, 1.4), gl, 0, 1.42, .5, g); for (const x of [-.8, .8]) for (const z of [-1.1, 1.1]) D(new THREE.CylinderGeometry(.36, .36, .22, 10).rotateZ(q), M.black, x, .36, z, g); for (const x of [-.55, .55]) D(new THREE.SphereGeometry(.11, 7, 5), M.glow, x, .8, -1.7, g); p.siren = D(boxG(.5, .12, .16), new THREE.MeshBasicMaterial({ color: 0xff2a1a }), 0, 1.76, .1, g); g.visible = false; }
  { const n = 900, a = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const x = (Math.random() - .5) * 16, y = Math.random() * 9, z = (Math.random() - .5) * 16; a.set([x, y, z, x + .03, y + .34, z], i * 6); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); p.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x9fb0b4, transparent: true, opacity: .3 })); p.rain.frustumCulled = false; scene.add(p.rain); }

  // bake statics, one mesh per material per room
  for (const [m, by] of st) for (const k in by) { const g = mergeGeometries(by[k].map(x => x.index ? x.toNonIndexed() : x)); const o = new THREE.Mesh(g, m); o.castShadow = m !== M.ceil && m !== M.carpet; o.receiveShadow = true; o.matrixAutoUpdate = false; if (k) o.layers.set(LAYER[k]); scene.add(o); }
  W.layerize = () => { const v = new THREE.Vector3(); for (const o of [...scene.children]) { if (o.isLight || !o.matrixAutoUpdate || o.isCamera) continue; o.getWorldPosition(v); const k = inside(v.x, v.z); if (k && !o.userData.free) o.traverse(c => c.layers.set(LAYER[k])); } };

  // --- lights. Count is fixed so shaders never recompile mid-game.
  const L = W.lights; const pt = (c, d, x, y, z) => { const l = new THREE.PointLight(c, 0, d, 1.6); l.position.set(x, y, z); l.base = 0; l.cur = 0; l.fl = 1; scene.add(l); return l; };
  L.desk = pt(0xffb35c, 7, 2.1, 1.75, 5.0); L.lobby = pt(0xc7b27a, 10, -1, 2.7, 3.5); L.hallA = pt(0xd99a4a, 8, -.7, 2.1, -6); L.hallB = pt(0xd99a4a, 8, -.7, 2.1, -15); L.room = pt(0xffa040, 7, 0, 1, 0); L.fx = pt(0xffffff, 12, 0, 1.5, 0);
  L.amb = new THREE.HemisphereLight(0x5f6f68, 0x1c1510, .32); scene.add(L.amb);
  const t = L.torch = new THREE.SpotLight(0xfff0cf, 0, 22, .56, .75, .62); t.castShadow = true; t.shadow.mapSize.set(512, 512); t.shadow.camera.near = .12; t.shadow.camera.far = 20; t.shadow.bias = -.002; t.shadow.normalBias = .02; t.map = T.cookie; scene.add(t, t.target);
  return W;
}
