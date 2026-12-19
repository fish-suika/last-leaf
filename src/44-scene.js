// ===== 病院・患者の部屋・結末の演出 =====
// 病院は寄りの絵：患者の窓とその周りの窓が、同じくらいの大きさで並ぶ。ほかの部屋は外から中が見えず、患者の部屋の窓だけ中まで見える（温かい明かり）
const PW = { x: 32, y: 92, w: 36, h: 26 };         // 患者の部屋の窓
const WIN = PW;
const GROUND_Y = 152;
const ROW_Y = 103, ROW_H = 31, COLP = 40, COLC = 50;   // 窓の並び：1 段目の中心の高さ・段の間隔・横の間隔

// 結末のクリアの進み（秒）。クリアの結末の外では -1（演出なし）、結果の画面では大きな値
function winPhase() { return Game.mode === 'winEnd' ? Game.endT : (Game.mode === 'win' ? 99 : -1); }
const hash2 = (a, b) => (((a * 73856093) ^ (b * 19349663)) >>> 0) % 100;

// ほかの部屋の窓：中は見えない（反射・縦型ブラインド・縦ひだのカーテン・消灯）。横線は使わない
function smallWindow(x, y, w, h, kind, lit) {
  const sk = V.sky || CFG.days[0].sky;
  cx.fillStyle = '#8a8478'; cx.fillRect(x - 1.1, y - 1.1, w + 2.2, h + 2.2);
  cx.save(); cx.beginPath(); cx.rect(x, y, w, h); cx.clip();
  if (kind === 0) {            // ガラスの反射
    const g = cx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, mixc(sk[1], '#d8dede', 0.35)); g.addColorStop(1, mixc(sk[2], '#6f7a80', 0.4));
    cx.fillStyle = g; cx.fillRect(x, y, w, h);
    cx.fillStyle = 'rgba(255,255,255,0.16)'; cx.beginPath(); cx.moveTo(x + w * 0.2, y); cx.lineTo(x + w * 0.5, y); cx.lineTo(x + w * 0.2, y + h); cx.lineTo(x - w * 0.1, y + h); cx.closePath(); cx.fill();
  } else if (kind === 1) {     // 縦型ブラインド
    cx.fillStyle = '#d3cebf'; cx.fillRect(x, y, w, h);
    for (let k = 0; k < w; k += 2.1) { cx.fillStyle = 'rgba(100,94,80,0.30)'; cx.fillRect(x + k, y, 0.45, h); cx.fillStyle = 'rgba(255,255,255,0.20)'; cx.fillRect(x + k + 0.5, y, 0.5, h); }
  } else if (kind === 2) {     // 縦ひだのカーテン
    cx.fillStyle = '#c7c0aa'; cx.fillRect(x, y, w, h);
    for (let k = 0; k < w; k += 3.4) { const gg = cx.createLinearGradient(x + k, 0, x + k + 3.4, 0); gg.addColorStop(0, 'rgba(255,255,255,0.18)'); gg.addColorStop(0.5, 'rgba(80,72,56,0.16)'); gg.addColorStop(1, 'rgba(255,255,255,0.10)'); cx.fillStyle = gg; cx.fillRect(x + k, y, 3.4, h); }
  } else {                      // 消灯（暗い）
    cx.fillStyle = '#4c535a'; cx.fillRect(x, y, w, h);
    cx.fillStyle = 'rgba(255,255,255,0.07)'; cx.fillRect(x, y, w * 0.3, h);
  }
  if (lit) { cx.fillStyle = 'rgba(244,206,140,' + lit + ')'; cx.fillRect(x, y, w, h); }
  cx.restore();
  // 窓の真ん中の縦の桟と、敷居
  cx.fillStyle = 'rgba(70,64,52,0.55)'; cx.fillRect(x + w / 2 - 0.35, y, 0.7, h);
  cx.fillStyle = '#9b958a'; cx.fillRect(x - 1.8, y + h + 1.1, w + 3.6, 1.3);
}

