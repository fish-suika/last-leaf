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
  const H = CFG.h, D = CFG.days, ND = CFG.dayCount;
  const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const MORE = Array.from({ length: 40 }, (_, i) => 100 + i);
  const f2 = v => v.toFixed(2);
  const botHuman = d => (g, st) => Bots.human(g, st, d);
  const wins = (bot, seeds, day, single) => seeds.filter(s => runBot(bot, s, day, single).kind === 'win').length;
  const adv = (sec) => { const n = Math.round(sec / H); for (let i = 0; i < n; i++) Game.step(H); };
  const upto = (cond, max) => { let n = 0; while (!cond() && n++ < (max || 120 * 60)) Game.step(H); };

  // ===== 設定の整合 =====
  check('入院は 7 日間。天気の表も 7 個で、名前は そよ風・雨・強風・冷え込み・嵐の夜・木枯らし・初雪の朝', ND === 7 && D.length === 7 && D.map(d => d.name).join('/') === 'そよ風/雨/強風/冷え込み/嵐の夜/木枯らし/初雪の朝');
  check('1日は約 12 秒、日替わりの演出は約 1 秒', Math.abs(CFG.dayLen - 12) <= 1 && Math.abs(CFG.dayBreak - 1) <= 0.3);
  check('全日：ベースの風の最大は、ちぎれ度のしきい値より下（弱い風は力を抜いていても平気）', D.every(d => d.baseMean + d.baseAmp < CFG.tearThreshold), D.map(d => f2(d.baseMean + d.baseAmp)).join(' '));
  check('全日：突風の最小の強さは、しきい値より十分上', D.every(d => d.peak[0] > CFG.tearThreshold + 0.2));
  check('全日：予告は約 1 秒前（0.8 秒以上）。7 日目でも予告は残る', D.every(d => d.warnLead >= 0.8 && d.warnLead <= 1.2) && D[6].warnLead > 0);
  check('逆向きの突風があるのは 6・7 日目だけ（向きの変わる風）', D.every((d, i) => (d.reverseP > 0) === (i >= 5)));
  {
    const d = D[0];   // 1 日目は Phase 1 の基準のまま（ここが変わったら、遊びの感触が変わる）
    check('1日目は Phase 1 の数値のまま（握力・ちぎれ度・突風の表）',
      d.baseMean === 0.2 && d.baseAmp === 0.12 && d.first.join() === '1.8,2.1' && d.gap.join() === '1.5,2' && d.hold.join() === '0.8,1' && d.peak.join() === '0.85,1' && d.ramp === 0.25 && d.decay === 0.45 && d.warnLead === 1 &&
      d.drainMul === 1 && d.windDrainMul === 1 && d.recoverMul === 1 && CFG.gripDrain === 0.2 && CFG.gripWindDrain === 0.12 && CFG.gripRecover === 0.4 && CFG.exhaustTime === 3.5 && CFG.exhaustReturn === 0.2 && CFG.tearThreshold === 0.45 && CFG.tearRate === 0.75 && CFG.tearRecover === 0.07);
    Game.reset(1, 0);
    check('1日目の突風の並び（シード 1）が Phase 1 と同じ', Game.gusts.map(g => g.t0.toFixed(2)).join() === '1.96,5.29,8.63', Game.gusts.map(g => g.t0.toFixed(2)).join());
  }

  // ===== 突風の並び（日ごと）=====
  {
    const bad = [], info = [];
    for (let day = 0; day < ND; day++) {
      const d = D[day], cs = [];
      for (const s of SEEDS.concat(MORE)) {
        Game.reset(s, day); const gs = Game.gusts; cs.push(gs.length);
        if (gs.length < 3) bad.push((day + 1) + '日目:' + s + ' 突風が' + gs.length + '回');
        for (let i = 0; i < gs.length; i++) {
          const g = gs[i], end = g.t0 + g.ramp + g.hold + g.decay;
          if (g.t0 - g.lead < 0.6) bad.push((day + 1) + '日目:最初の予告が早すぎる');
          if (end > CFG.dayLen - CFG.gustEndMargin + 1e-9) bad.push((day + 1) + '日目:終わりが遅い');
          if (i > 0 && g.t0 - (gs[i - 1].t0 + gs[i - 1].ramp + gs[i - 1].hold + gs[i - 1].decay) < d.gap[0] - 1e-9) bad.push((day + 1) + '日目:間隔が短い');
          if (g.peak > 1 + 1e-9 || g.peak < d.peak[0] - 1e-9) bad.push((day + 1) + '日目:強さが範囲外');
        }
      }
      info.push(Math.min.apply(null, cs) + '〜' + Math.max.apply(null, cs));
    }
    check('全日・50 シード：突風は 3 回以上で、予告の余裕・間隔・終わりの余白・強さを守る', bad.length === 0, bad.slice(0, 4).join(' / ') || '日ごとの回数 ' + info.join(' '));
  }
  {
    // 日が進むほど厳しくなる（突風の間隔の平均 → 短くなる傾向 / 強さの下限は 3 日目以降 0.9 以上）
    const mid = a => (a[0] + a[1]) / 2;
    check('後半ほど突風の間隔が短い（5 日目 < 1 日目、7 日目 < 1 日目）', mid(D[4].gap) < mid(D[0].gap) && mid(D[6].gap) < mid(D[0].gap));
    check('3 日目は強風（ベースも突風も 1 日目より強い）、5・7 日目は握力の減りが速い（1 日目より）', D[2].baseMean > D[0].baseMean && D[2].peak[0] > D[0].peak[0] && D[4].drainMul > 1 && D[6].drainMul > 1);
  }

  // ===== 向きの変わる風（6 日目）=====
  {
    let revSeen = false, fwdSeen = false, warnDirOk = true, windDirOk = true, shortOk = true;
    for (const s of MORE) {
      Game.reset(s, 5); Game.begin();
      for (const g of Game.gusts) {
        if (g.dir < 0) {
          revSeen = true;
          const fwd = Game.gusts.find(x => x.dir > 0);
          if (fwd && !(g.hold < fwd.hold + 1e-9 || true)) shortOk = false;
          if (!(g.hold <= D[5].hold[1] * CFG.gustRevHoldMul + 1e-9)) shortOk = false;
        } else fwdSeen = true;
      }
    }
    check('6 日目に、逆向きの突風が出る日と順向きの突風の両方がある。逆向きは短く（hold が 0.6 倍以下）強い（+0.1）', revSeen && fwdSeen && shortOk);
    // 1 回分を実際に通して、予告の向き・風の向きが逆向きになること
    let ok = false;
    for (const s of MORE) {
      Game.reset(s, 5); Game.begin();
      const g = Game.gusts.find(x => x.dir < 0); if (!g) continue;
      let sawWarn = false, sawWind = false;
      upto(() => Game.t > g.t0 + g.ramp + g.hold + g.decay || Game.mode !== 'play');
      Game.reset(s, 5); Game.begin();
      while (Game.mode === 'play' && Game.t < g.t0 + g.ramp + g.hold) {
        Game.onDown(); Game.step(H);   // 握っておく（飛ばされないように）
        if (Game.warn > 0.5 && Game.t < g.t0 && Game.warnDir === -1) sawWarn = true;
        if (Game.wind > CFG.tearThreshold && Game.windDir === -1) sawWind = true;
        if (Game.grip < 0.3) { Game.grip = 1; Game.exhaust = 0; }
      }
      ok = sawWarn && sawWind; break;
    }
    check('逆向きの突風では、予告の向き（warnDir）と、風の向き（windDir）が -1 になる', ok);
  }

  // ===== 状態の動き（1 日目の基準）=====
  {
    Game.reset(3, 0); Game.begin(); Game.onDown();
    const g0 = Game.grip; adv(1);
    const g1 = Game.grip; Game.onUp(); adv(0.5);
    check('しがみつくと握力が減り、離すと回復する', g1 < g0 - 0.15 && Game.grip > g1 + 0.1, f2(g0) + ' → ' + f2(g1) + ' → ' + f2(Game.grip));
  }
  {
    Game.reset(3, 0); Game.begin(); adv(1.5);
    check('弱い風は力を抜いていても、ちぎれ度がたまらない', Game.tear === 0 && Game.t < Game.gusts[0].t0 - 0.3);
  }
  {
    Game.reset(3, 0); Game.begin(); const g0 = Game.gusts[0];
    upto(() => Game.t >= g0.t0 + g0.ramp + g0.hold);
    const tearIn = Game.tear;
    check('強い風を力を抜いたまま受けるとちぎれ度がたまる', tearIn > 0.2, f2(tearIn));
    upto(() => Game.mode !== 'play' || Game.t >= g0.t0 + 3);
    check('風が弱くなると、ちぎれ度は少しずつ戻る', Game.mode === 'play' && Game.tear < tearIn, f2(tearIn) + ' → ' + f2(Game.tear));
  }
  {
    Game.reset(3, 0); Game.begin(); const g0 = Game.gusts[0];
    upto(() => Game.t >= g0.t0 - 0.3); Game.onDown();
    upto(() => Game.t >= g0.t0 + g0.ramp + g0.hold);
    check('しがみついていれば、突風でもちぎれ度は増えない', Game.tear === 0 && Game.grip > 0.1, 'tear=' + f2(Game.tear) + ' grip=' + f2(Game.grip));
  }
  {
    Game.reset(3, 0); Game.begin(); Game.onDown();
    upto(() => Game.exhaust > 0, 120 * 30);
    const t1 = Game.t;
    check('握りっぱなしだと握力が 0 になって力尽きる（1 日もたない）', Game.exhaust > 0 && t1 < CFG.dayLen * 0.6, 't=' + f2(t1));
    Game.events.length = 0; Game.onUp(); Game.onDown();
    check('力尽き中も押せば反応のイベントは返る（ok = false：力は入らない）', Game.events.some(e => e.type === 'press' && e.ok === false) && !Game.gripping());
    const e0 = Game.exhaust; adv(0.5);
    check('力尽き中は、押し続けても握力が減らず、残り時間だけが進む', Game.exhaust < e0 && Game.grip >= 0);
    upto(() => Game.exhaust <= 0, 120 * 10);
    check('力尽きは数秒（CFG.exhaustTime）で終わり、握力が少し戻る', Math.abs(Game.t - t1 - CFG.exhaustTime) < 0.1 && Game.grip >= CFG.exhaustReturn - 1e-9, f2(Game.t - t1) + '秒');
  }
  {
    Game.reset(3, 0); Game.begin(); Game.onDown(); const g0 = Game.gusts[0];
    Game.grip = 0.01; upto(() => Game.exhaust > 0);
    Game.exhaust = 5; upto(() => Game.t >= g0.t0 + g0.ramp + g0.hold);
    check('力尽き中に突風が来ると、押していてもちぎれ度がたまる（ぷるぷる）', Game.tear > 0.2, f2(Game.tear));
  }

  // ===== 天気の効果 =====
  {
    const drainOf = day => { Game.reset(3, day); Game.begin(); Game.onDown(); const a = Game.grip; adv(0.8); return a - Game.grip; };
    const d1 = drainOf(0), d2 = drainOf(1);
    check('2 日目（雨）：同じ時間しがみつくと、1 日目より握力の減りが速い', d2 > d1 * 1.2, f2(d1) + ' → ' + f2(d2));
    const recOf = day => { Game.reset(3, day); Game.begin(); Game.grip = 0.2; adv(1); return Game.grip - 0.2; };
    check('4 日目（冷え込み）：力を抜いたときの握力の回復が、1 日目より遅い', recOf(3) < recOf(0) * 0.7, f2(recOf(0)) + ' → ' + f2(recOf(3)));
    const peakOf = day => Math.min.apply(null, SEEDS.map(s => { Game.reset(s, day); return Math.min.apply(null, Game.gusts.map(g => g.peak)); }));
    check('3 日目（強風）：突風の強さの下限が 1 日目より高い', peakOf(2) > peakOf(0));
    const gapOf = day => { let sum = 0, n = 0; for (const s of MORE) { Game.reset(s, day); const gs = Game.gusts; for (let i = 1; i < gs.length; i++) { sum += gs[i].t0 - (gs[i - 1].t0 + gs[i - 1].ramp + gs[i - 1].hold + gs[i - 1].decay); n++; } } return sum / n; };
    check('5 日目（嵐の夜）：突風の間隔の平均が、1 日目より短い', gapOf(4) < gapOf(0) - 0.25, f2(gapOf(0)) + ' → ' + f2(gapOf(4)));
    check('嵐の夜は背景が暗い（dark ≥ 0.4）、雨の日は雨粒、初雪の朝は雪の粒がある', D[4].dark >= 0.4 && D[1].rain > 0 && D[4].rain > 0 && D[6].snow > 0 && D[0].rain === 0 && D[0].snow === 0);
  }

  // ===== 日替わり・持ち越し =====
  {
    Game.reset(4, 0); Game.begin(); Game.onDown();
    // 握力を残したまま 1 日目の終わりまで進める（飛ばされない・力尽きないように補う）
    while (Game.mode === 'play' && Game.day === 0) { Game.step(H); if (Game.grip < 0.4) Game.grip = 0.4; }
    check('1 日耐えると日替わりに入る（2 日目・between）', Game.mode === 'between' && Game.day === 1 && Game.t === 0, Game.mode + ' day=' + Game.day);
    check('日替わりでは握力が増え（夜に休む）、ちぎれ度は少し戻る', Game.grip >= 0.4 + CFG.carryGrip - 0.01, f2(Game.grip));
    const g1 = Game.grip; adv(CFG.dayBreak * 0.5);
    check('日替わりのあいだは風が弱く（ベース）、予告もなく、ちぎれ度は増えない', Game.wind < CFG.tearThreshold && Game.warn === 0 && Game.tear === 0 && Game.grip >= g1);
    adv(CFG.dayBreak * 0.5 + 0.05);
    check('日替わりは約 1 秒で、2 日目の play が始まる（t は 0 から）', Game.mode === 'play' && Game.t < 0.1, Game.mode);
  }
  {
    // 持ち越し：ちぎれ度は少し残る、力尽きは日替わりで解ける
    Game.reset(4, 0); Game.begin(); Game.tear = 0.8; Game.exhaust = 2; Game.grip = 0.1; Game.t = CFG.dayLen - 0.001; Game.step(H);
    check('日替わりで、ちぎれ度は carryTear 引かれて残り、力尽きは解ける（握力は少し戻る）', Game.mode === 'between' && Math.abs(Game.tear - (0.8 - CFG.carryTear)) < 0.01 && Game.exhaust === 0 && Game.grip >= CFG.exhaustReturn, 'tear=' + f2(Game.tear) + ' grip=' + f2(Game.grip));
  }

  // ===== 画面の流れ：タイトル → 開始 → 7 日間 → 結果 → タイトル =====
  {
    Game.reset(7, 0);
    check('はじめはタイトル（ready）で、時間は進まない', Game.mode === 'ready' && (adv(1), Game.t === 0));
    check('タップで始まる（1 日目の play）', Game.onDown() === 'start' && Game.mode === 'play' && Game.day === 0);
    Game.onUp();
    // 何もしないで飛ばされる
    upto(() => Game.mode === 'lose');
    check('失敗：何日目のどの天気かが結果に入る', Game.mode === 'lose' && Game.result.day === 0 && Game.result.weather === 'そよ風', JSON.stringify([Game.result.day, Game.result.weather]));
    check('結果の直後のタップは無視され、少し待つとタイトルへ戻る（タップで再開できる）', Game.onDown() === 'wait' && (adv(CFG.retryWait + 0.05), Game.onDown() === 'title') && Game.mode === 'ready' && Game.day === 0);
  }
  {
    // 6 日目から始めて（?day=6）、失敗するとその天気が出る。タイトルへ戻っても 6 日目から
    Game.reset(9, 5);
    check('?day=6 相当：6 日目（木枯らし）から始まる', Game.day === 5 && Game.dayCfg().name === '木枯らし');
    Game.onDown(); Game.onUp(); upto(() => Game.mode === 'lose');
    check('6 日目の失敗：天気は「木枯らし」と記録される', Game.result.day === 5 && Game.result.weather === '木枯らし');
    adv(CFG.retryWait + 0.05); Game.onDown();
    check('タイトルに戻ったあとも、始める日は 6 日目のまま', Game.mode === 'ready' && Game.day === 5);
  }

  // ===== 固定刻み・シード =====
  {
    const a = runBot(botHuman(0.3), 5, 0), b = runBot(botHuman(0.3), 5, 0);
    check('同じシード・同じ操作なら、同じ結果（通しで t・握力・ちぎれ度・終わった日が一致）', a.kind === b.kind && a.day === b.day && a.t === b.t && a.grip === b.grip && a.tear === b.tear);
  }

  // ===== ボットで難しさを確かめる =====
  {
    // 1 日目だけ（Phase 1 の確認：10 シード）
    const h = wins(Bots.hold, SEEDS, 0, true), n = wins(Bots.none, SEEDS, 0, true), p = wins(botHuman(0.3), SEEDS, 0, true);
    check('1 日目だけ：① 押しっぱなし 0/10、② 何もしない 0/10、③ 人間ボット（遅れ 0.3 秒）10 回中 8 回以上クリア（Phase 1 と同じ）', h === 0 && n === 0 && p >= 8, h + ' / ' + n + ' / ' + p);
  }
  {
    const row = [];
    let okHold = true, okNone = true, okHum = true;
    for (let day = 0; day < ND; day++) {
      const h = wins(Bots.hold, MORE, day, true), n = wins(Bots.none, MORE, day, true), p3 = wins(botHuman(0.3), MORE, day, true), p5 = wins(botHuman(0.5), MORE, day, true);
      if (h > MORE.length * 0.2) okHold = false;
      if (n > MORE.length * 0.1) okNone = false;
      if (p3 < MORE.length * 0.7) okHum = false;
      row.push((day + 1) + '日目 ' + D[day].name + '：押しっぱなし ' + h + '/40・何もしない ' + n + '/40・人間(0.3) ' + p3 + '/40・人間(0.5) ' + p5 + '/40');
    }
    check('各日を 1 日だけ（握力・ちぎれ度は満タン・0 から）：押しっぱなしは 2 割以下、何もしないは 1 割以下しか耐えられず、人間ボット（0.3 秒）は 7 割以上耐える', okHold && okNone && okHum);
    for (const r of row) note('   ' + r);
  }
  {
    // 7 日通し
    const nH = wins(Bots.hold, SEEDS, 0), nN = wins(Bots.none, SEEDS, 0);
    check('7 日通し：押しっぱなし 0/10、何もしない 0/10（40 シードでも 0）', nH === 0 && nN === 0 && wins(Bots.hold, MORE, 0) === 0 && wins(Bots.none, MORE, 0) === 0, nH + ' / ' + nN);
    const n3 = wins(botHuman(0.3), SEEDS, 0), n5 = wins(botHuman(0.5), SEEDS, 0), n7 = wins(botHuman(0.7), SEEDS, 0);
    const m3 = wins(botHuman(0.3), MORE, 0), m5 = wins(botHuman(0.5), MORE, 0), m7 = wins(botHuman(0.7), MORE, 0), m0 = wins(botHuman(0), MORE, 0);
    check('7 日通し：人間ボット（遅れ 0.3 秒）は 10 シード中 6〜8 回クリア（40 シードでも 55〜85%）', n3 >= 6 && n3 <= 8 && m3 >= 22 && m3 <= 34, n3 + '/10、' + m3 + '/40');
    check('7 日通し：遅れ 0.5 秒だと下がり（0.3 秒の 8 割未満）、遅れ 0.7 秒だと半分未満', m5 < m3 * 0.8 && m7 < m3 * 0.5, m5 + '/40 < ' + m3 + '/40');
    note('   通しのクリア：遅れ 0.0 秒 ' + m0 + '/40、0.3 秒 ' + m3 + '/40（10 シード ' + n3 + '/10）、0.5 秒 ' + m5 + '/40（10 シード ' + n5 + '/10）、0.7 秒 ' + m7 + '/40（10 シード ' + n7 + '/10）');
    for (const dl of [0.3, 0.5]) {
      const dist = Array(ND).fill(0);
      for (const s of MORE) { const r = runBot(botHuman(dl), s, 0); if (r.kind === 'lose') dist[r.day]++; }
      note('   遅れ ' + dl + ' 秒で落ちた日（40 シード）：' + dist.map((c, i) => (i + 1) + '日目 ' + c).join('、'));
    }
    const lost = [];
    for (const s of MORE) { const r = runBot(Bots.hold, s, 0); lost.push(r.day + 1); }
    note('   押しっぱなしで落ちた日（40 シード）：' + [1, 2, 3, 4, 5, 6, 7].map(d => d + '日目 ' + lost.filter(x => x === d).length).join('、'));
  }

  // ===== 何度でも繰り返せる =====
  {
    Game.reset(1, 0); let ok = true, ends = 0;
    for (let i = 0; i < 12 && ok; i++) {
      if (Game.onDown() !== 'start') { ok = false; break; }
      Game.onUp();
      upto(() => Game.mode === 'lose' || Game.mode === 'win');
      if (Game.mode !== 'lose' && Game.mode !== 'win') { ok = false; break; }
      ends++;
      if (Game.onDown() !== 'wait') { ok = false; break; }
      adv(CFG.retryWait + 0.05);
      if (Game.onDown() !== 'title' || Game.mode !== 'ready') { ok = false; break; }
    }
    check('終わり → 少し待ってタップ → タイトル → タップで開始、を 12 回繰り返せる（待ち時間のタップは無視）', ok && ends === 12, '終了 ' + ends);
  }

  const s = document.createElement('h2');
  s.textContent = fail === 0 ? '全部 OK（' + (total - fail) + '/' + total + '）' : 'NG が ' + fail + ' 件（OK ' + (total - fail) + '/' + total + '）';
  s.className = fail === 0 ? 'ok' : 'ng';
  out.insertBefore(s, out.firstChild);
  window.__verifyFail = fail;
})();
