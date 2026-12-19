
// ===== 病院・窓・患者・結末の演出（仮より一段上の簡素な絵）=====
// 窓（遊ぶ場所の座標）。表情が見えるように大きく。中の部屋は、ベッドの頭のほうを大きく写す
const WIN = { x: 20, y: 95, w: 60, h: 42 };
const DOOR = { x: 44, w: 12, y: 142, h: 10 };
const GROUND_Y = 152;
const ROOM_K = 1.75, ROOM_C = { x: 40, y: 114.5 };   // 部屋の絵（もとの座標）の写しかた：ここを窓の中心に、この倍率で

// 結末のクリアの進み（秒）。クリアの結末の外では -1（演出なし）、結果の画面では大きな値
function winPhase() { return Game.mode === 'winEnd' ? Game.endT : (Game.mode === 'win' ? 99 : -1); }

// 病院の建物（背景。くすんだ秋の色。暗い天気では暗くなる）
function drawHospital() {
  cx.save();
  cx.fillStyle = '#b3ad9f'; cx.fillRect(12, 90, 76, GROUND_Y - 90);            // 壁
  // 壁の汚れ・雨だれ（ほんの少し）
  cx.fillStyle = 'rgba(90,80,64,0.07)';
  for (const x of [15, 24, 62, 74, 85]) cx.fillRect(x, 91, 0.9, 20 + (x * 7) % 17);
  cx.fillStyle = '#9f998b'; cx.fillRect(10, 86.5, 80, 4.5);                       // 屋根のふち
  cx.fillStyle = '#8f897c'; cx.fillRect(10, 90.4, 80, 0.8);
  cx.fillStyle = '#8f897c'; cx.fillRect(12, GROUND_Y - 3.4, 76, 3.4);             // 土台
  // 小さな窓（ほかの病室）
  cx.fillStyle = '#939a98';
  for (const [x, y] of [[13.6, 100], [13.6, 116], [82.4, 100], [82.4, 116]]) { cx.fillRect(x, y, 4, 7); }
  // 十字の看板（控えめ・入口のわき）
  cx.fillStyle = '#a07872'; cx.fillRect(68.8, 143.4, 2.2, 5.8); cx.fillRect(67.0, 145.2, 5.8, 2.2);
  // 入口
  cx.fillStyle = '#7e786c'; rr(cx, DOOR.x - 1, DOOR.y - 1.6, DOOR.w + 2, 2, 0.6); cx.fill();
  cx.fillStyle = '#8a8478'; rr(cx, DOOR.x, DOOR.y, DOOR.w, DOOR.h + 0.01, 1); cx.fill();
  cx.fillStyle = '#6a655a'; cx.fillRect(DOOR.x + DOOR.w / 2 - 0.3, DOOR.y + 1, 0.6, DOOR.h - 1);
  cx.restore();
}

