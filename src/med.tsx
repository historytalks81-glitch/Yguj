import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { charTexture, setFrame, setLook, CharSpec, CW, CH, PX, OY, FEET, signTex, canvasTex } from './draw';
import { setRimLights, lightSide } from './rimcard';
import { LitCard, LightPost, setCardLights, CardLight } from './lightkit';
type V3 = [number, number, number];
export const CUTS = [0, 1.4, 2.8, 4.75, 6.35, 8.17];
let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const R = (a: number, b: number) => a + rnd() * (b - a); const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
const ease = (u: number) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
const L3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];

// ---------- materials: speckled paint so no surface is flat ----------
const speck = (base: string, n = 2600, k = 0.09, rep?: [number, number]) => canvasTex(256, 256, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < n; i++) { g.fillStyle = rnd() < 0.5 ? `rgba(0,0,0,${rnd() * k})` : `rgba(255,255,255,${rnd() * k})`; g.beginPath(); g.arc(rnd() * 256, rnd() * 256, R(0.6, 3.5), 0, 7); g.fill(); }
}, rep);
const MC = new Map<string, THREE.MeshStandardMaterial>();
const M = (c: string, rough = 0.8, em = 0, metal = 0) => { const k = [c, rough, em, metal].join(); let m = MC.get(k); if (!m) { m = new THREE.MeshStandardMaterial({ map: em ? null : speck(c), color: em ? c : '#ffffff', roughness: rough, metalness: metal, emissive: em ? new THREE.Color(c) : new THREE.Color(0), emissiveIntensity: em }); MC.set(k, m); } return m; };
const add = (p: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; o.receiveShadow = true; p.add(o); return o; };
const box = (p: THREE.Object3D, w: number, h: number, d: number, c: string | THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) =>
  add(p, new RoundedBoxGeometry(w, h, d, 2, Math.min(0.04, Math.min(w, h, d) * 0.3)), typeof c === 'string' ? M(c) : c, x, y, z, rx, ry, rz);
const cyl = (p: THREE.Object3D, r1: number, r2: number, h: number, c: string | THREE.Material, x: number, y: number, z: number, rx = 0, rz = 0) =>
  add(p, new THREE.CylinderGeometry(r1, r2, h, 14), typeof c === 'string' ? M(c) : c, x, y, z, rx, 0, rz);
const ball = (p: THREE.Object3D, r: number, c: string | THREE.Material, x: number, y: number, z: number) => add(p, new THREE.SphereGeometry(r, 16, 12), typeof c === 'string' ? M(c) : c, x, y, z);
const sign = (p: THREE.Object3D, txt: string[], w: number, h: number, bg: string, ink: string, x: number, y: number, z: number, em = 0.15) => {
  const t = signTex(txt, { w: Math.round(w * 280), h: Math.round(h * 280), bg, ink, border: '#3a2015' });
  return add(p, new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, emissive: new THREE.Color('#fff'), emissiveMap: t, emissiveIntensity: em }), x, y, z);
};