function drawHospital() {
  cx.save();
  const X0 = -130, XW = 360;
  cx.fillStyle = '#b6b0a2'; cx.fillRect(X0, 86, XW, GROUND_Y - 86);                    // 壁
  cx.fillStyle = '#a39d8f'; cx.fillRect(X0, 85.2, XW, 2.8);                              // 屋上のふち
  cx.fillStyle = '#8d877a'; cx.fillRect(X0, 84.6, XW, 0.8);
  // 壁板の縦の継ぎ目、階のしきり
  cx.fillStyle = 'rgba(70,64,52,0.10)';
  for (let k = -8; k <= 8; k++) cx.fillRect(COLC + COLP * (k + 0.5), 88, 0.6, GROUND_Y - 88);
  cx.fillStyle = 'rgba(70,64,52,0.22)'; cx.fillRect(X0, ROW_Y + ROW_H / 2 + 5.2 - 0.5, XW, 0.9);
  cx.fillStyle = '#8f897c'; cx.fillRect(X0, GROUND_Y - 3, XW, 3);                        // 土台
  cx.fillStyle = 'rgba(90,80,64,0.06)';
  for (let k = -9; k <= 9; k++) cx.fillRect(COLC + COLP * k + 17, 90, 1.1, 22 + hash2(k, 3) * 0.3);
  const night = V.dark > 0.3;
  for (let r = 0; r < 2; r++) {
    const cy = ROW_Y + ROW_H * r;
    for (let k = -8; k <= 8; k++) {
      const x = COLC + COLP * k - 15.5, y = cy - 12;
      if (x + 31 > PW.x - 3 && x < PW.x + PW.w + 3 && r === 0) continue;                  // 患者の部屋のところ
      const h = hash2(k + 20, r + 5), kind = h % 4, lit = night && h > 82 ? 0.45 : (h > 94 ? 0.14 : 0);
      smallWindow(x, y, 31, 24, kind, lit);
    }
  }
  cx.restore();
}

// ---- 患者の部屋（窓の中心を原点に、横 ±18・縦 ±13）----
// 患者は遊んでいるあいだずっと、ベッドで寝ている（横から見て、ゆっくりした呼吸だけ）。結末のクリアだけ、起き上がって窓辺に立ち、葉に手を振って、部屋を出る
function roomPhase() {
  const ph = winPhase(), W3 = CFG.win;
  if (ph < 0) return { lie: 1, stand: 0, sx: 0, wave: 0, empty: 0, ph };
  const lie = 1 - smooth((ph - W3.rise) / 0.8);                                          // 寝ている姿（起き上がると消える）
  const lu = clamp((ph - W3.waveEnd) / (W3.gone - W3.waveEnd), 0, 1);                    // 部屋を出る進み
  const arrive = smooth((ph - W3.rise - 0.5) / (W3.wave - W3.rise - 0.5));               // ベッドのわきから窓辺へ
  const stand = smooth((ph - W3.rise - 0.5) / 0.5) * (1 - smooth((lu - 0.5) / 0.5));     // 立っている姿の濃さ
  const wave = smooth((ph - W3.wave) / 0.4) * (1 - smooth((ph - W3.waveEnd) / 0.4));
  return { lie, stand, sx: lerp(9, 0, arrive) - 30 * smooth(lu), wave, empty: smooth((ph - W3.rise) / 0.6), ph };
}