// 患者の顔と体（部屋の座標。窓の中で拡大される）。mood は -1（不安）〜 +1（微笑み）
function drawPatient(alpha) {
  const p = V.posture, h = V.health, m = clamp(V.mood, -1, 1);
  const th = p * 1.22, dx = -Math.cos(th), dy = -Math.sin(th);
  const br = Math.sin(V.vt * 1.3) * 0.12;
  const hip = { x: 47, y: 121.5 + br };
  const head = { x: hip.x + dx * 13, y: hip.y + dy * 13 };
  const skin = mixc(mixc('#c9bfb6', '#dcc9b6', 0.4), '#efc8a8', h);   // 日が浅いうちは青白く、日がたつと血色がもどる
  cx.save();
  cx.globalAlpha = alpha;
  // 枕
  cx.fillStyle = '#eceae4'; cx.beginPath(); cx.ellipse(35.5, 123.6, 6.4, 2.6, 0, 0, 6.283); cx.fill();
  if (p > 0.25) { cx.save(); cx.translate(hip.x + dx * 5 - 2.2, hip.y + dy * 5 - 0.4); cx.rotate(-(1.57 - th)); cx.fillStyle = '#e4e2dc'; rr(cx, -2.6, -6, 3.2, 11, 1.4); cx.fill(); cx.restore(); }
  // 体（寝間着）
  cx.lineCap = 'round'; cx.strokeStyle = '#cdd6e0'; cx.lineWidth = 6.4;
  cx.beginPath(); cx.moveTo(hip.x, hip.y); cx.lineTo(hip.x + dx * 8.5, hip.y + dy * 8.5); cx.stroke();
  // 掛け布団
  cx.fillStyle = '#8fa8ba'; rr(cx, 46, 116.8, 23, 8.6, 3.2); cx.fill();
  cx.strokeStyle = 'rgba(255,255,255,0.28)'; cx.lineWidth = 0.5; cx.beginPath(); cx.moveTo(47.5, 118.6); cx.lineTo(67, 118.6); cx.stroke();
  // 髪・顔
  cx.save();
  cx.translate(head.x, head.y); cx.rotate(-(1 - p) * 0.75);
  cx.fillStyle = skin; cx.beginPath(); cx.arc(0, 0, 4.7, 0, 6.283); cx.fill();
  cx.fillStyle = '#4a3c35'; cx.beginPath(); cx.arc(0, -0.3, 4.9, Math.PI * 1.02, Math.PI * 1.98); cx.quadraticCurveTo(0, -2.3, -4.9, -0.7); cx.fill();
  // 血色（ほお）。体調が悪いうちはほとんど出ない
  cx.fillStyle = 'rgba(224,130,120,' + (0.06 + 0.5 * h).toFixed(2) + ')';
  cx.beginPath(); cx.arc(-2.9, 1.6, 1.15, 0, 6.283); cx.arc(2.9, 1.6, 1.15, 0, 6.283); cx.fill();
  // 目（葉のほう＝上を見ている）。うれしいときはやさしく細める
  const smileEye = clamp((m - 0.25) / 0.5, 0, 1);
  cx.fillStyle = '#4a3a34';
  if (smileEye < 0.99) {
    cx.save(); cx.globalAlpha *= 1 - smileEye;
    cx.beginPath(); cx.arc(-1.8, -0.4, 0.72, 0, 6.283); cx.arc(1.8, -0.4, 0.72, 0, 6.283); cx.fill();
    cx.restore();
  }
  if (smileEye > 0.01) {
    cx.save(); cx.globalAlpha *= smileEye; cx.strokeStyle = '#4a3a34'; cx.lineWidth = 0.5;
    cx.beginPath(); cx.arc(-1.8, -0.1, 0.8, Math.PI * 1.1, Math.PI * 1.9); cx.moveTo(2.6, -0.1); cx.arc(1.8, -0.1, 0.8, Math.PI * 1.1, Math.PI * 1.9); cx.stroke();
    cx.restore();
  }
  // 眉：不安だと内側が上がって八の字、微笑むと穏やかに下がる
  cx.strokeStyle = '#4a3c35'; cx.lineWidth = 0.5;
  const inner = -2.2 + m * 0.85, outer = -2.2 - m * 0.15;
  cx.beginPath(); cx.moveTo(-3.1, outer + 0.15); cx.lineTo(-0.7, inner); cx.moveTo(3.1, outer + 0.15); cx.lineTo(0.7, inner); cx.stroke();
  // 口：不安だと下向き、微笑むと上向きに大きく
  cx.strokeStyle = '#8a5a50'; cx.lineWidth = 0.55;
  cx.beginPath(); cx.moveTo(-1.5, 2.45 - m * 0.2); cx.quadraticCurveTo(0, 2.45 + m * 1.9, 1.5, 2.45 - m * 0.2); cx.stroke();
  // 不安なときのひとすじの汗（ちぎれそうなとき）
  if (m < -0.55) { cx.fillStyle = 'rgba(190,215,235,' + clamp((-m - 0.55) * 1.6, 0, 0.8).toFixed(2) + ')'; cx.beginPath(); cx.ellipse(4.4, -1.4, 0.4, 0.7, 0, 0, 6.283); cx.fill(); }
  cx.restore();
  cx.restore();
}

