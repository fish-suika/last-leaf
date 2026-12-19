
// ===== 絵（仮の図形。コードで描く）=====
function drawBackground(w) {
  const g = cx.createLinearGradient(0, 0, 0, H * DPR);
  const sk = V.sky || CFG.days[0].sky;
  g.addColorStop(0, sk[0]); g.addColorStop(0.6, sk[1]); g.addColorStop(1, sk[2]);
  cx.fillStyle = g; cx.fillRect(0, 0, W * DPR, H * DPR);
}

function tree(x, baseY, h, sway, col) {
  cx.save();
  cx.strokeStyle = col; cx.fillStyle = col; cx.lineCap = 'round';
  cx.lineWidth = 2.4;
  cx.beginPath(); cx.moveTo(x, baseY); cx.quadraticCurveTo(x + sway * 0.25, baseY - h * 0.55, x + sway, baseY - h); cx.stroke();
  for (const [dx, dy, r] of [[0, 0, 8], [-6, 6, 6], [6, 5, 6.5], [-2, -8, 4.8]]) {
    cx.beginPath(); cx.ellipse(x + sway * 1.15 + dx, baseY - h + dy, r * 1.15, r, 0, 0, 6.283); cx.fill();
  }
  cx.restore();
}
// 地面に落ちた葉（くすんだ色・位置は固定）
const FALLEN = [];
(function () { const r = mulberry32(77), cols = ['#a37a4e', '#92704a', '#8c8a5e', '#a98a5c', '#8a6a48']; for (let i = 0; i < 46; i++) FALLEN.push({ x: -50 + r() * 200, y: 155 + r() * 24, a: r() * 3.14, s: 0.7 + r() * 0.8, c: cols[i % cols.length] }); })();
function drawFarTrees(w) {
  const g = Game, v = V.vt;
  // 地面（遠くまで）。入口の前は、少し明るい舗装
  cx.fillStyle = '#7d786c'; cx.fillRect(-400, 152, 900, 120);
  cx.fillStyle = '#8a8579'; cx.fillRect(-400, 152, 900, 4.2);
  cx.fillStyle = '#948f82'; rr(cx, 30, 152, 40, 7, 1); cx.fill();
  // 木は風の向きに傾く。予告のあいだは、これから来る向きへ傾いて震える（木枯らしの日は向きが分かる）
  const swayBase = Math.sin(v * 1.4) * 0.5 + V.sw * 2.8 + g.warn * g.warnDir * 2.4;
  const warnShake = g.warn * (Math.sin(v * 9) * 1.8 + Math.sin(v * 13.7 + 1) * 1.1);
  tree(94, 154, 56, swayBase * 1.2 + warnShake * 1.1, '#837d70');
  tree(104, 156, 48, swayBase + warnShake, '#6f6a5f');
  tree(-40, 156, 52, swayBase + warnShake, '#7a7467');
  tree(-22, 154, 40, swayBase * 1.1 + warnShake, '#867f72');
  tree(124, 156, 58, swayBase + warnShake, '#756f63');
  tree(142, 154, 44, swayBase * 1.2 + warnShake, '#867f72');
  // 落ち葉
  for (const f of FALLEN) {
    cx.save(); cx.translate(f.x, f.y); cx.rotate(f.a); cx.fillStyle = f.c; cx.globalAlpha = 0.85;
    cx.beginPath(); cx.ellipse(0, 0, 1.5 * f.s, 0.7 * f.s, 0, 0, 6.283); cx.fill(); cx.restore();
  }
}

