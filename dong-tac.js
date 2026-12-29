// Mô phỏng động tác xoa mặt: hai bàn tay ôm theo mặt, đi theo đường của từng động tác.
import * as THREE from 'three';
const D = Math.PI / 180, giai = (s, K) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new K(a.buffer); };
const TL = .86; // cỡ bàn tay so với mặt
// Mốc khóa cho TAY PHẢI người bệnh (bên trái màn hình): [góc quanh đầu, cao, hướng ngón tay, nhấc khỏi da]. Hướng 0 là ngón chỉ lên, 90 là chỉ sang trái người bệnh.
// g: điểm trên tay đi theo đường (dọc bàn tay). ng: nghiêng lòng bàn tay khỏi da. kieu: vong = khép kín, qua = tới lui, mot = một chiều rồi nhấc tay.
const DT = [
  { tay: 'mo', g: -.5, kieu: 'vong', gio: 5, k: [[-17, 3.2, -5, 3.4], [-17, 3.2, -5, .5], [-17, 3.2, -5, .1], [-17, 3.2, -5, .1], [-17, 3.2, -5, .5]], doi: 1, duong: 0, cam: [0, .03, 1] },
  { tay: 'mo', g: 12, ng: .2, kieu: 'vong', gio: 5, k: [[-5, -1, 16, .1], [-7, 3, 16, .1], [-9, 6, 16, .1], [-19, 6.9, 14, .1], [-31, 5.4, 10, .1], [-29, 2.5, 10, .1], [-17, 1.4, 14, .1], [-9, 1.4, 16, .1]], doi: 1, cam: [0, .03, 1] },
  { tay: 'mo', g: 1, kieu: 'vong', gio: 3.6, k: [[-20, -4.2, 14, .1], [-34, -1, 8, .1], [-37, 3, 4, .1], [-32, 7, 10, .1], [-20, 8.6, 18, .1], [-17, 5, 18, .1], [-19, 1, 16, .1]], doi: 1, cam: [0, .03, 1] },
  { tay: 'mo', g: 4, kieu: 'qua', gio: 1.6, kep: 1, k: [[-13, -3.3, 90, .1], [13, -3.3, 90, .1]], cam: [0, .03, 1] },
  { tay: 'ba', g: 12, ng: .24, kieu: 'qua', gio: 3.4, k: [[0, -1.3, 0, .1], [0, 3, 0, .1], [0, 6.5, 0, .1], [0, 10.2, 0, .1]], cam: [0, .03, 1] },
  { tay: 'mo', g: 4, kieu: 'qua', gio: 2, kep: 1, k: [[-18, 8.2, 90, .1], [18, 8.2, 90, .1]], cam: [0, .03, 1] },
  { tay: 'v', g: 5.6, ng: .05, kieu: 'qua', gio: 1.8, k: [[-96, -2.6, 0, .1], [-96, 3, 0, .1]], doi: 1, cam: [-1, .05, .62] },
  { tay: 'mo', g: 3, kieu: 'mot', gio: 4.4, k: [[-6, -7.6, 70, .1], [-4, -10, 74, .1], [0, -12.6, 78, .1]], phien: 1, cam: [-.35, -.12, 1], y: -4 },
  { tay: 'mo', g: 4, le: .12, kep: 1, kieu: 'qua', gio: 2, k: [[-146, -5, -90, .2], [-174, -5, -90, .2]], cam: [-.55, .02, -1], y: -1 },
  { tay: 'mo', g: 12, ng: .16, kieu: 'mot', gio: 4, cau: [[-2.6, 10, 9], [-3.2, 14, 3], [-3.6, 12.5, -5], [-3.4, 6, -9], [-3, 0, -8.5]], doi: 1, cam: [-.9, .75, .75], y: 5 },
  { tay: 'mo', g: -.5, le: .2, kieu: 'vong', gio: .9, k: [[-98, 1, -84, .1], [-98, 1, -84, .1]], doi: 1, go: 1, duong: 0, cam: [-1, .1, -.75] },
  { luoi: 1, gio: 4, k: [[19, -3.4], [13, -1.9], [0, -1.6], [-13, -1.9], [-19, -3.4], [-13, -5], [0, -5.4], [13, -5]], kieu: 'vong', cam: [0, .03, 1] }
];
export function taoDongTac(cha) {
  const { ban, tru, cau } = window.TAY, rT = Float32Array.from(giai(tru.r, Uint16Array), v => v / 2000), rC = Float32Array.from(giai(cau.r, Uint16Array), v => v / 2000);
  const mauM = (R, nx, ny, a, b) => { a = ((a / (Math.PI * 2)) % 1 + 1) % 1 * nx; b = Math.max(0, Math.min(ny - 1.001, b)); const i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, q = (x, y) => R[(x % nx) * ny + y]; return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - g) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * g; };
  const RT = (t, y) => mauM(rT, tru.nt, tru.ny, t, (y - tru.y0) / (tru.y1 - tru.y0) * (tru.ny - 1)), RC = (t, p) => mauM(rC, cau.nt, cau.np, t, (p / Math.PI + .5) * (cau.np - 1));
  const goc = Float32Array.from(giai(ban.p, Int16Array), v => v / 1000), jx = giai(ban.j, Uint8Array), wx = Float32Array.from(giai(ban.w, Uint8Array), v => v / 255), ix = giai(ban.i, Uint16Array), SD = goc.length / 3;
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z), X = ban.x.map(k => v3(...k)), C = v3(...cau.c), HUT = v3(0, 0, -1);
  // móng tay và nếp gấp vẽ theo tọa độ gốc của bàn tay
  const NG = [[1, 2, 3, 4], [6, 7, 8, 9], [11, 12, 13, 14], [16, 17, 18, 19], [21, 22, 23, 24]], moT = [], moD = [], moL = [];
  NG.forEach(g => { const a = X[g[2]], b = X[g[3]], d = b.clone().sub(a).normalize(); moT.push(b.clone().addScaledVector(d, g[0] === 1 ? .02 : .12)); moD.push(d); });
  const len = g => g[0] === 1 ? v3(-.62, -.28, .73).normalize() : v3(0, 0, 1);
  NG.forEach((g, i) => moL.push(len(g).addScaledVector(moD[i], -len(g).dot(moD[i])).normalize()));
  const vl = new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: .56, sheen: .2, sheenColor: new THREE.Color(0xffb59a), sheenRoughness: .5, envMapIntensity: .42, transparent: true });
  vl.onBeforeCompile = s => { s.uniforms.moT = { value: moT }; s.uniforms.moD = { value: moD }; s.uniforms.moL = { value: moL };
    s.vertexShader = 'attribute vec3 goc;varying vec3 vGoc;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGoc=goc;');
    s.fragmentShader = 'varying vec3 vGoc;uniform vec3 moT[5];uniform vec3 moD[5];uniform vec3 moL[5];\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float mong=0.; for(int i=0;i<5;i++){ vec3 q=vGoc-moT[i]; float b=dot(q,moD[i]), l=dot(q,moL[i]); float a=dot(q,cross(moD[i],moL[i])); float to=i==0?1.2:(i==4?.84:1.); vec2 e=vec2(a/(.6*to),b/(.72*to)); float r=pow(pow(abs(e.x),2.8)+pow(abs(e.y),2.8),1./2.8); float len=smoothstep(.12,.3,l);
        float m=(1.-smoothstep(.93,1.,r))*len; mong=max(mong,m); diffuseColor.rgb*=1.-.3*len*(1.-smoothstep(0.,.13,abs(r-1.02))); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.8,.44,.36),vec3(.95,.76,.68),smoothstep(.55,.8,e.y)),m*.9); }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.3,mong);'); };
  const nhom = new THREE.Group(); cha.add(nhom); nhom.visible = false;
  const vang = new THREE.MeshBasicMaterial({ color: 0xffc24b, transparent: true, opacity: .95, toneMapped: false });
  let dt = null, ds = [], phu = [];
  const tren = (t, y, w) => { const r = RT(t, y) + w; return [Math.sin(t) * r, y, 1 + Math.cos(t) * r]; };
  const mauDa = new Float32Array(SD * 4); for (let i = 0; i < SD; i++) { const [u, v, w] = [goc[3 * i], goc[3 * i + 1], goc[3 * i + 2]], d = Math.min(1, Math.max(0, (v + 24.6) / 4.2)); let k = 0;
    NG.forEach((g, f) => { const L = goc => Math.hypot(u - goc.x, v - goc.y, w - goc.z); k = Math.max(k, .55 * Math.exp(-(L(X[g[3]]) ** 2) / 1.6)); if (f && w > .3) for (const q of [0, 1]) k = Math.max(k, .5 * Math.exp(-((v - X[g[q]].y) ** 2) / .35 - ((u - X[g[q]].x) ** 2) / 1.1)); });
    if (w < -.6) k = Math.max(k, .25); mauDa[4 * i] = .66 + .02 * k; mauDa[4 * i + 1] = .37 - .075 * k; mauDa[4 * i + 2] = .24 - .05 * k; mauDa[4 * i + 3] = d * d * (3 - 2 * d); }
  function taoTay(guong) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SD * 3), 3)); g.setAttribute('goc', new THREE.BufferAttribute(goc, 3)); g.setAttribute('color', new THREE.BufferAttribute(mauDa, 4)); const id = ix.slice(); if (guong) for (let i = 0; i < id.length; i += 3) { const q = id[i]; id[i] = id[i + 1]; id[i + 1] = q; } g.setIndex(new THREE.BufferAttribute(id, 1));
    const m = new THREE.Mesh(g, vl); m.castShadow = true; m.frustumCulled = false; m.renderOrder = 6; nhom.add(m); return { g, m, s: guong ? -1 : 1, gap: null }; }
  const noi = (ks, f, kin) => { const n = ks.length, x = kin ? f * n : f * (n - 1), i = Math.min(Math.floor(x), kin ? n - 1 : Math.max(0, n - 2)), u = x - i, a = q => ks[kin ? (q + n) % n : Math.max(0, Math.min(n - 1, q))], [p0, p1, p2, p3] = [a(i - 1), a(i), a(i + 1), a(i + 2)]; return p1.map((_, j) => .5 * (2 * p1[j] + (p2[j] - p0[j]) * u + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * u * u + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * u * u * u)); };
  // vị trí theo thời gian: trả về [mốc, nhấc thêm]
  function luc(d, t) { const f = (t / d.gio) % 1, ks = d.cau || d.k; if (d.kieu === 'vong') return [noi(ks, f, true), 0]; if (d.kieu === 'qua') return [noi(ks, .5 - .5 * Math.cos(f * Math.PI * 2), false), 0];
    if (f < .68) { const u = f / .68; return [noi(ks, u * u * (3 - 2 * u), false), 0]; } const u = (f - .68) / .32, s = u * u * (3 - 2 * u); return [noi(ks, 1 - s, false), Math.sin(u * Math.PI) * 4.2]; }
  // độ lún của điểm p (tọa độ đầu) vào mặt, bán kính r; dương là đang chạm
  const lun = (p, r, d) => { if (p.y > 7.6 || p.z < 1.5) r += .32; if (d.cau) { const x = p.x - C.x, y = p.y - C.y, z = p.z - C.z, L = Math.hypot(x, y, z) || 1e-6; return RC(Math.atan2(x, z), Math.asin(Math.max(-1, Math.min(1, y / L)))) + r - L; } return RT(Math.atan2(p.x, p.z - 1), p.y) + r - Math.hypot(p.x, p.z - 1); };
  const e1 = v3(), e2 = v3(), d0 = v3(), q3 = v3(), qq = v3(), GO = new THREE.Matrix4(), M = Array.from({ length: 27 }, () => new THREE.Matrix4()), ma = new THREE.Matrix4(), mb = new THREE.Matrix4(), mc = new THREE.Matrix4();
  const xoay = (ra, truc, goc, tam) => ra.makeTranslation(tam.x, tam.y, tam.z).multiply(mb.makeRotationAxis(truc, goc)).multiply(mc.makeTranslation(-tam.x, -tam.y, -tam.z));
  const TO = v3(), ra0 = (m, x) => TO.copy(x).applyMatrix4(m).applyMatrix4(GO);
  // gập từng đốt: g khớp, th [góc nhỏ nhất, góc lớn nhất] từng khớp, bk bán kính đốt
  const KEP = { mo: [0, -.05, 0, .05, .11], ba: [0, -.17, 0, .17, .3], v: [0, .2, -.17, -.12, -.16] };
  const BK = [[1.05, .85, .62], [.82, .72, .5], [.84, .74, .5], [.8, .7, .5], [.72, .62, .46]];
  const e01 = (a, b) => { const d = b.clone().sub(a).normalize(); return new THREE.Vector3().crossVectors(d, HUT).normalize(); };
  const TR = NG.map(g => [e01(X[g[0]], X[g[1]]), e01(X[g[1]], X[g[2]]), e01(X[g[2]], X[g[3]])]);
  const TRC = NG.map((g, f) => f ? TR[f] : TR[f]);
  function giaiTay(h, d, tuc) { const gap = [], tay = d.tay; NG.forEach((g, f) => { const a = [0, 0, 0]; let m = new THREE.Matrix4(); if (f) m = xoay(new THREE.Matrix4(), v3(0, 0, 1), KEP[tay][f], X[g[0]]).clone(); else if (tay !== 'mo' || d.kep) m = xoay(new THREE.Matrix4(), v3(0, 0, 1), -(d.kep || d.tay === 'ba' ? .62 : .42), X[1]).clone();
      if (f && d.ng && !(tay === 'v' && f > 2)) { const TI = [1, .45, .25], thu = q => { let m2 = m.clone(), y = -9; for (let k = 0; k < 3; k++) { m2 = m2.multiply(xoay(new THREE.Matrix4(), TRC[f][k], q * TI[k], X[g[k]])); y = Math.max(y, lun(ra0(m2, X[g[k + 1]]), BK[f][k] * TL, d)); } return y; }; let lo = -.5, hi = tay === 'ba' && f > 2 ? Math.min(.9, gap[f - 1][0] + .1) : .9; if (thu(lo) > 0) hi = lo; else if (thu(hi) <= 0) lo = hi; else for (let n = 0; n < 10; n++) { const c = (lo + hi) / 2; if (thu(c) > 0) hi = c; else lo = c; } gap.push(TI.map(x => x * lo)); return; }
      const co = (tay === 'v' && f > 2) || (!f && d.ng) ? 1 : 0;
      for (let k = 0; k < 3; k++) { const tam = X[g[k]], cuoi = X[g[k + 1]]; let lo = f ? [-.45, -.05, -.05][k] : [-1.15, -.2, -.15][k], hi = f ? [.7, .75, .5][k] : [.1, .35, .4][k];
        if (co) { a[k] = !f ? [-.55, .1, .15][k] : [.75, 1.05, .6][k] * (f === 3 ? .85 : 1); }
        else { const thu = q => { ma.copy(m).multiply(xoay(new THREE.Matrix4(), TRC[f][k], q, tam)); return lun(ra0(ma, cuoi), BK[f][k] * TL, d); };
          if (thu(lo) > 0) a[k] = lo; else if (thu(hi) < 0) a[k] = hi * (f ? .62 : .5); else { for (let n = 0; n < 9; n++) { const c = (lo + hi) / 2; if (thu(c) > 0) hi = c; else lo = c; } a[k] = lo; } }
        m = m.clone().multiply(xoay(new THREE.Matrix4(), TRC[f][k], a[k], tam)); }
      gap.push(a); });
    if (h.gap && !tuc) gap.forEach((a, f) => a.forEach((x, k) => { a[k] = h.gap[f][k] + (x - h.gap[f][k]) * .35; })); h.gap = gap; return gap; }
  const mongTay = [[X[6], 1.02], [X[11], 1.05], [X[16], 1.02], [X[21], .95], [v3(1.4, -.6, .1), 1.75], [v3(-1.6, -.4, 0), 1.75], [v3(-3.2, -1.2, -.4), 1.6], [v3(-.2, -4.6, .9), 1.95]];
  function uon(h, d, t, tuc) { const { g, s } = h, [k, nhac] = luc(d, t), G = d.g || 0, ng = Math.atan(d.ng || 0) * .95, go = d.go ? Math.max(0, Math.sin(t / d.gio * Math.PI * 2)) : 0;
    // tâm, pháp tuyến d0 và hướng ngón e1
    if (d.cau) { const f2 = luc(d, t + .06)[0], f1 = luc(d, t - .06)[0]; d0.set(k[0] * s, k[1], k[2]).sub(C).normalize(); e1.set((f2[0] - f1[0]) * s, f2[1] - f1[1], f2[2] - f1[2]); if (nhac > 0) e1.negate(); q3.copy(C).addScaledVector(d0, RC(Math.atan2(d0.x, d0.z), Math.asin(d0.y))); }
    else { const t0 = k[0] * D * s, y0 = k[1], a = k[2] * D * s, b = .28, c = 2.4; q3.set(...tren(t0, y0, 0)); const p1 = v3(...tren(t0 + b, y0, 0)).sub(v3(...tren(t0 - b, y0, 0))), p2 = v3(...tren(t0, y0 + c, 0)).sub(v3(...tren(t0, y0 - c, 0))); d0.crossVectors(p1, p2).normalize(); p1.normalize(); e1.copy(p2).normalize().multiplyScalar(Math.cos(a)).addScaledVector(p1, Math.sin(a)); }
    e1.addScaledVector(d0, -e1.dot(d0)).normalize(); if (ng) { e1.multiplyScalar(Math.cos(ng)).addScaledVector(d0, -Math.sin(ng)); d0.addScaledVector(e1, -d0.dot(e1)).normalize(); } e2.crossVectors(e1, d0);
    const nha = d0.clone(); GO.makeBasis(qq.copy(e2).multiplyScalar(TL * s), v3().copy(e1).multiplyScalar(TL), v3().copy(d0).multiplyScalar(TL));
    const dat = w => { const o = v3(0, G, 0).applyMatrix4(ma.copy(GO).setPosition(0, 0, 0)); GO.setPosition(q3.x - o.x + nha.x * w, q3.y - o.y + nha.y * w, q3.z - o.z + nha.z * w); };
    let w = 1.4; const cham = d.ng ? [...mongTay, [X[14], .5], [X[13], .72], [X[12], .84]] : mongTay; for (let n = 0; n < 5; n++) { dat(w); let x = -9; for (const [p, r] of cham) x = Math.max(x, lun(TO.copy(p).applyMatrix4(GO), r * TL, d)); w += x + .03; } w += nhac + (d.cau ? 0 : Math.max(0, k[3] - .1)); dat(w);
    const gap = giaiTay(h, d, tuc); for (const m of M) m.identity();
    NG.forEach((q, f) => { let m = new THREE.Matrix4(); if (f) m = xoay(new THREE.Matrix4(), v3(0, 0, 1), KEP[d.tay][f], X[q[0]]).clone(); else if (d.tay !== 'mo' || d.kep) m = xoay(new THREE.Matrix4(), v3(0, 0, 1), -(d.kep || d.tay === 'ba' ? .62 : .42), X[1]).clone(); for (let j = 0; j < 3; j++) { const a = gap[f][j] - (j === 0 && f ? go * .5 : 0); m = m.clone().multiply(xoay(new THREE.Matrix4(), TRC[f][j], a, X[q[j]])); M[q[j]].copy(m); } M[q[3]].copy(m); });
    // cẳng tay xuôi xuống dưới, không đâm vào cằm
    const xuong = v3(0, -1, 0), a1 = -xuong.dot(e1), a2 = xuong.dot(e2) * s; let lech = Math.max(-.5, Math.min(.5, Math.atan2(a2, a1) * .8)); if (d.cau) lech = .75; else if (d.le !== undefined) lech = d.le; if (!Number.isFinite(lech)) lech = 0; const co = X[0]; let fo = null;
    for (let x = .06; x < 1.25; x += .08) { fo = xoay(new THREE.Matrix4(), v3(1, 0, 0), -x, co).multiply(xoay(new THREE.Matrix4(), v3(0, 0, 1), lech, co)); let y = -9; for (const v of [-10, -15, -21]) y = Math.max(y, lun(TO.set(0, v, 1).applyMatrix4(fo).applyMatrix4(GO), 2.5 * TL, d)); if (y < 0) break; } M[25].copy(fo);
    for (const m of M) m.premultiply(GO); const ar = g.attributes.position.array;
    for (let i = 0; i < SD; i++) { const u = goc[3 * i], v = goc[3 * i + 1], z = goc[3 * i + 2]; let x = 0, y = 0, q = 0; for (let j = 4 * i; j < 4 * i + 4; j++) { const c = wx[j]; if (!c) continue; const e = M[jx[j]].elements; x += c * (e[0] * u + e[4] * v + e[8] * z + e[12]); y += c * (e[1] * u + e[5] * v + e[9] * z + e[13]); q += c * (e[2] * u + e[6] * v + e[10] * z + e[14]); } ar[3 * i] = x; ar[3 * i + 1] = y; ar[3 * i + 2] = q; }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals(); }
  function veDuong(d, s) { const ks = d.cau || d.k, kin = d.kieu === 'vong', N = 60, ds = []; for (let i = 0; i <= N; i++) { const k = noi(ks, Math.min(i / N, .9999), kin); if (d.cau) { q3.set(k[0] * s, k[1], k[2]).sub(C).normalize(); const r = RC(Math.atan2(q3.x, q3.z), Math.asin(q3.y)) + .25; ds.push(C.clone().addScaledVector(q3, r)); } else ds.push(v3(...tren(k[0] * D * s, k[1], .22))); }
    const cv = new THREE.CatmullRomCurve3(ds, false), o = new THREE.Mesh(new THREE.TubeGeometry(cv, 90, .1, 8), vang); phu.push(o); nhom.add(o);
    for (const [f, dau] of kin ? [[.2, 1], [.7, 1]] : d.kieu === 'mot' ? [[.98, 1]] : [[.98, 1], [.02, -1]]) { const c = new THREE.Mesh(new THREE.ConeGeometry(.34, .85, 14), vang); c.position.copy(cv.getPointAt(f)); c.quaternion.setFromUnitVectors(v3(0, 1, 0), cv.getTangentAt(f).multiplyScalar(dau)); phu.push(c); nhom.add(c); } }
  return { ds: DT,
    dat(i) { for (const h of ds) { nhom.remove(h.m); h.g.dispose(); } for (const o of phu) { nhom.remove(o); o.geometry.dispose(); } ds = []; phu = []; dt = i >= 0 ? DT[i] : null; nhom.visible = !!dt; if (!dt) return null;
      if (dt.duong !== 0) for (const s of dt.doi ? [1, -1] : [1]) veDuong(dt, s);
      if (dt.luoi) { const b = new THREE.Mesh(new THREE.SphereGeometry(.62, 24, 18), new THREE.MeshStandardMaterial({ color: 0xe2566b, roughness: .35 })); phu.push(b); nhom.add(b); dt.bi = b; } else ds = (dt.doi || dt.phien ? [false, true] : [false]).map(taoTay);
      this.nhip(dt.kieu === 'mot' ? dt.gio * .3 : 0); return dt; },
    nhip(t) { if (!dt) return; if (dt.luoi) { const k = luc(dt, t)[0]; dt.bi.position.set(...tren(k[0] * D, k[1], .15)); return; } ds.forEach((h, i) => { if (dt.phien) { const n = Math.floor(t / dt.gio) % 2; h.m.visible = n === i; if (!h.m.visible) { h.gap = null; return; } } uon(h, dt, t, !h.gap); }); } };
}