// 窓（病室）と患者。暗い天気では、窓の明かりが温かく目立つ。失敗の結末では明かりが消える
function drawWindow() {
  const g = Game, ph = winPhase(), W3 = CFG.win;
  const night = clamp(V.dark / 0.5, 0, 1);
  const day = mixc('#e6e1d3', '#efddb4', 0.25);
  const lit = mixc(day, '#f6cf82', night);
  const inside = mixc('#20252e', lit, V.light);
  const frame = mixc('#8c867a', '#2c313a', V.dark * 1.2);
  const wcx = WIN.x + WIN.w / 2, wcy = WIN.y + WIN.h / 2;
  // 光のにじみ（夜は目立つ）
  if (night > 0.2 && V.light > 0.05) {
    const gr = cx.createRadialGradient(wcx, wcy, 8, wcx, wcy, 52);
    gr.addColorStop(0, 'rgba(255,205,125,' + (0.34 * night * V.light).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,205,125,0)');
    cx.fillStyle = gr; cx.fillRect(WIN.x - 34, WIN.y - 34, WIN.w + 68, WIN.h + 68);
  }
  cx.save();
  cx.fillStyle = frame; cx.fillRect(WIN.x - 1.8, WIN.y - 1.8, WIN.w + 3.6, WIN.h + 3.6 + 2);
  cx.beginPath(); cx.rect(WIN.x, WIN.y, WIN.w, WIN.h); cx.clip();
  cx.fillStyle = inside; cx.fillRect(WIN.x, WIN.y, WIN.w, WIN.h);
  // 部屋（もとの座標で描いて、窓の中心に拡大して写す）
  cx.save();
  cx.translate(wcx, wcy); cx.scale(ROOM_K, ROOM_K); cx.translate(-ROOM_C.x, -ROOM_C.y);
  const dim = 1 - V.light;
  cx.fillStyle = mixc('#d9d0bc', '#1a1e26', dim); cx.fillRect(0, 129, 100, 12);                       // 床
  cx.fillStyle = mixc('#cfc7b4', '#161a21', dim); cx.fillRect(0, 128.4, 100, 0.8);                    // 幅木
  cx.fillStyle = mixc('#8a6f58', '#14171d', dim); cx.fillRect(28.4, 104, 2.6, 30); cx.fillRect(28.4, 130, 44, 2.4);   // ベッドの枠
  cx.fillStyle = mixc('#f2f0ea', '#1e222a', dim); cx.fillRect(30.4, 125.2, 38.6, 4.8);   // マットレス
  if (ph < 0 || ph < W3.fadeB) {
    const pa = (ph < 0 ? 1 : 1 - smooth((ph - W3.fadeA) / (W3.fadeB - W3.fadeA))) * (0.15 + 0.85 * V.light);
    if (pa > 0.01) drawPatient(pa);
  }
  cx.restore();
  cx.restore();
  // カーテン（窓の両わきに、くすんだ色で）
  const cw = 6.2, cc = mixc('#a9a592', '#262b33', V.dark * 1.1 + dim * 0.5);
  cx.save(); cx.beginPath(); cx.rect(WIN.x, WIN.y, WIN.w, WIN.h); cx.clip();
  cx.fillStyle = cc;
  cx.beginPath(); cx.moveTo(WIN.x, WIN.y); cx.lineTo(WIN.x + cw, WIN.y); cx.quadraticCurveTo(WIN.x + cw * 0.5, WIN.y + WIN.h * 0.55, WIN.x + cw * 0.75, WIN.y + WIN.h); cx.lineTo(WIN.x, WIN.y + WIN.h); cx.closePath(); cx.fill();
  cx.beginPath(); cx.moveTo(WIN.x + WIN.w, WIN.y); cx.lineTo(WIN.x + WIN.w - cw, WIN.y); cx.quadraticCurveTo(WIN.x + WIN.w - cw * 0.5, WIN.y + WIN.h * 0.55, WIN.x + WIN.w - cw * 0.75, WIN.y + WIN.h); cx.lineTo(WIN.x + WIN.w, WIN.y + WIN.h); cx.closePath(); cx.fill();
  cx.strokeStyle = 'rgba(70,64,52,0.18)'; cx.lineWidth = 0.4;
  for (const k of [0.3, 0.6]) {
    cx.beginPath(); cx.moveTo(WIN.x + cw * k, WIN.y); cx.lineTo(WIN.x + cw * k * 0.9, WIN.y + WIN.h); cx.moveTo(WIN.x + WIN.w - cw * k, WIN.y); cx.lineTo(WIN.x + WIN.w - cw * k * 0.9, WIN.y + WIN.h); cx.stroke();
  }
  cx.restore();
  // 窓の枠（真ん中の桟は引き戸の継ぎ目だけ、細く）と敷居
  cx.fillStyle = mixc('#a8a296', '#3a3f48', V.dark * 1.2); cx.fillRect(WIN.x - 3, WIN.y + WIN.h + 1.8, WIN.w + 6, 1.8);
}

