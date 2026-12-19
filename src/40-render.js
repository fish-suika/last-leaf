
// ===== 画面の大きさ・見た目の状態（ロジックには触れない）=====
const cv = document.getElementById('cv'), cx = cv.getContext('2d');
let DPR = 1, W = 360, H = 640, S = 3.6, OX = 0, OY = 0;
const FONT = '"Hiragino Maru Gothic ProN","Yu Gothic UI","Meiryo",sans-serif';
const lerp = (a, b, k) => a + (b - a) * k;
function mixc(c1, c2, k) {
  const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const a = p(c1), b = p(c2);
  return '#' + a.map((v, i) => Math.round(lerp(v, b[i], clamp(k, 0, 1))).toString(16).padStart(2, '0')).join('');
}
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth; H = window.innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  const fw = Math.min(W, H * CFG.fieldW / CFG.fieldH);
  S = fw / CFG.fieldW; OX = (W - fw) / 2; OY = (H - CFG.fieldH * S) / 2;
}
function setWorld() { cx.setTransform(DPR * S, 0, 0, DPR * S, DPR * OX, DPR * OY); }

// 見た目だけの状態
const V = {
  vt: 0,            // 見た目の時間
  press: 0,         // しがみつきの縮み 0〜1
  pulse: 0,         // 押した瞬間の反応（1 から減る）
  pulseOk: true,    // false = 力尽き中（ぷるぷるだけ）
  tremble: 0,       // ぷるぷるの強さ
  sw: 0,            // 向きつきの風（右向きが正）をなめらかにしたもの
  fly: null,        // 飛ばされた葉
  parts: [],        // 舞う落ち葉
  streaks: [],      // 突風の筋
  rain: [], snow: [],
  smile: 0, mood: 0, health: 0, posture: 0, light: 1,   // 患者（微笑み・表情・顔色・体の起こし方）と病室の明かり
  sky: null, dark: 0, rainAmt: 0, snowAmt: 0,   // 天気に合わせてなめらかに変わる
  lastWindParts: 0, rainAcc: 0, snowAcc: 0,
};
// 葉の付け根（枝の先）
const PIVOT = { x: 58, y: 36 };