// ---------- shops: front faces +z ----------
const window_ = (g: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, lit: boolean, shut?: string) => {
  box(g, w + 0.16, h + 0.16, 0.1, '#f4e6cc', x, y, z);
  box(g, w, h, 0.06, lit ? M('#ffc468', 0.4, 1.4) : M('#35557a', 0.08, 0, 0.6), x, y, z + 0.04);
  box(g, 0.05, h, 0.05, '#f4e6cc', x, y, z + 0.08); box(g, w, 0.05, 0.05, '#f4e6cc', x, y, z + 0.08);
  box(g, w + 0.3, 0.09, 0.24, '#e2cfae', x, y - h / 2 - 0.12, z + 0.08);
  if (shut) for (const s of [-1, 1]) { box(g, 0.26, h + 0.1, 0.07, shut, x + s * (w / 2 + 0.24), y, z + 0.04); for (let k = 0; k < 6; k++) box(g, 0.2, 0.04, 0.04, shut, x + s * (w / 2 + 0.24), y - h / 2 + 0.12 + (k * h) / 6, z + 0.1); }
  if (!shut && rnd() < 0.7) { box(g, w, 0.14, 0.2, '#8a5232', x, y - h / 2 - 0.02, z + 0.2); for (let k = 0; k < 9; k++) ball(g, R(0.06, 0.1), pick(['#4f9a3c', '#3f8a44', '#e8567a', '#f4b731']), x - w / 2 + (k * w) / 8, y - h / 2 + 0.09, z + 0.22); }
};
const goods = (g: THREE.Object3D, x: number, z: number, kind: number) => {
  box(g, 0.78, 0.55, 0.55, '#a5693a', x, 0.3, z); for (let k = 0; k < 3; k++) box(g, 0.82, 0.04, 0.58, '#70421f', x, 0.14 + k * 0.19, z);
  const cols = [['#e8452c', '#f49b1f', '#8cbf3f'], ['#4f9a3c', '#b8412f', '#efe0b0'], ['#56b7c9', '#d9785a', '#e8c24a']][kind]; const c = pick(cols);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { if (kind === 2) { cyl(g, 0.07, 0.08, 0.26, M(pick(cols), 0.15), x - 0.27 + i * 0.18, 0.71, z - 0.17 + j * 0.17); cyl(g, 0.04, 0.04, 0.07, '#7a4a28', x - 0.27 + i * 0.18, 0.87, z - 0.17 + j * 0.17); } else ball(g, 0.1, M(c, 0.35), x - 0.27 + i * 0.18, 0.64 + (j === 1 ? 0.08 : 0), z - 0.17 + j * 0.17); }
};
const shop = (p: THREE.Object3D, x: number, z: number, ry: number, o: { w: number; h: number; wall: string; aw: string; name: string; kind: number; med?: boolean; lit?: boolean }) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g); const { w, h } = o;
  box(g, w, h, 3, M(o.wall), 0, h / 2, -1.55);
  box(g, w + 0.3, 0.22, 3.3, '#efdfc0', 0, h + 0.08, -1.5); box(g, w + 0.1, 0.2, 3.1, '#a94b35', 0, h + 0.28, -1.5);
  for (let k = 0; k < w / 0.3 - 1; k++) box(g, 0.13, 0.13, 0.16, '#efdfc0', -w / 2 + 0.22 + k * 0.3, h - 0.1, 0.05);
  for (const s of [-1, 1]) for (let k = 0; k < h / 0.42 - 1; k++) box(g, k % 2 ? 0.2 : 0.3, 0.36, 0.12, '#e9d8b6', s * (w / 2 - 0.14), 0.25 + k * 0.42, 0.01);
  const dx = -w * 0.23, wx = w * 0.2;
  box(g, 1.04, 2.14, 0.1, '#f1e3c6', dx, 1.07, 0.0); box(g, 0.86, 2.0, 0.08, o.med ? '#1f6b45' : '#5a3420', dx, 1.0, 0.04);
  box(g, 0.62, 0.95, 0.03, M('#ffd58a', 0.3, o.lit ? 1.1 : 0.15), dx, 1.38, 0.09); box(g, 0.04, 0.95, 0.03, '#f1e3c6', dx, 1.38, 0.11); ball(g, 0.05, M('#e8b84a', 0.25, 0, 1), dx + 0.3, 0.92, 0.13);
  box(g, w * 0.44 + 0.14, 1.34, 0.08, '#f1e3c6', wx, 1.42, 0.0); box(g, w * 0.44, 1.2, 0.06, M('#ffcf85', 0.4, o.lit ? 0.75 : 0.12), wx, 1.42, 0.03);
  for (let r = 0; r < 3; r++) { box(g, w * 0.44, 0.04, 0.16, '#7a4a28', wx, 0.9 + r * 0.38, 0.1); for (let i = 0; i < 9; i++) cyl(g, 0.045, 0.05, R(0.14, 0.26), M(pick(['#e23d3d', '#2fa66a', '#3b82d8', '#f4b731', '#fff3df']), 0.15), wx - w * 0.19 + i * w * 0.047, 1.02 + r * 0.38, 0.12); }
  const n = Math.round(w / 0.34), sw = (w * 0.98) / n;
  for (let i = 0; i < n; i++) { const c = i % 2 ? '#fff1d8' : o.aw, ax = -w * 0.49 + sw * (i + 0.5); box(g, sw, 0.06, 1.05, c, ax, 2.52, 0.5, 0.38); add(g, new THREE.CylinderGeometry(sw / 2, sw / 2, 0.05, 14, 1, false, -Math.PI / 2, Math.PI), M(c), ax, 2.31, 1.0, Math.PI / 2); }
  if (o.med) { sign(g, ['MEDICINE'], w * 0.86, 0.72, '#12894a', '#ffffff', 0.18, 3.22, 0.2, 0.55); box(g, 0.62, 0.62, 0.12, '#ffffff', -w / 2 + 0.3, 3.95, 0.12); box(g, 0.14, 0.44, 0.08, M('#18b35c', 0.3, 0.9), -w / 2 + 0.3, 3.95, 0.2); box(g, 0.44, 0.14, 0.08, M('#18b35c', 0.3, 0.9), -w / 2 + 0.3, 3.95, 0.2); }
  else sign(g, [o.name], w * 0.82, 0.58, '#f7ebcd', '#3a2418', 0, 3.13, 0.12);
  for (let y = 4.25; y < h - 0.6; y += 1.5) for (const i of [-1, 1]) window_(g, i * w * 0.22, y, 0.02, 0.66, 0.86, rnd() < 0.25, rnd() < 0.7 ? pick(['#2f7d78', '#b4483a', '#3d6a9c']) : undefined);
  goods(g, wx - 0.42, 0.55, o.kind); goods(g, wx + 0.42, 0.55, o.kind);
  cyl(g, 0.22, 0.16, 0.42, '#b85c3a', dx - 0.72, 0.21, 0.4); for (let k = 0; k < 14; k++) ball(g, R(0.09, 0.17), pick(['#3f8f3a', '#5aa844']), dx - 0.72 + R(-0.16, 0.16), R(0.5, 0.95), 0.4 + R(-0.12, 0.12));
};
const lamp = (p: THREE.Object3D, x: number, z: number, on: boolean) => { cyl(p, 0.05, 0.08, 3.4, M('#22303a', 0.4, 0, 0.7), x, 1.7, z); cyl(p, 0.13, 0.18, 0.3, '#22303a', x, 0.15, z); cyl(p, 0.2, 0.13, 0.34, M('#ffd27a', 0.3, on ? 3 : 0.2), x, 3.55, z); cyl(p, 0.03, 0.3, 0.2, '#22303a', x, 3.82, z); };
const rope = (p: THREE.Object3D, a: V3, b: V3, flags: boolean) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), pts = Array.from({ length: 19 }, (_, i) => { const u = i / 18; const v = A.clone().lerp(B, u); v.y -= 2.2 * u * (1 - u); return v; });
  add(p, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.012, 5), M('#1c1512'), 0, 0, 0);
  pts.slice(1, -1).forEach((v, i) => { if (flags) { const s = new THREE.Shape(); s.moveTo(-0.13, 0); s.lineTo(0.13, 0); s.lineTo(0, -0.3); add(p, new THREE.ShapeGeometry(s), new THREE.MeshStandardMaterial({ color: ['#e8452c', '#f4b731', '#2fa66a', '#3b82d8'][i % 4], side: THREE.DoubleSide }), v.x, v.y, v.z); } else if (i % 2) ball(p, 0.07, M('#ffc24a', 0.3, 3.5), v.x, v.y - 0.09, v.z); });
};
const tree = (p: THREE.Object3D, x: number, z: number, cols: string[]) => { cyl(p, 0.1, 0.18, 2, '#6b4128', x, 1, z); for (let i = 0; i < 26; i++) add(p, new THREE.IcosahedronGeometry(R(0.3, 0.6), 1), M(pick(cols)), x + R(-0.8, 0.8), 2.5 + R(-0.4, 1), z + R(-0.8, 0.8), rnd() * 3, rnd() * 3); };
const paving = (p: THREE.Object3D, cols: string[], base: string) => {
  box(p, 90, 0.3, 120, base, 0, -0.19, -30);
  const geo = new RoundedBoxGeometry(0.56, 0.1, 0.46, 2, 0.035);
  for (const c of cols) { const n = 620, im = new THREE.InstancedMesh(geo, M(c, 0.7), n); const d = new THREE.Object3D(); for (let i = 0; i < n; i++) { const col = Math.floor(R(0, 14)), row = Math.floor(R(0, 100)); d.position.set(-4.1 + col * 0.62 + (row % 2) * 0.3, -0.06 + R(0, 0.014) + cols.indexOf(c) * 0.001, 12 - row * 0.5); d.updateMatrix(); im.setMatrixAt(i, d.matrix); } im.receiveShadow = true; p.add(im); }
  for (const s of [-1, 1]) box(p, 0.3, 0.2, 60, '#d6c7ab', s * 4.5, 0.0, -16);
};
const sky = (top: string, mid: string, hor: string, cloud: string) => {
  const t = canvasTex(1024, 1024, (g) => { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, top); gr.addColorStop(0.7, mid); gr.addColorStop(1, hor); g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 46; i++) { const x = rnd() * 1024, y = R(250, 470), s = R(20, 60); for (let k = 0; k < 22; k++) { const cx = x + R(-2, 2) * s, cy = y + R(-0.25, 0.25) * s, r = R(0.3, 0.7) * s; const c = g.createRadialGradient(cx, cy, 0, cx, cy, r); c.addColorStop(0, cloud + '77'); c.addColorStop(1, cloud + '00'); g.fillStyle = c; g.fillRect(cx - r, cy - r, 2 * r, 2 * r); } } });
  return new THREE.Mesh(new THREE.SphereGeometry(300, 48, 24), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false }));
};
const MZ = -5; // the medicine shop's place along the street
const buildCrowded = () => {
  seed = 5; const g = new THREE.Group(); paving(g, ['#d2b08c', '#c19d7c', '#e0c29c', '#b39073'], '#8f735c');
  g.add(sky('#2f74cf', '#8fc0ee', '#ffd7a8', '#fff6ea'));
  const names = ['FRUITS', 'BAKERY', 'TEA STALL', 'SPICES', 'CLOTHS', 'SWEETS', 'TOYS', 'BOOKS', 'DAIRY', 'SHOES', 'POTTERY', 'FLOWERS'], walls = ['#e79c45', '#3f9f9c', '#d65f4c', '#efc75a', '#7186c4', '#c56f93', '#7cab62', '#e4b285'];
  let k = 0;
  for (const s of [-1, 1]) { let z = 7; let i = 0; while (z > -34) { const med = s === 1 && i === 3; const w = med ? 4.2 : R(3.2, 3.9); const zc = med ? MZ : z - w / 2; if (med) z = MZ + w / 2; shop(g, s * 4.9, zc, -s * Math.PI / 2, med ? { w, h: 5.4, wall: '#f3e6c8', aw: '#14884a', name: '', kind: 2, med: true, lit: true } : { w, h: R(4.8, 7), wall: walls[(k * 3) % 8], aw: pick(['#d8432f', '#2f6fbe', '#e88a1c', '#7a3f8f']), name: names[k % 12], kind: Math.floor(R(0, 3)), lit: rnd() < 0.35 }); if (!med) k++; z = zc - w / 2 - 0.12; i++; } }
  [-1, -8, -14, -20, -27].forEach((z, i) => rope(g, [-4.4, 4.7, z], [4.4, 4.7, z - 1.2], i % 2 === 0));
  [1, -12, -24].forEach((z) => lamp(g, -3.95, z, true)); lamp(g, 3.95, -17, true);
  for (let i = 0; i < 9; i++) shop(g, -16 + i * 4, -46 - (i % 3), 0, { w: 3.8, h: R(5, 10), wall: pick(walls), aw: '#d8432f', name: names[i], kind: 0 });
  tree(g, -3.6, -31, ['#4c9a3f', '#62ad45']); tree(g, 3.6, -30, ['#4c9a3f', '#3d8438']);
  return g;
};
const buildEmpty = () => {
  seed = 11; const g = new THREE.Group(); paving(g, ['#d9b585', '#c9a173'], '#b8905f');
  g.add(sky('#514f96', '#c9799a', '#ffb45e', '#ffd9b8'));
  shop(g, -5.6, -5, Math.PI / 2, { w: 3.8, h: 4.6, wall: '#d6ae72', aw: '#2f6fbe', name: 'GROCERY', kind: 1 });
  shop(g, 5.6, -10, -Math.PI / 2, { w: 3.8, h: 4.4, wall: '#b39a82', aw: '#e88a1c', name: 'PHARMACY', kind: 2 });
  shop(g, -5.6, -21, Math.PI / 2, { w: 3.6, h: 4.2, wall: '#c09670', aw: '#7a3f8f', name: 'GENERAL STORE', kind: 0 });
  for (const z of [6, -1, -15, -26, -32]) for (const s of [-1, 1]) { if (rnd() < 0.55) { for (let k = 0; k < 6; k++) box(g, 0.12, 1.1, 0.1, '#8a6440', s * 5.3, 0.55, z - k * 0.45); box(g, 0.1, 0.1, 2.6, '#8a6440', s * 5.3, 0.8, z - 1.1); } else tree(g, s * 6.4, z, ['#c98a2a', '#b5762a', '#dca53c']); }
  for (let i = 0; i < 700; i++) { const x = R(-14, 14), z = R(-34, 8); if (Math.abs(x) > 4.7) for (let k = 0; k < 3; k++) cyl(g, 0.002, 0.022, R(0.2, 0.4), '#b0923e', x + k * 0.08, 0.14, z, R(-0.3, 0.3), R(-0.4, 0.4)); else ball(g, R(0.015, 0.05), '#a08058', x, 0.0, z); }
  for (const [x, h, c] of [[-60, 16, '#9a5668'], [-28, 22, '#b0645f'], [8, 13, '#a95d66'], [42, 24, '#8f506c'], [75, 16, '#a85f62']] as [number, number, string][]) add(g, new THREE.CylinderGeometry(h * 0.55, h * 1.2, h, 9), M(c), x, h / 2 - 2, -150);
  lamp(g, -3.8, -3, false); lamp(g, 3.8, -16, false);
  for (const [x, z] of [[-3.4, 2], [3.2, -2]]) { cyl(g, 0.3, 0.27, 0.8, '#8a5a32', x, 0.4, z); cyl(g, 0.32, 0.32, 0.05, '#3a332c', x, 0.65, z); cyl(g, 0.31, 0.31, 0.05, '#3a332c', x, 0.18, z); }
  const tw = new THREE.Group(); tw.name = 'tumble'; for (let i = 0; i < 9; i++) add(tw, new THREE.TorusGeometry(R(0.26, 0.4), 0.011, 4, 18), M('#8a6a35'), R(-0.05, 0.05), R(-0.05, 0.05), R(-0.05, 0.05), rnd() * 3, rnd() * 3, rnd() * 3); g.add(tw);
  return g;
};