// 退院した人（木の下に立って葉を見上げる）。x = 足元の横位置、Y = 足元
function drawPerson(x, Y, alpha, armUp, smile, walk) {
  const bob = walk ? Math.abs(Math.sin(V.vt * 7)) * 0.5 : 0, lg = walk ? Math.sin(V.vt * 7) * 1.1 : 0;
  Y -= bob;
  cx.save(); cx.globalAlpha = alpha; cx.lineCap = 'round';
  cx.strokeStyle = '#5b6678'; cx.lineWidth = 1.7;
  cx.beginPath(); cx.moveTo(x - 1.1, Y - 5); cx.lineTo(x - 1.3 + lg, Y); cx.moveTo(x + 1.1, Y - 5); cx.lineTo(x + 1.3 - lg, Y); cx.stroke();
  cx.fillStyle = '#7b90a8'; rr(cx, x - 2.9, Y - 12.4, 5.8, 8, 2); cx.fill();
  // 腕（手のひらは前に差し出して、上を向く）
  const sh = { x: x + 1.8, y: Y - 11 }, hand = { x: x + 4 + 0 * armUp, y: Y - 13 };
  const arm0 = { x: x + 2.2, y: Y - 7.2 };
  const ax = lerp(arm0.x, hand.x, armUp), ay = lerp(arm0.y, hand.y, armUp);
  cx.strokeStyle = '#7b90a8'; cx.lineWidth = 1.6; cx.beginPath(); cx.moveTo(sh.x, sh.y); cx.lineTo(ax, ay); cx.stroke();
  cx.fillStyle = '#efc8a8'; cx.beginPath(); cx.arc(ax, ay, 0.95, 0, 6.283); cx.fill();
  // 頭（上を向く）
  const hx = x, hy = Y - 15.2;
  cx.fillStyle = '#efc8a8'; cx.beginPath(); cx.arc(hx, hy, 2.7, 0, 6.283); cx.fill();
  cx.fillStyle = '#4a3c35'; cx.beginPath(); cx.arc(hx, hy - 0.2, 2.85, Math.PI * 1.02, Math.PI * 1.98); cx.fill();
  cx.fillStyle = '#4a3a34'; cx.beginPath(); cx.arc(hx - 1, hy - 0.6, 0.35, 0, 6.283); cx.arc(hx + 1, hy - 0.6, 0.35, 0, 6.283); cx.fill();
  cx.strokeStyle = '#8a5a50'; cx.lineWidth = 0.35; cx.beginPath(); cx.moveTo(hx - 0.8, hy + 1.2); cx.quadraticCurveTo(hx, hy + 1.2 + 0.7 * smile, hx + 0.8, hy + 1.2); cx.stroke();
  cx.restore();
}
function personHand(x, Y) { return { x: x + 4, y: Y - 13 }; }

