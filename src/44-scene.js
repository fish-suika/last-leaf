// ===== 病院・患者の部屋・結末の演出 =====
// 病院は画面いっぱいの多階建て。ほかの部屋は外から中が見えず、患者の部屋の窓だけが中まで見える（温かい明かり）
const PW = { x: 30, y: 91.8, w: 40, h: 29 };         // 患者の部屋の窓
const WIN = PW;
const DOOR = { x: 44, w: 12, y: 141, h: 11 };
const GROUND_Y = 152;
const FL0 = 91, FLH = 12.2, COLP = 13.7, COLC = 50;   // 階の高さ・窓の間隔

// 結末のクリアの進み（秒）。クリアの結末の外では -1（演出なし）、結果の画面では大きな値
function winPhase() { return Game.mode === 'winEnd' ? Game.endT : (Game.mode === 'win' ? 99 : -1); }
const hash2 = (a, b) => (((a * 73856093) ^ (b * 19349663)) >>> 0) % 100;

// ほかの部屋の窓：中は見えない（反射・ブラインド・カーテン・消灯）
function smallWindow(x, y, w, h, kind, lit) {
  const sk = V.sky || CFG.days[0].sky;
  const frame = '#8d877a';
  cx.fillStyle = frame; cx.fillRect(x - 0.6, y - 0.6, w + 1.2, h + 1.2);
  if (kind === 0) {            // ガラスの反射
    const g = cx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, mixc(sk[1], '#d8dede', 0.35)); g.addColorStop(1, mixc(sk[2], '#6f7a80', 0.4));
    cx.fillStyle = g; cx.fillRect(x, y, w, h);
    cx.fillStyle = 'rgba(255,255,255,0.18)'; cx.beginPath(); cx.moveTo(x + w * 0.15, y); cx.lineTo(x + w * 0.5, y); cx.lineTo(x + w * 0.2, y + h); cx.lineTo(x - w * 0.15, y + h); cx.clip && 0; cx.fill();
  } else if (kind === 1) {     // ブラインド
    cx.fillStyle = '#d6d1c2'; cx.fillRect(x, y, w, h);
    cx.fillStyle = 'rgba(110,104,90,0.35)';
    for (let k = 1.4; k < h * 0.78; k += 1.4) cx.fillRect(x, y + k, w, 0.35);
    cx.fillStyle = '#c4bfae'; cx.fillRect(x, y + h * 0.78, w, h * 0.22);
  } else if (kind === 2) {     // カーテン
    cx.fillStyle = '#c9c2ad'; cx.fillRect(x, y, w, h);
    cx.fillStyle = 'rgba(90,84,70,0.16)';
    for (let k = 1; k < w; k += 1.7) cx.fillRect(x + k, y, 0.5, h);
  } else {                      // 暗い
    cx.fillStyle = '#4f565d'; cx.fillRect(x, y, w, h);
    cx.fillStyle = 'rgba(255,255,255,0.08)'; cx.fillRect(x, y, w * 0.35, h);
  }
  if (lit) { cx.fillStyle = 'rgba(244,206,140,' + lit + ')'; cx.fillRect(x, y, w, h); }
}