function drawRoom(lc, lf) {
  const rp = roomPhase(), vt = V.vt;
  const night = clamp(V.dark / 0.5, 0, 1);
  const wood = lc('#9a7f66', '#8a6d52', '#14161b'), woodDk = lc('#7d644e', '#6f563f', '#101216');
  // 壁・腰壁・床
  cx.fillStyle = lc('#dcd3bf', '#d3b07c', '#12151b'); cx.fillRect(-19, -14, 38, 28);
  cx.fillStyle = lc('#cdc4af', '#c1a06c', '#10131a'); cx.fillRect(-19, 3.5, 38, 6);
  cx.fillStyle = lc('#bdb49f', '#a98a5c', '#0f1218'); cx.fillRect(-19, 3.3, 38, 0.5);
  cx.fillStyle = lc('#b8a68a', '#8f7650', '#0d0f14'); cx.fillRect(-19, 9.4, 38, 5);
  cx.fillStyle = lc('#a89678', '#7d6644', '#0b0d11'); cx.fillRect(-19, 9.2, 38, 0.4);
  // 壁掛けの時計と、枕もとの壁の灯り
  cx.fillStyle = lc('#efeadd', '#e8d6ae', '#1b1f26'); cx.beginPath(); cx.arc(10.5, -8.2, 2.1, 0, 6.283); cx.fill();
  cx.strokeStyle = lc('#6a6256', '#5f5444', '#262a31'); cx.lineWidth = 0.3; cx.stroke();
  cx.beginPath(); cx.moveTo(10.5, -8.2); cx.lineTo(10.5, -9.5); cx.moveTo(10.5, -8.2); cx.lineTo(11.4, -7.8); cx.stroke();
  const lampA = (0.05 + 0.5 * night) * lf;
  cx.fillStyle = lc('#cfc7b4', '#f2d08c', '#161a20'); cx.beginPath(); cx.moveTo(-13.4, -8.6); cx.lineTo(-9.6, -8.6); cx.lineTo(-10.4, -6); cx.lineTo(-12.6, -6); cx.closePath(); cx.fill();
  cx.fillStyle = woodDk; cx.fillRect(-12, -6, 0.8, 1.4);
  if (lampA > 0.02) {
    const gr = cx.createRadialGradient(-11.5, -5.5, 1, -11.5, -4, 17);
    gr.addColorStop(0, 'rgba(255,214,140,' + lampA.toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,214,140,0)');
    cx.fillStyle = gr; cx.fillRect(-19, -14, 30, 28);
  }
  // ベッド（横から）：脚・枠・マットレス、ヘッドボードとフットボード
  cx.fillStyle = woodDk; cx.fillRect(-16, 6.2, 1, 3.6); cx.fillRect(15, 6.2, 1, 3.6);
  cx.fillStyle = wood; cx.fillRect(-16.8, 5.2, 33.6, 1.3);
  cx.fillStyle = wood; rr(cx, -17.6, -6.2, 1.5, 12.4, 0.5); cx.fill();
  cx.fillStyle = wood; rr(cx, 16.1, -0.4, 1.5, 6.6, 0.5); cx.fill();
  cx.fillStyle = lc('#f1eee7', '#efdfbf', '#1d2128'); rr(cx, -16.2, 2.2, 32.4, 3.1, 0.8); cx.fill();
  // 枕
  const dent = rp.empty * 0.5;
  cx.fillStyle = lc('#ebe8e0', '#eddcb8', '#1c2027'); rr(cx, -15.8, -0.5 + dent, 8.8, 2.9 - dent, 1.3); cx.fill();
  const br = Math.sin(vt * 1.25) * 0.5 + 0.5;                      // ゆっくりした呼吸
  // 寝ている患者（横向きの輪郭。顔は描かない）
  if (rp.lie > 0.01) { cx.save(); cx.globalAlpha *= rp.lie; drawLying(lc, br); cx.restore(); }
  drawBlanket(lc, br, rp);
  if (rp.lie > 0.01) { cx.save(); cx.globalAlpha *= rp.lie; drawLyingArm(lc, br); cx.restore(); }
  // 起き上がった患者は、窓辺に立つ（正面を向く）
  if (rp.stand > 0.01) { cx.save(); cx.globalAlpha *= rp.stand; cx.translate(rp.sx, 0); drawStanding(lc, rp); cx.restore(); }
}

