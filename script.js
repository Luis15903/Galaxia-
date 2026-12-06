const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(hover: none)').matches;   // celular o tablet
let W, H, DPR, bg, galImg, galS, stars = [], mx = 0, my = 0, tx = 0, ty = 0;
let tex = null, comets = [], meteors = [], last = 0, nextMeteor = 2, SX = 0, SY = 0;
let zt = 0, zdir = 0, belt = [], GX = 0, GY = 0, GK = 1, GALS = [], curG = null, GLAB = '', SYS = {}, nebs = [];
const rnd = (a, b) => a + Math.random() * (b - a);
const gauss = () => { let s = 0; for (let i = 0; i < 4; i++) s += Math.random(); return (s - 2) / .58; };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function blob(g, x, y, r, col, a){
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${col},${a})`);
  gr.addColorStop(.4, `rgba(${col},${a * .35})`);
  gr.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
}

/* ---------- ruido 3D procedural ---------- */
function h3(x, y, z){
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
function n3(x, y, z){
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  let fx = x - ix, fy = y - iy, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(h3(ix, iy, iz), h3(ix + 1, iy, iz), fx), l(h3(ix, iy + 1, iz), h3(ix + 1, iy + 1, iz), fx), fy),
    l(l(h3(ix, iy, iz + 1), h3(ix + 1, iy, iz + 1), fx), l(h3(ix, iy + 1, iz + 1), h3(ix + 1, iy + 1, iz + 1), fx), fy), fz);
}
function fbm(x, y, z, o = 5){
  let a = .5, s = 0;
  for (let i = 0; i < o; i++){ s += a * n3(x, y, z); x *= 2.03; y *= 2.03; z *= 2.03; a *= .5; }
  return s;
}

/* ---------- galaxia espiral (se dibuja una vez, de frente) ---------- */
function buildGalaxy(){
  galS = Math.round(Math.min(1400, Math.max(W, H) * 1.3 * Math.min(DPR, 1.5)));
  galImg = document.createElement('canvas'); galImg.width = galImg.height = galS;
  const g = galImg.getContext('2d'), S = galS, C = S / 2, u = S / 1300;
  const th = (r, arm) => arm * Math.PI + 2.7 * Math.log(1 + r * 8);
  g.globalCompositeOperation = 'lighter';
  blob(g, C, C, C * .95, '120,150,255', .07);
  for (let i = 0; i < 1800; i++){            // neblina azul a lo largo de los brazos
    const r = Math.random() * .92 + .04, a = th(r, i % 2) + gauss() * .2;
    blob(g, C + Math.cos(a) * r * C, C + Math.sin(a) * r * C, rnd(.03, .09) * C, r < .28 ? '255,185,130' : '105,145,255', rnd(.012, .03));
  }
  blob(g, C, C, C * .38, '255,195,135', .32);
  blob(g, C, C, C * .15, '255,225,185', .6);
  g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 4500; i++){            // franjas de polvo en el borde interior de cada brazo
    const r = .1 + Math.random() * .8, a = th(r, i % 2) + gauss() * .06 - .17;
    blob(g, C + Math.cos(a) * r * C, C + Math.sin(a) * r * C, rnd(.008, .035) * C, '14,7,9', rnd(.03, .08));
  }
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 85000; i++){           // estrellas
    let r, a;
    if (Math.random() < .7){ r = Math.pow(Math.random(), 1.5) * .97 + .01; a = th(r, i % 2) + gauss() * (.1 + .25 * r); }
    else { r = Math.min(.98, -Math.log(1 - Math.random() * .97) * .26); a = rnd(0, 6.283); }
    const x = C + Math.cos(a) * r * C, y = C + Math.sin(a) * r * C;
    const c = r < .2 ? '255,215,170' : r < .5 ? '255,238,222' : '175,200,255';
    if (r > .2 && Math.random() < .03) blob(g, x, y, rnd(2, 6) * u + 1, '255,95,160', .5);   // regiones HII
    else if (r > .3 && Math.random() < .01) blob(g, x, y, rnd(2, 4) * u + 1, '150,190,255', .6);
    g.fillStyle = `rgba(${c},${rnd(.15, .7) * (1 - r * .35)})`;
    const s = Math.random() < .04 ? 2 * u + 1 : u + .4;
    g.fillRect(x, y, s, s);
  }
}

/* ---------- fondo ---------- */
function buildBackground(){
  bg = document.createElement('canvas'); bg.width = W * DPR; bg.height = H * DPR;
  const g = bg.getContext('2d'); g.scale(DPR, DPR);
  const lg = g.createLinearGradient(0, 0, W * .3, H);
  lg.addColorStop(0, '#060a24'); lg.addColorStop(.5, '#080d36'); lg.addColorStop(1, '#040824');
  g.fillStyle = lg; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'lighter';
  blob(g, W * .75, H * .1, W * .6, '200,60,170', .09);
  blob(g, W * .1, H * .15, W * .5, '50,90,255', .12);
  blob(g, W * .5, H * .95, W * .8, '30,80,230', .2);
  blob(g, W * .95, H * .7, W * .5, '90,60,220', .1);
  for (let i = 0; i < 60; i++) blob(g, rnd(0, W), rnd(0, H), rnd(.1, .3) * W, i % 2 ? '60,90,255' : '170,70,200', rnd(.01, .035));
  for (let i = 0; i < 3500; i++){
    g.fillStyle = `rgba(255,255,255,${Math.random() ** 2 * .6})`;
    g.fillRect(Math.random() * W, Math.random() * H, .9, .9);
  }
}

/* ---------- planeta que gira: mapa de superficie continuo + iluminación fija ---------- */
function makeTex(){
  const TW = 512, TH = 256, alb = new Uint8ClampedArray(TW * TH * 3), cl = new Uint8ClampedArray(TW * TH), lt = new Uint8ClampedArray(TW * TH);
  for (let v = 0; v < TH; v++){
    const lat = (v / TH - .5) * Math.PI, cy = Math.cos(lat), sy = Math.sin(lat);
    for (let u = 0; u < TW; u++){
      const lon = u / TW * 6.2832, X = cy * Math.sin(lon) * 2.2 + 4, Y = sy * 2.2 + 2.8, Z = cy * Math.cos(lon) * 2.2;
      const h = fbm(X, Y, Z, 6), p = v * TW + u;
      let col;
      if (h > .55){
        const e = clamp((h - .55) * 4), dry = clamp((fbm(X * .7 + 20, Y * .7, Z * .7, 3) - .45) * 4);
        col = mix(mix([46, 92, 48], [196, 165, 105], dry), [120, 105, 85], e);
        if (fbm(X * 8, Y * 8, Z * 8, 2) > .72) lt[p] = 255;
      } else col = mix([30, 100, 190], [8, 30, 100], clamp((.55 - h) * 3));
      col = mix(col, [240, 245, 250], clamp((Math.abs(sy) - .84) * 9));
      alb[p * 3] = col[0]; alb[p * 3 + 1] = col[1]; alb[p * 3 + 2] = col[2];
      cl[p] = clamp((fbm(X * 1.8 + 9, Y * 1.8, Z * 1.8, 5) - .5) * 4) * .85 * 255;
    }
  }
  return {TW, TH, alb, cl, lt};
}
/* ---------- texturas de cuerpos (mapas equirectangulares continuos) ---------- */
function mkTex(kind, seed, c1, c2, f){
  const TW = 256, TH = 128, alb = new Uint8ClampedArray(TW * TH * 3), z0 = new Uint8ClampedArray(TW * TH);
  for (let v = 0; v < TH; v++){
    const lat = (v / TH - .5) * Math.PI, cy = Math.cos(lat), sy = Math.sin(lat);
    for (let u = 0; u < TW; u++){
      const lon = u / TW * 6.2832, X = cy * Math.sin(lon) * 2.2 + seed, Y = sy * 2.2 + seed * .7, Z = cy * Math.cos(lon) * 2.2, p = v * TW + u;
      let col;
      if (kind === 'bands') col = mix(c1, c2, clamp(Math.sin(sy * f + fbm(X * 1.5, Y * 5, Z * 1.5, 4) * 5) * .5 + .5));
      else if (kind === 'swirl') col = mix(c1, c2, clamp(fbm(X * 1.3, Y * 3, Z * 1.3, 5) * 1.6 - .1));
      else if (kind === 'sun'){
        col = mix(c1, c2, fbm(X * 4, Y * 4, Z * 4, 5));
        if (fbm(X * 1.2 + 7, Y * 1.2, Z * 1.2, 3) > .66) col = mix(col, [90, 30, 0], .6);
      } else {
        const k = .3 + .7 * fbm(X * 1.5, Y * 1.5, Z * 1.5, 5);
        col = mix(c1, c2 || c1, fbm(X * .8 + 5, Y * .8, Z * .8, 3));
        col = [col[0] * k, col[1] * k, col[2] * k];
        if (kind === 'rock' && Math.abs(n3(X * 6, Y * 6, Z * 6) - .5) < .05) col = [col[0] * .65, col[1] * .65, col[2] * .65];
        if (kind === 'mars') col = mix(col, [240, 240, 245], clamp((Math.abs(sy) - .9) * 14));
      }
      alb[p * 3] = col[0]; alb[p * 3 + 1] = col[1]; alb[p * 3 + 2] = col[2];
    }
  }
  return {TW, TH, alb, cl: z0, lt: z0};
}
function makePlanet(R, T, tilt, ac){
  const S = Math.ceil(R * 2 + 2), n = S * S, c2 = document.createElement('canvas');
  c2.width = c2.height = S;
  const g = c2.getContext('2d'), im = g.createImageData(S, S);
  const P = {T, ac, R, S, cv: c2, g, im, n, lon: new Float32Array(n), row: new Uint16Array(n), nx: new Float32Array(n), ny: new Float32Array(n), nz: new Float32Array(n), rim: new Float32Array(n), al: new Uint8ClampedArray(n)};
  const ct = Math.cos(tilt), st = Math.sin(tilt);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++){
    const p = j * S + i, x = (i - S / 2 + .5) / R, y = (j - S / 2 + .5) / R, r2 = x * x + y * y;
    if (r2 > 1.02) continue;
    const z = Math.sqrt(Math.max(0, 1 - r2)), qx = x * ct + y * st, qy = -x * st + y * ct;   // eje inclinado
    P.lon[p] = Math.atan2(qx, z);
    P.row[p] = clamp((Math.asin(clamp(qy, -1, 1)) / Math.PI + .5) * T.TH, 0, T.TH - 1) | 0;
    P.nx[p] = x; P.ny[p] = y; P.nz[p] = z; P.rim[p] = Math.pow(1 - z, 2.6);
    P.al[p] = clamp((1 - Math.sqrt(r2)) * R / 1.4 + .5) * 255;
  }
  return P;
}
// la iluminación se recalcula en cada cuadro: la luz (lx,ly,lz) cambia según la posición orbital
function spinPlanet(P, spin, lx, ly, lz){
  const d = P.im.data, X = P.T, TW = X.TW, alb = X.alb, cl = X.cl, lt = X.lt, T = 1 / 6.2832, ac = P.ac;
  for (let p = 0; p < P.n; p++){
    const a = P.al[p], k = p * 4;
    if (!a){ d[k + 3] = 0; continue; }
    let u = (P.lon[p] - spin) * T; u -= Math.floor(u);
    let w = (P.lon[p] - spin * 1.04) * T; w -= Math.floor(w);
    const ri = P.row[p] * TW, ai = ri + (u * TW | 0), c = cl[ri + (w * TW | 0)] / 255;
    const nd = P.nx[p] * lx + P.ny[p] * ly + P.nz[p] * lz, dif = clamp((nd + .08) / .6);
    const lit = .012 + dif * 1.15, at = P.rim[p] * (.12 + 1.4 * clamp(nd + .35));
    const night = lt[ai] && nd < .03 ? .8 * (1 - dif) * (1 - c) : 0;
    const r = alb[ai * 3] * (1 - c) + 246 * c, gg = alb[ai * 3 + 1] * (1 - c) + 249 * c, b = alb[ai * 3 + 2] * (1 - c) + 255 * c;
    d[k] = r * lit + ac[0] * at + 255 * night;
    d[k + 1] = gg * lit + ac[1] * at + 205 * night;
    d[k + 2] = b * lit + ac[2] * at + 120 * night;
    d[k + 3] = a;
  }
  P.g.putImageData(P.im, 0, 0);
}

/* ---------- cometas y estrellas fugaces ---------- */
function newComet(fx, fy, dir){
  const x = fx * W, y = fy * H, dx = SX - x, dy = SY - y, d = Math.hypot(dx, dy), sp = Math.min(W, H) * .03;
  const parts = [];
  for (let i = 0; i < 80; i++) parts.push({t: Math.pow(Math.random(), 1.3), o: gauss(), a: Math.random()});
  return {x, y, vx: (dx * .4 - dy * .9 * dir) / d * sp, vy: (dy * .4 + dx * .9 * dir) / d * sp, s: 1 + dir * .25, parts};
}
function drawComets(dt){
  const sx = SX, sy = SY, m = Math.min(W, H);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < comets.length; i++){
    const c = comets[i]; c.x += c.vx * dt; c.y += c.vy * dt;
    const x = c.x - mx * 26, y = c.y - my * 26, dx = x - sx, dy = y - sy, d = Math.hypot(dx, dy);
    if (d < m * .13 || x < -W * .2 || x > W * 1.2 || y < -H * .2 || y > H * 1.2){
      comets[i] = newComet(Math.random() < .5 ? rnd(.02, .2) : rnd(.8, .98), rnd(.05, .9), Math.random() < .5 ? 1 : -1);
      continue;
    }
    const ux = dx / d, uy = dy / d, curve = -Math.sign(ux * c.vy - uy * c.vx) || 1;   // la cola siempre apunta lejos del sol
    const len = m * (.14 + .22 * clamp(1 - d / (m * .9))), s = c.s * (m / 700 + .5);
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(dy, dx));
    let g = ctx.createLinearGradient(0, 0, len * 1.3, 0);                              // cola de iones: recta y azul
    g.addColorStop(0, 'rgba(130,200,255,.6)'); g.addColorStop(1, 'rgba(80,140,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(len * 1.3, -len * .03); ctx.lineTo(len * 1.3, len * .03); ctx.lineTo(0, s); ctx.fill();
    g = ctx.createLinearGradient(0, 0, len, 0);                                        // cola de polvo: curva y cálida
    g.addColorStop(0, 'rgba(255,235,200,.35)'); g.addColorStop(1, 'rgba(255,200,150,0)');
    ctx.strokeStyle = g; ctx.lineCap = 'round';
    for (let k = 0; k < 3; k++){
      ctx.lineWidth = s * (7 - k * 2); ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(len * .5, curve * len * .03 * (k + 1), len * .95, curve * len * (.1 + k * .03)); ctx.stroke();
    }
    for (const q of c.parts){
      const ion = q.a < .5, a = (1 - q.t) * .8, px = q.t * len * (ion ? 1.3 : .95);
      const py = ion ? q.o * q.t * len * .03 : curve * q.t * q.t * len * .12 + q.o * q.t * len * .03;
      ctx.fillStyle = ion ? `rgba(170,215,255,${a})` : `rgba(255,235,205,${a})`;
      ctx.fillRect(px, py, 1.2, 1.2);
    }
    ctx.restore();
    blob(ctx, x, y, s * 10, '150,210,255', .45);
    blob(ctx, x, y, s * 3.5, '230,245,255', .9);
  }
  ctx.globalCompositeOperation = 'source-over';
}
function drawMeteors(dt){
  nextMeteor -= dt;
  if (nextMeteor < 0 && meteors.length < 2){
    nextMeteor = rnd(3, 8); const a = rnd(.35, .6);
    meteors.push({x: rnd(.3, 1) * W, y: rnd(0, .35) * H, vx: -Math.cos(a) * W * .9, vy: Math.sin(a) * W * .9, life: 0, max: rnd(.5, .9)});
  }
  ctx.globalCompositeOperation = 'lighter';
  for (let i = meteors.length - 1; i >= 0; i--){
    const q = meteors[i]; q.life += dt; q.x += q.vx * dt; q.y += q.vy * dt;
    if (q.life > q.max){ meteors.splice(i, 1); continue; }
    const f = Math.sin(q.life / q.max * Math.PI), x2 = q.x - q.vx * .09, y2 = q.y - q.vy * .09;
    const g = ctx.createLinearGradient(q.x, q.y, x2, y2);
    g.addColorStop(0, `rgba(255,255,255,${f})`); g.addColorStop(1, 'rgba(150,190,255,0)');
    ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(x2, y2); ctx.stroke();
    blob(ctx, q.x, q.y, 6, '255,255,255', .6 * f);
  }
  ctx.globalCompositeOperation = 'source-over';
}

/* ---------- escena ---------- */
const palette = [[170, 195, 255], [255, 255, 255], [255, 240, 210], [255, 200, 150]];
// o: órbita (fracción del radio), per: periodo (s), spin: giro propio (rad/s), r: tamaño, tilt: inclinación del eje
// moons: lunas {o: distancia en radios, per: periodo, r: tamaño relativo, ph: fase, c: color}
const SPECS = [
  {n: 'Mercurio', o: .16, per: 14, spin: .6, r: .009, tilt: .03, mk: () => mkTex('rock', 1, [150, 140, 130], [110, 100, 95]), ac: [0, 0, 0]},
  {n: 'Venus', o: .23, per: 22, spin: -.3, r: .017, tilt: .05, mk: () => mkTex('swirl', 2, [200, 160, 90], [245, 220, 160]), ac: [200, 170, 90]},
  {n: 'Tierra', o: .30, per: 32, spin: 2, r: .018, tilt: .41, earth: 1, ac: [70, 130, 255], moons: [{o: 2.7, per: 4.8, r: .27, ph: 0, tex: 1}]},
  {n: 'Marte', o: .37, per: 45, spin: 1.8, r: .013, tilt: .44, mk: () => mkTex('mars', 4, [165, 80, 45], [210, 130, 85]), ac: [200, 110, 70],
    moons: [{o: 2.2, per: 3, r: .22, ph: 0, c: '170,150,130'}, {o: 3.2, per: 5.5, r: .16, ph: 2, c: '150,140,130'}]},
  {n: 'Júpiter', o: .56, per: 80, spin: 4, r: .05, tilt: .05, mk: () => mkTex('bands', 5, [225, 200, 165], [160, 105, 70], 24), ac: [150, 120, 90],
    moons: [{o: 1.7, per: 3.5, r: .09, ph: 0, c: '255,220,120'}, {o: 2.1, per: 5, r: .08, ph: 1.5, c: '230,215,190'}, {o: 2.6, per: 8, r: .12, ph: 3, c: '200,190,175'}, {o: 3.2, per: 13, r: .11, ph: 4.5, c: '150,135,120'}]},
  {n: 'Saturno', o: .69, per: 120, spin: 3.6, r: .043, tilt: .47, ring: 1, mk: () => mkTex('bands', 6, [235, 215, 165], [185, 155, 105], 14), ac: [150, 130, 90],
    moons: [{o: 2.6, per: 7, r: .07, ph: 1, c: '210,210,215'}, {o: 3.2, per: 12, r: .13, ph: 0, c: '230,170,90'}, {o: 3.7, per: 18, r: .08, ph: 3, c: '190,185,180'}]},
  {n: 'Urano', o: .81, per: 180, spin: -2.2, r: .028, tilt: 1.7, mk: () => mkTex('bands', 7, [150, 215, 225], [120, 190, 210], 6), ac: [90, 180, 210],
    moons: [{o: 2.2, per: 8, r: .12, ph: 0, c: '190,205,215'}, {o: 2.9, per: 12, r: .1, ph: 2.5, c: '170,180,190'}]},
  {n: 'Neptuno', o: .9, per: 240, spin: 2.6, r: .027, tilt: .5, mk: () => mkTex('bands', 8, [60, 100, 230], [40, 70, 190], 10), ac: [60, 100, 255],
    moons: [{o: 2.3, per: 7, r: .14, ph: 1, c: '215,200,205'}]},
  {n: 'Ariana', o: 1, per: 140, spin: 0, r: .03, tilt: 0, heart: 1, ac: [255, 100, 160]}
];
const SPECS2 = [   // la otra galaxia
  {n: 'Ariana', o: .2, per: 16, spin: 0, r: .045, tilt: 0, heart: 1, ac: [255, 100, 160]},
  {n: 'Luis', o: .36, per: 26, spin: 2.2, r: .024, tilt: .3, mk: () => mkTex('bands', 21, [120, 170, 255], [230, 240, 255], 12), ac: [100, 150, 255], moons: [{o: 2.4, per: 4, r: .25, ph: 0, c: '200,200,210'}]},
  {n: 'Luky', o: .5, per: 38, spin: 1.7, r: .026, tilt: .2, mk: () => mkTex('swirl', 22, [60, 160, 110], [190, 235, 170]), ac: [90, 200, 140]},
  {n: 'Tom1', o: .64, per: 55, spin: 2.6, r: .032, tilt: .1, mk: () => mkTex('mars', 23, [210, 110, 40], [240, 170, 90]), ac: [255, 150, 80], moons: [{o: 2.3, per: 5, r: .2, ph: 1, c: '200,170,140'}, {o: 3, per: 9, r: .14, ph: 3, c: '180,150,130'}]},
  {n: 'Tom2', o: .78, per: 78, spin: 3, r: .04, tilt: .4, mk: () => mkTex('bands', 24, [170, 110, 220], [240, 200, 250], 16), ac: [190, 130, 255], moons: [{o: 2, per: 6, r: .12, ph: 0, c: '230,200,255'}]},
  {n: 'Scan', o: .92, per: 105, spin: 3.4, r: .042, tilt: .45, ring: 1, mk: () => mkTex('bands', 25, [90, 210, 210], [200, 245, 235], 14), ac: [100, 220, 220], moons: [{o: 3, per: 10, r: .1, ph: 2, c: '200,235,235'}]}
];
let sys = null;
const TC = {}, getTex = (k, f) => TC[k] || (TC[k] = f());

function build(){
  stars = [];
  const n = Math.floor(W * H / 2600);
  for (let i = 0; i < n; i++){
    const m = Math.pow(Math.random(), 4);
    stars.push({x: Math.random(), y: Math.random(), m, c: palette[Math.random() * 4 | 0], p: rnd(0, 6.28), v: rnd(.4, 1.6), d: rnd(.2, 1)});
  }
  buildGalaxy(); layoutGals(); buildNebs();
  SYS = {}; setTimeout(() => { SYS.sol = SYS.sol || buildSys('sol'); }, 300); setTimeout(() => { SYS.ari = SYS.ari || buildSys('ari'); }, 900);
}
function buildSys(id){
  if (!tex) tex = makeTex();
  const ari = id === 'ari', sp = ari ? SPECS2 : SPECS, ratio = clamp(H / W * .5, .4, .9), RM = Math.min(W * .43, H * .45 / ratio);
  const RS = RM * (W < 520 ? .1 : .075), rp = (R, k = 1.3) => clamp(R * k * DPR, 8, 90);
  const planets = sp.map((q, i) => {
    const R = Math.max(q.r * RM * 2.6, W < 520 ? 6 : 4.5);
    return {s: q, R, ph: i * 1.9 + .5, P: q.heart ? null : makePlanet(rp(R), q.earth ? tex : getTex(q.n, q.mk), q.tilt, q.ac)};
  });
  const bl = [];
  if (!ari) for (let i = 0; i < 480; i++){ const o = rnd(.43, .47); bl.push({a: rnd(0, 6.28), o, s: Math.random() < .15 ? 1.6 : 1, w: 6.2832 / (70 + (o - .43) * 300) * rnd(.92, 1.08)}); }
  return {ratio, RM, RS, planets, belt: bl,
    gl: ari ? ['255,80,150', '255,130,190', '255,190,230'] : ['255,110,40', '255,150,60', '255,200,120'],
    sun: makePlanet(rp(RS, 1.1), getTex('sol' + id, () => ari ? mkTex('sun', 3, [255, 90, 160], [255, 225, 240]) : mkTex('sun', 3, [255, 120, 20], [255, 235, 130])), .1, [0, 0, 0]),
    moon: makePlanet(rp((ari ? 8 : planets[2].R) * .27), getTex('luna', () => mkTex('rock', 11, [175, 168, 160], [120, 115, 110])), .2, [0, 0, 0])};
}
function enterSys(g){
  curG = g; sys = SYS[g.id] || (SYS[g.id] = buildSys(g.id)); belt = sys.belt;
  SX = W * .5; SY = H * .5; comets = [newComet(.2, .18, 1), newComet(.85, .82, -1)];
  zdir = 1; ensureMusic(); if (reduce) frame(0);
}
function setGal(g){ GX = g.x; GY = g.y; GK = g.k; galImg = g.img; TILT = g.tilt; YR = g.yr; MA = g.ma; GR = g.gr; GLAB = g.lab; }
function recolor(src){      // la segunda galaxia: mismos astros, colores invertidos (núcleo menta, brazos rosados)
  const c = document.createElement('canvas'); c.width = c.height = src.width;
  const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(src, 0, 0);
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data;
  for (let i = 0; i < d.length; i += 4){ const r = d[i], gg = d[i + 1], b = d[i + 2]; d[i] = b; d[i + 1] = r; d[i + 2] = gg; }
  g.putImageData(im, 0, 0); return c;
}
function layoutGals(){
  const port = H > W * 1.1, D = port ? Math.min(W * 1.15, H * .46) : Math.min(W * .6, H * .95), d2 = D * .62;
  GALS = [
    {id: 'sol', lab: 'Sistema Solar', img: galImg, x: port ? W * .5 : W * .32, y: port ? H * .3 : H * .5, k: D / galS, tilt: -.5, yr: .58, ma: 4.9, gr: .00003},
    {id: 'ari', lab: 'Sistema Ariana', img: recolor(galImg), x: port ? W * .55 : W * .76, y: port ? H * .74 : H * .55, k: d2 / galS, tilt: .45, yr: .62, ma: 3.9, gr: -.000035}
  ];
  curG = GALS[0];
}
function buildNebs(){        // nebulosas de fondo: ruido fractal con degradados de color
  nebs = [[[255, 60, 170], [90, 60, 255], [40, 120, 255]], [[255, 120, 190], [60, 220, 200], [150, 80, 255]]].map((cols, k) => {
    const w = Math.ceil(W / 5), h = Math.ceil(H / 5), c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++){
      const x = i / h * 2.2 + k * 9, y = j / h * 2.2, n = fbm(x, y, k * 3.1, 5), m = fbm(x + 5, y + 7, 2, 4);
      const cm = mix(mix(cols[0], cols[1], clamp(m * 1.6 - .2)), cols[2], clamp(n * 1.5 - .5)), q = (j * w + i) * 4;
      d[q] = cm[0]; d[q + 1] = cm[1]; d[q + 2] = cm[2]; d[q + 3] = Math.pow(clamp((n - .38) * 2.4), 1.7) * 150;
    }
    g.putImageData(im, 0, 0); return c;
  });
}
function drawNebs(e){
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  nebs.forEach((c, k) => {
    ctx.globalAlpha = Math.max(0, .35 + (curG && curG.id === (k ? 'ari' : 'sol') ? .35 : -.3) * e);
    ctx.drawImage(c, -W * .075 + mx * 14, -H * .075 + my * 14, W * 1.15, H * 1.15);
  });
  ctx.restore();
}
// constelación de Escorpio (estrellas aproximadas); Antares, el corazón, en rojo
const SCO = [[.18, .06], [.30, .04], [.24, .16], [.30, .30], [.34, .36], [.38, .43], [.42, .58], [.44, .68], [.52, .76], [.62, .84], [.74, .88], [.82, .82], [.88, .74], [.82, .68], [.78, .75]];
const SCOL = [[0, 2], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 14]];
function drawScorpio(t){
  const sm = W < 520, sz = sm ? Math.min(W * .3, H * .18) : Math.min(W * .5, H * .34), ox = W - sz - Math.max(14, W * .04), oy = sm ? 52 : Math.max(64, H * .07), P = SCO.map(q => [ox + q[0] * sz, oy + q[1] * sz * 1.15]);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(180,200,255,.3)'; ctx.lineWidth = 1; ctx.beginPath();
  for (const [a, b] of SCOL){ ctx.moveTo(P[a][0], P[a][1]); ctx.lineTo(P[b][0], P[b][1]); }
  ctx.stroke();
  P.forEach((q, i) => {
    const an = i === 4, tw = .75 + .25 * Math.sin(t * .002 + i * 1.7);
    blob(ctx, q[0], q[1], an ? 16 : 7, an ? '255,110,80' : '200,220,255', (an ? .9 : .7) * tw);
    ctx.fillStyle = `rgba(255,255,255,${tw})`; ctx.fillRect(q[0] - 1, q[1] - 1, an ? 3 : 2, an ? 3 : 2);
  });
  ctx.globalCompositeOperation = 'source-over'; ctx.font = 'italic 12px system-ui, sans-serif'; ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(200,215,255,.55)'; ctx.fillText('Escorpio', ox + sz, oy + sz * 1.15 + 22);
  ctx.restore();
}
function hint(txt, y, a){ ctx.font = '600 13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = `rgba(200,215,255,${a})`; ctx.fillText(txt, W / 2, y); }
function heartPath(g, x, y, s){
  g.beginPath(); g.moveTo(x, y + s * .9);
  g.bezierCurveTo(x - s * 1.25, y + s * .2, x - s * 1.05, y - s * .95, x, y - s * .35);
  g.bezierCurveTo(x + s * 1.05, y - s * .95, x + s * 1.25, y + s * .2, x, y + s * .9);
  g.closePath();
}
function drawHeart(g, x, y, s, t, L){     // planeta-corazón que gira como una moneda
  const w = .45 + .55 * Math.abs(Math.cos(t * .0012));
  g.save(); g.translate(x, y); g.scale(w, 1);
  g.shadowColor = 'rgba(255,90,150,.95)'; g.shadowBlur = s * 1.1;
  const gr = g.createRadialGradient(L[0] * s * .45, L[1] * s * .45 - s * .1, s * .08, 0, 0, s * 1.25);
  gr.addColorStop(0, '#ffd6e6'); gr.addColorStop(.45, '#ff4f93'); gr.addColorStop(1, '#7a0c45');
  g.fillStyle = gr; heartPath(g, 0, 0, s); g.fill();
  g.restore();
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++){
    const a = t * .0011 + i * 1.257, q = .5 + .5 * Math.sin(t * .004 + i * 2), px = x + Math.cos(a) * s * 1.5, py = y + Math.sin(a) * s * 1.2;
    g.fillStyle = `rgba(255,220,235,${q})`; g.fillRect(px - 1, py - s * .12, 2, s * .24); g.fillRect(px - s * .12, py - 1, s * .24, 2);
  }
  g.restore();
}
function simpleMoon(x, y, r, L, c){
  r = Math.max(r, .6);
  const g = ctx.createRadialGradient(x + L[0] * r * .5, y + L[1] * r * .5, r * .1, x, y, r * 1.1);
  g.addColorStop(0, `rgb(${c})`); g.addColorStop(1, 'rgb(10,10,25)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
}
function resize(){
  DPR = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  cv.width = W * DPR; cv.height = H * DPR;
  cv.style.width = W + 'px'; cv.style.height = H + 'px';   // tamaño exacto: los toques caen justo donde se tocó
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  buildBackground(); build();
}

/* ---------- galaxia: geometría y clic ---------- */
let TILT = -.5, YR = .58, MA = 4.9, GR = .00003;
function galXY(lx, ly, rot){
  const c = Math.cos(rot), s = Math.sin(rot), x = (lx * c - ly * s) * GK, y = (lx * s + ly * c) * GK * YR, ct = Math.cos(TILT), st = Math.sin(TILT);
  return [GX + x * ct - y * st, GY + x * st + y * ct];
}
function markerPos(t){ const C = galS / 2, a = MA; return galXY(Math.cos(a) * .52 * C, Math.sin(a) * .52 * C, t * GR); }
function hitGalaxy(px, py){
  const dx = px - GX, dy = py - GY, ct = Math.cos(TILT), st = Math.sin(TILT);
  const x = (dx * ct + dy * st) / GK, y = (-dx * st + dy * ct) / (GK * YR);
  return Math.hypot(x, y) < galS * .5 * .95;
}
/* ---------- poemas: se abren al tocar cada planeta ---------- */
const POEMS = {
  'Mercurio': `Ariana, eres como Mercurio porque siempre estás presente en mis pensamientos, tan cerca de mi corazón que no pasa un solo momento sin que recuerde tu sonrisa. Aunque los días sean rápidos y el tiempo no se detenga, tú siempre encuentras la forma de quedarte en mi mente y hacer que cualquier instante sea especial.`,
  'Venus': `Ariana, si Venus es conocido como el planeta del amor, entonces debería llevar tu nombre, porque desde que llegaste a mi vida entendí lo que significa enamorarse de verdad. Tu belleza no solo está en tu mirada o en tu sonrisa, sino en la forma tan hermosa que tienes de iluminar todo lo que te rodea.`,
  'Tierra': `Ariana, eres como la Tierra porque te has convertido en mi hogar, en ese lugar donde puedo ser yo mismo sin miedo y encontrar tranquilidad incluso en los días más difíciles. Contigo aprendí que no importa dónde esté, porque mientras te tenga a mi lado siempre sentiré que estoy donde pertenezco.`,
  'Marte': `Ariana, eres como Marte porque me inspiras fuerza y valentía cada vez que siento que quiero rendirme. Tu apoyo me hace creer en mí mismo y me da las ganas de seguir adelante, porque saber que estás a mi lado convierte cualquier obstáculo en algo mucho más fácil de superar.`,
  'Júpiter': `Ariana, eres como Júpiter porque tu presencia llena mi vida de una manera inmensa. Cuanto más te conozco, más descubro razones para admirarte, y aunque el universo es enorme, siento que nada puede compararse con la felicidad que encuentro cuando estoy contigo.`,
  'Saturno': `Ariana, eres como Saturno porque a tu lado entendí el verdadero valor del tiempo. Cada conversación, cada risa y cada recuerdo contigo se convierte en algo tan especial que quisiera guardarlo para siempre, porque hay momentos que simplemente merecen durar toda la vida.`,
  'Urano': `Ariana, eres como Urano porque siempre logras sorprenderme con algo nuevo. Tu forma de pensar, de hablar y de ver el mundo te hace diferente a cualquier otra persona que haya conocido, y esa autenticidad es una de las cosas que más amo de ti.`,
  'Neptuno': `Ariana, eres como Neptuno porque tus sentimientos y tu forma de ser tienen una profundidad imposible de medir. Hay emociones que me haces sentir que ni siquiera puedo explicar con palabras, y mientras más te conozco, más me doy cuenta de que eres el misterio más hermoso que ha llegado a mi vida.`
};
// colores del fondo de cada tarjeta: [arriba, abajo, resplandor rgb]
const PAL = {
  'Mercurio': ['#2a2842', '#8a7aa0', '190,170,230'], 'Venus': ['#6e2a4a', '#e8a96a', '255,170,150'],
  'Tierra': ['#0a2a66', '#1f8a78', '90,170,255'], 'Marte': ['#4a1612', '#d2602f', '255,120,80'],
  'Júpiter': ['#45261a', '#d8a870', '255,190,120'], 'Saturno': ['#33281a', '#dcc48e', '255,220,150'],
  'Urano': ['#0c3848', '#70d4dc', '120,235,240'], 'Neptuno': ['#0a1860', '#5468ea', '110,130,255']
};
POEMS['Sol'] = `Mi amor, eres el sol de mi universo: todo gira a tu alrededor y todo brilla más porque estás tú. Te amo, Ariana.`;
PAL['Sol'] = ['#7a1d4d', '#ffb36b', '255,170,130'];
POEMS['Ariana'] = `Ariana, hasta el universo quiso tener un planeta con tu nombre: pequeño, brillante y con forma de corazón, porque así late todo lo que siento por ti. I love you, Ariana.`;
Object.assign(POEMS, {
  'Luis': `Ariana, I love you more than words can say. Every star in this galaxy shines a little brighter because you exist, and I'm the luckiest person in the universe to be yours.`,
  'Luky': `Ariana, I love you. Even if I had a thousand planets to choose from, I would still choose to orbit around you every single day.`,
  'Tom1': `Ariana, I love you with all my heart. You are my favorite person, my safe place, and my favorite reason to smile.`,
  'Tom2': `Ariana, I love you, today, tomorrow, and across every galaxy that exists. You make my whole world feel warm and full of light.`,
  'Scan': `Ariana, I love you endlessly. No matter how far the stars are, my heart will always find its way back to you.`
});
Object.assign(PAL, {'Ariana': ['#6b1244', '#ff7eb0', '255,120,170'], 'Luis': ['#0e2a66', '#5aa0ff', '110,170,255'], 'Luky': ['#0c3b2a', '#6fd09a', '120,230,170'],
  'Tom1': ['#4a2410', '#f09a50', '255,170,100'], 'Tom2': ['#2c1450', '#b583e8', '190,140,255'], 'Scan': ['#0b3b44', '#58d8d8', '110,235,235']});