// 暗い天気（嵐の夜など）：背景だけ暗くして、枝と葉は暗くしない
function drawDark() {
  if (V.dark < 0.01) return;
  cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0);
  cx.fillStyle = 'rgba(14,18,32,' + V.dark + ')'; cx.fillRect(0, 0, W * DPR, H * DPR);
  cx.restore();
}
// 雨・雪
function drawWeather() {
  if (V.rain.length) {
    cx.save(); cx.strokeStyle = 'rgba(225,235,242,0.38)'; cx.lineWidth = 0.35; cx.lineCap = 'round';
    cx.beginPath();
    for (const r of V.rain) { cx.moveTo(r.x, r.y); cx.lineTo(r.x - 0.25 * r.l - V.sw * 0.7 * r.l, r.y - r.l); }
    cx.stroke(); cx.restore();
  }
  if (V.snow.length) {
    cx.save(); cx.fillStyle = 'rgba(255,255,255,0.88)';
    for (const s of V.snow) { cx.beginPath(); cx.arc(s.x, s.y, s.r, 0, 6.283); cx.fill(); }
    cx.restore();
  }
}
// 幹と枝。幹は画面の左はしに立ち、枝が葉のところまで伸びる。先ほど細く
function taperPath(pts, w0, w1) {
  const n = pts.length, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let tx = b.x - a.x, ty = b.y - a.y; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const w = lerp(w0, w1, i / (n - 1)) / 2;
    L.push({ x: pts[i].x - ty * w, y: pts[i].y + tx * w }); R.push({ x: pts[i].x + ty * w, y: pts[i].y - tx * w });
  }
  cx.beginPath(); cx.moveTo(L[0].x, L[0].y);
  for (const p of L) cx.lineTo(p.x, p.y);
  for (let i = n - 1; i >= 0; i--) cx.lineTo(R[i].x, R[i].y);
  cx.closePath();
}
function bez(p0, p1, p2, p3, n) {
  const o = [];
  for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push({ x: u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], y: u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1] }); }
  return o;
}
let MAIN_PTS = null;
function drawBranch() {
  const bark = '#574a3f', dark = '#43382f', hi = '#6a5a4b';
  cx.save();
  const sway = V.sw * 0.6;
  // 幹：根もとが広がり、上へ細くなる
  const trunk = bez([3, 160], [5, 120], [1, 70], [4 + sway * 0.5, 22], 24);
  cx.fillStyle = bark; taperPath(trunk, 11, 6.5); cx.fill();
  // 根のふくらみ
  cx.beginPath(); cx.moveTo(-3, 160); cx.quadraticCurveTo(1.5, 151, 2, 142); cx.lineTo(7, 142); cx.quadraticCurveTo(7.5, 151, 11, 160); cx.closePath(); cx.fill();
  // 樹皮の筋・明かり
  cx.lineCap = 'round'; cx.strokeStyle = dark; cx.lineWidth = 0.55; cx.globalAlpha = 0.65;
  for (const [o, k0, k1] of [[-2.2, 0.02, 0.8], [0.3, 0.1, 0.95], [2.4, 0.05, 0.7]]) {
    cx.beginPath();
    for (let i = Math.round(k0 * 24); i <= Math.round(k1 * 24); i += 2) { const p = trunk[i]; const x = p.x + o * (1 - 0.35 * i / 24) + Math.sin(i * 1.9 + o) * 0.35; if (i === Math.round(k0 * 24)) cx.moveTo(x, p.y); else cx.lineTo(x, p.y); }
    cx.stroke();
  }
  cx.globalAlpha = 0.5; cx.strokeStyle = hi; cx.lineWidth = 0.9;
  cx.beginPath(); for (let i = 3; i <= 20; i += 2) { const p = trunk[i]; const x = p.x - 1.9 * (1 - 0.35 * i / 24); if (i === 3) cx.moveTo(x, p.y); else cx.lineTo(x, p.y); } cx.stroke();
  cx.globalAlpha = 1;
  // こぶ
  cx.fillStyle = dark; cx.beginPath(); cx.ellipse(3.2, 92, 1.2, 2, 0, 0, 6.283); cx.fill();
  // 主な枝（葉のつく枝）。つけ根が太く、先が細い
  const main = bez([3, 36], [16, 24], [38, 40], [PIVOT.x + 3, PIVOT.y - 1], 28);
  MAIN_PTS = main;
  cx.fillStyle = bark; taperPath(main, 6.2, 2.6); cx.fill();
  cx.strokeStyle = hi; cx.globalAlpha = 0.4; cx.lineWidth = 0.7; cx.beginPath();
  main.forEach((p, i) => { if (i > 1 && i < 22) { if (i === 2) cx.moveTo(p.x, p.y - 1.1); else cx.lineTo(p.x, p.y - 1.1 * (1 - i / 28)); } }); cx.stroke(); cx.globalAlpha = 1;
  // 小枝
  const t1 = bez([24, 33], [30, 26], [36, 20], [46, 17], 12); cx.fillStyle = bark; taperPath(t1, 2.8, 0.9); cx.fill();
  const t2 = bez([10, 26], [14, 18], [15, 10], [12, 2], 12); taperPath(t2, 2.8, 0.9); cx.fill();
  const t3 = bez([34, 38], [40, 46], [46, 47], [52, 46], 10); taperPath(t3, 2.0, 0.7); cx.fill();
  cx.restore();
}

