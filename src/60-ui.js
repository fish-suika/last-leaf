
// ===== 操作・ループ・表示 =====
const $ = id => document.getElementById(id);
let last = 0, acc = 0, activePointer = null, keyDown = false, resShown = false;

function bindUI() {
  // 画面のどこでも：押している間しがみつく。指ごとではなく最初の 1 本だけ見る
  cv.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (activePointer !== null) return;
    activePointer = e.pointerId;
    try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    Game.onDown();
  });
  const up = e => {
    if (e.pointerId !== activePointer) return;
    activePointer = null;
    Game.onUp();
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('contextmenu', e => e.preventDefault());

  window.addEventListener('keydown', e => {
    if (e.key !== ' ') return;
    e.preventDefault();
    if (e.repeat || keyDown) return;
    keyDown = true; Game.onDown();
  });
  window.addEventListener('keyup', e => { if (e.key === ' ') { keyDown = false; Game.onUp(); } });
  window.addEventListener('blur', () => { Game.clearInput(); activePointer = null; keyDown = false; });

  // ダブルタップ拡大・ピンチを止める（iOS）
  for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, e => e.preventDefault());
  let lastTouchEnd = 0;
  document.addEventListener('touchend', e => { const n = Date.now(); if (n - lastTouchEnd < 350) e.preventDefault(); lastTouchEnd = n; }, { passive: false });
  document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  window.addEventListener('resize', resize);
}

// ロジックのイベントを見た目へ
function handleEvents() {
  const ev = Game.events;
  for (const e of ev) {
    if (e.type === 'press') { V.pulse = 1; V.pulseOk = e.ok; }
    else if (e.type === 'lose') startFly();
    else if (e.type === 'gustEnd') { if (Game.tear < 0.9) V.smile = 1; }
    else if (e.type === 'intro' || e.type === 'begin' || e.type === 'day') { V.fly = null; }
  }
  ev.length = 0;
}

// 状態に合わせて、文字の表示を切り替える
function updateHud() {
  const m = Game.mode, d = Game.dayCfg();
  const on = (id, v) => $(id).classList.toggle('on', v);
  $('stage').classList.toggle('dk', V.dark > 0.25);
  on('readyT', m === 'ready'); on('readyS', m === 'ready');
  if (m === 'ready') V.fly = null;
  // 日の表示：日替わりのあいだは出して、日が始まるとすぐ薄れる
  const dayOp = m === 'between' ? 1 : (m === 'play' ? clamp(1 - Game.t / 0.9, 0, 1) : 0);
  $('dayT').style.opacity = dayOp.toFixed(2);
  $('dayT').style.transition = 'none';
  if (dayOp > 0) $('dayT').textContent = (Game.day + 1) + '日目　' + d.name;
  const over = m === 'win' || m === 'lose';
  const show = over && Game.overT > 0.3;
  if (show && !resShown) {
    const r = Game.result;
    $('resBig').textContent = m === 'win' ? '退院の日' : '飛ばされた';
    $('resMid').textContent = m === 'win' ? CFG.dayCount + '日間 耐えた' : (r.day + 1) + '日目 ' + r.weather + 'のとき';
    $('resSub').textContent = 'タップでもう一度';
  }
  resShown = show;
  on('resBig', show); on('resMid', show);
  on('resSub', show && Game.canRetry());   // 再開待ちのあいだは、小さい文字を出さない
}

function frame(ts) {
  const dt = last ? Math.min((ts - last) / 1000, 0.1) : 0;
  last = ts;
  acc += dt;
  while (acc >= CFG.h) { Game.step(CFG.h); acc -= CFG.h; }
  handleEvents();
  updateVis(dt);
  updateHud();
  render();
  requestAnimationFrame(frame);
}