const PERSON_X = 62, PERSON_Y = 154;
// クリアの結末のあいだ（と結果の画面）に、地面の人と、舞い降りる葉を描く
function drawEndingScene() {
  const ph = winPhase(), W3 = CFG.win;
  if (ph < 0) return;
  // 入口から出て、木の下まで歩く
  const wk = smooth((ph - W3.walkA) / (W3.walkB - W3.walkA));
  if (ph >= W3.walkA) {
    const x = lerp(DOOR.x + DOOR.w / 2, PERSON_X, wk), moving = wk > 0.01 && wk < 0.99;
    const arm = smooth((ph - W3.look) / 0.6);
    drawPerson(x, PERSON_Y, clamp((ph - W3.walkA) / 0.4, 0, 1), arm, smooth((ph - W3.look - 0.3) / 0.8), moving);
  }
  // 葉：離れて、ゆっくり舞って手のひらへ
  if (ph >= W3.drift) {
    const u = clamp((ph - W3.drift) / (W3.land - W3.drift), 0, 1), e = 0.5 * u + 0.5 * u * u * (3 - 2 * u);
    const hand = personHand(PERSON_X, PERSON_Y), tx = hand.x - 3.8, ty = hand.y - 0.9;
    const sx = lerp(PIVOT.x, tx, e) + 11 * Math.sin(u * 8.5) * Math.pow(1 - u, 0.9);
    const sy = lerp(PIVOT.y + 3, ty, e);
    const rot = lerp(-0.45, -1.5, e) + 0.85 * Math.sin(u * 7 + 0.6) * (1 - u);
    const sc = lerp(1, 0.22, smooth(u));
    cx.save(); cx.translate(sx, sy); cx.rotate(rot); cx.scale(sc, sc * (0.7 + 0.3 * Math.abs(Math.cos(u * 9)) * (1 - u) + 0.3 * u));
    paintLeaf({ pale: 0.15, tear: 0.5 * (1 - u) });
    cx.restore();
  }
}

// 枝に残っていた葉（開始の演出で順に散る）
const EXTRA_LEAVES = [
  { x: 11, y: 25, s: 0.6, a: 0.1 }, { x: 26, y: 30, s: 0.7, a: -0.05 }, { x: 43, y: 35, s: 0.62, a: 0.08 },
  { x: 44, y: 17, s: 0.55, a: -0.12 }, { x: 12, y: 3, s: 0.5, a: 0.05 },
];
function drawExtraLeaves() {
  const m = Game.mode;
  if (m !== 'ready' && m !== 'intro') return;
  const t = m === 'intro' ? Game.introT : -1;
  EXTRA_LEAVES.forEach((L, i) => {
    const ts = CFG.introScatter[i], pale = 0.05 + 0.08 * i;
    cx.save();
    if (t < ts - 0.15) {   // まだ枝についている
      cx.translate(L.x, L.y); cx.rotate(L.a - V.sw * 0.5 + Math.sin(V.vt * 1.7 + i * 1.3) * 0.05);
      cx.scale(L.s, L.s); paintLeaf({ pale, tear: 0 });
    } else {
      const u = Math.max(0, t - ts), shake = t < ts ? Math.sin(V.vt * 40) * 0.08 : 0;
      const k = CFG.introFly;
      if (u > k) { cx.restore(); return; }
      const a = 1 - smooth((u - 0.7 * k) / (0.3 * k));
      cx.globalAlpha = a;
      cx.translate(L.x + 80 * u * (0.55 + 0.45 * u) , L.y + 20 * u + Math.sin(u * 6 + i) * 5 - 5 * u);
      cx.rotate(L.a + shake - u * (3.2 + i * 0.5)); cx.scale(L.s * (1 - 0.15 * u), L.s * (0.5 + 0.5 * Math.abs(Math.cos(u * 5 + i))));
      paintLeaf({ pale, tear: 0 });
    }
    cx.restore();
  });
}
