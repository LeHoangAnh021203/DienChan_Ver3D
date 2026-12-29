import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { taoDongTac } from './dong-tac.js';

const NEN = 0x0B5D57, GIAM = matchMedia('(prefers-reduced-motion:reduce)');
const giai = (s, K) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new K(a.buffer); };
const nan = (x, y) => { const N = window.NAN, d = N.d, u = Math.max(0, Math.min(N.nx - 1.001, (x - N.x0) / N.b)), v = Math.max(0, Math.min(N.ny - 1.001, (y - N.y0) / N.b)), a = Math.floor(u), b = Math.floor(v), f = u - a, g = v - b, q = (i, j, k) => d[((b + j) * N.nx + a + i) * 2 + k], l = k => (q(0, 0, k) * (1 - f) + q(1, 0, k) * f) * (1 - g) + (q(0, 1, k) * (1 - f) + q(1, 1, k) * f) * g; return [l(0), l(1)]; };
// pháp tuyến đi theo phép nắn
const nanN = (x, y, n) => { const e = .3, [a, c] = nan(x + e, y), [b, d] = nan(x - e, y), [f, h] = nan(x, y + e), [g, i] = nan(x, y - e), xx = (a - b) / (2 * e), yx = (c - d) / (2 * e), xy = (f - g) / (2 * e), yy = (h - i) / (2 * e), D = xx * yy - xy * yx || 1, p = (yy * n[0] - yx * n[1]) / D, q = (-xy * n[0] + xx * n[1]) / D, l = Math.hypot(p, q, n[2]) || 1; return [p / l, q / l, n[2] / l]; };
const PC = z => 1 - (z - 3.4) / 150, bu = v => (v[0] *= PC(v[2]), v[1] = 1 + (v[1] - 1) * PC(v[2]), v);
// tai trên khối 3D dài hơn ảnh khoảng 1 cm: thu lại cho dái tai ngang chân mũi như ảnh (cùng công thức với TAI trong nguon/luoi-tuyen.py)
const muot = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const taiY = (x, y, z) => { const w = muot(5.2, 6.2, Math.abs(x)) * muot(-3.2, -1.6, z) * (1 - muot(1.6, 3.6, z)); if (!w) return y; const f = y >= 4.9 || y <= -5.5 ? y : y > -.38 ? 4.9 + (y - 4.9) * .7803 : y > -2.5 ? .78 + (y + .38) * .9575 : -5.5 + (y + 5.5) * 1.4167; return y + w * (f - y); };
const nanDay = (A, m = 3) => { for (let i = 0; i < A.length; i += m) { let [x, y] = nan(A[i], A[i + 1]); y = taiY(x, y, A[i + 2]); A[i] = x * PC(A[i + 2]); A[i + 1] = 1 + (y - 1) * PC(A[i + 2]); } return A; };
// nắn riêng vùng mũi: miệng lỗ mũi của khối trùng lỗ mũi trong ảnh chân dung
const nanMui = A => { const N = window.NANMUI, d = N.d; for (let i = 0; i < A.length; i += 3) { if (A[i + 2] < 7) continue; const k = PC(A[i + 2]), x = A[i] / k, y = 1 + (A[i + 1] - 1) / k, u = (x - N.x0) / N.b, v = (y - N.y0) / N.b; if (u <= 0 || v <= 0 || u >= N.nx - 1 || v >= N.ny - 1) continue; const a = Math.floor(u), b = Math.floor(v), f = u - a, g = v - b, q = (i, j, c) => d[((b + j) * N.nx + a + i) * 2 + c], l = c => (q(0, 0, c) * (1 - f) + q(1, 0, c) * f) * (1 - g) + (q(0, 1, c) * (1 - f) + q(1, 1, c) * f) * g; A[i] = (x + l(0)) * k; A[i + 1] = 1 + (y + l(1) - 1) * k; } return A; };
function khoi(m, mui) {
  const g = new THREE.BufferGeometry(), p = Float32Array.from(giai(m.p, Int16Array), v => v / 1600);
  const goc = p.slice(), nn = Float32Array.from(giai(m.n, Int16Array), v => v / 32767); for (let i = 0; i < p.length; i += 3) { const k = nanN(p[i], p[i + 1], [nn[i], nn[i + 1], nn[i + 2]]); nn[i] = k[0]; nn[i + 1] = k[1]; nn[i + 2] = k[2]; } nanDay(p); if (mui) nanMui(p);
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aM', new THREE.BufferAttribute(goc, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nn, 3));
  if (m.u) g.setAttribute('uv', new THREE.BufferAttribute(giai(m.u, Uint16Array), 2, true));
  if (m.d) g.setAttribute('aD', new THREE.BufferAttribute(Float32Array.from(giai(m.d, Int16Array), v => v / 4000), 1));
  g.setIndex(new THREE.BufferAttribute(giai(m.i, Uint16Array), 1));
  return g;
}
const veCanvas = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); return c; };