// 葉の形（付け根が原点、下向きに伸びる）。長さ 36・幅 26 ほど
function leafPath(L, Wd) {
  cx.beginPath();
  cx.moveTo(0, 3);
  cx.bezierCurveTo(Wd * 0.62, L * 0.18, Wd * 0.58, L * 0.62, 0, L);
  cx.bezierCurveTo(-Wd * 0.58, L * 0.62, -Wd * 0.62, L * 0.18, 0, 3);
  cx.closePath();
}
function paintLeaf(opts) {
  const L = 36, Wd = 26;
  const body = mixc(mixc('#c5782f', '#a79882', opts.pale), '#8e2c1c', opts.tear * 0.75);   // ちぎれ度が高いほど赤茶に
  cx.save();
  cx.lineJoin = 'round'; cx.lineCap = 'round';
  // 葉柄
  cx.strokeStyle = '#5a4332'; cx.lineWidth = 1.7 * (1 - 0.55 * opts.tear);
  cx.beginPath(); cx.moveTo(0, -3); cx.lineTo(0, 5); cx.stroke();
  leafPath(L, Wd);
  cx.fillStyle = body; cx.fill();
  cx.strokeStyle = mixc(body, '#3a2414', 0.45); cx.lineWidth = 0.9; cx.stroke();
  // 葉脈
  cx.strokeStyle = mixc(body, '#3a2414', 0.35); cx.lineWidth = 0.7;
  cx.beginPath(); cx.moveTo(0, 4); cx.lineTo(0, L - 2); cx.stroke();
  for (let i = 0; i < 5; i++) {
    const y = 9 + i * 5.6, k = 1 - Math.abs(y - L * 0.45) / (L * 0.7);
    cx.beginPath(); cx.moveTo(0, y); cx.lineTo(Wd * 0.34 * k, y + 4.5); cx.moveTo(0, y); cx.lineTo(-Wd * 0.34 * k, y + 4.5); cx.stroke();
  }
  // 朝日：葉の形の中だけ、やわらかく明るく
  if (opts.glow > 0.01) {
    cx.save(); leafPath(L, Wd); cx.clip();
    cx.fillStyle = 'rgba(255,238,196,' + (0.30 * opts.glow).toFixed(3) + ')'; cx.fillRect(-Wd, 0, Wd * 2, L + 4);
    cx.restore();
  }
  // 傷み：ちぎれ度が高いほど、赤茶のまだらが広がる（葉の形の中だけ）
  if (opts.tear > 0.12) {
    cx.save(); leafPath(L, Wd); cx.clip();
    const k = clamp((opts.tear - 0.12) / 0.88, 0, 1);
    for (const [x, y, r] of [[-5, 26, 7], [6, 20, 6], [-1, 31, 5], [7, 29, 5.5], [-6, 14, 4.5], [2, 12, 4]]) {
      cx.fillStyle = 'rgba(112,34,20,' + (0.2 + 0.4 * k).toFixed(2) + ')';
      cx.beginPath(); cx.arc(x, y, r * (0.5 + 0.7 * k), 0, 6.283); cx.fill();
    }
    cx.restore();
  }
  // 茎のひび（ちぎれ度に応じて伸びる）
  if (opts.tear > 0.05) {
    const k = opts.tear;
    cx.fillStyle = 'rgba(40,18,10,' + (0.55 + 0.4 * k) + ')';
    cx.beginPath(); cx.moveTo(-1.8, 0); cx.lineTo(1.8, 0); cx.lineTo(0, 2 + 7 * k); cx.closePath(); cx.fill();
    cx.strokeStyle = 'rgba(40,18,10,' + (0.5 + 0.4 * k) + ')'; cx.lineWidth = 0.55;
    cx.beginPath(); cx.moveTo(-1.8, 0.2); cx.lineTo(-3 - 2 * k, 2.2 + 4 * k); cx.lineTo(-2 - 2 * k, 4 + 6 * k); cx.moveTo(1.8, 0.2); cx.lineTo(3 + 2 * k, 2 + 4 * k); cx.stroke();
  }
  cx.restore();
}
function drawLeafAtBranch(ph) {
  const p = leafPose(), g = Game;
  const calm = ph >= 0 ? smooth(ph / 1.5) : 0;                        // 結末：風が静まると、傷みも目立たなくなる
  const glow = ph >= 0 ? smooth((ph - CFG.win.sun) / 1.6) : 0;        // 結末：朝日がさす
  cx.save();
  cx.translate(PIVOT.x + p.tx, PIVOT.y + p.ty);
  cx.rotate(p.ang);
  cx.scale(p.sx, p.sy);
  const exhausted = g.exhaust > 0 ? 1 : 0;
  paintLeaf({ pale: exhausted * 0.6 * (1 - calm), tear: g.tear * (1 - calm), glow });
  cx.restore();
}
// 退院の結末：枝に朝日がさし、小さな雪がうっすら積もる（葉はちぎれない）
function drawEndingLight(ph) {
  if (ph < 0) return;
  const W3 = CFG.win, a = smooth((ph - W3.sun) / 1.6), sn = smooth((ph - W3.snow) / 2.0);
  if (a > 0.01) {
    const gr = cx.createRadialGradient(PIVOT.x - 4, PIVOT.y + 14, 4, PIVOT.x - 4, PIVOT.y + 14, 46);
    gr.addColorStop(0, 'rgba(255,234,184,' + (0.55 * a).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,234,184,0)');
    cx.fillStyle = gr; cx.fillRect(PIVOT.x - 60, PIVOT.y - 40, 120, 110);
    cx.fillStyle = 'rgba(255,240,200,' + (0.09 * a).toFixed(3) + ')';
    cx.beginPath(); cx.moveTo(10, -6); cx.lineTo(32, -6); cx.lineTo(70, 70); cx.lineTo(44, 70); cx.closePath(); cx.fill();
    cx.beginPath(); cx.moveTo(36, -6); cx.lineTo(46, -6); cx.lineTo(80, 64); cx.lineTo(70, 64); cx.closePath(); cx.fill();
  }
  if (sn > 0.01 && MAIN_PTS) {
    cx.save(); cx.fillStyle = 'rgba(250,251,253,' + (0.92 * sn).toFixed(3) + ')';
    for (const i of [5, 8, 11, 14, 17, 20, 23, 26]) {
      const q = MAIN_PTS[i]; cx.beginPath(); cx.ellipse(q.x, q.y - 2.0, 2.6 * sn, 0.9 * sn, 0.1, 0, 6.283); cx.fill();
    }
    cx.restore();
  }
}
// 飛ばされた葉（始点は付け根）
function startFly() {
  const p = leafPose();
  const ca = Math.cos(p.ang), sa = Math.sin(p.ang);
  V.fly = { x: PIVOT.x - sa * 18, y: PIVOT.y + ca * 18, rot: p.ang, vx: 40, vy: -14, vr: 2.2 + Math.random(), t: 0 };
}
function drawFlyingLeaf() {
  const f = V.fly, a = clamp(1 - (f.t - 1.7) / 0.6, 0, 1);
  if (a <= 0) return;
  cx.save();
  cx.globalAlpha = a;
  cx.translate(f.x, f.y); cx.rotate(f.rot); cx.scale(0.6, 0.6 * (0.55 + 0.45 * Math.abs(Math.cos(f.t * 5))));
  cx.translate(0, -18);
  paintLeaf({ pale: 0.1, tear: 0.6 });
  cx.restore();
}