// ---------- cast ----------
const BASE = { eyes: 'dot', mouth: 'line', brow: 0, armL: 0.3, armR: 0.3, legL: 0.05, legR: -0.05, bendL: 20, bendR: 20, coat: '#3a7bd5', trousers: '#2E3440', accent: '#f4ebdc', boots: true } as Partial<CharSpec> as CharSpec;
const C = (o: Partial<CharSpec>): CharSpec => ({ ...BASE, ...o });
const HERO = C({ hat: 'cap', hatCol: '#14884a', coat: '#f3f1ea', trousers: '#2b4a63', accent: '#1d9a58', outfit: 'apron', headShape: 'bean', hairStyle: 'swept', hairCol: '#3b2216', headTilt: 0.04, bodyShape: 'barrel' });
const EXTRAS: CharSpec[] = [
  C({ coat: '#d8432f', hat: 'cap', hatCol: '#2f5d8c', headShape: 'round', outfit: 'worker' }), C({ coat: '#2fa6a0', headShape: 'egg', hairStyle: 'bun', hairCol: '#8a4b22', bodyShape: 'bell', outfit: 'lady', earrings: true }),
  C({ coat: '#8b5cc0', headShape: 'squircle', glasses: true, hairStyle: 'side', hairCol: '#c9c4bd', outfit: 'gent', mustache: true, beard: '#c9c4bd', beardStyle: 'stache' }), C({ coat: '#e88a1c', hat: 'fedora', hatCol: '#6b4a35', headShape: 'bean', outfit: 'suit', tie: '#2f5d8c' }),
  C({ coat: '#4a8f4a', hat: 'beanie', hatCol: '#b4483a', headShape: 'egg', outfit: 'tunic', bodyShape: 'stout' }), C({ coat: '#c95c86', headShape: 'bean', hairStyle: 'curls', hairCol: '#1f1a1c', bodyShape: 'bell', outfit: 'apron' })];