function drawBlanket(lc, br, rp) {
  const e = rp.empty, k = (1 - 0.78 * e) * 0.82, rise = br * 0.12 * (1 - e);
  const top = (x, y) => 2.2 - (2.2 - y) * k;               // 山の高さを、起きたあとは低く
  const g = cx.createLinearGradient(0, -1, 0, 7);
  g.addColorStop(0, lc('#a8bccb', '#a9b4b8', '#161b22')); g.addColorStop(1, lc('#869cb0', '#88959b', '#10141a'));
  cx.fillStyle = g;
  cx.beginPath(); cx.moveTo(-8.8, 3.2);
  cx.bezierCurveTo(-8.4, top(0, -0.2), -7.2, top(0, -0.8 - rise), -5.4, top(0, -0.9 - rise));        // 胸のふくらみ
  cx.bezierCurveTo(-3.2, top(0, -0.9 - rise), -2.4, top(0, 0.1), 0, top(0, 0.2));                       // ウエスト
  cx.bezierCurveTo(2.2, top(0, 0.3), 3.2, top(0, -0.5), 5.4, top(0, -0.6));                             // 腰・ひざ
  cx.bezierCurveTo(8, top(0, -0.8), 9.6, top(0, -1.0), 12, top(0, -0.8));
  cx.bezierCurveTo(13.8, top(0, -0.7), 15.2, top(0, 0.3), 15.6, 2.6);                                  // つま先のふくらみ
  cx.lineTo(15.6, 6.5); cx.quadraticCurveTo(8, 7.2, 0, 6.6); cx.quadraticCurveTo(-5, 7.0, -8.8, 6.4); cx.closePath(); cx.fill();
  // 折り返したシーツ（胸のあたり）
  cx.save(); cx.globalAlpha *= 1 - 0.5 * e; cx.fillStyle = lc('#f1eee7', '#efdfbf', '#1f242b');
  cx.beginPath(); cx.moveTo(-8.7, 2.4); cx.bezierCurveTo(-8.3, top(0, -0.1), -7.1, top(0, -0.7 - rise), -5.4, top(0, -0.8 - rise)); cx.lineTo(-5.6, top(0, -0.8 - rise) + 1.3);
  cx.bezierCurveTo(-7, top(0, -0.6 - rise) + 1.3, -8.2, top(0, 0.2) + 1.2, -8.6, 3.5); cx.closePath(); cx.fill(); cx.restore();
  // しわ
  cx.strokeStyle = 'rgba(60,76,92,0.22)'; cx.lineWidth = 0.3;
  for (const [a, b2, c] of [[-4, 1.8, -1.2], [0.5, 2.4, 3.6], [6, 2.0, 9.2], [10.5, 2.2, 13.4]]) { cx.beginPath(); cx.moveTo(a, b2); cx.quadraticCurveTo((a + c) / 2, b2 + 1.0, c, b2 + 0.2); cx.stroke(); }
  if (e > 0.01) {   // めくれた布団のたたみ目
    cx.strokeStyle = 'rgba(255,255,255,' + (0.35 * e).toFixed(2) + ')'; cx.lineWidth = 0.4;
    cx.beginPath(); cx.moveTo(-8.4, 2.6); cx.quadraticCurveTo(-6.5, 1.6, -4.5, 2.6); cx.stroke();
  }
}