function drawHospital() {
  cx.save();
  const X0 = -130, XW = 360;
  cx.fillStyle = '#b6b0a2'; cx.fillRect(X0, 86, XW, GROUND_Y - 86);                    // 壁
  cx.fillStyle = '#a39d8f'; cx.fillRect(X0, 85.2, XW, 2.8);                              // 屋上のふち
  cx.fillStyle = '#8d877a'; cx.fillRect(X0, 84.6, XW, 0.8);
  cx.fillStyle = 'rgba(70,64,52,0.20)';
  for (let i = 1; i <= 4; i++) cx.fillRect(X0, FL0 + FLH * i - 0.5, XW, 0.8);            // 階のしきり
  cx.fillStyle = '#8f897c'; cx.fillRect(X0, GROUND_Y - 3, XW, 3);                        // 土台
  // 壁の汚れ（ほんの少し）
  cx.fillStyle = 'rgba(90,80,64,0.06)';
  for (let k = -9; k <= 9; k++) cx.fillRect(COLC + COLP * k + 6, 91, 0.9, 14 + hash2(k, 3) * 0.4);
  const night = V.dark > 0.3;
  for (let i = 0; i < 4; i++) {
    const y = FL0 + FLH * i + 2.3;
    for (let k = -9; k <= 9; k++) {
      const x = COLC + COLP * k - 4.5;
      if (x + 9 > PW.x - 2 && x < PW.x + PW.w + 2 && y + 7.8 > PW.y - 2 && y < PW.y + PW.h + 2) continue;   // 患者の部屋のところ
      const h = hash2(k + 20, i + 5), kind = h % 4, lit = night && h > 84 ? 0.5 : (h > 93 ? 0.16 : 0);
      smallWindow(x, y, 9, 7.8, kind, lit);
      if (h % 7 === 0) { cx.fillStyle = '#a7a193'; cx.fillRect(x + 1, y + 8.4, 6, 1.4); }   // 室外機
    }
  }
  // 1 階：ロビーの大きな窓と入口
  for (let k = -9; k <= 9; k++) {
    const x = COLC + COLP * k - 5.5;
    if (x + 11 > DOOR.x - 6 && x < DOOR.x + DOOR.w + 6) continue;
    smallWindow(x, 142.4, 11, 7.6, hash2(k, 11) % 3 === 0 ? 3 : 0, 0);
  }
  // 入口：ひさしと扉、十字の看板
  cx.fillStyle = '#8a8478'; cx.fillRect(DOOR.x - 6, DOOR.y - 2.8, DOOR.w + 12, 1.8);
  cx.fillStyle = '#6f695e'; cx.fillRect(DOOR.x - 6, DOOR.y - 1.2, DOOR.w + 12, 0.5);
  cx.fillStyle = '#7e786c'; rr(cx, DOOR.x, DOOR.y, DOOR.w, DOOR.h + 0.01, 0.8); cx.fill();
  cx.fillStyle = '#939aa0'; cx.fillRect(DOOR.x + 0.9, DOOR.y + 1, DOOR.w / 2 - 1.2, DOOR.h - 1.4); cx.fillRect(DOOR.x + DOOR.w / 2 + 0.3, DOOR.y + 1, DOOR.w / 2 - 1.2, DOOR.h - 1.4);
  cx.fillStyle = '#cfc9ba'; cx.fillRect(COLC - 4.2, 128, 8.4, 8.4);
  cx.fillStyle = '#a45c58'; cx.fillRect(COLC - 1, 129, 2, 6.4); cx.fillRect(COLC - 3.2, 131.2, 6.4, 2);
  cx.restore();
}

// ---- 患者の部屋（窓の中心を原点に、横 ±20・縦 ±14.5）----
// 患者はずっと寝ている（ゆっくりした呼吸だけ）。結末のクリアだけ、起き上がって窓辺で手を振り、部屋を出る
function roomPhase() {
  const ph = winPhase(), W3 = CFG.win;
  if (ph < 0) return { stand: 0, wave: 0, ax: 0, pa: 1, empty: 0, ph };
  const stand = smooth((ph - W3.rise) / (W3.wave - W3.rise));
  const wave = smooth((ph - W3.wave) / 0.4) * (1 - smooth((ph - W3.waveEnd) / 0.4));
  const lu = clamp((ph - W3.waveEnd) / (W3.gone - W3.waveEnd), 0, 1);
  return { stand, wave, ax: -30 * smooth(lu), pa: 1 - smooth((lu - 0.4) / 0.6), empty: smooth((ph - W3.gone + 0.4) / 0.4), ph, lu };
}