function drawParts() {
  for (const p of V.parts) {
    cx.save();
    cx.globalAlpha = 0.62 * p.a;
    cx.translate(p.x, p.y); cx.rotate(p.rot); cx.scale(p.s * 0.22, p.s * 0.22 * (0.5 + 0.5 * Math.abs(Math.cos(p.rot * 1.7))));
    cx.translate(0, -18);
    paintLeaf({ pale: 0.35, tear: 0 });
    cx.restore();
  }
}
function drawStreaks() {
  cx.save(); cx.lineCap = 'round'; cx.lineWidth = 0.5;
  for (const s of V.streaks) { cx.strokeStyle = 'rgba(255,255,255,' + s.a + ')'; cx.beginPath(); cx.moveTo(s.x - s.dir * s.l, s.y); cx.lineTo(s.x, s.y); cx.stroke(); }
  cx.restore();
}

// 握力のリング（葉のまわり）と、ちぎれ度の小さな弧（内側）。見る所を葉に集める。仮の絵
function drawLeafRings() {
  const g = Game;
  if (g.mode !== 'play' && g.mode !== 'between' && g.mode !== 'intro') return;
  const ang = -(0.05 + V.sw * (1 - 0.72 * V.press) * 0.95);
  const cxw = PIVOT.x - Math.sin(ang) * 17, cyw = PIVOT.y + Math.cos(ang) * 17, R = 24;
  const T0 = -Math.PI / 2;
  const full = g.grip > 0.995 && !g.holding && g.exhaust <= 0;
  cx.save(); cx.lineCap = 'round';
  // 握力
  cx.lineWidth = 1.3;
  cx.strokeStyle = 'rgba(40,30,20,' + (full ? 0.08 : 0.18) + ')';
  cx.beginPath(); cx.arc(cxw, cyw, R, 0, 6.283); cx.stroke();
  if (g.grip > 0.01) {
    const ex = g.exhaust > 0;
    cx.globalAlpha = full ? 0.3 : (ex ? 0.55 + 0.25 * Math.sin(V.vt * 14) : 0.95);
    cx.strokeStyle = ex ? '#8d8176' : '#4f8a3c';
    if (ex) cx.setLineDash([1.4, 1.8]);
    cx.beginPath(); cx.arc(cxw, cyw, R, T0, T0 + 6.283 * g.grip); cx.stroke();
    cx.setLineDash([]);
  }
  // ちぎれ度（弧が伸びるほど危ない）
  if (g.tear > 0.03) {
    cx.globalAlpha = 0.9; cx.lineWidth = 0.9; cx.strokeStyle = '#b13a22';
    cx.beginPath(); cx.arc(cxw, cyw, R - 2.4, T0, T0 + 6.283 * g.tear); cx.stroke();
  }
  cx.restore();
}

