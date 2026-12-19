// ===== 自動テスト（画面を使わない）=====
(function () {
  const out = document.getElementById('out');
  let fail = 0, total = 0;
  function check(name, cond, note) {
    total++;
    if (!cond) fail++;
    const p = document.createElement('div');
    p.className = cond ? 'ok' : 'ng';
    p.textContent = (cond ? 'OK  ' : 'NG  ') + name + (note ? '  [' + note + ']' : '');
    out.appendChild(p);
  }
  function note(text) { const p = document.createElement('div'); p.textContent = text; out.appendChild(p); }
  const H = CFG.h, SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const f2 = v => v.toFixed(2);
  const botHuman = d => (g, st) => Bots.human(g, st, d);
  const rate = (bot, seeds) => { let w = 0; for (const s of seeds) if (runBot(bot, s).kind === 'win') w++; return w; };

  // ===== 設定の整合 =====
  check('弱い風（ベースの最大）は、ちぎれ度のしきい値より下（力を抜いていても平気）', CFG.baseMean + CFG.baseAmp < CFG.tearThreshold, f2(CFG.baseMean + CFG.baseAmp) + ' < ' + CFG.tearThreshold);
  check('突風の最小の強さは、しきい値より上', CFG.gustPeakMin > CFG.tearThreshold + 0.2);
  check('突風は約 1 秒前に予告する', Math.abs(CFG.warnLead - 1) <= 0.25, CFG.warnLead);
  check('1日は約 12 秒', Math.abs(CFG.dayLen - 12) <= 1);

  // ===== 突風の並び =====
  {
    const bad = [], counts = [];
    for (const s of SEEDS.concat([11, 12, 13, 14, 15, 16, 17, 18, 19, 20])) {
      Game.reset(s); const gs = Game.gusts; counts.push(gs.length);
      if (gs.length !== 3) bad.push(s + ':' + gs.length + '回');
      for (let i = 0; i < gs.length; i++) {
        const g = gs[i], end = g.t0 + g.ramp + g.hold + g.decay;
        if (g.t0 - CFG.warnLead < 0.8) bad.push(s + ':最初の予告が早すぎる');
        if (end > CFG.dayLen - CFG.gustEndMargin + 1e-9) bad.push(s + ':終わりが遅い');
        if (i > 0 && g.t0 - (gs[i - 1].t0 + gs[i - 1].ramp + gs[i - 1].hold + gs[i - 1].decay) < CFG.gustGapMin - 1e-9) bad.push(s + ':間隔が短い');
      }
    }
    check('どのシードでも、突風は 3 回で、予告の余裕・間隔・終わりの余白を守る', bad.length === 0, bad.join(' / ') || '回数 ' + counts.join(','));
  }
  {
    Game.reset(3); Game.begin();
    const g0 = Game.gusts[0]; let sawWarnBefore = false, prevWind = 0, calmBefore = true;
    while (Game.t < g0.t0 + 0.1) {
      Game.step(H);
      if (Game.t > g0.t0 - CFG.warnLead + 0.05 && Game.t < g0.t0 - 0.05 && Game.warn > 0.5) sawWarnBefore = true;
      if (Game.t < g0.t0 - 0.05 && Game.wind > CFG.tearThreshold) calmBefore = false;
    }
    check('突風の前に予告が出て、予告のあいだ風はまだ弱い', sawWarnBefore && calmBefore);
  }

  // ===== 状態の動き =====
  {
    Game.reset(3); Game.begin(); Game.onDown();
    const g0 = Game.grip; for (let i = 0; i < 120; i++) Game.step(H);
    const g1 = Game.grip; Game.onUp(); for (let i = 0; i < 60; i++) Game.step(H);
    check('しがみつくと握力が減り、離すと回復する', g1 < g0 - 0.15 && Game.grip > g1 + 0.1, f2(g0) + ' → ' + f2(g1) + ' → ' + f2(Game.grip));
  }
  {
    Game.reset(3); Game.begin();   // 何も握らず、弱い風だけの間
    for (let i = 0; i < 120 * 1.5; i++) Game.step(H);
    check('弱い風は力を抜いていても、ちぎれ度がたまらない', Game.tear === 0 && Game.t < Game.gusts[0].t0 - 0.3);
  }
  {
    Game.reset(3); Game.begin(); const g0 = Game.gusts[0];
    while (Game.t < g0.t0 + g0.ramp + g0.hold) Game.step(H);   // 突風のさなかまで、力を抜いたまま
    const tearIn = Game.tear;
    check('強い風を力を抜いたまま受けるとちぎれ度がたまる', tearIn > 0.2, f2(tearIn));
    while (Game.mode === 'play' && Game.t < g0.t0 + 3) Game.step(H);
    check('風が弱くなると、ちぎれ度は少しずつ戻る', Game.mode === 'play' && Game.tear < tearIn, f2(tearIn) + ' → ' + f2(Game.tear));
  }
  {
    Game.reset(3); Game.begin(); const g0 = Game.gusts[0];
    while (Game.t < g0.t0 - 0.3) Game.step(H);
    Game.onDown();
    while (Game.t < g0.t0 + g0.ramp + g0.hold) Game.step(H);
    check('しがみついていれば、突風でもちぎれ度は増えない', Game.tear === 0 && Game.grip > 0.1, 'tear=' + f2(Game.tear) + ' grip=' + f2(Game.grip));
  }
  {
    Game.reset(3); Game.begin(); Game.onDown();
    let n = 0; while (Game.exhaust <= 0 && n++ < 120 * 30) Game.step(H);
    const t1 = Game.t;
    check('握りっぱなしだと握力が 0 になって力尽きる（1 日もたない）', Game.exhaust > 0 && t1 < CFG.dayLen * 0.6, 't=' + f2(t1));
    Game.events.length = 0; Game.onUp(); Game.onDown();   // 力尽き中に、いったん離してまた押す
    check('力尽き中も押せば反応のイベントは返る（ok = false：力は入らない）', Game.events.some(e => e.type === 'press' && e.ok === false) && !Game.gripping());
    const e0 = Game.exhaust; for (let i = 0; i < 60; i++) Game.step(H);
    check('力尽き中は、押し続けても握力が減らず、残り時間だけが進む', Game.exhaust < e0 && Game.grip >= 0);
    n = 0; while (Game.exhaust > 0 && n++ < 120 * 10) Game.step(H);
    check('力尽きは数秒（CFG.exhaustTime）で終わり、握力が少し戻る', Math.abs(Game.t - t1 - CFG.exhaustTime) < 0.1 && Game.grip >= CFG.exhaustReturn - 1e-9, f2(Game.t - t1) + '秒');
  }
  {
    // 力尽き中の突風は、力を抜いているのと同じ（ちぎれ度がたまる）
    Game.reset(3); Game.begin(); Game.onDown(); const g0 = Game.gusts[0];
    Game.grip = 0.01; while (Game.exhaust <= 0) Game.step(H);   // すぐ力尽きにする
    Game.exhaust = 5; while (Game.t < g0.t0 + g0.ramp + g0.hold) Game.step(H);
    check('力尽き中に突風が来ると、押していてもちぎれ度がたまる（ぷるぷる）', Game.tear > 0.2, f2(Game.tear));
  }

  // ===== 固定刻み・シード =====
  {
    const a = runBot(botHuman(0.3), 5), b = runBot(botHuman(0.3), 5);
    check('同じシード・同じ操作なら、同じ結果（t・握力・ちぎれ度が一致）', a.kind === b.kind && a.t === b.t && a.grip === b.grip && a.tear === b.tear);
  }

  // ===== ボットで難しさを確かめる（10 シード）=====
  {
    const nWin = rate(Bots.hold, SEEDS);
    check('① 押しっぱなしボット：10 回とも失敗（1 日もたない）', nWin === 0, '勝ち ' + nWin + '/10');
    const r = SEEDS.map(s => runBot(Bots.hold, s)); note('   押しっぱなし：飛ばされた時刻 ' + r.map(x => f2(x.t)).join(' '));
  }
  {
    const nWin = rate(Bots.none, SEEDS);
    check('② 何もしないボット：10 回とも失敗（突風で飛ばされる）', nWin === 0, '勝ち ' + nWin + '/10');
    const r = SEEDS.map(s => runBot(Bots.none, s)); note('   何もしない：飛ばされた時刻 ' + r.map(x => f2(x.t)).join(' '));
  }
  {
    const n3 = rate(botHuman(0.3), SEEDS);
    check('③ 予告を見て 0.3 秒遅れで握り、過ぎたら離す人間らしいボット：10 回中 8 回以上クリア', n3 >= 8, '勝ち ' + n3 + '/10');
    const more = Array.from({ length: 40 }, (_, i) => 100 + i);
    note('   参考：遅れ 0.0 秒 ' + rate(botHuman(0), SEEDS) + '/10、0.3 秒 ' + n3 + '/10、0.5 秒 ' + rate(botHuman(0.5), SEEDS) + '/10、0.7 秒 ' + rate(botHuman(0.7), SEEDS) + '/10、1.0 秒 ' + rate(botHuman(1.0), SEEDS) + '/10');
    note('   参考：別シード 40 回で 0.3 秒 ' + rate(botHuman(0.3), more) + '/40、押しっぱなし ' + rate(Bots.hold, more) + '/40、何もしない ' + rate(Bots.none, more) + '/40');
    const rs = SEEDS.map(s => runBot(botHuman(0.3), s)); note('   人間ボット（0.3 秒）：力尽き回数 ' + rs.map(x => x.stats.exhaustCount).join(' ') + '、最大ちぎれ度 ' + rs.map(x => f2(x.stats.maxTear)).join(' '));
  }
  {
    // 握り過ぎ：予告より前から握ってしまうと、予告を見て握る人より苦しい（駆け引きがある）
    const greedy = (g, st) => { if (g.mode === 'ready') { g.onDown(); g.onUp(); return; } if (g.mode !== 'play') return; const near = g.gusts.some(x => g.t > x.t0 - 2.5 && g.t < x.t0 + x.ramp + x.hold + x.decay + 0.8); if (near && !g.holding) g.onDown(); else if (!near && g.holding) g.onUp(); };
    const ng = rate(greedy, SEEDS), nh = rate(botHuman(0.3), SEEDS);
    note('   参考：握り過ぎ（予告の 1.5 秒前から突風の後まで握る）' + ng + '/10（予告を見て握る人間ボットは ' + nh + '/10）');
  }

  // ===== 何度でも繰り返せる =====
  {
    Game.reset(1); Game.begin(); let ok = true, ends = 0;
    for (let i = 0; i < 20 && ok; i++) {
      let n = 0; while (Game.mode === 'play' && n++ < 120 * 60) Game.step(H);
      if (Game.mode !== 'win' && Game.mode !== 'lose') { ok = false; break; }
      ends++;
      if (Game.onDown() !== 'wait') { ok = false; break; }
      for (let k = 0; k < 120 * (CFG.retryWait + 0.05); k++) Game.step(H);
      if (Game.onDown() !== 'retry' || Game.mode !== 'play') { ok = false; break; }
      Game.onUp();
    }
    check('終わり → 少し待ってタップ → 再開、を 20 回繰り返せる（待ち時間のタップは無視）', ok && ends === 20, '終了 ' + ends);
  }
  {
    Game.reset(2); Game.begin();
    let n = 0; while (Game.mode === 'play' && n++ < 120 * 60) Game.step(H);
    check('何もしないと 1 日の終わりまで待たずに飛ばされる／耐え切れば t が 1 日分', (Game.mode === 'lose' && Game.t < CFG.dayLen) || (Game.mode === 'win' && Game.t >= CFG.dayLen), Game.mode + ' t=' + f2(Game.t));
  }

  const s = document.createElement('h2');
  s.textContent = fail === 0 ? '全部 OK（' + (total - fail) + '/' + total + '）' : 'NG が ' + fail + ' 件（OK ' + (total - fail) + '/' + total + '）';
  s.className = fail === 0 ? 'ok' : 'ng';
  out.insertBefore(s, out.firstChild);
  window.__verifyFail = fail;
})();