function drawRoom(lc, lf) {
  const rp = roomPhase(), vt = V.vt;
  const night = clamp(V.dark / 0.5, 0, 1);
  const wood = lc('#9a7f66', '#8a6d52', '#14161b');
  // 壁と腰壁
  cx.fillStyle = lc('#dcd3bf', '#d3b07c', '#12151b'); cx.fillRect(-21, -15, 42, 30);
  cx.fillStyle = lc('#cdc4af', '#c1a06c', '#10131a'); cx.fillRect(-21, 4, 42, 11);
  cx.fillStyle = lc('#bdb49f', '#a98a5c', '#0f1218'); cx.fillRect(-21, 3.7, 42, 0.5);
  // 壁掛けの時計
  cx.fillStyle = lc('#efeadd', '#e8d6ae', '#1b1f26'); cx.beginPath(); cx.arc(14.2, -8.6, 2.3, 0, 6.283); cx.fill();
  cx.strokeStyle = lc('#6a6256', '#5f5444', '#262a31'); cx.lineWidth = 0.3; cx.stroke();
  cx.beginPath(); cx.moveTo(14.2, -8.6); cx.lineTo(14.2, -10); cx.moveTo(14.2, -8.6); cx.lineTo(15.2, -8.2); cx.stroke();
  // ヘッドボードと枕
  cx.fillStyle = wood; rr(cx, -15.5, -9.5, 31, 20, 1.6); cx.fill();
  cx.fillStyle = lc('#ebe8e0', '#eddcb8', '#1c2027'); rr(cx, -10.5, -5.6, 21, 8.4, 3.6); cx.fill();
  cx.fillStyle = 'rgba(70,60,48,0.10)'; rr(cx, -10.5, -1.2, 21, 4, 2); cx.fill();
  // 寝ている患者
  const br = Math.sin(vt * 1.25) * 0.5 + 0.5;          // ゆっくりした呼吸
  const bt = 2.7 + br * 0.14 + rp.empty * 3.4;          // 掛け布団の上の線
  const sy0 = 1.5 - br * 0.1;
  const sy = lerp(sy0, -6.3, rp.stand);
  const blanket = (alpha) => {
    if (alpha <= 0.01) return;
    cx.save(); cx.globalAlpha *= alpha;
    const g = cx.createLinearGradient(0, bt, 0, bt + 12);
    g.addColorStop(0, lc('#a8bccb', '#a9b4b8', '#161b22')); g.addColorStop(1, lc('#8ca2b5', '#8d9aa0', '#10141a'));
    cx.fillStyle = g;
    cx.beginPath(); cx.moveTo(-16, 15);
    cx.lineTo(-16, bt + 1.6); cx.quadraticCurveTo(-14.5, bt - 0.2, -11, bt + 0.2);
    cx.quadraticCurveTo(-5, bt - 1.0 - rp.empty * 0, 0, bt + 0.1 - 0.5 * (1 - rp.empty));
    cx.quadraticCurveTo(6, bt - 0.6, 11, bt + 0.3); cx.quadraticCurveTo(14.5, bt - 0.2, 16, bt + 1.6); cx.lineTo(16, 15); cx.closePath(); cx.fill();
    // 折り返したシーツ
    cx.fillStyle = lc('#f1eee7', '#efdfbf', '#1f242b'); rr(cx, -15.2, bt + 0.9, 30.4, 1.5, 0.7); cx.fill();
    // しわ
    cx.strokeStyle = 'rgba(60,76,92,0.20)'; cx.lineWidth = 0.35;
    for (const [a, b2, c] of [[-9, 4.6, -6], [-2, 5.2, 1], [6, 4.8, 9.5], [10.5, 6.8, 13]]) { cx.beginPath(); cx.moveTo(a, bt + b2); cx.quadraticCurveTo((a + c) / 2, bt + b2 + 1.4, c, bt + b2 + 0.4); cx.stroke(); }
    cx.restore();
  };
  blanket(1);   // 立っている間も、うしろにベッドが見える
  if (rp.pa > 0.01) {
    cx.save(); cx.globalAlpha *= rp.pa; cx.translate(rp.ax, 0);
    drawFigure(lc, sy, bt, rp, br);
    cx.restore();
  }
  if (rp.stand < 0.99) blanket(1 - rp.stand);
  // 枕もとの灯り：夜は温かく、昼はつけない
  cx.fillStyle = wood; cx.fillRect(12.2, 5.4, 7, 9.5);
  cx.fillStyle = lc('#cfc7b4', '#f2d08c', '#161a20'); cx.beginPath(); cx.moveTo(14.2, 1.4); cx.lineTo(18.2, 1.4); cx.lineTo(19, 5.4); cx.lineTo(13.4, 5.4); cx.closePath(); cx.fill();
  const lampA = (0.06 + 0.5 * night) * lf;
  if (lampA > 0.02) {
    const gr = cx.createRadialGradient(16.2, 3, 1, 16.2, 3, 17);
    gr.addColorStop(0, 'rgba(255,214,140,' + lampA.toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,214,140,0)');
    cx.fillStyle = gr; cx.fillRect(-4, -14, 24, 30);
  }
}