function updateVis(dt) {
  const g = Game, C = CFG, d = g.dayCfg();
  V.vt += dt;
  // 天気（空の色・暗さ・雨・雪）：日が替わると少しずつ変わる。最初は一気に合わせる
  if (!V.sky) { V.sky = d.sky.slice(); V.dark = d.dark; V.rainAmt = d.rain; V.snowAmt = d.snow; }
  const k = Math.min(1, C.skyLerp * dt);
  V.sky = V.sky.map((c, i) => mixc(c, d.sky[i], k));
  V.dark = lerp(V.dark, d.dark, k); V.rainAmt = lerp(V.rainAmt, d.rain, k); V.snowAmt = lerp(V.snowAmt, d.snow, k);

  // 患者：葉を見つめている。ちぎれ度が高いと不安、突風をしのぐと微笑む。日が進むと顔色がよく、体を起こす
  const playing = g.mode === 'play' || g.mode === 'between';
  const moodT = g.mode === 'loseEnd' || g.mode === 'lose' ? -0.9 : (playing ? V.smile * 0.9 - 1.2 * g.tear - 0.3 * g.warn : (g.mode === 'winEnd' || g.mode === 'win' ? 0.8 : 0));
  V.smile = Math.max(0, V.smile - dt / C.smileHold);
  V.mood += (moodT - V.mood) * Math.min(1, 6 * dt);
  V.health += (C.dayHealth[g.day] - V.health) * Math.min(1, 0.8 * dt);
  V.posture += (C.dayPosture[g.day] - V.posture) * Math.min(1, 0.8 * dt);
  if (g.mode === 'loseEnd') V.light = 1 - smooth((g.endT - C.loseFly) / C.loseLightFade);
  else if (g.mode === 'lose') V.light = 0;
  else V.light += (1 - V.light) * Math.min(1, 4 * dt);

  const target = g.gripping() ? 1 : 0;
  V.press += (target - V.press) * Math.min(1, (target > V.press ? C.pressAttack : C.pressRelease) * dt);
  V.pulse = Math.max(0, V.pulse - dt * 4.5);
  const exhHold = g.mode === 'play' && g.holding && g.exhaust > 0;
  const tTarget = (g.exhaust > 0 ? 0.35 : 0) + (exhHold ? 0.65 : 0);
  V.tremble += (tTarget - V.tremble) * Math.min(1, 12 * dt);
  const w = windView();
  const swT = (g.mode === 'ready' ? 1 : g.windDir) * w;
  V.sw += (swT - V.sw) * Math.min(1, 16 * dt);
  // 落ち葉：ふだんは少し、予告のあいだと突風のあいだは多く。向きは予告の向き
  const dir = g.warn > 0.15 ? g.warnDir : (g.mode === 'ready' ? 1 : g.windDir);
  const rate = 0.7 + 2.5 * w + 9 * g.warn;
  V.lastWindParts += rate * dt;
  while (V.lastWindParts >= 1) {
    V.lastWindParts -= 1;
    V.parts.push({ x: dir > 0 ? -6 : 106, y: 8 + Math.random() * 160, vx: 10 + Math.random() * 14 + w * 40 + g.warn * 24, vy: -4 + Math.random() * 12, dir, rot: Math.random() * 6.28, vr: (Math.random() - .5) * 6, s: 0.9 + Math.random() * 1.1, ph: Math.random() * 6.28, a: 0 });
  }
  for (const p of V.parts) {
    p.x += p.dir * (p.vx + w * 22) * dt; p.y += (p.vy + Math.sin(V.vt * 3 + p.ph) * 7) * dt; p.rot += p.vr * dt * p.dir; p.a = Math.min(1, p.a + dt * 2);
  }
  V.parts = V.parts.filter(p => p.x < 114 && p.x > -14 && p.y < 190);
  // 突風の筋
  // 予告のあいだは、これから来る向きの筋が、画面の端から葉の高さへ向かってくる。突風のあいだは濃く。収まりはじめたら新しい筋は出ない（＝離していい）
  const warnS = g.warn > 0.15 && !g.decaying;
  if ((g.gusting || warnS) && Math.random() < (g.gusting ? 0.7 : 0.45 * g.warn)) {
    const sd = g.gusting ? g.windDir : g.warnDir;
    V.streaks.push({ x: sd > 0 ? -10 : 110, dir: sd, y: 28 + Math.random() * 52, l: 16 + Math.random() * 20, v: 170 + Math.random() * 90, a: g.gusting ? 0.4 + 0.2 * Math.random() : 0.14 + 0.2 * g.warn });
  }
  if (g.gusting && Math.random() < 0.25) V.streaks.push({ x: g.windDir > 0 ? -10 : 110, dir: g.windDir, y: 6 + Math.random() * 160, l: 14 + Math.random() * 18, v: 150 + Math.random() * 90, a: 0.2 });
  for (const s of V.streaks) s.x += s.dir * s.v * dt;
  V.streaks = V.streaks.filter(s => s.x < 125 && s.x > -25);
  // 雨
  V.rainAcc += V.rainAmt * dt;
  while (V.rainAcc >= 1) { V.rainAcc -= 1; V.rain.push({ x: -20 + Math.random() * 140, y: -6, v: 120 + Math.random() * 50, l: 3 + Math.random() * 3 }); }
  for (const r of V.rain) { r.y += r.v * dt; r.x += (14 + V.sw * 55) * dt; }
  V.rain = V.rain.filter(r => r.y < 182);
  // 雪
  V.snowAcc += V.snowAmt * dt;
  while (V.snowAcc >= 1) { V.snowAcc -= 1; V.snow.push({ x: -10 + Math.random() * 120, y: -4, v: 9 + Math.random() * 10, r: 0.3 + Math.random() * 0.5, ph: Math.random() * 6.28 }); }
  for (const s of V.snow) { s.y += s.v * dt; s.x += (Math.sin(V.vt * 1.5 + s.ph) * 4 + 3 + V.sw * 30) * dt; }
  V.snow = V.snow.filter(s => s.y < 182);
  // 飛ばされた葉
  const f = V.fly;
  if (f) {
    f.t += dt;
    f.vx += (60 - f.vx * 0.5) * dt; f.vy += (-8 + Math.sin(f.t * 5) * 22) * dt;
    f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt;
  }
}
// 開始の演出のあいだは、枝の葉を散らす風（見た目だけ）
function introWind() { const u = Game.introT, L = CFG.introLen; return 0.62 * smooth(u / 0.4) * (1 - smooth((u - (L - 0.5)) / 0.5)); }
function windView() { return Game.mode === 'ready' ? Game.baseAt(V.vt) : (Game.mode === 'intro' ? introWind() : Game.wind); }

// 葉の見かけの位置と角度（描画・飛ばされる始点で共通）
function leafPose() {
  const g = Game, w = windView(), P = V.press;
  let ang = -(0.05 + V.sw * (1 - 0.72 * P) * 0.95);
  ang += Math.sin(V.vt * 1.3) * 0.025 * (1 - P);
  ang += Math.sin(V.vt * (13 + 10 * w)) * 0.035 * w * (1 - P);
  ang += Math.sin(V.vt * 47) * (0.05 * g.tear * g.tear + 0.075 * V.tremble);
  ang += Math.sin(V.vt * 61) * 0.04 * V.pulse * (V.pulseOk ? 0 : 1);
  const pulseSq = V.pulseOk ? V.pulse : 0;
  const sy = 1 - 0.2 * P - 0.1 * pulseSq, sx = 1 + 0.1 * P + 0.06 * pulseSq;
  const tx = Math.sin(V.vt * 53) * 0.5 * V.tremble, ty = 0;
  return { ang, sx, sy, tx, ty };
}

function render() {
  const g = Game, w = windView();
  cx.setTransform(1, 0, 0, 1, 0, 0);
  drawBackground(w);
  setWorld();
  drawFarTrees(w);
  drawHospital();
  drawDark();
  drawWindow();
  drawStreaks();
  drawBranch();
  drawExtraLeaves();
  const ph = winPhase(), W3 = CFG.win;
  if (!V.fly && !(ph >= W3.drift)) drawLeafAtBranch(ph >= W3.detach ? (ph - W3.detach) / (W3.drift - W3.detach) : 0);
  drawEndingScene();
  if (V.fly) drawFlyingLeaf();
  drawParts();
  drawWeather();
  drawLeafRings();
  drawHud();
}