// 寝ている人の頭・首・肩（枕のうえ）。横から見た輪郭。目・口・鼻は描かない
function drawLying(lc, br) {
  const skin = lc('#d8b79c', '#dfb48a', '#241d1b'), skinSh = lc('#b4917a', '#b88d68', '#17120f');
  const gown = lc('#c3cfdb', '#d0c8b2', '#1e242d'), hair = lc('#34292a', '#2f2724', '#0d0c0f');
  const hx = -11.6, hy = -1.55 - br * 0.04;
  cx.lineCap = 'round'; cx.lineJoin = 'round';
  // 肩（病衣）。首は短く
  cx.fillStyle = gown; cx.beginPath(); cx.ellipse(-8.4, 0.3 - br * 0.05, 1.6, 1.3, 0.1, 0, 6.283); cx.fill();
  cx.fillStyle = skinSh; rr(cx, -9.9, -1.1, 1.8, 1.3, 0.5); cx.fill();                 // 首（短い）
  // 頭：横から見た楕円。上を向いている
  cx.save(); cx.translate(hx, hy); cx.rotate(-0.12);
  cx.fillStyle = skin; cx.beginPath(); cx.ellipse(0, 0, 2.0, 1.75, 0, 0, 6.283); cx.fill();
  cx.save(); cx.beginPath(); cx.ellipse(0, 0, 2.0, 1.75, 0, 0, 6.283); cx.clip();
  const fg = cx.createLinearGradient(0, -1.9, 0, 1.9); fg.addColorStop(0, 'rgba(255,240,220,0.12)'); fg.addColorStop(1, 'rgba(70,44,30,0.30)');
  cx.fillStyle = fg; cx.fillRect(-2.3, -2, 4.6, 4); cx.restore();
  cx.fillStyle = skinSh; cx.beginPath(); cx.ellipse(0.1, 0.35, 0.45, 0.65, 0.1, 0, 6.283); cx.fill();      // 耳
  cx.fillStyle = hair;   // 髪：頭のうしろ（左）と上
  cx.beginPath(); cx.moveTo(-0.6, -1.95); cx.bezierCurveTo(-2.6, -2.1, -3.0, 0.6, -1.9, 1.6); cx.bezierCurveTo(-1.3, 1.1, -0.9, 0.2, -0.5, -0.5);
  cx.bezierCurveTo(0.6, -0.8, 1.4, -1.3, 1.9, -1.0); cx.bezierCurveTo(1.4, -1.9, 0.5, -2.1, -0.6, -1.95); cx.closePath(); cx.fill();
  cx.restore();
}
// 布団の上に出ている腕（横から）
function drawLyingArm(lc, br) {
  const skin = lc('#d8b79c', '#dfb48a', '#241d1b'), gown = lc('#c3cfdb', '#d0c8b2', '#1e242d'), gownSh = lc('#98a9ba', '#a39a83', '#141920');
  const by = -br * 0.1;
  cx.lineCap = 'round';
  cx.strokeStyle = gown; cx.lineWidth = 1.25; cx.beginPath(); cx.moveTo(-7.8, -0.3 + by); cx.quadraticCurveTo(-5.6, -0.7 + by, -3.4, -0.3 + by); cx.stroke();   // 上腕
  cx.strokeStyle = gownSh; cx.lineWidth = 0.5; cx.beginPath(); cx.moveTo(-7.6, 0.2 + by); cx.quadraticCurveTo(-5.6, -0.1 + by, -3.5, 0.2 + by); cx.stroke();
  cx.strokeStyle = gown; cx.lineWidth = 1.1; cx.beginPath(); cx.moveTo(-3.4, -0.3 + by); cx.lineTo(-0.6, -0.1 + by); cx.stroke();                                  // 前腕
  cx.fillStyle = skin; cx.beginPath(); cx.ellipse(0.5, -0.1 + by, 1.0, 0.65, 0.05, 0, 6.283); cx.fill();                                                          // 手
}