// 横になっている（正面から見て、枕に頭をのせた）人。目・口・鼻は描かない。髪・首・肩・病衣の陰影で
function drawFigure(lc, sy, bt, rp, br) {
  const skin = lc('#d8b79c', '#dfb48a', '#241d1b'), skinSh = lc('#b4917a', '#b88d68', '#17120f');
  const gown = lc('#c3cfdb', '#d0c8b2', '#1e242d'), gownSh = lc('#98a9ba', '#a39a83', '#141920');
  const hair = lc('#34292a', '#2f2724', '#0d0c0f');
  const bottom = lerp(bt + 1.6, 16, rp.stand);
  cx.lineCap = 'round'; cx.lineJoin = 'round';
  // 腕（上腕と前腕）：寝ているあいだは、体のわきの布団の上
  const arm = (side, hand, elbow) => {
    const s = { x: side * 5.1, y: sy + 1.4 };
    cx.strokeStyle = gown; cx.lineWidth = 2.9; cx.beginPath(); cx.moveTo(s.x, s.y); cx.quadraticCurveTo(elbow.x, elbow.y, hand.x, hand.y - 0.4); cx.stroke();
    cx.strokeStyle = gownSh; cx.lineWidth = 0.9; cx.globalAlpha *= 0.55;
    cx.beginPath(); cx.moveTo(s.x + side * 1.0, s.y + 0.6); cx.quadraticCurveTo(elbow.x + side * 1.0, elbow.y, hand.x + side * 0.9, hand.y - 0.2); cx.stroke(); cx.globalAlpha /= 0.55;
    cx.fillStyle = skin; cx.beginPath(); cx.ellipse(hand.x, hand.y, 1.15, 1.4, side * 0.2, 0, 6.283); cx.fill();
  };
  const restL = { x: -7.1, y: bt - 0.2 }, restR = { x: 7.1, y: bt - 0.2 };
  const stand = rp.stand;
  const waveH = { x: -9.2 + Math.sin(V.vt * 6.5) * 1.5, y: sy - 1.6 + Math.sin(V.vt * 13) * 0.2 };
  const handL = { x: lerp(lerp(restL.x, -8.4, stand), waveH.x, rp.wave), y: lerp(lerp(restL.y, sy + 6.6, stand), waveH.y, rp.wave) };
  const elbL = { x: lerp(-8.2, -10.4, rp.wave), y: lerp(sy + 5.4, sy + 4.4, rp.wave) };
  arm(-1, handL, elbL);
  arm(1, { x: lerp(restR.x, 7.4, stand), y: lerp(restR.y, sy + 7, stand) }, { x: 8.2, y: sy + 5.6 });
  // 体（病衣）
  const gr = cx.createLinearGradient(-6.4, 0, 6.4, 0); gr.addColorStop(0, gown); gr.addColorStop(0.62, gown); gr.addColorStop(1, gownSh);
  cx.fillStyle = gr;
  cx.beginPath(); cx.moveTo(-1.6, sy - 1.0); cx.quadraticCurveTo(-4.3, sy - 0.5, -5.9, sy + 1.1);
  cx.quadraticCurveTo(-6.5, sy + 2.6, -6.0, sy + 5); cx.lineTo(-5.6, bottom); cx.lineTo(5.6, bottom); cx.lineTo(6.0, sy + 5);
  cx.quadraticCurveTo(6.5, sy + 2.6, 5.9, sy + 1.1); cx.quadraticCurveTo(4.3, sy - 0.5, 1.6, sy - 1.0); cx.closePath(); cx.fill();
  cx.fillStyle = skinSh; cx.beginPath(); cx.moveTo(-1.7, sy - 1.0); cx.lineTo(0, sy + 2.5); cx.lineTo(1.7, sy - 1.0); cx.closePath(); cx.fill();   // 襟もとの肌
  cx.strokeStyle = gownSh; cx.lineWidth = 0.35; cx.beginPath(); cx.moveTo(-1.7, sy - 1.0); cx.lineTo(0, sy + 2.5); cx.lineTo(1.7, sy - 1.0); cx.stroke();
  cx.beginPath(); cx.moveTo(0, sy + 2.5); cx.lineTo(0.4, bottom); cx.stroke();
  // 首
  cx.fillStyle = skinSh; rr(cx, -1.15, sy - 3.3, 2.3, 2.9, 0.8); cx.fill();
  // 頭（のせた枕のうえ）。顔は描かない。横から光が当たって、片側が陰になる
  const hx = 0, hy = sy - 5.5;
  cx.save(); cx.translate(hx, hy); cx.rotate(0.05 + Math.sin(V.vt * 0.5) * 0.01);
  cx.fillStyle = skin; cx.beginPath(); cx.ellipse(0, 0, 2.1, 2.55, 0, 0, 6.283); cx.fill();
  cx.fillStyle = skin; cx.beginPath(); cx.ellipse(-2.15, 0.3, 0.5, 0.8, 0, 0, 6.283); cx.ellipse(2.15, 0.3, 0.5, 0.8, 0, 0, 6.283); cx.fill();
  cx.save(); cx.beginPath(); cx.ellipse(0, 0, 2.1, 2.55, 0, 0, 6.283); cx.clip();
  const fg = cx.createLinearGradient(-2.1, 0, 2.1, 0); fg.addColorStop(0, 'rgba(255,240,220,0.10)'); fg.addColorStop(0.5, 'rgba(0,0,0,0)'); fg.addColorStop(1, 'rgba(70,44,30,0.28)');
  cx.fillStyle = fg; cx.fillRect(-2.2, -2.6, 4.4, 5.2); cx.restore();
  cx.fillStyle = hair;
  cx.beginPath(); cx.moveTo(-2.35, 0.4); cx.bezierCurveTo(-2.9, -2.4, -1.4, -3.2, 0.1, -3.1); cx.bezierCurveTo(1.8, -3.1, 2.95, -2.2, 2.35, 0.5);
  cx.bezierCurveTo(2.0, -1.1, 1.0, -1.6, 0, -1.55); cx.bezierCurveTo(-1.1, -1.6, -2.0, -1.0, -2.35, 0.4); cx.closePath(); cx.fill();
  cx.strokeStyle = 'rgba(255,255,255,0.14)'; cx.lineWidth = 0.3; cx.beginPath(); cx.arc(-0.3, -0.4, 2.6, Math.PI * 1.15, Math.PI * 1.5); cx.stroke();
  cx.restore();
}

// 窓：ガラスの外から部屋が見える。夜は温かい光。危ないときは、光がかすかに揺らぐ
function drawWindow() {
  const night = clamp(V.dark / 0.5, 0, 1), dim = 1 - V.light;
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
  cx.fillStyle = 'rgba(255,255,255,0.055)';
  cx.beginPath(); cx.moveTo(-14, -15); cx.lineTo(-3, -15); cx.lineTo(-17, 15); cx.lineTo(-28, 15); cx.closePath(); cx.fill();
  cx.beginPath(); cx.moveTo(0, -15); cx.lineTo(3, -15); cx.lineTo(-11, 15); cx.lineTo(-14, 15); cx.closePath(); cx.fill();
  cx.restore();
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
