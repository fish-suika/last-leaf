
// ===== ロジック（画面を使わない。固定刻み・シード付き乱数）=====
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const smooth = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
function lerpN(a, b, k) { return a + (b - a) * k; }

// 突風の強さ（時刻 t）
function gustEnv(g, t) {
  const u = t - g.t0;
  if (u <= 0) return 0;
  if (u < g.ramp) return g.peak * smooth(u / g.ramp);
  if (u < g.ramp + g.hold) return g.peak;
  const d = u - g.ramp - g.hold;
  if (d < g.decay) return g.peak * (1 - smooth(d / g.decay));
  return 0;
}
// 突風の予告の強さ 0〜1（予告が始まってから突風が最大でなくなるまで。収まるとゆっくり消える）
function gustWarn(g, t) {
  const a = g.t0 - g.lead;
  if (t < a) return 0;
  if (t < g.t0 + g.ramp + g.hold) return clamp((t - a) / (g.lead * 0.6), 0, 1);
  return clamp(1 - (t - g.t0 - g.ramp - g.hold) / 0.3, 0, 1);   // 最大を過ぎたら、予告もすぐ消える（離していい合図）
}

const Game = {
  // ready（タイトル）／intro（開始の演出）／play／between（日替わり）／loseEnd・winEnd（結末の演出）／lose・win（結果）
  mode: 'ready',
  seed: CFG.seed, day: 0, startDay: 0,   // day は 0 始まり（0 = 1日目）。startDay は ?day=N のデバッグ用
  t: 0, grip: 1, tear: 0, exhaust: 0, breakT: 0, introT: 0, endT: 0, windEnd0: 0,   // t は「その日の」経過時間
  holding: false, wind: 0, windDir: 1, decaying: false, gusting: false, warn: 0, warnDir: 1, base: 0, gusts: [], phase1: 0, phase2: 0,
  overT: 0,        // 結果が出てからの時間
  tries: 0, events: [], result: null, stats: null,

  dayCfg() { return CFG.days[this.day]; },
  // 新しい挑戦（シードで突風の並びが決まる）。day = 始める日（0 始まり）
  reset(seed, day) {
    if (seed !== undefined) this.seed = seed;
    if (day !== undefined) this.startDay = clamp(day | 0, 0, CFG.dayCount - 1);
    this.day = this.startDay;
    this.setupDay();
    this.mode = 'ready'; this.grip = 1; this.tear = 0; this.exhaust = 0; this.breakT = 0; this.introT = 0; this.endT = 0;
    this.holding = false; this.overT = 0; this.result = null; this.events.length = 0;
    this.stats = { holdTime: 0, exhaustCount: 0, maxTear: 0, minGrip: 1 };
  },
  // その日の風（突風の並び・ベースの位相）を決める。1日目は従来どおり seed そのもので引く
  setupDay() {
    const C = CFG, d = this.dayCfg();
    const rnd = mulberry32(this.seed + this.day * 7919), rr = (a, b) => a + (b - a) * rnd();
    this.phase1 = rr(0, 6.28); this.phase2 = rr(0, 6.28);
    this.gusts = [];
    let t = rr(d.first[0], d.first[1]);
    for (;;) {
      const g = { t0: t, ramp: d.ramp, hold: rr(d.hold[0], d.hold[1]), decay: d.decay, peak: rr(d.peak[0], d.peak[1]), dir: 1, lead: d.warnLead };
      if (d.reverseP > 0 && rnd() < d.reverseP) {   // 逆向き：短く、強く
        g.dir = -1; g.hold *= C.gustRevHoldMul; g.peak = Math.min(1, g.peak + C.gustRevPeakAdd); g.ramp = C.gustRevRamp;
      }
      const end = g.t0 + g.ramp + g.hold + g.decay;
      if (end > C.dayLen - C.gustEndMargin) break;
      this.gusts.push(g);
      t = end + rr(d.gap[0], d.gap[1]);
    }
    this.t = 0; this.wind = this.baseAt(0); this.base = this.wind; this.windDir = 1; this.warn = 0; this.warnDir = 1;
  },
  // タイトルからのタップ・結果からの再開：枝の葉が散る演出に入る
  startIntro() { this.mode = 'intro'; this.introT = 0; this.events.push({ type: 'intro' }); },
  begin() { this.mode = 'play'; this.events.push({ type: 'begin', day: this.day }); },
  baseAt(t) {
    const C = CFG, d = this.dayCfg();
    return Math.max(0, d.baseMean + d.baseAmp * (0.6 * Math.sin(C.baseW1 * t + this.phase1) + 0.4 * Math.sin(C.baseW2 * t + this.phase2)));
  },
  // しがみつけているか（押している＆力尽きていない）
  gripping() { return this.holding && this.exhaust <= 0 && (this.mode === 'play' || this.mode === 'between' || this.mode === 'intro'); },

  step(dt) {
    const C = CFG, d = this.dayCfg();
    if (this.mode === 'win' || this.mode === 'lose') { this.overT += dt; return; }
    if (this.mode === 'intro') { this.introT += dt; if (this.introT >= C.introLen) this.begin(); return; }
    if (this.mode === 'loseEnd') {   // 葉は舞い、風は静まり、明かりが消える
      this.endT += dt;
      this.wind = Math.max(this.baseAt(this.t), this.windEnd0 * (1 - smooth(this.endT / 2))); this.warn = 0;
      if (this.endT >= C.loseEndLen) { this.mode = 'lose'; this.overT = 0; this.events.push({ type: 'result' }); }
      return;
    }
    if (this.mode === 'winEnd') {    // 風は穏やかなまま
      this.endT += dt;
      this.wind = this.baseAt(this.t + this.endT); this.windDir = 1; this.warn = 0;
      if (this.endT >= C.winEndLen) { this.mode = 'win'; this.overT = 0; this.events.push({ type: 'result' }); }
      return;
    }
    if (this.mode === 'between') {   // 日替わり：風は弱く、握力は回復する（ちぎれ度はたまらない）
      this.breakT += dt;
      this.base = this.baseAt(0); this.wind = this.base; this.windDir = 1; this.warn = 0; this.decaying = false; this.gusting = false;
      this.grip = Math.min(1, this.grip + C.gripRecover * dt);
      if (this.breakT >= C.dayBreak) { this.mode = 'play'; this.breakT = 0; }
      return;
    }
    if (this.mode !== 'play') return;   // 始まる前は時間を進めない
    this.t += dt;
    const t = this.t;
    // 風
    let gmax = 0, gdir = 1, wmax = 0, wdir = 1, gdec = false;
    for (const gu of this.gusts) {
      const e = gustEnv(gu, t), ww = gustWarn(gu, t);
      if (e > gmax) { gmax = e; gdir = gu.dir; gdec = t - gu.t0 > gu.ramp + gu.hold; }
      if (ww > wmax) { wmax = ww; wdir = gu.dir; }
    }
    this.base = this.baseAt(t);
    if (gmax > this.base) { this.wind = gmax; this.windDir = gdir; this.decaying = gdec; } else { this.wind = this.base; this.windDir = 1; this.decaying = false; }
    this.gusting = this.wind > C.tearThreshold && !this.decaying;   // 見た目の「風が吹いている」と、ちぎれ度の判定は同じ（収まりはじめたら、もうたまらない）
    this.warn = wmax; this.warnDir = wdir;
    // 握力
    if (this.exhaust > 0) {
      this.exhaust -= dt;
      this.grip = lerpN(0, C.exhaustReturn, 1 - Math.max(this.exhaust, 0) / C.exhaustTime);
      if (this.exhaust <= 0) { this.exhaust = 0; this.grip = C.exhaustReturn; this.events.push({ type: 'recover' }); }
    } else if (this.holding) {
      this.grip -= (C.gripDrain * d.drainMul + C.gripWindDrain * d.windDrainMul * this.wind) * dt;
      this.stats.holdTime += dt;
      if (this.grip <= 0) { this.grip = 0; this.exhaust = C.exhaustTime; this.stats.exhaustCount++; this.events.push({ type: 'exhaust' }); }
    } else {
      this.grip = Math.min(1, this.grip + C.gripRecover * d.recoverMul * dt);
    }
    // ちぎれ度
    if (this.gusting) {
      if (!this.gripping()) this.tear += (this.wind - C.tearThreshold) / (1 - C.tearThreshold) * C.tearRate * (d.tearMul || 1) * dt;
    } else {
      this.tear -= C.tearRecover * dt;
    }
    this.tear = clamp(this.tear, 0, 1);
    this.stats.maxTear = Math.max(this.stats.maxTear, this.tear);
    this.stats.minGrip = Math.min(this.stats.minGrip, this.grip);
    if (this.tear >= 1) { this.finish('lose'); return; }
    for (const gu of this.gusts) {   // 突風が過ぎた（しのいだ）
      const e = gu.t0 + gu.ramp + gu.hold + gu.decay;
      if (t - dt < e && t >= e) this.events.push({ type: 'gustEnd' });
    }
    if (t >= C.dayLen) this.endDay();
  },
  // 1日を耐えた：最後の日なら退院、そうでなければ日替わり
  endDay() {
    const C = CFG;
    if (this.day >= C.dayCount - 1) { this.finish('win'); return; }
    this.events.push({ type: 'dayEnd', day: this.day });
    this.day++;
    this.setupDay();
    this.mode = 'between'; this.breakT = 0;
    this.grip = Math.min(1, this.grip + C.carryGrip);                // 夜のあいだに少し休む
    this.tear = Math.max(0, this.tear - C.carryTear);                // ちぎれ度も少しだけ戻る（残りは持ち越し）
    if (this.exhaust > 0) { this.exhaust = 0; this.grip = Math.max(this.grip, C.exhaustReturn); }
    this.events.push({ type: 'day', day: this.day });
  },
  finish(kind) {
    this.mode = kind === 'lose' ? 'loseEnd' : 'winEnd'; this.endT = 0; this.overT = 0; this.tries++; this.windEnd0 = this.wind;
    this.result = { kind, day: this.day, weather: this.dayCfg().name, t: this.t, grip: this.grip, tear: this.tear, seed: this.seed };
    this.events.push({ type: kind });
  },

  // ---- 入力 ----
  canRetry() { return (this.mode === 'win' || this.mode === 'lose') && this.overT >= CFG.retryWait; },
  onDown() {
    if (this.mode === 'ready') { this.startIntro(); this.holding = true; this.events.push({ type: 'press', ok: true }); return 'start'; }
    if (this.mode === 'win' || this.mode === 'lose') {
      if (!this.canRetry()) return 'wait';
      this.reset(this.seed + 1);   // 結果からは、タイトルへ戻らず開始の演出から（始める日は ?day= のまま）
      this.startIntro(); this.holding = true; this.events.push({ type: 'press', ok: true });
      return 'restart';
    }
    if (this.mode === 'winEnd' || this.mode === 'loseEnd') return 'wait';
    if (this.holding) return 'none';
    this.holding = true;
    this.events.push({ type: 'press', ok: this.exhaust <= 0 });   // 力尽き中も反応は返す（ぷるぷる）が、力は入らない
    return 'press';
  },
  onUp() { if (!this.holding) return; this.holding = false; this.events.push({ type: 'release' }); },
  clearInput() { this.holding = false; },
};
Game.reset(CFG.seed, 0);