type A = { id: string; spec: CharSpec; pos: V3; s?: number };
const castAt = (t: number, sh: number, u: number): A[] => {
  const out: A[] = [];
  const walk = (id: string, i: number, x: number, z0: number, dir: number, v: number): A => { const ph = Math.floor(t * 10 + i * 1.7) % 4; const sw = [0.3, 0.05, -0.3, -0.05][ph]; const z = ((((z0 + dir * v * t + 26) % 30) + 30) % 30) - 26;
    return { id, pos: [x, 0, z], s: 0.95 + (i % 3) * 0.05, spec: { ...EXTRAS[i % 6], eyes: i % 3 ? 'dot' : 'arc', mouth: i % 2 ? 'smile' : 'line', legL: sw, legR: -sw, armL: 0.3 + sw, armR: 0.3 - sw } }; };
  if (sh < 2) { seed = 23; for (let i = 0; i < 20; i++) { const x = R(-3.3, sh === 1 ? 0.2 : 2.6), z0 = R(-25, 1), d = rnd() < 0.5 ? 1 : -1, v = R(0.5, 1); const a = walk('w' + i, i, x, z0, d, v); if (sh === 1 && a.pos[2] > MZ - 3) continue; if (sh === 0 && a.pos[2] > 2) continue; out.push(a); }
    const flip = u > 0.55 && sh === 1;
    out.unshift({ id: 'hero', pos: [sh === 0 ? 2.6 : 2.75, 0, MZ + 0.5], s: 1.12, spec: { ...HERO, eyes: flip ? 'half' : 'arc', mouth: flip ? 'smirk' : 'grin', armR: sh === 0 ? 2.4 + 0.2 * Math.round(Math.sin(t * 9)) : ease(u * 3) * 1.5, armL: 0.5, bendR: 30 } }); }
  else if (sh === 2) { const k = u > 0.55;
    out.push({ id: 'hero', pos: [0.02, 0, -5.4], s: 1.1, spec: { ...HERO, eyes: k ? 'half' : 'dot', mouth: k ? 'smirk' : 'line', brow: k ? 0.3 : 0, look: k ? 0.5 : 0 } });
    ([[-0.86, -4.35, 2, 1], [0.9, -4.6, 3, -1], [-1.0, -7.1, 1, 1], [1.05, -7.4, 0, -1]] as number[][]).forEach(([x, z, e, d], i) => { const p = ease((t - CUTS[2] - 0.12 - i * 0.14) * 5); const laugh = u > 0.62 && i % 2 === 0;
      out.push({ id: 'g' + i, pos: [x, 0, z], s: 1, spec: { ...EXTRAS[e], eyes: laugh ? 'arc' : p > 0.5 ? 'half' : 'dot', mouth: laugh ? 'laughHold' : i % 2 ? 'o' : 'squiggle', brow: -0.5 * p * (i % 2 ? 1 : -1), look: d, armR: d > 0 ? 0.3 + p * 1.25 : 0.3, armL: d < 0 ? 0.3 + p * 1.25 : 0.3, headRot: d * 0.13 * p } }); });
    for (let i = 0; i < 7; i++) out.push(walk('bg' + i, i + 2, -3 + i * 1.0, -12 - (i % 3) * 3, i % 2 ? 1 : -1, 0.7)); }
  else { const xs = [-1.02, 0.05, 1.12];
    xs.forEach((x, i) => { const hop = sh === 3 ? Math.max(0, Math.sin((t - CUTS[3]) * 7 + i * 1.6)) * 0.2 : 0;
      out.push({ id: 'f' + i, pos: [x, hop, i === 1 ? -3.2 : -3.9], s: i === 1 ? 1.08 : 1, spec: { ...EXTRAS[[0, 3, 2][i]], eyes: sh === 3 ? 'arc' : 'dot', mouth: sh === 3 ? (u > 0.6 ? 'grin' : 'laughHold') : 'line', brow: sh === 4 ? -0.4 : 0, armL: sh === 3 ? 2.3 : 0.3, armR: sh === 3 ? 2.3 : 0.3, look: sh === 4 ? (i - 1) * -0.8 : 0 } }); }); }
  return out;
};