const card = document.getElementById('card'), orb = document.getElementById('orb'), og = orb.getContext('2d');
let cardPl = null;
const orbS = b => b.s.ring ? 46 : 62;
function pickPlanet(px, py){
  let best = null, bd = 1e9;
  for (const h of (sys && sys.hit) || []){ const d = Math.hypot(px - h.x, py - h.y); if (d < h.r && d < bd){ bd = d; best = h.b; } }
  return best;
}
function ringHalfG(g, x, y, s, tilt, back){
  g.save(); g.translate(x, y); g.rotate(tilt); g.scale(1, .32);
  for (const [a, b, c, al] of [[1.3, 1.6, '190,170,130', .5], [1.65, 2, '218,198,158', .6], [2.05, 2.25, '170,150,115', .35]]){
    g.beginPath();
    g.arc(0, 0, s * b, back ? Math.PI : 0, back ? 6.2832 : Math.PI, false);
    g.arc(0, 0, s * a, back ? 6.2832 : Math.PI, back ? Math.PI : 0, true);
    g.closePath(); g.fillStyle = `rgba(${c},${al})`; g.fill();
  }
  g.restore();
}
function drawOrb(t){                              // el planeta de la tarjeta, grande y girando
  const b = cardPl, s = orbS(b), L = unit([-.55, -.3, .75]);
  og.clearRect(0, 0, 240, 240);
  if (b.s.heart){ drawHeart(og, 120, 120, 62, t, L); return; }
  const P = b.big;
  spinPlanet(P, t * .001 * b.s.spin * .5, L[0], L[1], L[2]);
  if (b.s.ring) ringHalfG(og, 120, 120, s, b.s.tilt, true);
  const k = s * P.S / P.R; og.drawImage(P.cv, 120 - k / 2, 120 - k / 2, k, k);
  if (b.s.ring) ringHalfG(og, 120, 120, s, b.s.tilt, false);
}
function openCard(b){
  const n = b.s.n, pal = PAL[n];
  card.style.setProperty('--c1', pal[0]); card.style.setProperty('--c2', pal[1]); card.style.setProperty('--glow', pal[2]);
  document.getElementById('ct').textContent = b.s.t || n;
  document.getElementById('cb').textContent = POEMS[n];
  const fx = card.querySelector('.fx'); fx.innerHTML = '';
  for (let i = 0; i < 28; i++){
    const s = document.createElement('span'); s.className = 'st';
    s.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 100}%;animation-delay:${Math.random() * 3}s;animation-duration:${2 + Math.random() * 3}s`;
    fx.appendChild(s);
  }
  for (let i = 0; i < 9; i++){
    const h = document.createElement('span'); h.className = 'hr'; h.textContent = '♥';
    h.style.cssText = `left:${Math.random() * 100}%;font-size:${10 + Math.random() * 12}px;animation-delay:${Math.random() * 7}s;animation-duration:${6 + Math.random() * 5}s`;
    fx.appendChild(h);
  }
  orb.width = orb.height = 240 * DPR; og.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (!b.big && !b.s.heart) b.big = makePlanet(Math.round(orbS(b) * DPR), b.s.earth ? tex : getTex(b.s.n, b.s.mk), b.s.tilt, b.s.ac);
  cardPl = b; card.classList.add('on'); card.setAttribute('aria-hidden', 'false'); card.querySelector('.panel').scrollTop = 0;
  if (reduce) drawOrb(0);
}
function closeCard(){ cardPl = null; card.classList.remove('on'); card.setAttribute('aria-hidden', 'true'); }
document.getElementById('x').addEventListener('click', closeCard);
card.addEventListener('pointerdown', e => { if (e.target === card) closeCard(); });
addEventListener('keydown', e => { if (e.key === 'Escape') closeCard(); });
const btn = document.getElementById('back');
let lastW = innerWidth, lastH = innerHeight, rt = 0;
addEventListener('resize', () => {
  clearTimeout(rt);
  rt = setTimeout(() => {
    // en el celular la barra del navegador sube y baja y cambia un poco la altura: no reconstruimos todo por eso
    if (innerWidth === lastW && Math.abs(innerHeight - lastH) < 160) return;
    lastW = innerWidth; lastH = innerHeight;
    resize(); if (reduce) frame(0);
  }, 150);
});
const tip = document.getElementById('tip');
function showTip(b, x, y){
  if (!b){ tip.style.opacity = 0; return; }
  if (tip.dataset.n !== b.s.n){
    tip.dataset.n = b.s.n; tip.textContent = '';
    const h = document.createElement('b'), q = document.createElement('span'); h.textContent = b.s.t || b.s.n; q.textContent = POEMS[b.s.n] || ''; tip.append(h, q);
  }
  tip.style.opacity = 1;
  tip.style.left = clamp(x + 18, 8, innerWidth - tip.offsetWidth - 8) + 'px'; tip.style.top = clamp(y + 18, 8, innerHeight - tip.offsetHeight - 8) + 'px';
}
function galAt(px, py){ for (const g of [...GALS].reverse()){ setGal(g); if (hitGalaxy(px, py)) return g; } return null; }
cv.addEventListener('pointermove', e => {
  tx = e.clientX / W - .5; ty = e.clientY / H - .5;
  const free = !zdir && !cardPl, b = free && zt === 1 ? pickPlanet(e.clientX, e.clientY) : null;
  cv.style.cursor = (free && zt === 0 && galAt(e.clientX, e.clientY)) || b ? 'pointer' : 'default';
  showTip(e.pointerType === 'mouse' ? b : null, e.clientX, e.clientY);
});
cv.addEventListener('pointerdown', e => {
  if (zdir || cardPl) return;
  if (zt === 0){ const g = galAt(e.clientX, e.clientY); if (g) enterSys(g); }
  else if (zt === 1){ const b = pickPlanet(e.clientX, e.clientY); if (b){ showTip(null); openCard(b); } }
});
btn.addEventListener('click', () => { if (zt === 1 && !zdir){ zdir = -1; if (reduce) frame(0); } });

function drawStars(t){
  ctx.globalCompositeOperation = 'lighter';
  for (const s of stars){
    const tw = .8 + .2 * Math.sin(t * .001 * s.v + s.p);
    const x = s.x * W + mx * 22 * s.d, y = s.y * H + my * 22 * s.d, sz = .6 + s.m * 2;
    ctx.fillStyle = `rgba(${s.c},${(.35 + s.m * .65) * tw * s.d})`;
    ctx.fillRect(x, y, sz, sz);
    if (s.m > .55){
      blob(ctx, x + sz / 2, y + sz / 2, 5 + s.m * 12, s.c.join(','), .22 * tw);
      ctx.fillStyle = `rgba(${s.c},${.35 * tw})`;
      ctx.fillRect(x - 6 - s.m * 8, y + sz / 2 - .3, 12 + s.m * 16, .6);
      ctx.fillRect(x + sz / 2 - .3, y - 6 - s.m * 8, .6, 12 + s.m * 16);
    }
  }
  ctx.globalCompositeOperation = 'source-over';
}

function drawGalaxy(t, alpha, Z, ZC){
  const M = ZC || markerPos(t);
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.translate(M[0], M[1]); ctx.scale(Z, Z); ctx.translate(-M[0], -M[1]);
  ctx.save();
  ctx.translate(GX, GY); ctx.rotate(TILT); ctx.scale(GK, GK * YR); ctx.rotate(t * GR);
  ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(galImg, -galS / 2, -galS / 2);
  ctx.restore();
  const R = galS * GK / 2;
  ctx.globalCompositeOperation = 'lighter';
  blob(ctx, GX, GY, R * .14, '255,235,205', .55);
  blob(ctx, GX, GY, R * .05, '255,255,255', .9);
  ctx.restore();
  ctx.globalCompositeOperation = 'source-over';
}
function drawMarker(t){
  const [x, y] = markerPos(t), p = (Math.sin(t * .003) + 1) / 2;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  blob(ctx, x, y, 10 + p * 6, '255,235,160', .8);
  ctx.strokeStyle = `rgba(255,240,190,${.8 - p * .6})`; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(x, y, 8 + p * 22, 0, 7); ctx.stroke();
  ctx.globalCompositeOperation = 'source-over';
  ctx.font = '600 13px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(235,242,255,.9)'; ctx.fillText(GLAB, x, y - 24);
  ctx.restore();
}

/* ---------- sistema solar ---------- */
const unit = L => { const n = Math.hypot(L[0], L[1], L[2]) || 1; return [L[0] / n, L[1] / n, L[2] / n]; };
function blit(P, x, y, s){ const k = s * P.S / P.R; ctx.drawImage(P.cv, x - k / 2, y - k / 2, k, k); }
function ringHalf(x, y, s, tilt, back){      // anillos de Saturno: mitad trasera antes del planeta, delantera después
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(1, .32);
  for (const [a, b, c, al] of [[1.3, 1.6, '190,170,130', .5], [1.65, 2, '218,198,158', .6], [2.05, 2.25, '170,150,115', .35]]){
    ctx.beginPath();
    ctx.arc(0, 0, s * b, back ? Math.PI : 0, back ? 6.2832 : Math.PI, false);
    ctx.arc(0, 0, s * a, back ? 6.2832 : Math.PI, back ? Math.PI : 0, true);
    ctx.closePath(); ctx.fillStyle = `rgba(${c},${al})`; ctx.fill();
  }
  ctx.restore();
}
function sunBody(t){
  const RS = sys.RS, p = 1 + Math.sin(t * .0015) * .03;
  ctx.globalCompositeOperation = 'lighter';
  blob(ctx, SX, SY, RS * 7 * p, sys.gl[0], .12);
  blob(ctx, SX, SY, RS * 3.2 * p, sys.gl[1], .3);
  ctx.globalCompositeOperation = 'source-over';
  spinPlanet(sys.sun, t * .00012, 0, 0, 1); blit(sys.sun, SX, SY, RS);
  ctx.globalCompositeOperation = 'lighter';
  blob(ctx, SX, SY, RS * 1.9 * p, sys.gl[2], .4);
  ctx.save(); ctx.translate(SX, SY);
  for (const a of [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4]){
    ctx.save(); ctx.rotate(a);
    const L = RS * (a % (Math.PI / 2) ? 4 : 7), g = ctx.createLinearGradient(-L, 0, L, 0);
    g.addColorStop(0, 'rgba(255,220,170,0)'); g.addColorStop(.5, 'rgba(255,238,205,.5)'); g.addColorStop(1, 'rgba(255,220,170,0)');
    ctx.fillStyle = g; ctx.fillRect(-L, -.7, L * 2, 1.4); ctx.restore();
  }
  ctx.restore();
  ctx.globalCompositeOperation = 'source-over';
}
function drawSystem(t, alpha, zoom){
  const {ratio, RM, planets} = sys, ts = t * .001, se = ratio, ce = Math.sqrt(1 - ratio * ratio);
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.translate(SX, SY); ctx.scale(zoom, zoom); ctx.translate(-SX, -SY);
  ctx.strokeStyle = 'rgba(150,180,255,.15)'; ctx.lineWidth = 1;
  for (const b of planets){ ctx.beginPath(); ctx.ellipse(SX, SY, b.s.o * RM, b.s.o * RM * ratio, 0, 0, 6.2832); ctx.stroke(); }
  ctx.fillStyle = 'rgba(195,180,165,.75)';                         // cinturón de asteroides
  for (const q of belt){ const a = q.a + ts * q.w; ctx.fillRect(SX + Math.cos(a) * q.o * RM, SY + Math.sin(a) * q.o * RM * ratio, q.s, q.s); }
  const list = planets.map(b => {
    const a = b.ph + ts * 6.2832 / b.s.per, X = Math.cos(a) * b.s.o * RM, Z = Math.sin(a) * b.s.o * RM;
    return {b, X, Z, d: Math.sin(a), x: SX + X, y: SY + Z * se};
  }).sort((u, v) => u.y - v.y);
  sys.hit = list.map(o => ({b: o.b, x: o.x, y: o.y, r: Math.max(o.b.R * (o.b.s.ring ? 2.3 : 1.6), 22)}));   // zonas para tocar
  sys.hit.push({b: sys.sunB || (sys.sunB = {s: {n: 'Sol', t: 'Feliz aniversario', heart: 1}}), x: SX, y: SY, r: Math.max(sys.RS * 2.2, 26)});   // el sol
  const one = o => {
    const b = o.b, s = b.R * (1 + .12 * o.d), L = unit([-o.X, -o.Z * se, -o.Z * ce]);   // la luz viene del sol
    const ms = (b.s.moons || []).map(m => {
      const a = m.ph + ts * 6.2832 / m.per, dd = Math.sin(a), rr = s * m.o;
      return {m, dd, x: o.x + Math.cos(a) * rr, y: o.y + dd * rr * ratio, r: s * m.r * (1 + .15 * dd)};
    });
    const dm = q => { if (q.m.tex){ spinPlanet(sys.moon, ts * .3, L[0], L[1], L[2]); blit(sys.moon, q.x, q.y, q.r); } else simpleMoon(q.x, q.y, q.r, L, q.m.c); };
    if (b.s.ring) ringHalf(o.x, o.y, s, b.s.tilt, true);
    ms.filter(q => q.dd < 0).forEach(dm);                     // lunas por detrás del planeta
    if (b.s.heart) drawHeart(ctx, o.x, o.y, s, t, L); else { spinPlanet(b.P, ts * b.s.spin, L[0], L[1], L[2]); blit(b.P, o.x, o.y, s); }
    if (b.s.ring) ringHalf(o.x, o.y, s, b.s.tilt, false);
    ms.filter(q => q.dd >= 0).forEach(dm);                    // y por delante
    if (zoom > .7){ ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(205,220,255,.65)'; ctx.fillText(b.s.n, o.x, o.y + s * (b.s.ring ? 1.6 : 1) + 14); }
  };
  list.filter(o => o.d < 0).forEach(one);    // los que pasan por detrás del sol
  sunBody(t);
  list.filter(o => o.d >= 0).forEach(one);
  ctx.restore();
}

function frame(t){
  const dt = reduce ? 0 : Math.min(.05, (t - last) / 1000); last = t;
  mx += (tx - mx) * .04; my += (ty - my) * .04;
  if (zdir){ zt = clamp(zt + zdir * (reduce ? 1 : dt / 2.8)); if (zt <= 0 || zt >= 1) zdir = 0; }
  const show = zt > .97 && !zdir;
  btn.style.opacity = show ? 1 : 0; btn.style.pointerEvents = show ? 'auto' : 'none';
  const e = zt * zt * (3 - 2 * zt);
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(bg, -12 + mx * 8, -12 + my * 8, W + 24, H + 24);
  drawNebs(e);
  drawStars(t);
  drawScorpio(t);
  if (zt < 1){
    setGal(curG); const ZC = markerPos(t);
    for (const g of GALS){ setGal(g); drawGalaxy(t, 1 - clamp((zt - .35) / .45), Math.exp(e * 5.5), ZC); }
  }
  if (zt === 0 && !zdir){
    for (const g of GALS){ setGal(g); drawMarker(t); }
    hint('Elige una galaxia', 34, .55); hint('Toca una galaxia para entrar', H - 40, .45 + .4 * (Math.sin(t * .003) + 1) / 2);
  }
  if (zt > 0){
    drawSystem(t, clamp((zt - .45) / .5), .15 + .85 * e);
    ctx.save(); ctx.globalAlpha = clamp((zt - .6) / .4); drawComets(dt); ctx.restore();
  }
  drawMeteors(dt);
  if (cardPl) drawOrb(t);
  if (show && !cardPl){
    ctx.font = '600 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = `rgba(200,215,255,${.45 + .4 * (Math.sin(t * .003) + 1) / 2})`; ctx.fillText(touch ? 'Toca un planeta ♥' : 'Pasa el mouse o toca un planeta ♥', W / 2, H - 40);
  }
  if (zt > 0 && zt < 1){
    setGal(curG); const M = markerPos(t); ctx.globalCompositeOperation = 'lighter';
    blob(ctx, M[0], M[1], W * .9, '200,220,255', Math.sin(zt * Math.PI) * .25); ctx.globalCompositeOperation = 'source-over';
  }
  const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.hypot(W, H) * .65);
  v.addColorStop(0, 'rgba(0,0,10,0)'); v.addColorStop(1, 'rgba(0,0,10,.55)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  if (!reduce) requestAnimationFrame(frame);
}

/* ---------- contador de tiempo juntos (siempre desde el 6 de noviembre de 2026) ---------- */
const jd = document.getElementById('jd'), jt = document.getElementById('jt');
let since = new Date('2026-11-06T00:00:00'), editing = false;
function tickJ(){
  const ok = since && !isNaN(since);
  jd.style.display = editing || !ok ? '' : 'none';
  if (!ok){ jt.textContent = '💞 Fecha en que empezaron:'; return; }
  if (editing){ jt.textContent = '💞 Cambiar fecha:'; return; }
  const n = new Date(); let y = n.getFullYear() - since.getFullYear(), m = n.getMonth() - since.getMonth(), d = n.getDate() - since.getDate();
  if (d < 0){ m--; d += new Date(n.getFullYear(), n.getMonth(), 0).getDate(); }
  if (m < 0){ y--; m += 12; }
  const p = v => String(v).padStart(2, '0');
  const parts = [];
  if (y) parts.push(`${y} ${y === 1 ? 'año' : 'años'}`);
  if (y || m) parts.push(`${m} ${m === 1 ? 'mes' : 'meses'}`);
  parts.push(`${d} ${d === 1 ? 'día' : 'días'}`, `${p(n.getHours())}:${p(n.getMinutes())}:${p(n.getSeconds())}`);
  jt.textContent = '💞 ' + parts.join(' · ');
}
jd.addEventListener('change', () => {
  if (!jd.value) return;
  since = new Date(jd.value + 'T00:00:00'); editing = false;
  tickJ();
});
jt.addEventListener('click', () => { if (since){ editing = !editing; tickJ(); } });
setInterval(tickJ, 1000); tickJ();

/* ---------- música: desactivada (muted = true y botón oculto) ---------- */
let AC = null, master = null, muted = true;
const CH = [[110, 164.8, 220, 261.6, 329.6], [87.3, 130.8, 220, 261.6, 329.6], [130.8, 196, 261.6, 329.6, 392], [98, 146.8, 196, 246.9, 293.7]];
const PENTA = [440, 523.25, 587.33, 659.25, 783.99, 880];
function ensureMusic(){
  if (muted) return;
  try {
    if (!AC){
      AC = new (window.AudioContext || window.webkitAudioContext)();
      master = AC.createGain(); master.gain.value = 0;
      const len = AC.sampleRate * 3, buf = AC.createBuffer(2, len, AC.sampleRate);
      for (let c = 0; c < 2; c++){ const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5); }
      const rv = AC.createConvolver(), wet = AC.createGain(); rv.buffer = buf; wet.gain.value = .6;
      master.connect(AC.destination); master.connect(rv); rv.connect(wet); wet.connect(AC.destination);
      let ci = 0;
      const chord = () => {
        const t0 = AC.currentTime;
        for (const f of CH[ci++ % 4]) for (const det of [-4, 4]){
          const o = AC.createOscillator(), g = AC.createGain(), lp = AC.createBiquadFilter();
          o.type = 'triangle'; o.frequency.value = f; o.detune.value = det; lp.type = 'lowpass'; lp.frequency.value = 700;
          g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.05, t0 + 3); g.gain.linearRampToValueAtTime(0, t0 + 9);
          o.connect(lp); lp.connect(g); g.connect(master); o.start(t0); o.stop(t0 + 9.2);
        }
      };
      const bell = () => {
        const t0 = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
        o.type = 'sine'; o.frequency.value = PENTA[Math.random() * 6 | 0];
        g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.07, t0 + .02); g.gain.exponentialRampToValueAtTime(.0001, t0 + 3.5);
        o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + 3.6);
      };
      chord(); setInterval(chord, 7000); setInterval(() => { if (!muted && Math.random() < .7) bell(); }, 2300);
    }
    AC.resume(); master.gain.setTargetAtTime(.5, AC.currentTime, 1.5);
  } catch (err) {}
}
const snd = document.getElementById('snd');
snd.addEventListener('click', e => {
  e.stopPropagation(); muted = !muted;
  if (muted){ if (master) master.gain.setTargetAtTime(0, AC.currentTime, .3); } else ensureMusic();
  snd.textContent = muted ? '🔇' : '🎵';
});
addEventListener('pointerdown', ensureMusic);

resize();
if (reduce) frame(0); else requestAnimationFrame(frame);