// 立っている人（正面を向く）。等身は 1 頭 ≒ 3.2。首は短く、腕は上腕と前腕。手を振るのは肘から先だけ小さく
function drawStanding(lc, rp) {
  const skin = lc('#d8b79c', '#dfb48a', '#241d1b'), skinSh = lc('#b4917a', '#b88d68', '#17120f');
  const gown = lc('#c3cfdb', '#d0c8b2', '#1e242d'), gownSh = lc('#98a9ba', '#a39a83', '#141920'), hair = lc('#34292a', '#2f2724', '#0d0c0f');
  const pants = lc('#a9b9c8', '#b4ad9a', '#151a21');
  const headY = -10.1, shY = -7.9, waistY = -1.3;
  cx.save();
  cx.translate(0, 12.3); cx.scale(0.7, 0.7); cx.translate(0, -12.3);     // 窓の高さの 6〜7 割ほどの背丈（足は床のまま）
  cx.lineCap = 'round'; cx.lineJoin = 'round';
  // 足と脚（細め）
  cx.strokeStyle = pants; cx.lineWidth = 1.7;
  cx.beginPath(); cx.moveTo(-1.0, 3.5); cx.lineTo(-1.2, 12.2); cx.moveTo(1.0, 3.5); cx.lineTo(1.2, 12.2); cx.stroke();
  cx.fillStyle = skinSh; cx.fillRect(-2.1, 12.3, 1.7, 0.9); cx.fillRect(0.4, 12.3, 1.7, 0.9);
  // 体（病衣）：肩は狭くなで肩、胴は細く、すそはゆったり
  const gr = cx.createLinearGradient(-3.4, 0, 3.4, 0); gr.addColorStop(0, gown); gr.addColorStop(0.6, gown); gr.addColorStop(1, gownSh);
  cx.fillStyle = gr;
  cx.beginPath(); cx.moveTo(-1.0, shY - 0.8); cx.quadraticCurveTo(-2.3, shY - 0.3, -2.9, shY + 1.0);
  cx.lineTo(-2.3, waistY); cx.lineTo(-3.4, 6.2); cx.lineTo(3.4, 6.2); cx.lineTo(2.3, waistY); cx.lineTo(2.9, shY + 1.0); cx.quadraticCurveTo(2.3, shY - 0.3, 1.0, shY - 0.8); cx.closePath(); cx.fill();
  cx.fillStyle = skinSh; cx.beginPath(); cx.moveTo(-1.05, shY - 0.8); cx.lineTo(0, shY + 1.4); cx.lineTo(1.05, shY - 0.8); cx.closePath(); cx.fill();
  cx.strokeStyle = gownSh; cx.lineWidth = 0.3; cx.beginPath(); cx.moveTo(0, shY + 1.4); cx.lineTo(0.2, 6.2); cx.stroke();
  // 首（短い）と頭
  cx.fillStyle = skinSh; rr(cx, -0.75, shY - 1.8, 1.5, 1.3, 0.5); cx.fill();
  cx.fillStyle = skin; cx.beginPath(); cx.ellipse(0, headY, 1.4, 1.75, 0, 0, 6.283); cx.fill();
  cx.save(); cx.beginPath(); cx.ellipse(0, headY, 1.4, 1.75, 0, 0, 6.283); cx.clip();
  const fg = cx.createLinearGradient(-1.4, 0, 1.4, 0); fg.addColorStop(0, 'rgba(255,240,220,0.10)'); fg.addColorStop(1, 'rgba(70,44,30,0.26)'); cx.fillStyle = fg; cx.fillRect(-1.5, headY - 1.9, 3, 3.8); cx.restore();
  cx.fillStyle = skin; cx.beginPath(); cx.ellipse(-1.45, headY + 0.2, 0.3, 0.5, 0, 0, 6.283); cx.ellipse(1.45, headY + 0.2, 0.3, 0.5, 0, 0, 6.283); cx.fill();
  cx.fillStyle = hair; cx.beginPath(); cx.moveTo(-1.55, headY + 0.2); cx.bezierCurveTo(-1.8, headY - 2.3, 1.8, headY - 2.3, 1.55, headY + 0.2);
  cx.bezierCurveTo(1.2, headY - 0.9, 0.5, headY - 1.2, 0, headY - 1.1); cx.bezierCurveTo(-0.6, headY - 1.2, -1.2, headY - 0.9, -1.55, headY + 0.2); cx.closePath(); cx.fill();
  // 腕（細い）
  const arm = (side, el, hd, thick) => {
    const sh = { x: side * 2.7, y: shY + 1.0 };
    cx.strokeStyle = gown; cx.lineWidth = thick; cx.beginPath(); cx.moveTo(sh.x, sh.y); cx.lineTo(el.x, el.y); cx.lineTo(hd.x, hd.y); cx.stroke();
    cx.fillStyle = skin; cx.beginPath(); cx.ellipse(hd.x + (hd.x - el.x) * 0.12, hd.y + (hd.y - el.y) * 0.12, 0.6, 0.75, 0, 0, 6.283); cx.fill();
  };
  arm(1, { x: 3.6, y: shY + 5.0 }, { x: 3.4, y: shY + 9.4 }, 1.3);
  // 左：手を振るときは、肘をからだの横に置き、前腕だけ小さく左右に振る
  const w = rp.wave, ang = 0.12 + Math.sin(V.vt * 5.2) * 0.22 * w;
  const el = { x: lerp(-3.6, -4.4, w), y: lerp(shY + 5.0, shY + 3.4, w) };
  const fl = 4.2;
  const hd = { x: lerp(-3.4, el.x + Math.sin(ang) * fl, w), y: lerp(shY + 9.4, el.y - Math.cos(ang) * fl, w) };
  arm(-1, el, hd, 1.3);
  cx.restore();
}