// ---------- camera: [from, to, lookFrom, lookTo, fov, aperture] ----------
const SHOTS: [V3, V3, V3, V3, number, number][] = [
  [[-0.6, 7.6, 9], [-1.6, 2.6, 0.6], [0.3, 0.9, -9], [2.8, 2.3, -5.4], 60, 5],
  [[-2.0, 1.2, -1.6], [-0.7, 1.45, -2.7], [3.0, 2.1, -4.7], [3.1, 2.05, -4.8], 56, 11],
  [[0.2, 1.55, 0.4], [-0.05, 1.5, -0.6], [0.0, 1.5, -5.4], [0.0, 1.45, -5.4], 46, 13],
  [[-1.7, 0.75, 1.7], [0.5, 1.15, 1.9], [0.05, 1.55, -3.5], [0.05, 1.55, -3.5], 48, 11],
  [[0.3, 1.6, 2.2], [-0.5, 8.2, 10], [0, 1.4, -5], [0, 0.6, -10], 54, 6]];
const blob = () => canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,.85)'); r.addColorStop(0.5, 'rgba(0,0,0,.45)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
const BUB: [string, V3, number, number][] = [['DOOMED!', [-0.05, 3.12, -5.3], 1.05, 0.45], ['???', [0.82, 2.55, -4.6], 0.48, 0.2], ['NO WAY', [-0.78, 2.6, -5.1], 0.72, 0.75]];