// 画面上部：いま何日目・どんな天気か、7つの印（過ぎた日は塗る）
function drawHud() {
  const g = Game, m = g.mode;
  if (m === 'ready' || m === 'win' || m === 'lose') return;
  const ink = V.dark > 0.25 ? '240,235,224' : '74,64,54';
  cx.save(); cx.textAlign = 'right'; cx.textBaseline = 'alphabetic';
  cx.fillStyle = 'rgb(' + ink + ')'; cx.font = 'bold 4.8px ' + FONT;
  cx.fillText((g.day + 1) + '日目　' + g.dayCfg().name, 93, 9.5);
  const n = CFG.dayCount, sp = 4, x0 = 93 - (n - 1) * sp - 1.4;
  for (let i = 0; i < n; i++) {
    const x = x0 + i * sp, y = 14.6;
    cx.beginPath(); cx.arc(x, y, i === g.day ? 1.5 : 1.05, 0, 6.283);
    if (i < g.day) { cx.fillStyle = 'rgba(' + ink + ',0.8)'; cx.fill(); }
    else if (i === g.day) { cx.fillStyle = '#c5782f'; cx.fill(); cx.strokeStyle = 'rgba(' + ink + ',0.9)'; cx.lineWidth = 0.45; cx.stroke(); }
    else { cx.strokeStyle = 'rgba(' + ink + ',0.55)'; cx.lineWidth = 0.4; cx.stroke(); }
  }
  cx.restore();
}
function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
