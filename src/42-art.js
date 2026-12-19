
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
  for (const [dx, dy, r] of [[0, 0, 9], [-6, 6, 7], [6, 5, 7.5], [-2, -8, 6]]) {
    cx.beginPath(); cx.ellipse(x + sway * 1.15 + dx, baseY - h + dy, r * 1.15, r, 0, 0, 6.283); cx.fill();
  }
  cx.restore();
}
function drawFarTrees(w) {
  const g = Game, v = V.vt;
  // 地面
  cx.fillStyle = '#7f7a6e'; cx.fillRect(-60, 152, 220, 80);
  // 木は風の向きに傾く。予告のあいだは、これから来る向きへ傾いて震える（木枯らしの日は向きが分かる）
  const swayBase = Math.sin(v * 1.4) * 0.5 + V.sw * 2.8 + g.warn * g.warnDir * 2.4;
  const warnShake = g.warn * (Math.sin(v * 9) * 1.8 + Math.sin(v * 13.7 + 1) * 1.1);
  tree(5, 154, 44, swayBase + warnShake * 0.9, '#8a8478');
  tree(94, 154, 56, swayBase * 1.2 + warnShake * 1.1, '#857f72');
  tree(-4, 156, 60, swayBase + warnShake, '#6f6a5f');
  tree(104, 156, 48, swayBase + warnShake, '#6f6a5f');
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
function drawBranch() {
  cx.save();
  cx.strokeStyle = '#4f4034'; cx.lineCap = 'round';
  cx.lineWidth = 5.2;
  cx.beginPath(); cx.moveTo(-12, 22); cx.bezierCurveTo(14, 20, 38, 40, PIVOT.x + 3, PIVOT.y - 1); cx.stroke();
  cx.lineWidth = 2.6;
  cx.beginPath(); cx.moveTo(24, 31); cx.quadraticCurveTo(34, 20, 44, 17); cx.stroke();
  cx.beginPath(); cx.moveTo(8, 22); cx.quadraticCurveTo(14, 10, 12, 2); cx.stroke();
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
  // かすかな傷み（ちぎれ度）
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
function drawLeafAtBranch(detach) {
  const p = leafPose(), g = Game, dt = detach || 0;
  cx.save();
  cx.translate(PIVOT.x + p.tx, PIVOT.y + p.ty);
  cx.rotate(p.ang + dt * 0.4 + Math.sin(V.vt * 31) * 0.025 * dt);
  cx.scale(p.sx, p.sy);
  const exhausted = g.exhaust > 0 ? 1 : 0;
  paintLeaf({ pale: exhausted * 0.6, tear: Math.max(g.tear, dt * 0.6) });
  cx.restore();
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