export const Scene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  setFrame(frame); setLook('locked', false);
  const sh = Math.max(0, CUTS.findIndex((c, i) => t >= c && t < (CUTS[i + 1] ?? 99)));
  const u = (t - CUTS[sh]) / (CUTS[sh + 1] - CUTS[sh]);
  const { gl, camera, scene, size } = useThree();
  const [A0, B0] = useMemo(() => [buildCrowded(), buildEmpty()], []);
  const [BT, BUBM] = useMemo(() => [blob(), BUB.map(([txt, , w]) => { const g = new THREE.Group(); sign(g, [txt], w, w * 0.46, '#ffffff', txt === 'DOOMED!' ? '#d8262f' : '#241a1a', 0, 0, 0, 0.45); (g.children[0] as THREE.Mesh).castShadow = false; return g; })], []);
  const WIN = useMemo(() => { const g = new THREE.Group(); sign(g, ['NO RIVALS!'], 1.9, 0.62, '#fff4c4', '#127a39', 0, 0, 0, 0.5); return g; }, []);
  const [p0, p1, l0, l1, fov, ap] = SHOTS[sh]; const e = ease(sh === 0 || sh === 4 ? u : u * 0.9);
  const pos = L3(p0, p1, e), look = L3(l0, l1, e);
  const cam = camera as THREE.PerspectiveCamera; cam.position.set(...pos); cam.lookAt(...look); cam.fov = fov; cam.near = 0.1; cam.far = 700; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  gl.toneMapping = THREE.ACESFilmicToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
  const day = sh < 3, sunCol = day ? '#ffd6a0' : '#ff9a55', sd: V3 = day ? [-0.52, 0.68, 0.5] : [0.72, 0.4, 0.5];
  A0.visible = day; B0.visible = !day;
  const tw = B0.getObjectByName('tumble')!; const k = t - CUTS[3]; tw.position.set(-4.4 + 2.3 * k, 0.4 + 0.3 * Math.abs(Math.sin(k * 5)), sh === 4 ? -1.2 : -6); tw.rotation.z = -k * 6;
  const actors = castAt(t, sh, u);
  const lamps: CardLight[] = sh === 1 || sh === 0 ? [{ pos: [3.6, 2.2, MZ + 1.2], col: '#ffc46a', i: 6, rim: 2.6 }] : [];
  const card: CardLight[] = [{ dir: sd, col: sunCol, i: day ? 2.6 : 2.4, rim: day ? 1.2 : 2.6 }, ...lamps];
  setCardLights(card, { amb: day ? '#ffe2cc' : '#d9a0d0', ambI: 0.62, at: actors[0]?.pos ?? look, level: 1.28 });
  setRimLights([{ dir: sd, col: sunCol, s: 0.4, shadow: false }, ...lamps.map((l) => ({ pos: l.pos, col: l.col, s: l.i * 0.3, shadow: false }))]);
  const tgt = useMemo(() => new THREE.Object3D(), []);
  const fd = sh === 0 ? new THREE.Vector3(...pos).distanceTo(new THREE.Vector3(2.6, 1.6, MZ)) : new THREE.Vector3(...pos).distanceTo(new THREE.Vector3(...(sh === 1 ? [2.75, 1.7, MZ + 0.5] : sh === 2 ? [0, 1.6, -5.4] : [0.05, 1.6, -3.3]) as V3));
  return (<>
    <color attach="background" args={[day ? '#ffd7a8' : '#ffb45e']} />
    <fog attach="fog" args={[day ? '#f3cfae' : '#e59a7a', day ? 22 : 30, day ? 90 : 230]} />
    <hemisphereLight args={day ? ['#9db8ff', '#c98a6a', 1.15] : ['#8a7ae8', '#b06a55', 1.1]} />
    <primitive object={tgt} position={[0, 0, look[2]]} />
    <directionalLight target={tgt} position={[sd[0] * 60, sd[1] * 60, look[2] + sd[2] * 60]} intensity={day ? 2.8 : 2.6} color={sunCol} castShadow shadow-mapSize-width={1536} shadow-mapSize-height={1536}
      shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} shadow-camera-near={20} shadow-camera-far={110} shadow-bias={-0.0004} shadow-normalBias={0.02} />
    {day ? <pointLight position={[3.3, 1.9, MZ]} intensity={7} color="#ffbc62" distance={8} /> : null}
    <primitive object={A0} /><primitive object={B0} />
    {actors.map((a) => { const s = a.s ?? 1; const side = lightSide(a.pos, pos, 1.4 * s); const tex = charTexture(side ? { ...a.spec, shadeSide: (side > 0 ? -1 : 1) as 1 | -1 } : a.spec);
      return (<React.Fragment key={a.id}>
        <LitCard id={a.id} tex={tex} base={a.pos} w={(CW / PX) * s} h={(CH / PX) * s} yOff={-((CH - (OY + FEET)) / PX) * s} pivot={s} cam={pos} shadow texPx={[CW, CH]} />
        <mesh position={[a.pos[0], 0.015, a.pos[2]]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}><planeGeometry args={[0.8 * s, 0.42 * s]} /><meshBasicMaterial map={BT} color="#1A0E38" transparent opacity={0.6} depthWrite={false} /></mesh>
      </React.Fragment>); })}
    {BUBM.map((g, i) => { const q = (t - CUTS[2] - [0.45, 0.2, 0.75][i]) * 6; if (sh !== 2 || q < 0) return null; const s = Math.min(1, q) * (1 + 0.18 * Math.sin(Math.min(q, 1) * Math.PI)); return <primitive key={i} object={g} position={BUB[i][1]} scale={[s, s, s]} />; })}
    {sh === 3 && k > 0.45 ? <primitive object={WIN} position={[0.05, 3.15, -3.3]} scale={Array(3).fill(Math.min(1, (k - 0.45) * 5)) as V3} /> : null}
    <LightPost fd={fd} ap={(ap * size.width) / 1080} bloom={day ? 0.14 : 0.2} expo={1.0} />
  </>);
};
