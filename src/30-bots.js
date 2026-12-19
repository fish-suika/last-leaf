
// ===== 画面なしのボット（難しさの確認用）=====
// bot(g, st) は毎ステップ呼ばれ、入力は Game.onDown / onUp 経由
const Bots = {
  // 押しっぱなし
  hold(g) { if (!g.holding) g.onDown(); },
  // 何もしない（始まる最初の 1 回だけ触る）
  none(g) { if (g.mode === 'ready') { g.onDown(); g.onUp(); } },
  // 人間らしいボット：予告が見えてから delay 秒後に握る。突風が過ぎた（風がしきい値より下）と見てから delay 秒後に離す
  human(g, st, delay) {
    const C = CFG;
    if (!st.init || st.day !== g.day) { st.init = true; st.day = g.day; st.seenWarn = -1; st.calmSince = -1; }
    if (g.mode === 'ready') { g.onDown(); g.onUp(); return; }
    if (g.mode !== 'play' && g.mode !== 'between') return;
    const warned = g.warn > 0.5, strong = g.gusting;   // 風が「吹いている」＝収まりはじめる前
    if (warned && st.seenWarn < 0) st.seenWarn = g.t;
    if (!warned && !strong) st.seenWarn = -1;
    if (strong || warned) st.calmSince = -1; else if (st.calmSince < 0) st.calmSince = g.t;
    if (!g.holding && st.seenWarn >= 0 && g.t - st.seenWarn >= delay) g.onDown();
    else if (g.holding && st.calmSince >= 0 && g.t - st.calmSince >= delay) g.onUp();
  },
  // 本人のやり方：予告を見て遅れ delay 秒（±0.3 秒のばらつき）で握り、突風が最大を過ぎて弱まりはじめたら（decaying）、
  // 少し遅れて（0.1〜0.6 秒）離す。ばらつきはシード付き
  player(g, st, delay) {
    if (!st.init) { st.init = true; st.rnd = mulberry32(g.seed * 31 + 7); st.dGrab = delay; st.lag = 0.1; st.decSince = -1; }
    if (st.day !== g.day) { st.day = g.day; st.seenWarn = -1; st.decSince = -1; }
    if (g.mode === 'ready') { g.onDown(); g.onUp(); return; }
    if (g.mode !== 'play' && g.mode !== 'between') return;
    const warned = g.warn > 0.5;
    if (warned && st.seenWarn < 0) { st.seenWarn = g.t; st.dGrab = delay + (st.rnd() - 0.5) * 0.6; st.lag = 0.1 + 0.5 * st.rnd(); }
    if (!warned && !g.gusting && !g.decaying) st.seenWarn = -1;
    if (g.decaying || (!warned && !g.gusting)) { if (st.decSince < 0) st.decSince = g.t; } else st.decSince = -1;
    if (!g.holding && st.seenWarn >= 0 && g.t - st.seenWarn >= st.dGrab && !g.decaying) g.onDown();
    else if (g.holding && st.decSince >= 0 && g.t - st.decSince >= st.lag) g.onUp();
  },
};
// ボットで通す。bot は (g, state) を取る関数。
//   day = 始める日（0 始まり）、single = true ならその日だけ（次の日に進んだら「耐えた」で止める）
// 結果 { kind: 'win' | 'lose', day（終わった日）, t, grip, tear, stats }
function runBot(bot, seed, day, single) {
  Game.reset(seed, day || 0);
  const st = {}, d0 = Game.day;
  let n = 0, ok = false;
  while (Game.mode !== 'win' && Game.mode !== 'lose' && n++ < 120 * 200) {
    bot(Game, st); Game.step(CFG.h);
    if (single && Game.day !== d0) { ok = true; break; }
  }
  return { kind: ok || Game.mode === 'win' ? 'win' : 'lose', day: Game.day, t: Game.t, grip: Game.grip, tear: Game.tear, stats: Object.assign({}, Game.stats) };
}
