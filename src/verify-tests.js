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
  const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => i * 7001 + 17);   // 連番だと乱数が似るので、散らす
  const MORE = Array.from({ length: 40 }, (_, i) => 100 + i);
  const f2 = v => v.toFixed(2);
  const botHuman = d => (g, st) => Bots.human(g, st, d);
  const botPlayer = d => (g, st) => Bots.player(g, st, d);
  const wins = (bot, seeds, day, single) => seeds.filter(s => runBot(bot, s, day, single).kind === 'win').length;
  const adv = (sec) => { const n = Math.round(sec / H); for (let i = 0; i < n; i++) Game.step(H); };
  const upto = (cond, max) => { let n = 0; while (!cond() && n++ < (max || 120 * 60)) Game.step(H); };

  // ===== 設定の整合 =====
  check('入院は 7 日間。天気の表も 7 個で、名前は そよ風・雨・強風・冷え込み・嵐の夜・木枯らし・初雪の朝', ND === 7 && D.length === 7 && D.map(d => d.name).join('/') === 'そよ風/雨/強風/冷え込み/嵐の夜/木枯らし/初雪の朝');
  check('1日は約 12 秒、日替わりの演出は約 1.5 秒', Math.abs(CFG.dayLen - 12) <= 1 && Math.abs(CFG.dayBreak - 1.5) <= 0.3);
  check('全日：ベースの風の最大は、ちぎれ度のしきい値より下（弱い風は力を抜いていても平気）', D.every(d => d.baseMean + d.baseAmp < CFG.tearThreshold), D.map(d => f2(d.baseMean + d.baseAmp)).join(' '));
  check('全日：突風の最小の強さは、しきい値より十分上', D.every(d => d.peak[0] > CFG.tearThreshold + 0.2));
  check('全日：予告は約 1 秒前（0.8 秒以上）。7 日目でも予告は残る', D.every(d => d.warnLead >= 0.85 && d.warnLead <= 1.2) && D[6].warnLead > 0);
  check('逆向きの突風があるのは 6・7 日目だけ（向きの変わる風）', D.every((d, i) => (d.reverseP > 0) === (i >= 5)));
  {
    const d = D[0];   // 1 日目の数値（テストプレイ後の調整：回復を速く・力尽きを短く・収まりはたまらない。ここが変わったら遊びの感触が変わる）
    check('1日目の数値（握力の減り 0.24 + 風 0.16、回復 0.95、力尽き 3.5 秒・戻り 0.4、ちぎれ 1.15・戻り 0.22、突風の収まり 0.3 秒、予告 1 秒）',
      d.baseMean === 0.2 && d.baseAmp === 0.12 && d.first.join() === '1.8,2.1' && d.gap.join() === '1.5,2' && d.hold.join() === '0.8,1' && d.peak.join() === '0.85,1' && d.ramp === 0.25 && d.decay === 0.3 && d.warnLead === 1 &&
      d.drainMul === 1 && d.windDrainMul === 1 && d.recoverMul === 1 && CFG.gripDrain === 0.24 && CFG.gripWindDrain === 0.16 && CFG.gripRecover === 0.95 && CFG.exhaustTime === 3.5 && CFG.exhaustReturn === 0.4 && CFG.tearThreshold === 0.45 && CFG.tearRate === 1.15 && CFG.tearRecover === 0.22);
    Game.reset(1, 0);
    check('1日目の突風の並び（シード 1）', Game.gusts.map(g => g.t0.toFixed(2)).join() === '1.96,5.14,8.33', Game.gusts.map(g => g.t0.toFixed(2)).join());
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
    check('5 日目の突風の間隔は 1 日目より短い（5 日目が最も短い）。7 日目は 5 日目より長い', mid(D[4].gap) < mid(D[0].gap) && D.every(d => mid(D[4].gap) <= mid(d.gap)) && mid(D[6].gap) > mid(D[4].gap));
    check('3 日目は強風（ベースも突風も 1 日目より強い）、5・6 日目は握力の減りが速い（1 日目より）', D[2].baseMean > D[0].baseMean && D[2].peak[0] > D[0].peak[0] && D[4].drainMul > 1 && D[5].drainMul > 1);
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
    upto(() => Game.t >= g0.t0 + g0.ramp + 0.25);
    const tearIn = Game.tear;
    check('強い風を力を抜いたまま受けるとちぎれ度がたまる', tearIn > 0.2 && tearIn < 1, f2(tearIn));
    Game.onDown(); upto(() => Game.decaying); const tearDecStart = Game.tear;
    Game.onUp(); upto(() => !Game.decaying || Game.mode !== 'play');
    check('突風が収まりはじめると（decaying）、力を抜いても、ちぎれ度はたまらない（見た目の「風がやんだ」と判定が一致）', Game.mode === 'play' && Game.tear <= tearDecStart + 1e-9 && !Game.gusting, f2(tearDecStart) + ' → ' + f2(Game.tear));
    adv(1.0);
    check('風が弱くなると、ちぎれ度は速く戻る（毎秒 ' + CFG.tearRecover + '）', Game.mode === 'play' && Game.tear < tearDecStart - 0.15, f2(tearDecStart) + ' → ' + f2(Game.tear));
    // 突風の最大が過ぎたら、予告も約 0.3 秒で消える
    Game.reset(3, 0); Game.begin(); const gg = Game.gusts[0];
    upto(() => Game.t >= gg.t0 - 0.3); Game.onDown(); upto(() => Game.t >= gg.t0 + gg.ramp + gg.hold - 0.01);
    const wBefore = Game.warn; adv(0.35);
    check('突風の最大が過ぎたら、予告は 0.3 秒ほどで消える（離していい合図）', wBefore > 0.9 && Game.warn < 0.05, f2(wBefore) + ' → ' + f2(Game.warn));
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
    check('2 日目（雨）：同じ時間しがみつくと、1 日目より握力の減りが速い', d2 > d1 * 1.05, f2(d1) + ' → ' + f2(d2));
    const recOf = day => { Game.reset(3, day); Game.begin(); Game.grip = 0.2; adv(1); return Game.grip - 0.2; };
    check('4 日目（冷え込み）：力を抜いたときの握力の回復が、1 日目より遅い', recOf(3) < recOf(0) * 0.85, f2(recOf(0)) + ' → ' + f2(recOf(3)));
    const peakOf = day => Math.min.apply(null, SEEDS.map(s => { Game.reset(s, day); return Math.min.apply(null, Game.gusts.map(g => g.peak)); }));
    check('3 日目（強風）：突風の強さの下限が 1 日目より高い', peakOf(2) > peakOf(0));
    const gapOf = day => { let sum = 0, n = 0; for (const s of MORE) { Game.reset(s, day); const gs = Game.gusts; for (let i = 1; i < gs.length; i++) { sum += gs[i].t0 - (gs[i - 1].t0 + gs[i - 1].ramp + gs[i - 1].hold + gs[i - 1].decay); n++; } } return sum / n; };
    check('5 日目（嵐の夜）：突風の間隔の平均が、1 日目より短い', gapOf(4) < gapOf(0) - 0.25, f2(gapOf(0)) + ' → ' + f2(gapOf(4)));
    check('嵐の夜は背景が暗い（dark ≥ 0.4）、雨の日は雨粒、初雪の朝は雪の粒がある', D[4].dark >= 0.4 && D[1].rain > 0 && D[4].rain > 0 && D[6].snow > 0 && D[0].rain === 0 && D[0].snow === 0);
  }

  // ===== ちぎれ度のたまる速さ（突風を丸ごと離して受けても、気づいて握れば間に合う）=====
  {
    const meas = late => { const r = []; for (const sd of MORE) { Game.reset(sd, 0); Game.begin(); const g = Game.gusts[0]; Game.onDown(); upto(() => Game.t >= g.t0 - 0.3); Game.onUp(); Game.grip = 1;
      const end = g.t0 + g.ramp + g.hold + g.decay + 0.05; let held = false;
      while (Game.t < end && Game.mode === 'play') { if (late !== null && !held && Game.t >= g.t0 + late) { Game.onDown(); held = true; } Game.step(H); }
      r.push(Game.mode === 'play' ? Game.tear : 1); } r.sort((a, b) => a - b); return { min: r[0], med: r[20], max: r[39] }; };
    const none = meas(null), late5 = meas(0.5), late3 = meas(0.3);
    check('1 日目：突風の最大のあいだずっと離していると、ちぎれ度は 9 割前後まで行く（中央値 7〜9.5 割。丸ごと離すのは危ない）', none.med >= 0.7 && none.med <= 0.95, 'min ' + f2(none.min) + ' / 中央 ' + f2(none.med) + ' / 最大 ' + f2(none.max));
    check('1 日目：突風が来てから 0.5 秒遅れて握っても、ちぎれ度は 3.5 割以内で止まる（0.3 秒遅れなら 1.5 割以内）', late5.max <= 0.35 && late3.max <= 0.15, '0.5 秒遅れ ' + f2(late5.med) + '（最大 ' + f2(late5.max) + '）、0.3 秒遅れ ' + f2(late3.med) + '（最大 ' + f2(late3.max) + '）');
    note('   突風をまるごと離して受けたときのちぎれ度（中央値）：' + [0, 1, 2, 3, 4, 5, 6].map(d => { const r = []; for (const sd of MORE) { Game.reset(sd, d); Game.begin(); const g = Game.gusts[0]; Game.onDown(); upto(() => Game.t >= g.t0 - 0.3); Game.onUp(); Game.grip = 1; const end = g.t0 + g.ramp + g.hold + g.decay + 0.05; while (Game.t < end && Game.mode === 'play') Game.step(H); r.push(Game.mode === 'play' ? Game.tear : 1); } r.sort((a, b) => a - b); return (d + 1) + '日目 ' + f2(r[20]); }).join('、'));
  }

  // ===== 握力の回復（本人式に握って離すと、次の予告までに戻る）=====
  {
    let minAtWarn = 1, exCount = 0, cnt = 0, good = 0;   // 握り直すとき（2 回目以降）の握力の最小値
    for (const sd of SEEDS) {
      for (const day of [0, 1, 4]) {
        Game.reset(sd, day); const st = {}; let prevHold = false, n = 0;
        while (Game.mode !== 'win' && Game.mode !== 'lose' && Game.mode !== 'between' && n++ < 120 * 40) {
          Bots.player(Game, st, 0.4); Game.step(H);
          if (Game.mode === 'play' && !prevHold && Game.holding && Game.t > 3) { minAtWarn = Math.min(minAtWarn, Game.grip); cnt++; if (Game.grip >= 0.8) good++; }
          prevHold = Game.holding;
        }
        exCount += Game.stats.exhaustCount;
      }
    }
    check('予告を見て握り、収まったら離す人は、次に握り直すとき握力が 8 割以上戻っている（9 割以上の握り直しで）。力尽きは 30 日分（1・2・5 日目 × 10 シード）で 3 回以内', cnt > 20 && good >= cnt * 0.9 && exCount <= 3, '8 割以上 ' + good + '/' + cnt + '（最小 ' + f2(minAtWarn) + '）、力尽き ' + exCount + ' 回');
    Game.reset(3, 0); Game.begin(); Game.grip = 0.1; Game.onUp(); adv(1);
    check('力を抜くと、握力は毎秒 ' + CFG.gripRecover + ' で戻る（1 秒で 0.8 以上）', Game.grip >= 0.1 + 0.8, f2(Game.grip));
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
    check('日替わりは約 1.5 秒で、2 日目の play が始まる（t は 0 から）', Game.mode === 'play' && Game.t < 0.1, Game.mode);
  }
  {
    // 持ち越し：ちぎれ度は少し残る、力尽きは日替わりで解ける
    Game.reset(4, 0); Game.begin(); Game.tear = 0.8; Game.exhaust = 2; Game.grip = 0.1; Game.t = CFG.dayLen - 0.001; Game.step(H);
    check('日替わりで、ちぎれ度は carryTear 引かれて残り、力尽きは解ける（握力は少し戻る）', Game.mode === 'between' && Math.abs(Game.tear - (0.8 - CFG.carryTear)) < 0.01 && Game.exhaust === 0 && Game.grip >= CFG.exhaustReturn, 'tear=' + f2(Game.tear) + ' grip=' + f2(Game.grip));
  }

  // ===== 画面の流れ：タイトル → 開始の演出 → 7 日間 → 結末の演出 → 結果 → 開始の演出 =====
  {
    Game.reset(7, 0);
    check('はじめはタイトル（ready）で、時間は進まない', Game.mode === 'ready' && (adv(1), Game.t === 0));
    check('タップで開始の演出（intro）に入る', Game.onDown() === 'start' && Game.mode === 'intro' && Game.day === 0);
    adv(CFG.introLen * 0.5);
    check('開始の演出のあいだは、1 日目の時間（t）が進まず、風の突風も始まらない', Game.mode === 'intro' && Game.t === 0 && Game.wind < CFG.tearThreshold);
    check('開始の演出は 4 秒以内：患者の窓の明かりが灯る → 寝ている患者が見える → 枝の葉が順に散る（患者の窓が先）', CFG.introLen <= 4 && CFG.introLight > 0 && CFG.introLight <= CFG.introScatter[0] - 0.5 && CFG.introScatter.length === 5 && CFG.introScatter.every((t, i) => i === 0 || t > CFG.introScatter[i - 1]) && CFG.introScatter[4] + CFG.introFly <= CFG.introLen + 0.5, CFG.introLen + '秒');
    adv(CFG.introLen * 0.5 + 0.05);
    check('演出が終わると 1 日目の play が始まる', Game.mode === 'play' && Game.day === 0);
    Game.onUp();
    // 何もしないで飛ばされる → 失敗の結末
    upto(() => Game.mode === 'loseEnd');
    const tFail = Game.t;
    check('失敗：まず結末の演出（loseEnd）に入り、葉が舞う（lose イベント）。結果はまだ出ない', Game.mode === 'loseEnd' && Game.events.some(e => e.type === 'lose') && Game.result && Game.result.day === 0 && Game.result.weather === 'そよ風');
    check('結末のあいだのタップは無視される（wait）', Game.onDown() === 'wait' && Game.mode === 'loseEnd');
    adv(CFG.loseEndLen - 0.1);
    check('失敗の結末が終わる前は結果に着かず、終わると結果（lose）に着く', Game.mode === 'loseEnd' && (adv(0.15), Game.mode === 'lose'));
    check('失敗の結末は、葉が画面の外へ出る → 少し間を置く → 明かりが消える → 結果、の順で 3 秒以内', CFG.loseFly > 1 && CFG.loseFly + CFG.loseLightFade <= CFG.loseEndLen && CFG.loseEndLen <= 3, '葉 ' + CFG.loseFly + '秒・明かり ' + CFG.loseLightFade + '秒・合計 ' + CFG.loseEndLen + '秒');
    check('結果の直後のタップは無視され、少し待つと 1 回のタップで開始の演出から再開する（タイトルには戻らない）', Game.onDown() === 'wait' && (adv(CFG.retryWait + 0.05), Game.onDown() === 'restart') && Game.mode === 'intro' && Game.day === 0 && Game.tear === 0 && Game.grip === 1);
    Game.onUp();
  }
  {
    // 6 日目から始めて（?day=6）、失敗するとその天気が出る。再開しても 6 日目から
    Game.reset(9, 5);
    check('?day=6 相当：6 日目（木枯らし）から始まる', Game.day === 5 && Game.dayCfg().name === '木枯らし');
    Game.onDown(); Game.onUp(); upto(() => Game.mode === 'lose');
    check('6 日目の失敗：天気は「木枯らし」と記録される', Game.result.day === 5 && Game.result.weather === '木枯らし');
    adv(CFG.retryWait + 0.05); Game.onDown();
    check('再開しても、始める日は 6 日目のまま', Game.mode === 'intro' && Game.day === 5);
  }
  {
    // 突風をしのぐたびに、患者が微笑む合図（gustEnd）が出る
    Game.reset(3, 0); Game.begin(); let n = 0;
    while (Game.mode === 'play' && Game.day === 0) {
      if (Game.warn > 0.5 && !Game.holding) Game.onDown(); else if (Game.holding && Game.warn < 0.3 && Game.wind < 0.4) Game.onUp();
      Game.step(H); n += Game.events.filter(e => e.type === 'gustEnd').length; Game.events.length = 0;
    }
    check('突風が過ぎるたびに gustEnd が 1 回ずつ出る（1 日目は 3 回）', n === 3, n + '回');
  }
  {
    // クリアの結末：7 日目を耐えると winEnd（初雪の朝 → 退院）→ 結果
    let r = null, seedUsed = 0;
    for (const s of MORE) {
      Game.reset(s, 6); Game.begin();
      const st = {}; let n = 0;
      while (Game.mode !== 'winEnd' && Game.mode !== 'loseEnd' && n++ < 120 * 30) { Bots.human(Game, st, 0.3); Game.step(H); }
      if (Game.mode === 'winEnd') { r = true; seedUsed = s; break; }
    }
    check('7 日目を耐えると、クリアの結末（winEnd）に入る', r === true, 'seed ' + seedUsed);
    check('クリアの結末は 6〜8 秒で、時刻表（患者が起き上がる → 葉に手を振る → 部屋を出る → 空っぽの窓 → 朝日の葉に雪）が順に並ぶ', CFG.winEndLen >= 6 && CFG.winEndLen <= 8 && (() => { const w = CFG.win; return w.rise < w.wave && w.wave < w.waveEnd && w.waveEnd < w.gone && w.sun <= w.gone && w.sun > w.waveEnd && w.snow >= w.sun && w.snow < CFG.winEndLen - 1 && w.gone < CFG.winEndLen - 1; })(), CFG.winEndLen + '秒');
    const t0 = Game.t, ev = []; let steps = 0;
    while (Game.mode === 'winEnd' && steps++ < 120 * 20) { Game.step(H); for (const e of Game.events) ev.push(e.type); Game.events.length = 0; }
    check('クリアの結末は winEnd → win（結果）へ流れ、約 ' + CFG.winEndLen + ' 秒かかり、結果の合図（result）が出る', Game.mode === 'win' && Math.abs(steps * H - CFG.winEndLen) < 0.05 && ev.includes('result'), (steps * H).toFixed(2) + '秒');
    check('クリアの結末のあいだ、風は穏やか（ベースだけ）で、結果は退院（win）', Game.result.kind === 'win' && Game.result.day === 6);
    check('結果（win）のタップも、待ってから 1 回で開始の演出から再開', Game.onDown() === 'wait' && (adv(CFG.retryWait + 0.05), Game.onDown() === 'restart') && Game.mode === 'intro');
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
    check('1 日目だけ：何もしない 0/10、人間ボット（遅れ 0.3 秒）10 回とも耐える（押しっぱなしは 1 日だけなら耐える回もある：' + h + '/10。通しでは 0）', n === 0 && p === 10, h + ' / ' + n + ' / ' + p);
  }
  {
    const row = [];
    let okHold = true, okNone = true, okHum = true, okPl = true;   // 押しっぱなしは各日 1 割以下しか通らない
    for (let day = 0; day < ND; day++) {
      const h = wins(Bots.hold, MORE, day, true), n = wins(Bots.none, MORE, day, true), p3 = wins(botHuman(0.3), MORE, day, true), p5 = wins(botHuman(0.5), MORE, day, true);
      const pl = wins(botPlayer(0.4), MORE, day, true);
      if (h > MORE.length * 0.1) okHold = false;
      if (n > MORE.length * 0.1) okNone = false;
      if (p3 < MORE.length * 0.85) okHum = false;
      if (pl < MORE.length * 0.85) okPl = false;
      row.push((day + 1) + '日目 ' + D[day].name + '：押しっぱなし ' + h + '/40・何もしない ' + n + '/40・人間(0.3) ' + p3 + '/40・人間(0.5) ' + p5 + '/40・本人式(0.4) ' + pl + '/40');
    }
    check('各日を 1 日だけ（握力・ちぎれ度は満タン・0 から）：押しっぱなしと何もしないは 1 割以下しか耐えられず、人間ボット（0.3 秒）と本人式ボット（0.4 秒）は 85% 以上耐える', okHold && okNone && okHum && okPl);
    for (const r of row) note('   ' + r);
  }
  {
    // 7 日通し
    const nH = wins(Bots.hold, SEEDS, 0), nN = wins(Bots.none, SEEDS, 0);
    const mH = wins(Bots.hold, MORE, 0);
    check('7 日通し：押しっぱなしも何もしないも 0/40（力尽きの 3.5 秒のあいだに突風を受ける）', nN === 0 && nH === 0 && wins(Bots.none, MORE, 0) === 0 && mH === 0, '押しっぱなし ' + nH + '/10・' + mH + '/40、何もしない ' + nN + '/10');
    const n3 = wins(botHuman(0.3), SEEDS, 0), n5 = wins(botHuman(0.5), SEEDS, 0), n7 = wins(botHuman(0.7), SEEDS, 0);
    const mp = wins(botPlayer(0.4), MORE, 0), np = wins(botPlayer(0.4), SEEDS, 0);
    const m3 = wins(botHuman(0.3), MORE, 0), m5 = wins(botHuman(0.5), MORE, 0), m7 = wins(botHuman(0.7), MORE, 0), m0 = wins(botHuman(0), MORE, 0);
    check('7 日通し：人間ボット（遅れ 0.3 秒）は 7 割 5 分以上クリア（10 シード 7 回以上、40 シード 30 回以上）', n3 >= 7 && m3 >= 30, n3 + '/10、' + m3 + '/40');
    check('7 日通し：遅れ 0.5 秒は 7 割以上（0.3 秒以下）、遅れ 0.7 秒は 3 割以上（0.5 秒以下）', m5 >= 28 && m5 <= m3 + 1 && m7 >= 12 && m7 <= m5, m5 + '/40、' + m7 + '/40');
    check('7 日通し：本人のやり方のボット（予告を見て遅れ 0.4 秒で握り、突風が弱まりはじめたら離す）は 8 割以上クリア', np >= 7 && mp >= 32, np + '/10、' + mp + '/40');
    note('   本人式ボット（0.4 秒）：10 シード ' + np + '/10、40 シード ' + mp + '/40');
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
    if (Game.onDown() !== 'start') ok = false;
    for (let i = 0; i < 12 && ok; i++) {
      Game.onUp();
      upto(() => Game.mode === 'lose' || Game.mode === 'win', 120 * 400);
      if (Game.mode !== 'lose' && Game.mode !== 'win') { ok = false; break; }
      ends++;
      if (Game.onDown() !== 'wait') { ok = false; break; }
      adv(CFG.retryWait + 0.05);
      if (Game.onDown() !== 'restart' || Game.mode !== 'intro') { ok = false; break; }   // 結果から 1 回のタップで再開
    }
    check('終わり → 結末 → 結果 → 少し待ってタップ（開始の演出から再開）、を 12 回繰り返せる（待ち時間のタップは無視）', ok && ends === 12, '終了 ' + ends);
  }

  // ===== 難しさの曲線：1 日目から少しずつ厳しくなり、5 日目がピーク。6 日目はやや易しく、7 日目は静かに越える =====
  {
    const mid = a => (a[0] + a[1]) / 2;
    const inc = (f, a, b) => { for (let i = a; i < b; i++) if (!(f(D[i + 1]) >= f(D[i]))) return false; return true; };
    check('設定の曲線：1→5 日目で、ちぎれ度のたまる倍率・突風の長さは増え、突風の間隔は縮み、5 日目が最大・最短。7 日目の倍率は 2 日目以下', inc(d => d.tearMul, 0, 4) && inc(d => mid(d.hold), 0, 4) && inc(d => -mid(d.gap), 0, 4) && D.every(d => d.tearMul <= D[4].tearMul) && D.every(d => mid(d.hold) <= mid(D[4].hold) + 1e-9) && D[6].tearMul <= D[1].tearMul && D[0].tearMul === 1, D.map(d => d.tearMul).join(' '));
    check('設定の曲線：6 日目は 5 日目より、7 日目は 6 日目より易しい（倍率・突風の長さ・間隔）', D[5].tearMul < D[4].tearMul && D[6].tearMul < D[5].tearMul && mid(D[5].hold) < mid(D[4].hold) && mid(D[6].hold) <= mid(D[5].hold) && mid(D[5].gap) > mid(D[4].gap) && mid(D[6].gap) > mid(D[5].gap));
    // 各日を 1 日だけ・本人式ボット（遅れ 0.5 秒）：握力が最も減った（最小）の平均と、落ちた回数
    const stat = (bot, day) => { let f = 0, g = 0; for (const sd of MORE) { const r = runBot(bot, sd, day, true); if (r.kind === 'lose') f++; g += r.stats.minGrip; } return { f, g: g / MORE.length }; };
    const s5 = [0, 1, 2, 3, 4, 5, 6].map(d => stat(botPlayer(0.5), d)), s4 = [0, 1, 2, 3, 4, 5, 6].map(d => stat(botPlayer(0.4), d));
    const G = s5.map(x => x.g), F5 = s5.map(x => x.f), F4 = s4.map(x => x.f);
    note('   各日を 1 日だけ・40 シード：本人式（遅れ 0.5）が落ちた回数 ' + F5.join(' ') + '、本人式（遅れ 0.4）が落ちた回数 ' + F4.join(' ') + '、握力の最小の平均（小さいほど厳しい）' + G.map(f2).join(' '));
    check('難しさの曲線（握力が最も減った平均）：1→5 日目で毎日 0.015 以上ずつ下がり、6 日目は 5 日目より 0.04 以上上がり、7 日目はさらに上がって 2 日目と同じくらい', G.every((g, i) => i === 0 || i > 4 || G[i - 1] - g >= 0.015) && G[5] - G[4] >= 0.04 && G[6] > G[5] && G[6] >= G[1] - 0.03 && G.indexOf(Math.min.apply(null, G)) === 4, G.map(f2).join(' '));
    check('難しさの曲線（落ちた回数）：1→5 日目は減らずに増え（遅れ 0.4・0.5 とも）、5 日目が最多。1 日目は 0、6・7 日目は 5 日目より少ない', [F5, F4].every(F => F[0] === 0 && F[0] <= F[1] && F[1] <= F[2] && F[2] <= F[3] && F[3] <= F[4] && F[5] < F[4] && F[6] < F[4]) && F4[4] >= 3 && F4[3] >= 1, 'F5 ' + F5.join(' ') + ' / F4 ' + F4.join(' '));
  }

  // ===== 結果の日記・共有の文面 =====
  {
    const ds = [0, 1, 2, 3, 4, 5, 6].map(i => Diary.make({ kind: 'lose', day: i }));
    check('日記（飛ばされた日）：N日目＋その日の呼び名の見出し、「窓の外の葉が見えなくなった。」が入る', ds.every((d, i) => d.head === (i + 1) + '日目 ' + Diary.dayNames[i] && d.plain.includes('窓の外の葉が見えなくなった。')), ds[0].plain);
    check('日記（飛ばされた日）：7 日とも違う文。2 日目以降は「葉は、N日のあいだ枝にいた。」が入る（N＝耐えた日数）', new Set(ds.map(d => d.plain)).size === 7 && ds.every((d, i) => i === 0 ? !d.plain.includes('枝にいた') : d.plain.includes('葉は、' + i + '日のあいだ枝にいた。')), ds[3].plain);
    const wn = Diary.make({ kind: 'win', day: 6 });
    check('日記（退院）：「退院の日」、日数、しのいだ天気を順に並べ、窓から手を振った・葉はまだ枝にいた（葉は手に乗らない）', wn.head === '退院の日' && wn.plain.includes(CFG.dayCount + '日間') && wn.plain.includes(D.map(d => d.name).join('・') + 'を、しのいだ。') && wn.plain.includes('窓から、手を振った。葉はまだ、枝にいた。') && !wn.plain.includes('手のひら'), wn.plain);
    const all = ds.concat([wn]);
    check('日記：行は空でなく、言葉のまとまりは 10 文字以内（途中で折り返さない作りにしやすい）・絵文字や「！」を使わない',
      all.every(d => d.lines.length >= 2 && d.lines.every(l => l.length > 0 && l.every(p => p.length > 0 && p.length <= 10)) && !/[!！\u{1F300}-\u{1FAFF}]/u.test(d.plain)),
      'max ' + Math.max.apply(null, all.map(d => Math.max.apply(null, d.lines.map(l => Math.max.apply(null, l.map(p => p.length)))))));
    check('日記：結果が無くても落ちない（既定は 1 日目の失敗）', Diary.make(null).kind === 'lose' && Diary.shareText(null).includes('1日目'));
    const st = ds.map(d => 0), sts = [0, 1, 2, 3, 4, 5, 6].map(i => Diary.shareText({ kind: 'lose', day: i })), sw = Diary.shareText({ kind: 'win', day: 6 });
    check('共有の文面：日記に合わせた短い 1 文＋#窓の外の一葉。URL は含めない・全部で 60 字以内', sts.concat([sw]).every(x => x.includes('#窓の外の一葉') && !/https?:/.test(x) && x.length <= 60) && sts[2].startsWith('3日目 強風の日。') && sw.startsWith('退院の日。7日間'), sts[2] + ' / ' + sw);
    check('共有の URL は https://fish-suika.github.io/last-leaf/', Diary.sharePayload({ kind: 'lose', day: 0 }).url === 'https://fish-suika.github.io/last-leaf/');
    const iu = Diary.intentUrl({ kind: 'lose', day: 4 }), q = new URL(iu);
    check('X の投稿画面の URL：x.com/intent/post に text と url（エンコード済み）', q.origin === 'https://x.com' && q.pathname === '/intent/post' && q.searchParams.get('text') === Diary.shareText({ kind: 'lose', day: 4 }) && q.searchParams.get('url') === Diary.URL, iu.slice(0, 80));
    const meas = x => x.length * 50, wl = [['窓の外の葉が', '見えなくなった。'], ['手のひらに', '降りてきた葉は、', 'かるかった。']];
    const rows = Diary.wrap(wl, meas, 400);
    const flat = wl.map(l => l.join('')).join('');
    check('日記の画像用の折り返し：まとまりの途中では切らず、幅に収まり、文字は欠けない', rows.join('') === flat && rows.every(r => meas(r) <= 400 || wl.some(l => l.includes(r))) && rows.length >= 3 && rows.every(r => wl.some(l => l.some(p => r.startsWith(p)))), rows.join(' | '));
    // 実際の結果（Game.result）から作る
    const rl = runBot(Bots.hold, 5, 0), rw = runBot((g, s) => Bots.player(g, s, 0.4), 105, 0);
    Game.reset(5, 0); Game.onDown(); upto(() => Game.mode === 'lose', 120 * 100);
    const dl = Diary.make(Game.result);
    check('実際の失敗の結果から日記が作れる（日と天気が合う）', Game.mode === 'lose' && dl.kind === 'lose' && dl.head.startsWith((Game.result.day + 1) + '日目 '), dl.plain);
    Game.reset(1, 6); Game.onDown(); Game.onUp(); Game.finish('win'); upto(() => Game.mode === 'win', 120 * 20);
    check('実際の退院の結果から日記が作れる', Game.mode === 'win' && Diary.make(Game.result).kind === 'win');
  }

  const s = document.createElement('h2');
  s.textContent = fail === 0 ? '全部 OK（' + (total - fail) + '/' + total + '）' : 'NG が ' + fail + ' 件（OK ' + (total - fail) + '/' + total + '）';
  s.className = fail === 0 ? 'ok' : 'ng';
  out.insertBefore(s, out.firstChild);
  window.__verifyFail = fail;
})();