// 窓：ガラスの外から部屋が見える。夜は温かい光。危ないときは、光がかすかに揺らぐ
function drawWindow() {
  const night = clamp(V.dark / 0.5, 0, 1);
  const flick = 1 - 0.14 * V.flick * (0.5 + 0.5 * Math.sin(V.vt * 23) * Math.sin(V.vt * 9.1 + 1));
  const lf = V.light * flick;
  const lc = (d, n, o) => mixc(mixc(d, n, night), o, 1 - lf);
  const frame = mixc('#8c867a', '#2c313a', V.dark * 1.2);
  const wcx = PW.x + PW.w / 2, wcy = PW.y + PW.h / 2;
  // まわりへにじむ光（患者の部屋だけ温かく光る。昼もほんのり）
  const ga = (0.1 + 0.32 * night) * lf;
  if (ga > 0.02) {
    const gr = cx.createRadialGradient(wcx, wcy, 10, wcx, wcy, 56);
    gr.addColorStop(0, 'rgba(255,205,125,' + ga.toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,205,125,0)');
    cx.fillStyle = gr; cx.fillRect(PW.x - 36, PW.y - 36, PW.w + 72, PW.h + 72);
  }
  cx.save();
  cx.fillStyle = frame; cx.fillRect(PW.x - 1.8, PW.y - 1.8, PW.w + 3.6, PW.h + 3.6);
  cx.beginPath(); cx.rect(PW.x, PW.y, PW.w, PW.h); cx.clip();
  cx.translate(wcx, wcy);
  drawRoom(lc, lf);
  // ガラスの反射
  cx.fillStyle = 'rgba(255,255,255,0.05)';
  cx.beginPath(); cx.moveTo(-12, -14); cx.lineTo(-3, -14); cx.lineTo(-15, 14); cx.lineTo(-24, 14); cx.closePath(); cx.fill();
  cx.beginPath(); cx.moveTo(0, -14); cx.lineTo(2.5, -14); cx.lineTo(-9.5, 14); cx.lineTo(-12, 14); cx.closePath(); cx.fill();
  cx.restore();
  // 窓の真ん中の縦の桟（引き違い窓の継ぎ目）は、顔が隠れないよう細く・右寄りに
  cx.fillStyle = frame; cx.fillRect(PW.x + PW.w * 0.78, PW.y, 0.6, PW.h);
  // 敷居
  cx.fillStyle = mixc('#a8a296', '#3a3f48', V.dark * 1.2); cx.fillRect(PW.x - 3, PW.y + PW.h + 1.8, PW.w + 6, 1.8);
  cx.fillStyle = 'rgba(40,36,30,0.18)'; cx.fillRect(PW.x - 3, PW.y + PW.h + 3.6, PW.w + 6, 0.8);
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
