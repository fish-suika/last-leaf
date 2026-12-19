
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
    Snd.unlock();   // 最初のタップで音が使えるようになる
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
    keyDown = true; Snd.unlock(); Game.onDown();
  });
  window.addEventListener('keyup', e => { if (e.key === ' ') { keyDown = false; Game.onUp(); } });
  window.addEventListener('blur', () => { Game.clearInput(); activePointer = null; keyDown = false; });

  // 共有ボタン：押してもゲームは再開しない（絵の外にあるので、絵のタップは届かない）。押したあとにスペースで再開できるよう、フォーカスは外す
  const sb = $('shareBtn');
  sb.addEventListener('click', e => { e.preventDefault(); shareDiary(); sb.blur(); });
  for (const ev of ['pointerdown', 'pointerup', 'touchstart']) sb.addEventListener(ev, e => e.stopPropagation());

  // ダブルタップ拡大・ピンチを止める（iOS）
  for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, e => e.preventDefault());
  let lastTouchEnd = 0;
  document.addEventListener('touchend', e => { if (e.target && e.target.id === 'shareBtn') return; const n = Date.now(); if (n - lastTouchEnd < 350) e.preventDefault(); lastTouchEnd = n; }, { passive: false });
  document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  window.addEventListener('resize', resize);
}

// ロジックのイベントを見た目へ
function handleEvents() {
  const ev = Game.events;
  for (const e of ev) {
    Snd.event(e);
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
    // 結果は、患者の日記の 1 ページ。言葉のまとまりごとに折り返しを止める
    const dy = Diary.make(Game.result);
    $('dHead').textContent = dy.head;
    const body = $('dBody'); body.textContent = '';
    for (const line of dy.lines) {
      const p = document.createElement('p');
      for (const ph of line) { const s = document.createElement('span'); s.className = 'nb'; s.textContent = ph; p.appendChild(s); }
      body.appendChild(p);
    }
    $('resSub').textContent = 'タップでもう一度';
    prepareShare(Game.result);
  }
  resShown = show;
  on('diary', show);
  on('resSub', show && Game.canRetry());   // 再開待ちのあいだは、小さい文字を出さない
}

function frame(ts) {
  const dt = last ? Math.min((ts - last) / 1000, 0.1) : 0;
  last = ts;
  acc += dt;
  while (acc >= CFG.h) { Game.step(CFG.h); acc -= CFG.h; }
  handleEvents();
  updateVis(dt);
  Snd.update(dt, windView(), V.sw);
  updateHud();
  render();
  requestAnimationFrame(frame);
}