export async function taoCanh(san, nhan) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .98;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  san.prepend(r.domElement);
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(8, 1, 20, 700), may = cam.clone(), XM = 150;
  // Máy quay để vẽ luôn đứng cách 150 cm, phóng to bằng góc nhìn. Nhờ vậy ảnh và khối 3D không lệch nhau khi phóng to.
  // Màn bộ huyệt trên điện thoại: hàng nút che phía trên, khung chữ đè phía dưới. Đặt hình vào giữa phần còn trống.
  const NUA = matchMedia('(max-width:899px)'), app_ = san.closest('#app'), le = () => app_?.dataset.day === '1' && NUA.matches ? [100, app_.dataset.m === 'lam' ? 80 : 22] : null;
  const datMay = () => { const v = cam.position.clone().sub(dk.target), d = v.length(); may.position.copy(dk.target).addScaledVector(v, XM / d); may.quaternion.copy(cam.quaternion); may.fov = Math.atan(Math.tan(cam.fov * Math.PI / 360) * d / XM) * 360 / Math.PI; may.aspect = cam.aspect; const l = le(); if (l) may.setViewOffset(W, Hh, 0, -(l[0] - l[1]) / 2, W, Hh); else may.clearViewOffset(); may.updateProjectionMatrix(); may.updateMatrixWorld(); };
  // phòng chụp chân dung: hộp đèn lớn bên trái, đèn phụ bên phải, đèn viền sau lưng
  { const pm = new THREE.PMREMGenerator(r), ph = new THREE.Scene(), hop = (w, h, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); ph.add(m); };
    ph.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float h=normalize(p).y*.5+.5;gl_FragColor=vec4(mix(vec3(.12,.08,.065),vec3(.30,.31,.32),smoothstep(.1,.95,h)),1.);}' })));
    hop(7, 8, -8, 6.5, 9, 0xfffaf4, 5.0); hop(6, 9, 11, 2.5, 6, 0xffeadd, 1.0); hop(9, 3, 0, 12, 1, 0xffffff, 2.2); hop(3, 11, -12, 3, -7, 0xdff3ff, 3.2); hop(3, 11, 12, 3, -7, 0xdff3ff, 3.6);
    sc.environment = pm.fromScene(ph, .012).texture; }
  const chinh = new THREE.DirectionalLight(0xfff4ea, 1.45); chinh.position.set(-19, 21, 32); chinh.castShadow = true;
  chinh.shadow.mapSize.set(1024, 1024); Object.assign(chinh.shadow.camera, { left: -14, right: 14, top: 18, bottom: -18, near: 5, far: 80 }); chinh.shadow.bias = -.0006; chinh.shadow.normalBias = .09; chinh.shadow.radius = 9;
  const phu = new THREE.DirectionalLight(0xffe8da, .38); phu.position.set(24, 4, 22);
  const vien = new THREE.DirectionalLight(0xe2f3f2, .55); vien.position.set(16, 12, -26);
  const vien2 = new THREE.DirectionalLight(0xd6f5ee, .6); vien2.position.set(-20, 6, -22);
  const theo = new THREE.DirectionalLight(0xfff4ec, .62); // đèn đi theo máy quay
  sc.add(chinh, phu, vien, vien2, theo);

  // ---- da ----
  const tl = new THREE.TextureLoader(), anh = u => tl.loadAsync(u).then(t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
  const van = tl.loadAsync('da-van.jpg').then(t => { t.anisotropy = 8; return t; });
  const [tMat, tDau, tVan, tNT, tNV] = await Promise.all([anh('da-mat.jpg'), anh('da-dau.jpg'), van, anh('nguoi-that.jpg'), tl.loadAsync('nguoi-that-vien.png')]);
  const uNT = { nt: { value: tNT }, nv: { value: tNV }, phg: { value: 0 }, wF: { value: 0 } }, UVNT = 'vec2 uvNT(vec3 p){float k=1.-(p.z-3.4)/150.;p.x/=k;p.y=1.+(p.y-1.)/k;return vec2((p.x+13.)/26.,(p.y+14.5)/31.);}';
  // Ánh sáng thấm dưới da: kênh đỏ lan rộng và mềm hơn, hai lớp bóng: lớp da dầu mỏng và lớp da
  const SANG_DA = THREE.ShaderChunk.lights_physical_pars_fragment
    .replace('void RE_Direct_Physical(', 'vec3 daN;float daCav=1.,daBong=0.;\nvoid RE_Direct_Physical(')
    .replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', `
      vec3 nl=vec3(dot(normalize(mix(daN,geometryNormal,.25)),directLight.direction),dot(normalize(mix(daN,geometryNormal,.65)),directLight.direction),dot(normalize(mix(daN,geometryNormal,.80)),directLight.direction));
      vec3 lan=vec3(.27,.13,.09),tham=saturate((nl+lan)/(1.+lan));tham*=mix(vec3(1.),tham,.18);
      reflectedLight.directDiffuse+=tham*directLight.color*BRDF_Lambert(material.diffuseColor);
      PhysicalMaterial dauDa=material;dauDa.roughness=.27;reflectedLight.directSpecular+=irradiance*daCav*(.10+daBong)*BRDF_GGX(directLight.direction,geometryViewDir,geometryNormal,dauDa);`);
  const lamDa = (map, them) => {
    const m = new THREE.MeshPhysicalMaterial({ map, roughness: .50, specularIntensity: .62, envMapIntensity: .80, transparent: true, ...them });
    m.toneMapped = false; m.onBeforeCompile = s => { Object.assign(s.uniforms, uNT);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aM;varying vec3 vO,vNO,vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=aM;vP=position;vNO=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO,vNO,vP;uniform sampler2D nt,nv;uniform float phg,wF;float wAg,wMui;' + UVNT).replace('#include <lights_physical_pars_fragment>', SANG_DA)
        .replace('#include <map_fragment>', `#include <map_fragment>
          float vt=smoothstep(5.8,8.2,vO.y);float wA=smoothstep(.34,.64,normalize(vNO).z)*(1.-(1.-smoothstep(2.1,3.2,vO.z))*smoothstep(-3.6,-2.8,vO.y)*(1.-smoothstep(4.4,5.2,vO.y)))*smoothstep(-1.5,1.5,vO.z+smoothstep(-6.,-8.,vO.y)*9.)*smoothstep(.5,.9,texture2D(nv,uvNT(vP)).r);if(phg>.5&&(vO.y<-8.4||texture2D(nv,uvNT(vP)).r<.6))discard;float mui=smoothstep(2.0,1.45,abs(vO.x))*smoothstep(-2.0,-1.5,vO.y)*smoothstep(.35,-.15,vO.y)*smoothstep(8.2,9.2,vO.z);float ax=abs(vO.x);mui=max(mui,smoothstep(3.5,2.9,ax)*smoothstep(-5.6,-4.9,vO.y)*smoothstep(-1.9,-2.4,vO.y)*smoothstep(6.5,7.6,vO.z));mui=max(mui,smoothstep(1.0,1.6,ax)*smoothstep(5.6,5.0,ax)*smoothstep(1.7,2.4,vO.y)*smoothstep(5.6,4.9,vO.y)*smoothstep(6.6,7.6,vO.z));wMui=mui;vec3 anhT=texture2D(nt,uvNT(vP)).rgb;float nvA=texture2D(nv,uvNT(vP)).r;if(phg<.5&&wF>.97&&nvA<.4&&vP.y>-7.4)discard;wA=max(wA,wF*smoothstep(-2.,-.5,vO.z+smoothstep(4.6,3.8,vO.y)*6.)*smoothstep(.4,.7,nvA));float coA=8.4+(vP.y+10.)*.6;wA*=(1.-step(vP.y,-8.6)*smoothstep(-1.1,-.4,abs(vP.x)-coA))*smoothstep(-12.4,-10.6,vP.y);wA=max(max(wA,phg),mui);wAg=wA;float hopM=(1.-phg)*smoothstep(2.1,1.8,ax)*smoothstep(-1.9,-1.5,vO.y)*smoothstep(.3,0.,vO.y)*step(6.,vO.z),loM=max(hopM*smoothstep(.47,.20,diffuseColor.r),(1.-phg)*smoothstep(2.1,1.9,ax)*step(-1.,vO.y)*step(vO.y,2.6)*step(6.,vO.z)*smoothstep(.24,.17,diffuseColor.r));wA=max(wA,loM);
          anhT=mix(anhT,diffuseColor.rgb*vec3(.74,.56,.48),hopM*(1.-loM)*(1.-wF)*smoothstep(.30,.10,anhT.r));anhT=mix(anhT,vec3(.030,.010,.007),loM);
          diffuseColor.rgb=mix(diffuseColor.rgb,anhT,wA);`)
        .replace('#include <normal_fragment_maps>', them ? 'daN=normal;' : `daN=normal;
          vec3 mapN=texture2D(normalMap,vNormalMapUv).xyz;daCav=mapN.z;mapN.xy=(mapN.xy*2.-1.)*normalScale;mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));normal=normalize(tbn*mapN);`)
        .replace('#include <lights_physical_fragment>', `float moi=smoothstep(.50,.62,diffuseColor.r/max(.001,diffuseColor.r+diffuseColor.g))*step(7.,vO.z)*step(abs(vO.y+3.4),1.35)*step(abs(vO.x),2.7);
          float vungT=exp(-pow(vO.x/2.4,2.))*exp(-pow((vO.y-4.8)/5.4,2.))*step(8.,vO.z)+.6*exp(-pow(vO.x/1.6,2.)-pow((vO.y+6.2)/1.1,2.))*step(8.,vO.z);
          roughnessFactor=mix(roughnessFactor-.06*vungT,.40,moi);daBong=.13*vungT+.24*moi;
          #include <lights_physical_fragment>`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          reflectedLight.indirectSpecular*=daCav;reflectedLight.indirectDiffuse*=vec3(1.03,.985,.97);`)
        .replace('#include <opaque_fragment>', `float vienDa=pow(1.-saturate(dot(daN,normalize(vViewPosition))),3.);vec3 rad=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/max(diffuseColor.rgb,vec3(.02));float sangT=dot(rad,vec3(.3,.5,.2));float he=mix(mix(.90,.93,wAg),1.03,smoothstep(.10,.95,sangT*1.75));float mu2=smoothstep(3.3,2.5,abs(vO.x))*smoothstep(-2.6,-1.8,vO.y)*smoothstep(2.4,1.2,vO.y)*smoothstep(7.4,8.4,vO.z);float mTai=smoothstep(2.3,1.7,vO.z)*smoothstep(-2.6,-1.9,vO.z)*smoothstep(-2.6,-2.0,vO.y)*smoothstep(4.4,3.7,vO.y)*step(6.5,abs(vO.x));he=mix(mix(he,1.,max(max(max(wMui,mTai),mu2),wF*wAg*.85)),1.,phg);
          outgoingLight=diffuseColor.rgb*mix(vec3(he),vec3(he)*vec3(1.03,.985,.965),step(he,.95))+(reflectedLight.directSpecular+reflectedLight.indirectSpecular)*.16*(1.-phg)*(1.-wF*.8)*(1.-wMui)*(1.-mTai*.85)*smoothstep(.10,.30,diffuseColor.r);
          #include <opaque_fragment>\ngl_FragColor.a*=smoothstep(-16.4,-10.8,vP.y);`);
    };
    m.customProgramCacheKey = () => 'da' + (them ? 1 : 0); return m;
  };
  const dau = new THREE.Group(); sc.add(dau);
  const them = (g, m, o = {}) => { const k = new THREE.Mesh(g, m); k.castShadow = o.b !== 0; k.receiveShadow = true; k.renderOrder = o.r || 0; dau.add(k); return k; };
  const M = window.MESH, daMat = lamDa(tMat), mat = them(khoi(M.face, 1), daMat), co = them(khoi(M.head), lamDa(tDau, { roughness: .56 })); daMat.normalMap = tVan; daMat.normalScale.set(1.5, 1.5);

  // ---- mắt ----
  const cau = new THREE.SphereGeometry(1.5, 64, 48); { const p = cau.attributes.position, u = cau.attributes.uv; for (let i = 0; i < p.count; i++) { const z = p.getZ(i) / 1.5, a = Math.acos(Math.max(-1, Math.min(1, z))) / Math.PI, l = Math.hypot(p.getX(i), p.getY(i)) || 1; u.setXY(i, .5 + a * p.getX(i) / l * .86, .5 + a * p.getY(i) / l * .86); } }
  const mMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  // mí trên đổ bóng xuống tròng mắt, bờ mí dưới có viền nước
  mMat.onBeforeCompile = s => { Object.assign(s.uniforms, uNT); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform sampler2D nt;' + UVNT).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=texture2D(nt,uvNT(vW)).rgb;'); };
  them(khoi(M.sock), mMat, { b: 0 }); { const m = mMat.clone(); m.onBeforeCompile = mMat.onBeforeCompile; m.color.set(0x7a5a5a); m.onBeforeCompile = s => { mMat.onBeforeCompile(s); s.fragmentShader = s.fragmentShader.replace('texture2D(nt,uvNT(vW)).rgb;', 'texture2D(nt,uvNT(vW)).rgb*vec3(.42,.34,.34);'); }; m.customProgramCacheKey = () => 'mieng'; them(khoi(M.mouth), m, { b: 0 }); }
  // giác mạc: lớp trong suốt hơi lồi, chỉ bắt sáng
  const gMac = new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: .045, envMapIntensity: .22, specularIntensity: .5, ior: 1.45, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
  const cauG = cau.clone(); { const p = cauG.attributes.position; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), a = Math.acos(Math.min(1, v.z / 1.5)), k = 1.004 + .05 * Math.max(0, 1 - (a / .46) ** 2); p.setXYZ(i, v.x * k, v.y * k, v.z * k); } cauG.computeVertexNormals(); }
  for (const s of [-1, 1]) for (const [g, m, r0] of [[cau, mMat, 0], [cauG, gMac, 1]]) { const e = them(g, m, { b: 0, r: r0 }); e.position.set(...bu([...nan(3.2 * s, 3.6), 8.1])); e.rotation.y = -.03 * s; e.rotation.x = .02; }

  // ---- sợi: tóc, tóc con, chân mày, lông mi ----
  let hat0 = 7; const ng = () => (hat0 = (hat0 * 16807) % 2147483647) / 2147483647, giua = (a, b) => a + (b - a) * ng();
  const kho = () => ({ p: [], t: [], s: [], c: [], n: [], id: [] });
  // d: các điểm, w0 w1: nửa bề rộng gốc và ngọn (cm), mau: độ sáng, mo: độ đậm, N: pháp tuyến chung
  function soi(k, d, w0, w1, mau, mo, N, vao = 0) { const n0 = k.s.length / 4, n = d.length; for (let i = 0; i < n; i++) { const a = d[Math.max(0, i - 1)], b = d[Math.min(n - 1, i + 1)], f = i / (n - 1), w = w0 + (w1 - w0) * f; for (const s of [-1, 1]) { k.p.push(d[i].x, d[i].y, d[i].z); k.t.push(b.x - a.x, b.y - a.y, b.z - a.z); k.s.push(s, w, mau, mo * (f > .75 ? 1 - (f - .75) * 2.4 : 1) * (vao ? Math.min(1, .04 + f / vao) : 1)); k.n.push(N[i].x, N[i].y, N[i].z); } if (i < n - 1) { const q = n0 + i * 2; k.id.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } }
  const uSoi = { nt: uNT.nt, wF: uNT.wF, px: { value: 1 }, mau: { value: new THREE.Color(0x15100e) } };
  function meSoi(k, mo, r0) { const g = new THREE.BufferGeometry(); for (const [t, a, m] of [['position', 'p', 3], ['tg', 't', 3], ['si', 's', 4], ['normal', 'n', 3]]) g.setAttribute(t, new THREE.Float32BufferAttribute(k[a], m)); g.setIndex(k.id);
    const m = new THREE.ShaderMaterial({ uniforms: uSoi, side: THREE.DoubleSide, transparent: true, depthWrite: !mo, alphaToCoverage: !mo, ...(mo ? {} : { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendEquation: THREE.AddEquation, blendEquationAlpha: THREE.MaxEquation, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor }), vertexShader: `uniform float px;attribute vec3 tg;attribute vec4 si;varying vec3 vT,vN,vV;varying float vM,vA,vS;varying vec3 vP,vG;
      void main(){vP=position;vG=normal;vec4 v=modelViewMatrix*vec4(position,1.);vec3 T=normalize((modelViewMatrix*vec4(tg,0.)).xyz);vec3 b=normalize(cross(T,normalize(-v.xyz)));float min1=-v.z*px*.5,w=max(si.y,min1);vA=si.w*min(1.,si.y/min1);v.xyz+=b*w*si.x;vT=T;vN=normalize(normalMatrix*normal);vV=-v.xyz;vM=si.z;vS=si.x;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `uniform sampler2D nt;uniform float wF;varying vec3 vP,vG;${UVNT}uniform vec3 mau;varying vec3 vT,vN,vV;varying float vM,vA,vS;
      vec3 den(vec3 L,vec3 c,vec3 T,vec3 N,vec3 V,vec3 g){float tl=dot(T,L),d=sqrt(max(0.,1.-tl*tl)),nl=dot(N,L),bong=smoothstep(-.35,.55,nl);vec3 H=normalize(L+V);float lx=fract(vM*37.7)-.5,th=dot(T,H)+lx*.34,a=th+.07,b=th-.11;
        float s1=pow(max(0.,1.-a*a),130.),s2=pow(max(0.,1.-b*b),26.);return c*bong*(g*d*(.32+.68*max(0.,nl))+vec3(.020,.019,.018)*s1*min(1.,.8/(vM*vM))+g*1.7*s2);}
      void main(){vec3 T=normalize(vT),V=normalize(vV),N=normalize(vN);vec3 g=mau*vM;mat3 R=mat3(viewMatrix);
        vec3 o=g*mix(vec3(.30,.24,.21),vec3(.72,.74,.76),R[1].y*N.y*.5+.5)*.62;
        o+=den(normalize(R*vec3(-.45,.55,.72)),vec3(2.5,2.35,2.2),T,N,V,g)+den(normalize(R*vec3(.75,.35,-.75)),vec3(1.7,1.85,1.9),T,N,V,g)+den(normalize(R*vec3(-.8,.3,-.7)),vec3(1.2,1.3,1.35),T,N,V,g)+den(normalize(vec3(.1,.45,1.)),vec3(1.),T,N,V,g);
        gl_FragColor=vec4(o,vA);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        float wT=max(smoothstep(.28,.52,normalize(vG).z)*smoothstep(.10,.40,dot(N,V)),wF*step(-1.,vP.z))*(1.-step(7.6,vP.z)*step(vP.y,5.6));vec3 aT=pow(texture2D(nt,uvNT(vP)).rgb,vec3(1./2.2));if(wT>.4&&aT.r>.55)discard;gl_FragColor.rgb=mix(gl_FragColor.rgb,aT,wT);
      }` });
    m.toneMapped = true; const k2 = them(g, m, { b: 0, r: r0 }); k2.receiveShadow = false; k2.frustumCulled = false; return k2; }
  const TOC = kho(), TOCB = kho(), MANH = kho(), v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const BUI = new THREE.Vector3(0, nan(0, 11.2)[1], -8.6), TAM = new THREE.Vector3(0, 5.5, .5);
  { const h = M.toc, P = nanDay(Float32Array.from(giai(h.p, Int16Array), v => v / 1600)), D = giai(h.d, Int16Array), nu = h.nu, nv = h.nv, lay = (A, m, k, u, v, i) => { u = ((u % (nu - 1)) + nu - 1) % (nu - 1); v = Math.max(0, Math.min(nv - 1.001, v)); const a = Math.floor(u), b = Math.floor(v), x = u - a, y = v - b, q = (e, f) => A[((b + f) * nu + a + e) * m + i] / k; return (q(0, 0) * (1 - x) + q(1, 0) * x) * (1 - y) + (q(0, 1) * (1 - x) + q(1, 1) * x) * y; };
    const diemT = (u, v) => v3(lay(P, 3, 1, u, v, 0), lay(P, 3, 1, u, v, 1), lay(P, 3, 1, u, v, 2)), sau = (u, v) => lay(D, 1, 4000, u, v, 0), phap = p => p.clone().sub(TAM).normalize();
    const bo = []; for (let i = 0; i < 400; i++) { const u = i / 400 * (nu - 1); let v = nv - 1.01; while (v > 2 && sau(u, v) < 0) v -= .1; bo.push(v); } { const g = []; for (let i = 0; i < 100; i++) g.push(giua(-.85, .3)); for (let i = 0; i < 400; i++) { const a = i / 4, k = Math.floor(a), f = a - k, e = f * f * (3 - 2 * f); bo[i] += g[k] * (1 - e) + g[(k + 1) % 100] * e + giua(-.18, .12); } }
    const biaV = u => { const a = u / (nu - 1) * 400, i = Math.floor(a) % 400, f = a - Math.floor(a); return bo[i] * (1 - f) + bo[(i + 1) % 400] * f; };
    const lui = u => { const p = diemT(u, biaV(u)); const a = Math.abs(p.x); const m = (x, y, v) => { const k = Math.max(0, Math.min(1, (v - x) / (y - x))); return k * k * (3 - 2 * k); }; return (p.z > 3 ? 1.5 * Math.max(0, Math.min(1, (5.1 - a) / 1.9)) : 0) - 5 * m(4.2, 6, a) * m(3.8, 5.4, p.y) * m(.2, 2, p.z) * giua(.2, 1); }; const chum = []; for (let i = 0; i < 230; i++) chum.push([giua(-.5, .5), giua(.72, 1.35)]);
    for (let i = 0; i < 25000; i++) { const u0 = ng() * (nu - 1), vb = biaV(u0), r = ng(), gan = r < .68, dv = ng(); const v0 = gan ? vb + .9 - dv ** 1.15 * 8 - lui(u0) * .55 : vb * giua(.15, .95), v1 = Math.max(.6, v0 - (gan ? giua(9, 34) : giua(8, 26))); if (v0 <= v1 + 1) continue;
      const cm = chum[Math.floor(u0 / (nu - 1) * 230)], n = 11, d = [], N = [], cao = giua(.0, .095), lech = giua(-.55, .55) + cm[0] * .45, pha = ng() * 6; for (let j = 0; j < n; j++) { const f = (j / (n - 1)) ** 1.25, v = v0 + (v1 - v0) * f, u = u0 + (lech + .14 * Math.sin(pha + f * 5)) * f * (1 - f * .5), q = diemT(u, v), e = phap(q); d.push(q.addScaledVector(e, -.095 * (1 - Math.min(1, f * 4.5)) + cao * Math.min(1, f * 4))); N.push(e); }
      soi(TOC, d, giua(.0045, .0075), giua(.008, .014), cm[1] * giua(.55, 1.5), 1, N, gan ? giua(.16, .42) : .2); }
    // tóc con ở chân tóc và vài sợi bay
    for (let i = 0; i < 10500; i++) { const u0 = ng() * (nu - 1), v0 = biaV(u0) + .9 - ng() ** .7 * 3.4 + ng() ** 5 * .9 - lui(u0) * .5, dai = giua(1.6, 6), lech = giua(-1.3, 1.3), n = 6, d = [], N = []; for (let j = 0; j < n; j++) { const f = j / (n - 1), p = diemT(u0 + lech * f * f, v0 - dai * f), e = phap(p); d.push(p.addScaledVector(e, -.10 + .11 * Math.sin(f * 1.8))); N.push(e); } soi(MANH, d, .0065, .002, giua(.9, 1.7), giua(.18, .62), N, .35); }
    for (let i = 0; i < 130; i++) { const u0 = ng() * (nu - 1), v0 = biaV(u0) * giua(.45, 1), dai = giua(5, 16), lech = giua(-1.6, 1.6), cao = giua(.12, .42), n = 9, d = [], N = []; for (let j = 0; j < n; j++) { const f = j / (n - 1), p = diemT(u0 + lech * f * f, Math.max(.6, v0 - dai * f)), e = phap(p); d.push(p.addScaledVector(e, cao * Math.sin(f * 2.9))); N.push(e); } soi(MANH, d, .009, .003, 1.2, .7, N); } }
  // chân mày
  if (0) { const h = giai(M.may, Int16Array); for (let i = 0; i < h.length; i += 9) for (const s of [1, -1]) { const q = [...h.slice(i, i + 9)].map(v => v / 2000), p = v3(q[0], q[1], q[2]), N = v3(q[3], q[4], q[5]), g = q[6] + (s < 0 ? giua(-.08, .08) : 0), L = q[7], e = v3(Math.cos(g), Math.sin(g), 0), d = [], NN = []; e.addScaledVector(N, -e.dot(N)).normalize(); const b = new THREE.Vector3().crossVectors(N, e); for (let j = 0; j < 5; j++) { const f = j / 4, r0 = p.clone().addScaledVector(e, L * f).addScaledVector(b, q[8] * L * f * f * .45).addScaledVector(N, .012 + .055 * Math.sin(f * 2.4) - .10 * f * f * L); r0.x *= s; d.push(r0); NN.push(v3(N.x * s, N.y, N.z)); } soi(MANH, d, .0095, .002, giua(1.3, 2.4), giua(.40, .72) * Math.min(1, .45 + (q[0] - 1.2) * 1.2), NN); } }
  // lông mi: chụm từng túm nhỏ, chĩa ra trước rồi cong lên
  { const tren = new THREE.CatmullRomCurve3(M.mi.map(p => v3(...p))), duoi = new THREE.CatmullRomCurve3([[2.4, 3.1, 9.42], [2.95, 3.0, 9.45], [3.5, 2.99, 9.38], [3.95, 3.1, 9.2], [4.38, 3.36, 8.78]].map(p => v3(...p)));
    const mi = (a, h, L, cong, w, mau, mo) => { const d = [], N = []; for (let j = 0; j < 7; j++) { const f = j / 6; d.push(a.clone().addScaledVector(h, L * (f - .12 * f * f)).add(v3(0, L * (cong[0] * f + cong[1] * f * f), 0))); N.push(v3(0, .3, 1)); } soi(MANH, d, w, .002, mau, mo, N); };
    for (const s of [-1, 1]) { const tum = Array.from({ length: 34 }, () => [giua(-.10, .10), giua(.86, 1.14)]);
      for (let i = 0; i < 44; i++) { const k = (i + ng() * .8) / 44, a = tren.getPoint(k), c = tum[Math.floor(k * 33.9)], t = (k * 34) % 1 - .5; const h = v3(((k - .40) * 1.25 + c[0] - t * .16) * s, 0, 1).normalize(); a.x *= s; a.z += .02; mi(a, h, (.20 + .19 * Math.sin(Math.PI * Math.min(1, k * .72 + .16))) * c[1] * giua(.75, 1.1), [-.30, .98], .0060, .9, .5); }
      for (let i = 0; i < 0; i++) { const k = (i + ng()) / 52, a = duoi.getPoint(k), h = v3(((k - .4) * .9 + giua(-.14, .14)) * s, 0, 1).normalize(); a.x *= s; mi(a, h, giua(.15, .26), [-.75, .28], .0075, .8, .62); } } }

  // ---- tóc búi ----
  const mToc = loai => { const m = new THREE.MeshPhysicalMaterial({ color: 0x120d0b, roughness: .85, envMapIntensity: .10, side: THREE.DoubleSide }); m.customProgramCacheKey = () => 'toc' + loai; m.onBeforeCompile = s => {
    s.uniforms.nt = uNT.nt; s.uniforms.wF = uNT.wF; s.uniforms.uT = { value: BUI.clone().sub(TAM).normalize() }; s.uniforms.uC = { value: loai ? BUI : TAM };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;varying float vD;varying vec2 vS;\n' + (loai ? '' : 'attribute float aD;')).replace('#include <begin_vertex>', `#include <begin_vertex>\nvO=position;transformed-=normal*${loai?'0.':'.075'};vD=${loai ? '9.' : 'aD'};vS=uv;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vO;varying float vD;varying vec2 vS;uniform vec3 uT,uC;uniform sampler2D nt;uniform float wF;${UVNT}
      float hh(float n){return fract(sin(n*127.1)*43758.5453);} float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(hh(i),hh(i+1.),f);}
      float n2(vec2 p){float i=floor(p.y),f=fract(p.y);f=f*f*(3.-2.*f);return mix(n1(p.x+i*57.),n1(p.x+i*57.+57.),f);}
      vec2 toaDo(vec3 o){vec3 q=o-uC,a=normalize(cross(uT,vec3(1,0,0))),b=cross(uT,a);${loai ? 'vec3 w=normalize(q);return vec2(dot(w,uT)*1.6+.35*atan(dot(w,a),dot(w,b)),atan(dot(w,a),dot(w,b)));' : 'return vec2(vS.x*6.2832,vS.y*3.);'}}
      vec3 gT;float gS;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 td=toaDo(vO); float s1=n2(vec2(td.x*46.,td.y*1.6)),s2=n1(td.x*150.),s3=n1(td.x*420.); gS=s1*.5+s2*.3+s3*.2;
      float e1=n1(td.x*760.),e2=n1(td.x*2100.); if(vD<1.25+smoothstep(5.6,3.6,abs(vO.x))*smoothstep(1.,4.,vO.z)*-.5+.9*e1+.5*e2-1.7*(1.-smoothstep(.12,.55,abs(dot(normalize(vNormal),normalize(vViewPosition)))))*step(4.6,vO.y)) discard;
      diffuseColor.rgb*=.35+1.05*gS; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.35,1.02,.86),s1);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      vec3 phu=${loai ? 'normalize(cross(vO-uC,uT)+.35*uT)' : 'normalize(uT*dot(normalize(vO-uC),uT)-uT+.001)'}; ${loai ? '' : 'phu=normalize(uT-normalize(vO-uC)*dot(uT,normalize(vO-uC)));'}
      gT=normalize((viewMatrix*vec4(phu,0.)).xyz); vec3 bi=normalize(cross(normal,gT)); normal=normalize(normal+bi*((s1-.5)*.55+(s2-.5)*.5));`)
      .replace('#include <opaque_fragment>', `vec3 vv=normalize(vViewPosition); vec3 ll=normalize((viewMatrix*vec4(-.35,.62,.55,0.)).xyz),hw=normalize(ll+vv); float th=dot(gT,hw)+(gS-.5)*.28;
      float sp=pow(max(0.,1.-th*th),46.)*smoothstep(-.1,.5,dot(normal,ll)); 
      #include <opaque_fragment>`).replace('#include <colorspace_fragment>', loai ? '#include <colorspace_fragment>' : `#include <colorspace_fragment>
      float wT=max(smoothstep(.28,.52,normalize(vO-vec3(0.,5.5,.5)).z),wF*step(-1.,vO.z));gl_FragColor.rgb=mix(gl_FragColor.rgb,pow(texture2D(nt,uvNT(vO)).rgb,vec3(1./2.2)),wT);`); }; return m; };
  const toc = them(khoi(M.hair), mToc(0), { r: 1 }); toc.receiveShadow = false;
  const buiL = them(new THREE.SphereGeometry(3.0, 64, 48), mToc(1)); { const g = buiL.geometry; g.applyMatrix4(new THREE.Matrix4().compose(BUI, new THREE.Quaternion(), new THREE.Vector3(1.12, 1, .92))); g.computeVertexNormals(); }
  // sợi quấn quanh búi
  { const c = BUI.clone().sub(TAM).normalize(), a = new THREE.Vector3().crossVectors(c, v3(1, 0, 0)).normalize(), b = new THREE.Vector3().crossVectors(c, a); for (let i = 0; i < 1700; i++) { const g0 = ng() * 6.2832, dai = giua(1.2, 2.8), t0 = Math.acos(giua(-.75, .97)), dt = giua(-.35, .75), k0 = giua(3.02, 3.14), d = [], N = []; for (let j = 0; j < 11; j++) { const f = j / 10, g = g0 + dai * f, th = Math.max(.05, t0 + dt * f), e = c.clone().multiplyScalar(Math.cos(th)).addScaledVector(a, Math.sin(th) * Math.cos(g)).addScaledVector(b, Math.sin(th) * Math.sin(g)), p = e.clone().multiplyScalar(k0 + .06 * Math.sin(f * 3.1)); p.x *= 1.12; p.z *= .92; d.push(p.add(BUI)); N.push(e); } soi(TOCB, d, giua(.013, .024), .008, giua(.65, 1.4), 1, N); } }
  const soiToc = meSoi(TOC, 0, 1), soiBui = meSoi(TOCB, 0, 1), soiManh = meSoi(MANH, 1, 2);
  const bui = { set visible(v) { buiHien = v; buiL.visible = soiBui.visible = v && !nen2.visible; } };

  // ---- 2D: vẽ phẳng bằng nét, cùng một khuôn mặt nên huyệt và đồ hình trùng khít với 3D ----
  const nen2 = new THREE.Mesh(new THREE.PlaneGeometry(26, 31), new THREE.MeshBasicMaterial({ map: tNT, alphaMap: tNV, transparent: true, toneMapped: false, depthWrite: false })); nen2.position.set(0, 1, 3.4); nen2.renderOrder = -1; nen2.material.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\ndiffuseColor.a*=smoothstep(.086,.15,vAlphaMapUv.y);'); };  nen2.visible = false; sc.add(nen2);
  const nen3 = new THREE.Mesh(nen2.geometry, new THREE.ShaderMaterial({ uniforms: { nt: uNT.nt, nv: uNT.nv, o: { value: 0 } }, transparent: true, depthWrite: false, vertexShader: 'varying vec2 u;varying float y;void main(){u=uv;y=position.y+1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D nt,nv;uniform float o;varying vec2 u;varying float y;void main(){float a=smoothstep(.25,.75,texture2D(nv,u).r)*o*smoothstep(-9.4,-8.2,y);if(a<.01)discard;gl_FragColor=vec4(pow(texture2D(nt,u).rgb,vec3(1./2.2)),a);}' })); nen3.position.copy(nen2.position); nen3.renderOrder = -1; nen3.visible = false; sc.add(nen3);
  // nhìn thẳng thì phủ đúng tấm ảnh lên trên khối, nên phóng to không lộ mép khối ở mũi và môi
  const nen4 = new THREE.Mesh(nen2.geometry, nen3.material.clone()); nen4.material.uniforms.nt = uNT.nt; nen4.material.uniforms.nv = uNT.nv; nen4.material.depthTest = false; nen4.position.copy(nen2.position); nen4.renderOrder = 2; nen4.visible = false; sc.add(nen4);
  const huongV = new THREE.Vector3();
  const nenM = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { k: { value: new THREE.Vector2(1, 1) } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform vec2 k;varying vec2 u;void main(){vec2 d=(u-vec2(.5,.58))*k;float r=length(d)/length(vec2(.5,.58)*k);vec3 a=vec3(27.,122.,114.)/255.,b=vec3(11.,93.,87.)/255.,c=vec3(7.,63.,59.)/255.;gl_FragColor=vec4(r<.38?mix(a,b,r/.38):mix(b,c,clamp((r-.38)/.4,0.,1.)),1.);}' })); nenM.frustumCulled = false; nenM.renderOrder = -99; sc.add(nenM);
  function thangMat() { nenM.visible = !hai2; nenM.material.uniforms.k.value.set(W, Hh); huongV.copy(may.position).sub(dk.target); const D = huongV.length(), g = Math.acos(Math.min(1, huongV.z / D)) * 57.3, m = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); }, w = hai2 ? 0 : 1 - m(2.5, 8.5, g); uNT.wF.value = w; nen3.material.uniforms.o.value = (1 - m(1.6, 4, g)) * m(60, 105, D); nen3.visible = !hai2 && nen3.material.uniforms.o.value > .01; nen4.visible = !hai2; nen4.material.uniforms.o.value = 1 - m(1.2, 3.2, g); if (nen4.material.uniforms.o.value < .01) nen4.visible = false; }
  let hai2 = false, buiHien = true;
  function canh2() { const f = hai2 && Math.abs(dk.getAzimuthalAngle()) < .5 && !(vung && vung.dh.goc); if (nen2.visible === f) return; nen2.visible = f; uNT.phg.value = f ? 1 : 0; toc.visible = soiToc.visible = soiManh.visible = !f; gMac.visible = !f; buiL.visible = soiBui.visible = !f && buiHien; }
  const mV = new THREE.Matrix4(); let dangPhang = 0;
  function phang() { datMay(); canh2(); thangMat(); if (nen2.visible) { may.updateMatrixWorld(); const h = may.position.distanceTo(dk.target) * Math.tan(may.fov * Math.PI / 360), w = h * may.aspect, t = dk.target; const q = 10 / 150, X = t.x, Y = t.y - 1; may.projectionMatrix.makePerspective((X - w) * q, (X + w) * q, (Y + h) * q, (Y - h) * q, 10, 400).multiply(mV.makeTranslation(0, -1, -153.4)).multiply(may.matrixWorld); may.projectionMatrixInverse.copy(may.projectionMatrix).invert(); dangPhang = 1; } else if (dangPhang) { may.updateProjectionMatrix(); dangPhang = 0; } }
  function datKieu(b) { if (b === hai2) return; hai2 = b; sc.background = b ? new THREE.Color(0xF4F6F5) : null; ban = 1; }

  // ---- lưới tuyến ----
  const luoi = new THREE.Group(); luoi.visible = false; sc.add(luoi);
  // tuyến ngang (số) màu xanh, tuyến dọc (chữ) màu tím; vẽ thành dải có bề rộng để nhìn rõ trên điện thoại
  // Dữ liệu nằm sẵn trên đầu đã nắn (nguon/luoi-tuyen.py). Đoạn quay ra sau hoặc khuất mép mặt thì mờ dần.
  const tenTuyen = [], MN = 0x0a6b62, MD = 0x7d2f86, veTuyen = (ds, mau, mo) => { const p = [], tg = [], si = [], ph = [], id = []; for (const d of ds) { const n0 = si.length / 2; d.forEach((q, i) => { const a = d[Math.max(0, i - 1)], b = d[Math.min(d.length - 1, i + 1)]; for (const k of [-1, 1]) { p.push(q[0], q[1], q[2]); ph.push(q[3] || 0, q[4] || 0, q[5] || 0); tg.push(b[0] - a[0], b[1] - a[1], b[2] - a[2]); si.push(k, .017); } if (i < d.length - 1) { const q0 = n0 + i * 2; id.push(q0, q0 + 1, q0 + 2, q0 + 1, q0 + 3, q0 + 2); } }); }
    const g = new THREE.BufferGeometry(); for (const [t, a, m] of [['position', p, 3], ['tg', tg, 3], ['ph', ph, 3], ['si', si, 2]]) g.setAttribute(t, new THREE.Float32BufferAttribute(a, m)); g.setIndex(id);
    const k = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { px: uSoi.px, c: { value: new THREE.Color(mau).convertLinearToSRGB() }, mo: { value: mo } }, vertexShader: 'uniform float px;attribute vec3 tg,ph;attribute vec2 si;varying float vR;void main(){vec4 v=modelViewMatrix*vec4(position,1.);vec3 T=normalize((modelViewMatrix*vec4(tg,0.)).xyz),b=normalize(cross(T,normalize(-v.xyz)));vR=dot(ph,ph)<.1?1.:dot(normalize((modelViewMatrix*vec4(ph,0.)).xyz),normalize(-v.xyz));v.xyz+=b*si.x*max(si.y,-v.z*px*1.15);gl_Position=projectionMatrix*v;vec4 g=projectionMatrix*(v+vec4(0.,0.,.45,0.));gl_Position.z=g.z/g.w*gl_Position.w;}', fragmentShader: 'uniform vec3 c;uniform float mo;varying float vR;void main(){float a=mo*smoothstep(-.14,.0,vR);if(a<.01)discard;gl_FragColor=vec4(c,a);}' })); k.renderOrder = 4; k.frustumCulled = false; luoi.add(k); return k; };
  { const ng = [], doc = [], docG = [], docN = [], dau = {}, B3 = d => d.map(q => [...bu([q[0], q[1], q[2]]), q[3], q[4], q[5]]);
    for (const [t, d0] of window.LUOI) { const d = B3(d0); (/\d/.test(t) ? ng : t[0] === 's' ? docN : t[0] === 'm' ? docG : doc).push(d); (dau[t] ||= []).push(d); }
    // tuyến dọc: nhìn thẳng O đến L, nhìn nghiêng chỉ L M N P Q như sơ đồ
    luoi.userData.doc = [veTuyen(doc, MD, .88), veTuyen(docG, MD, .88), veTuyen(docN, MD, .88), veTuyen(ng, MN, .92)];
    // nhãn: nhìn thẳng thì số ở mép phải, chữ trên đầu; nhìn nghiêng thì số ở trước mặt, chữ dưới hàm
    const yS = i => dau[i][0][0][1], yG = i => 2.4 + (yS(i) - 2.4) * .98; for (let i = 0; i < 13; i++) { const y = yS(i); tenTuyen.push({ t: '' + i, goc: 't', p: new THREE.Vector3(10.05, y, 9), so: 1 }, ...[1, -1].map(k => ({ t: '' + i, goc: 'n', ben: k, p: new THREE.Vector3(3 * k, yG(i), 15.2), so: 1 }))); }
    const XL = { O: 0, A: .62, B: 1.24, C: 1.86, D: 2.48, E: 3.1, G: 3.72, H: 4.34, K: 4.98, L: 5.9 }, chan = [];
    Object.entries(XL).forEach(([t, x], i) => { for (const [j, k] of (x ? [1, -1] : [1]).entries()) { const q = dau[t][j][0], y = i % 2 ? 12.75 : 11.85; tenTuyen.push({ t, goc: 't', p: new THREE.Vector3(x * k, y, 8) }); chan.push([[q[0], q[1], 9.6], [x * k, y, 9.6]]); } });
    for (const t of 'LMNPQ') [1, -1].forEach((k, j) => { const q = dau['s' + t][j][0]; tenTuyen.push({ t, goc: 'n', ben: k, p: new THREE.Vector3(q[0], q[1] + .75, q[2]) }); });
    const vach = (x, a, b) => veTuyen(Array.from({ length: 13 }, (_, i) => [[...(x < 5 ? [x, yG(i), a] : [a, yS(i), 9])], [...(x < 5 ? [x, yG(i), b] : [b, yS(i), 9])]]), MN, .8);
    luoi.userData.ngoai = [vach(9, 8.9, 9.6), vach(3, 13.4, 14.7), veTuyen(chan, MD, .6)]; }

  // ---- vùng đồ hình: vẽ lên canvas rồi chiếu thẳng vào mặt ----
  const MAUV = ['#E4572E', '#2E86DE', '#8E44AD', '#F2A900', '#0FA3A3', '#D6336C', '#5B8C00', '#A0522D', '#4B5BD7', '#C2410C'];
  // Hai tấm: tấm thẳng chiếu theo (x, y), tấm nghiêng chiếu theo (z, y). [mép trái, mép trên, bề rộng] tính bằng cm.
  const TAM_V = [[-10.25, 12, 20.5], [-12, 17, 26]], NV = 2048, NI = 1024;
  const tamVe = TAM_V.map(([l, tr, w]) => { const c = veCanvas(NV, () => {}), i = veCanvas(NI, () => {}), tx = new THREE.CanvasTexture(c); tx.anisotropy = 8; return { l, tr, w, g: c.getContext('2d'), i: i.getContext('2d', { willReadFrequently: true }), tx }; }), nhap = veCanvas(NV, () => {}).getContext('2d');
  const vMat = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, uniforms: { t: { value: tamVe[0].tx }, n: { value: tamVe[1].tx }, hai: { value: 0 } },
    vertexShader: 'attribute vec3 aM;varying vec3 vP,vN;void main(){vP=aM;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D t,n;uniform float hai;varying vec3 vP,vN;void main(){vec3 N=normalize(vN);vec4 a=texture2D(t,vec2((vP.x+10.25)/20.5,1.-(12.-vP.y)/20.5)),b=texture2D(n,vec2((vP.z+12.)/26.,1.-(17.-vP.y)/26.));
      a.a*=smoothstep(-.05,.12,N.z)*step(abs(vP.x),10.2)*step(vP.y,11.95);b.a*=smoothstep(-.02,.14,hai>.5?abs(N.x):N.x);float k=a.a+b.a*(1.-a.a);if(k<.01)discard;gl_FragColor=vec4((a.rgb*a.a+b.rgb*b.a*(1.-a.a))/k,k);}` });
  const vMatT = vMat.clone(); vMatT.uniforms = vMat.uniforms; vMatT.vertexShader = vMat.vertexShader.replace('vec4(position,1.)', 'vec4(position+normal*.13,1.)');
  const lopVung = [mat, co, toc].map(m => { const k = new THREE.Mesh(m.geometry, m === toc ? vMatT : vMat); k.renderOrder = 3; k.visible = false; m.parent.add(k); return k; });
  let vung = null, tenVung = [];
  const dam = (c, k = .52) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString(), khung = (g, l, n, s) => { const k = n / l.w; g.setTransform(k * s, 0, 0, -k, -l.l * k, l.tr * k); };
  // Vẽ đường trong hệ cm; trả về bề rộng nếu là dải.
  function duong(g, k) { g.beginPath(); if (k[0] === 'e') { g.ellipse(k[1], k[2], k[3], k[4], k[5] || 0, 0, 7); return 0; }
    if (k[0] === 'p') { const n = (k.length - 1) / 2, P = i => { i = (i % n + n) % n; return [k[1 + 2 * i], k[2 + 2 * i]]; }; g.moveTo(...P(0)); for (let i = 0; i < n; i++) { const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; g.bezierCurveTo(b[0] + (c[0] - a[0]) / 7, b[1] + (c[1] - a[1]) / 7, c[0] - (d[0] - b[0]) / 7, c[1] - (d[1] - b[1]) / 7, ...c); } g.closePath(); return 0; }
    const q = k.slice(k[0] === 'n' ? 1 : 2), n = q.length / 2; g.moveTo(q[0], q[1]); for (let i = 1; i < n - 1; i++) { const cuoi = i === n - 2; g.quadraticCurveTo(q[2 * i], q[2 * i + 1], cuoi ? q[2 * i + 2] : (q[2 * i] + q[2 * i + 2]) / 2, cuoi ? q[2 * i + 3] : (q[2 * i + 1] + q[2 * i + 3]) / 2); } if (n === 2) g.lineTo(q[2], q[3]); return k[0] === 'n' ? 0 : k[1]; }
  // Tô một vùng: viền ngoài trước, ruột sau, nên các khối liền nhau thành một hình.
  function to(g, l, n, d, ruot, vien, bv) { const S = d.s && !d.b ? [1, -1] : [1]; g.lineCap = g.lineJoin = 'round'; g.globalCompositeOperation = 'source-over';
    if (bv) for (const s of S) { khung(g, l, n, s); for (const k of d.v) { const w = duong(g, k); g.strokeStyle = g.fillStyle = vien; g.lineWidth = w + bv * 2; g.stroke(); if (!w) g.fill(); } }
    if (!ruot) g.globalCompositeOperation = 'destination-out'; for (const s of S) { khung(g, l, n, s); for (const k of d.v) { const w = duong(g, k); g.strokeStyle = g.fillStyle = ruot || '#000'; if (w) { g.lineWidth = w; g.stroke(); } else g.fill(); } }
    g.globalCompositeOperation = 'source-over'; if (d.nt && bv) for (const s of S) { khung(g, l, n, s); g.strokeStyle = vien; g.lineWidth = .075; for (const k of d.nt) { duong(g, k); g.stroke(); } } g.setTransform(1, 0, 0, 1, 0, 0); }
  const xoa = (g, n) => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, n, n); };
  function veVung({ vung: ds, nen, hai, net, khung: kh, phu }, chon) { vMat.uniforms.hai.value = hai ? 1 : 0; for (const l of tamVe) { xoa(l.g, NV); xoa(l.i, NI); }
    const dan = (d, mo, ruot, vien, bv) => { const l = tamVe[d.b ? 1 : 0]; xoa(nhap, NV); to(nhap, l, NV, d, ruot, vien, bv); l.g.globalAlpha = mo; l.g.drawImage(nhap.canvas, 0, 0); l.g.globalAlpha = 1; };
    for (const d of nen || []) dan(d, chon < 0 ? .72 : .5, d.m, dam(d.m), .03);
    ds.forEach((d, i) => { const m = d.m || MAUV[i % 10]; if (i !== chon && !net) dan(d, chon < 0 ? .74 : .55, m, dam(m), .045); to(tamVe[d.b ? 1 : 0].i, tamVe[d.b ? 1 : 0], NI, d, `rgb(${i + 1},0,0)`); });
    for (const d of phu || []) dan(d, chon < 0 ? .8 : .55, d.m, dam(d.m), .03);
    if (chon >= 0) { const ro = [...(ds[chon].kem || []), chon]; for (const i of ro) { const d = ds[i]; dan({ ...d, nt: null }, 1, d.m || MAUV[i % 10], '#ffffff', .16); } for (const i of ro) { const d = ds[i], m = d.m || MAUV[i % 10]; dan(d, 1, m, dam(m), .05); } }
    if (net || kh) { const g = tamVe[0].g; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#141414'; g.lineWidth = .085; g.globalAlpha = .92; for (const s of [1, -1]) { khung(g, tamVe[0], NV, s); for (const k of net || kh) { duong(g, k); g.stroke(); } } g.globalAlpha = 1; g.setTransform(1, 0, 0, 1, 0, 0); }
    for (const l of tamVe) l.tx.needsUpdate = true; }
  const soVung = k0 => { const A = k0.object.geometry.attributes, F = k0.face, w = THREE.Triangle.getBarycoord(k0.object.worldToLocal(k0.point.clone()), ...[F.a, F.b, F.c].map(i => new THREE.Vector3().fromBufferAttribute(A.position, i)), new THREE.Vector3()) || new THREE.Vector3(1, 0, 0), k = { face: F, point: new THREE.Vector3() }; [F.a, F.b, F.c].forEach((i, j) => k.point.addScaledVector(new THREE.Vector3().fromBufferAttribute(A.aM, i), w.getComponent(j))); const doc = (l, x) => { const i = l.i.getImageData(Math.round((x - l.l) / l.w * NI), Math.round((l.tr - k.point.y) / l.w * NI), 1, 1).data; return i[3] > 250 && i[0] <= vung.dh.vung.length ? i[0] - 1 : -1; }; let i = k.face.normal.z > 0 ? doc(tamVe[0], k.point.x) : -1; if (i < 0 && (k.face.normal.x > 0 || vung.dh.hai)) i = doc(tamVe[1], k.point.z); return i; };

  // ---- huyệt ----
  const H = new Map(); for (const [n, ben, doc, ngang, rieng, x, y, z, a, b, c] of window.HUYET) H.set(n, { n, ben, doc, ngang, rieng, p: new THREE.Vector3(x, y, z), v: new THREE.Vector3(a, b, c) });
  const T = 560, hinh = new THREE.CircleGeometry(1, 28), vong = new THREE.RingGeometry(1, 1.38, 32);
  const bo = (g, r0) => { const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }), T); m.setColorAt(0, new THREE.Color()); m.frustumCulled = false; m.renderOrder = r0; m.count = 0; sc.add(m); return m; };
  const ra = new THREE.Raycaster();
  const cham = bo(hinh, 5), quanh = bo(vong, 5);
  let dem = [], tt = { ds: [], on: -1, canh: new Set(), all: true }, ban = 1;
  // Vị trí huyệt lấy thẳng trên ảnh (window.VT): [bên trái, bên phải người bệnh]
  const cot = (n, ben) => { const h = H.get(n); if (!h) return []; const b = ben || h.ben, vt = h.vt || window.VT[n], nua = s => { const q = vt[s > 0 ? 0 : 1]; return { n, h, p: new THREE.Vector3(...bu([q[0], q[1], q[2]])), v: new THREE.Vector3(q[3], q[4], q[5]) }; }; if (b === 'G' || Math.abs(h.p.x) < .02) return [nua(1)]; return b === 'P' ? [nua(-1)] : b === 'T' ? [nua(1)] : [nua(-1), nua(1)]; };
  const $ben = document.getElementById('ben');
  // huyệt hay dùng được ưu tiên hiện số trước khi chật chỗ
  const HAY = new Set((window.PHACDO || []).flatMap(p => p.h.split(' ').map(s => parseInt(s)))), uuTien = n => HAY.has(n) ? 0 : H.get(n)?.rieng ? 1 : 2;
  const Z = new THREE.Vector3(0, 0, 1), q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), mau = new THREE.Color();
  function xep() { dem = []; for (const d of tt.ds) dem.push(...cot(d.n, d.ben)); nhan.replaceChildren(); dem.forEach(d => { const e = document.createElement('b'); e.textContent = window.SO(d.n); e.className = d.n === tt.on ? 'on' : tt.canh.has(d.n) ? 'canh' : ''; nhan.append(e); d.e = e; }); for (const k of tenTuyen) { k.e = document.createElement('b'); k.e.className = 't' + (k.so ? ' so' : ''); k.e.textContent = k.t; nhan.append(k.e); }
    tenVung = []; if (vung && !vung.dh.an && vung.chon >= 0) vung.dh.vung.forEach((d, i) => { if (vung.dh.net && vung.chon < 0 && !d.nh) return; if (vung.chon >= 0 && (vung.chon !== i && !(vung.dh.vung[vung.chon].kem || []).some(j => j === i && d.t === vung.dh.vung[vung.chon].t) || tt.ds.length)) return; for (const s of d.b ? vung.dh.goc === 'tren' ? [1] : vung.dh.hai ? [-1, 1] : [1] : d.s && Math.abs(d.c[0]) > .05 ? [-1, 1] : [1]) { let [x, y] = d.c; if (vung.chon >= 0) { const lay = gan => d.v.flatMap(k => { if (k[0] === 'e') return [k[2] - Math.max(k[3], k[4]), k[2] + Math.max(k[3], k[4])]; const q = k.slice(k[0] === 'd' ? 2 : 1), r = []; for (let j = 0; j < q.length; j += 2) if (!gan || Math.abs(q[j] - x) < gan) r.push(q[j + 1]); return r; }), Y = lay(1.1).length > 1 ? lay(1.1) : lay(0), t = Math.min(...Y) - .5; y = t > -6.9 ? t : Math.max(...Y) + .5; } if (d.b) ra.set(new THREE.Vector3(40 * s, nan(7 * s, y)[1], x), new THREE.Vector3(-s, 0, 0)); else ra.set(new THREE.Vector3(...nan(x * s, y), 40), new THREE.Vector3(0, 0, -1)); const k = ra.intersectObjects(d.b ? [mat, co, toc] : [mat])[0]; if (!k) continue; const e = document.createElement('b'); e.className = 'vung' + (vung.chon >= 0 ? ' ro' : ''); e.textContent = vung.chon < 0 && d.nh ? d.t.split('.')[0] : d.t.replace(/ \(.*/, ''); nhan.append(e); tenVung.push({ e, b: d.b, tren: vung.dh.goc === 'tren', p: k.point.clone(), v: k.face.normal.clone(), s }); } }); ban = 1; }
  // px trên màn hình cho 1 đơn vị (khoảng 1 cm) ở tầm mặt
  const tiLe = () => Hh / (2 * Math.tan(may.fov * Math.PI / 360) * (XM - 6));
  // cỡ chấm (cm)
  const coCham = on => Math.min((on ? 7.5 : 5) / tiLe(), coGoc(on)), coGoc = on => on ? (tt.ds.length > 1 && !tt.all ? .26 : .192) : tt.all === 'nha' ? .132 : tt.all ? .082 : .15;
  const vC = new THREE.Vector3();
  function datCham(t) { const nho = coCham(false); dem.forEach((d, i) => { const on = d.n === tt.on, s = !thay(d) ? 1e-4 : on ? coCham(true) * (GIAM.matches ? 1 : 1 + .14 * Math.sin(t * .005)) : nho; nh.copy(may.position).sub(d.p).normalize(); vC.copy(d.v).addScaledVector(nh, hai2 ? 9 : 1.1).normalize(); q.setFromUnitVectors(Z, vC); m4.compose(d.p.clone().addScaledVector(vC, (on ? .2 : .055) + s * 1.38 * Math.sqrt(Math.max(0, 1 - vC.dot(d.v) ** 2))), q, new THREE.Vector3(s, s, s)); cham.setMatrixAt(i, m4); quanh.setMatrixAt(i, m4); cham.setColorAt(i, mau.set(on ? 0xd3261c : tt.canh.has(d.n) ? 0xd07a00 : 0x0b5d57)); quanh.setColorAt(i, mau.set(0xffffff)); }); for (const m of [cham, quanh]) { m.count = dem.length; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }

  // ---- động tác xoa mặt ----
  let dtac = null, dangLam = null, dtNhip = 0;

  // ---- máy quay ----
  const dk = new OrbitControls(cam, r.domElement); dk.enablePan = false; dk.enableDamping = true; dk.dampingFactor = .12; dk.minDistance = 48; dk.maxDistance = 345; dk.minPolarAngle = .55; dk.maxPolarAngle = 2.25; dk.rotateSpeed = .75;
  const GOC = new THREE.Vector3(0, 2.4, 3.4); dk.target.copy(GOC);
  let W = 1, Hh = 1, bay = null, xa = 60, tyDay = 1; const gocMax = { a: 1.66, p0: 1.25, p1: 1.85 }, tamDay = GOC.clone(), giuP = new THREE.Vector3(), giuU = new THREE.Vector3(), giuV = new THREE.Vector3();
  // Khung đầy đủ (tyDay, tamDay) là cỡ nhỏ nhất. Phóng to bao nhiêu thì kéo được bấy nhiêu, về cỡ đầy đủ thì hình tự nằm giữa.
  const gioiHan = (tg, d, rot) => { const D = xa * tyDay, h = D * Math.tan(cam.fov * Math.PI / 360), k = Math.max(0, 1 - d / D); giuP.set(1, 0, 0).applyQuaternion(rot); giuU.set(0, 1, 0).applyQuaternion(rot); giuV.copy(tg).sub(tamDay); let dx = 0, dy = 0; const x = giuV.dot(giuP), y = giuV.dot(giuU), mx = Math.min(h * cam.aspect, 11) * k, my = h * k * .9; dx = Math.max(-mx, Math.min(mx, x)) - x; dy = Math.max(-my, Math.min(my, y)) - y; return giuV.set(0, 0, 0).addScaledVector(giuP, dx).addScaledVector(giuU, dy); };
  const cuXa = () => Math.max(28.5 / (2 * Math.tan(cam.fov * Math.PI / 360)), 25 / (2 * Math.tan(cam.fov * Math.PI / 360) * cam.aspect));
  function co_() { const b = san.getBoundingClientRect(), cu = xa; W = b.width; Hh = b.height; if (!W || !Hh) return; r.setSize(W, Hh); cam.aspect = W / Hh; cam.updateProjectionMatrix(); xa = cuXa(); if (bay) bay.s1.radius *= xa / cu; else { const v = cam.position.clone().sub(dk.target); if (v.length() < 2) v.set(0, .03, 1); cam.position.copy(dk.target).add(v.setLength(cam.userData.ok ? v.length() * xa / cu : xa)); cam.userData.ok = 1; } if (caDau && le()) { tyDay = vuaDau(caDau > 1); if (bay) bay.s1.radius = xa * tyDay; else { const v = cam.position.clone().sub(dk.target); cam.position.copy(dk.target).add(v.setLength(xa * tyDay)); } } ban = 1; }
  let caDau = 0; // 1 mặt thẳng, 2 mặt nghiêng: đang xem cả đầu ở màn bộ huyệt, đổi cỡ khung thì canh lại
  let cho = 0; // hẹn giờ xoay sang bên, xem toiHuyet
  function toi(huong, ty = 1, tam = GOC) { clearTimeout(cho); const s0 = new THREE.Spherical().setFromVector3(cam.position.clone().sub(dk.target)), s1 = new THREE.Spherical().setFromVector3(huong); s1.radius = xa * ty; let d = s1.theta - s0.theta; d -= Math.PI * 2 * Math.round(d / (Math.PI * 2)); bay = { t: performance.now(), s0, s1, d, a: dk.target.clone(), b: tam.clone() }; const az = Math.abs(Math.atan2(Math.sin(s1.theta), Math.cos(s1.theta))); gocMax.a = Math.max(1.66, az + .2); gocMax.p0 = Math.min(1.25, s1.phi - .12); gocMax.p1 = Math.max(1.85, s1.phi + .12); if (GIAM.matches) bay.t -= 1e4; ban = 1; }
  // cả đầu cao 25 cm, ngang 21 cm nhìn thẳng, 27 cm nhìn nghiêng: nằm gọn trong phần trống
  const tamDau = () => dk.enablePan ? 6.1 : 4.8, vuaDau = b => { const l = le(), c = Hh / (2 * xa * Math.tan(cam.fov * Math.PI / 360)); return Math.max(c * 25 / Math.max(120, Hh - l[0] - l[1] - 8), c * (b ? 27 : 21) / W); };
  const v2 = new THREE.Vector2(), tam = new THREE.Vector3(), nh = new THREE.Vector3();
  const SAUTAI = new Set([15, 54, 55, 56, 200, 201, 202, 203, 204]); // chỉ hiện khi xoay ra phía sau tai
  const thay = d => nh.copy(may.position).sub(d.p).normalize().dot(d.v) > (SAUTAI.has(d.n) ? .8 : .16);
  const cham2 = { ONE: dk.touches.ONE, LEFT: dk.mouseButtons.LEFT };
  let ben = 0, xuong = null, khiCham = () => {}, khiVung = () => {}, chinhHuyet = null;
  r.domElement.addEventListener('pointerdown', e => { xuong = [e.clientX, e.clientY]; bay = null; clearTimeout(cho); });
  r.domElement.addEventListener('pointerup', e => { if (!xuong || Math.hypot(e.clientX - xuong[0], e.clientY - xuong[1]) > 7) return; const b = san.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    if (chinhHuyet) { ra.setFromCamera(v2.set(x / W * 2 - 1, 1 - y / Hh * 2), may); const k = ra.intersectObjects([mat, co])[0]; if (k) chinhHuyet(k.point.toArray(), k.face.normal.toArray()); return; }
    let g = null, gd = 26; for (const d of dem) { if (!thay(d)) continue; tam.copy(d.p).project(may); const l = Math.hypot((tam.x + 1) * W / 2 - x, (1 - tam.y) * Hh / 2 - y); if (l < gd) { gd = l; g = d; } } if (g) khiCham(g.n); else if (vung) { ra.setFromCamera(v2.set(x / W * 2 - 1, 1 - y / Hh * 2), may); const k = ra.intersectObjects([mat, co, toc])[0]; if (k) khiVung(soVung(k)); } });
  dk.addEventListener('change', () => { ban = 1; });
  const datNhan = (e, p, dy) => { tam.copy(p).project(may); e.style.display = ''; e.style.transform = `translate(${((tam.x + 1) * W / 2).toFixed(1)}px,${((1 - tam.y) * Hh / 2 + dy).toFixed(1)}px) translate(-50%,-50%)`; return [(tam.x + 1) * W / 2, (1 - tam.y) * Hh / 2]; };
  // Số nằm sát cạnh chấm: thử 8 hướng, chọn hướng không đè số hay chấm khác. Hết chỗ thì ẩn, phóng to sẽ hiện.
  const HUONG = [[1, 0], [-1, 0], [0, -1], [0, 1], [.8, -.8], [-.8, -.8], [.8, .8], [-.8, .8]];
  function veNhan() { if ($ben) $ben.style.opacity = Math.abs(dk.getAzimuthalAngle()) < .6 && cam.position.distanceTo(dk.target) > xa * .8 ? 1 : 0;
    const k = tiLe(), co = tt.all === 'nha' ? Math.max(9, Math.min(14, k * .32)) : tt.all ? Math.max(7, Math.min(11, k * .245)) : Math.max(10, Math.min(14, k * .34)), O = 24, o = new Map(), ds = [];
    const oCua = (a, b, c, d, f) => { for (let x = Math.floor(a / O); x <= Math.floor(c / O); x++) for (let y = Math.floor(b / O); y <= Math.floor(d / O); y++) if (f(x + ',' + y)) return true; return false; };
    const them = r => { oCua(...r, h => { (o.get(h) || o.set(h, []).get(h)).push(r); }); };
    const dung = (r, bo) => oCua(...r, h => (o.get(h) || []).some(q => q !== bo && q[0] < r[2] && q[2] > r[0] && q[1] < r[3] && q[3] > r[1]));
    for (const d of dem) { if (!thay(d)) { d.e.style.display = 'none'; continue; } tam.copy(d.p).project(may); const x = (tam.x + 1) * W / 2, y = (1 - tam.y) * Hh / 2; if (x < -20 || y < -20 || x > W + 20 || y > Hh + 20) { d.e.style.display = 'none'; continue; } const on = d.n === tt.on, r = coCham(on) * k * 1.38, q = [x - r, y - r, x + r, y + r]; them(q); ds.push({ d, x, y, r, q, on }); }
    ds.sort((a, b) => b.on - a.on || uuTien(a.d.n) - uuTien(b.d.n));
    // Huyệt đôi được xếp cùng lúc: số đối xứng hai bên và luôn cùng độ cao.
    const nhom = new Map(); for (const k of ds) (nhom.get(k.d.n) || nhom.set(k.d.n, []).get(k.d.n)).push(k);
    for (const g of nhom.values()) { g.sort((a, b) => a.x - b.x); const doi = g.length === 2, on = g[0].on, f0 = on ? Math.max(12, co * 1.12) : co; let f = f0, w, h; const doCo = s => { f = f0 * s; w = String(window.SO(g[0].d.n)).length * f * .6 + 1; h = f * .82; }; doCo(1);
      const o4 = (t, a, b) => { const cx = t.x + a * (t.r + w / 2 + (on ? 6 : 1)), cy = t.y + b * (t.r + h / 2 + 1); return [cx, cy, [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2]]; };
      const tim = () => { const thu = HUONG.map(([a, b]) => g.map((t, i) => o4(t, doi && !i ? -a : a, b))); if (doi) for (const [a, b] of HUONG) if (a) thu.push(g.map(t => o4(t, a, b)));
        return [thu.find(v => v.every((s, i) => !dung(s[2], g[i].q)) && !(doi && v[0][2][2] > v[1][2][0] && v[0][2][0] < v[1][2][2] && Math.abs(v[0][1] - v[1][1]) < h)), thu[0]]; };
      let [c, r0] = tim(); if (!c && !tt.all) for (const s of [.85, .7]) { doCo(on ? 1 : s); [c] = tim(); if (c) break; } if (!c && (on || !tt.all)) c = r0;
      g.forEach((t, i) => { const e = t.d.e; if (!c) { e.style.display = 'none'; return; } them(c[i][2]); e.style.display = ''; e.style.fontSize = f + 'px'; e.style.transform = `translate(${c[i][0].toFixed(1)}px,${c[i][1].toFixed(1)}px) translate(-50%,-50%)`; }); }
    const cv = Math.max(10.5, Math.min(17, k * .5)); for (const t of tenVung) { if ((t.b && !t.tren && cam.position.x * t.s < -4) || !(t.tren && ben > 0) && nh.copy(may.position).sub(t.p).normalize().dot(t.v) < .12) { t.e.style.display = 'none'; continue; } t.e.style.display = ''; t.e.style.fontSize = cv + 'px'; tam.copy(t.p).project(may); const x = (tam.x + 1) * W / 2, y = (1 - tam.y) * Hh / 2, w = t.e.offsetWidth, h = t.e.offsetHeight; let c = null; for (const [a, b] of [[0, 0], [0, .7], [0, -.7], [.5, 0], [-.5, 0], [0, 1.2], [0, -1.2]]) { const q = [x + a * w - w / 2, y + b * h - h / 2, x + a * w + w / 2, y + b * h + h / 2]; if (!dung(q)) { c = q; break; } } if (!c) { t.e.style.display = 'none'; continue; } them(c); t.e.style.transform = `translate(${c[0].toFixed(1)}px,${c[1].toFixed(1)}px)`; }
    if (luoi.visible) { const az = Math.abs(dk.getAzimuthalAngle()), gt = az < .38, gn = az > 1.3 && az < 1.85, sx = Math.sign(cam.position.x) || 1; luoi.userData.ngoai[0].visible = gt; luoi.userData.ngoai[1].visible = gn; luoi.userData.ngoai[1].scale.x = sx; luoi.userData.ngoai[2].visible = gt; luoi.userData.doc[0].visible = az < .95; luoi.userData.doc[1].visible = az > .25 && az < .95; luoi.userData.doc[2].visible = az >= .95; for (const k of tenTuyen) { if (k.goc === 't' ? !gt : !gn || (k.ben && k.ben !== sx)) k.e.style.display = 'none'; else { const [x, y] = datNhan(k.e, k.p, 0); if (k.so && (x > W - 15 || x < 15)) k.e.style.transform = `translate(${Math.max(15, Math.min(W - 15, x)).toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; } } } else for (const k of tenTuyen) k.e.style.display = 'none'; }
  function lap(t) { requestAnimationFrame(lap); if (document.hidden) return;
    if (bay) { let k = Math.min(1, (performance.now() - bay.t) / 750); k = k * k * (3 - 2 * k); const s = new THREE.Spherical(bay.s0.radius + (bay.s1.radius - bay.s0.radius) * k, bay.s0.phi + (bay.s1.phi - bay.s0.phi) * k, bay.s0.theta + bay.d * k); dk.target.lerpVectors(bay.a, bay.b, k); cam.position.setFromSpherical(s).add(dk.target); if (k >= 1) bay = null; ban = 1; }
    dk.maxDistance = bay ? 1e4 : xa * tyDay * 1.0005; dk.maxAzimuthAngle = bay ? Infinity : gocMax.a; dk.minAzimuthAngle = bay ? -Infinity : -gocMax.a; dk.minPolarAngle = bay ? .3 : gocMax.p0; dk.maxPolarAngle = bay ? 2.6 : gocMax.p1; dk.update(); if (hai2 && !bay) { const v = gioiHan(dk.target, cam.position.distanceTo(dk.target), cam.quaternion); if (v.lengthSq() > 1e-8) { dk.target.add(v); cam.position.add(v); ban = 1; } } const dap = (tt.on >= 0 || dangLam) && !GIAM.matches; if (dangLam && dap) dtac.nhip((performance.now() - dtNhip) / 1000); if (!ban && !dap) return; phang(); datCham(t); if (ban) { theo.position.copy(may.position).add(tam.set(0, 14, 0)); veNhan(); } uSoi.px.value = 2 * Math.tan(may.fov * Math.PI / 360) / (Hh * r.getPixelRatio()); canh2(); r.render(sc, may); ban = 0; }
  new ResizeObserver(co_).observe(san); co_(); xep(); requestAnimationFrame(lap);

  const api = {
    H, san, camera: cam, MAUV,
    kieu(b) { datKieu(b); dk.enableRotate = !b; dk.enablePan = b; dk.screenSpacePanning = true; dk.touches.ONE = b ? THREE.TOUCH.PAN : cham2.ONE; dk.mouseButtons.LEFT = b ? THREE.MOUSE.PAN : cham2.LEFT; },
    dongTac(i) { if (i < 0 && !dtac) return; dtac ||= taoDongTac(sc); dangLam = dtac.dat(i); dtNhip = performance.now() - (dangLam?.kieu === 'mot' ? 0 : 0); if (dangLam) toi(new THREE.Vector3(...dangLam.cam).normalize(), .98, new THREE.Vector3(0, dangLam.y ?? 1.6, dangLam.cam[2] < 0 || Math.abs(dangLam.cam[0]) > .5 ? 1 : 3.4)), tyDay = .98, tamDay.copy(bay.b); ban = 1; },
    vung(dh, chon = -1) { const cu = vung; vung = dh ? { dh, chon } : null; for (const l of lopVung) l.visible = !!dh; bui.visible = !dh?.hai; if (dh && (cu?.dh !== dh || cu.chon !== chon)) veVung(dh, chon); }, khiVung(f) { khiVung = f; },
    hien(ds, on = -1, canh = [], all = false) { tt = { ds, on, canh: new Set(canh), all }; xep(); },
    nhin(kieu, ty = 1) { const v = this.nhin_(kieu, ty); if (bay) { tyDay = bay.s1.radius / xa; tamDay.copy(bay.b); } return v; },
    nhin_(kieu, ty = 1) { if (le() && (kieu === 'thang' || kieu === 'nghieng')) { ben = kieu === 'nghieng' ? -ben || 1 : 0; caDau = ben ? 2 : 1; return toi(ben ? new THREE.Vector3(ben, 0, .001) : new THREE.Vector3(0, .02, 1), vuaDau(ben), new THREE.Vector3(0, tamDau(), ben ? (luoi.visible ? 3.9 : 1.6) : 3.4)); } caDau = 0; if (kieu === 'tren') { ben = 1; return toi(new THREE.Vector3(.85, .8, .28), ty * 1.12, new THREE.Vector3(0, 5.5, 1.5)); } if (kieu === 'ben' || kieu === 'cheo') { ben = kieu === 'ben' ? 1 : 0; return toi(kieu === 'ben' ? new THREE.Vector3(1, .06, .16) : new THREE.Vector3(.85, .06, .8), ty * (kieu === 'ben' ? 1.12 : .95), kieu === 'ben' ? new THREE.Vector3(0, 3.5, 1.2) : new THREE.Vector3(1, 3.6, 3)); } ben = kieu === 'nghieng' ? -ben || 1 : 0; toi(kieu === 'nghieng' ? new THREE.Vector3(ben, 0, .001) : new THREE.Vector3(0, .02, 1), kieu === 'nghieng' && luoi.visible ? ty * 1.04 : ty, kieu === 'nghieng' ? new THREE.Vector3(0, 2.4, luoi.visible ? 3.2 : 1.6) : vung ? new THREE.Vector3(0, .35, 3.4) : tt.all === 'nha' ? new THREE.Vector3(0, 1.9, 3.4) : tt.all || tt.ds.length > 1 ? new THREE.Vector3(0, 1.2, 3.4) : GOC); },
    toiHuyet(n, ben, ty = .62, keo = .55) { const c = cot(n, ben); if (!c.length) return; caDau = 0; tyDay = Math.max(ty, .9); tamDay.copy(GOC); tamDay.y = 1.6; const cu = cam.position.clone().sub(dk.target).normalize(); const d = c.sort((a, b) => b.v.dot(cu) - a.v.dot(cu))[0]; // huyệt nằm bên mặt: dừng ở mặt thẳng cho thấy chỗ, rồi xoay hẳn sang mặt nghiêng; đang nhìn đúng bên đó thì khỏi quay lại
      if (Math.abs(d.p.x) > 5.8 || Math.abs(d.p.x) > 4.5 && d.v.z < .5) { const s = Math.sign(d.p.x), az = dk.getAzimuthalAngle(), thang = Math.abs(az) < .12, sau = SAUTAI.has(d.n) && d.n !== 204, kia = () => { ben = s; toi(sau ? new THREE.Vector3(s, .02, -.62).normalize() : new THREE.Vector3(s, .02, .16).normalize(), ty, new THREE.Vector3(0, 2, 1.6).lerp(d.p, keo)); };
        if (az * s > .9) return kia(); toi(new THREE.Vector3(0, .02, 1), le() ? vuaDau(0) : Math.max(ty, .9), new THREE.Vector3(0, le() ? tamDau() : 1.6, 3.4)); cho = setTimeout(kia, thang ? 1000 : 1650); return; }
      const h = d.v.clone(); h.y *= .45; if (d.v.z > .5 && d.v.y > -.75) h.set(0, .02, 1); if (le() && h.z > .9) { caDau = 1; tyDay = vuaDau(0); tamDay.set(0, tamDau(), 3.4); return toi(h.normalize(), tyDay, tamDay.clone()); } toi(h.normalize(), ty, new THREE.Vector3(0, tt.ds.length > 1 ? .7 : 2.4, 3.4).lerp(new THREE.Vector3(c.length > 1 && d.v.z > .55 ? 0 : d.p.x, d.p.y, d.p.z), keo)); },
    goc(d, ty = 1) { toi(new THREE.Vector3(Math.sin(d / 57.3), .02, Math.cos(d / 57.3)), ty); tyDay = ty; tamDay.copy(GOC); },
    luoi(b) { luoi.visible = b; ban = 1; }, khiCham(f) { khiCham = f; }, chinh(f) { chinhHuyet = f; r.domElement.style.cursor = f ? 'crosshair' : ''; },
    dat(n, p, v) { const h = H.get(n), k = PC(p[2]), x = h.ben === 'G' ? 0 : Math.abs(p[0] / k), y = 1 + (p[1] - 1) / k, vx = h.ben === 'G' ? 0 : Math.abs(v[0]); h.vt = [[x, y, p[2], vx, v[1], v[2]], [-x, y, p[2], -vx, v[1], v[2]]]; xep(); }, traLai(n) { H.get(n).vt = null; xep(); }
  };
  return api;
}
