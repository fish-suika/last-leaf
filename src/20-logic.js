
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
  const a = g.t0 - CFG.warnLead;
  if (t < a) return 0;
  if (t < g.t0 + g.ramp + g.hold) return clamp((t - a) / (CFG.warnLead * 0.6), 0, 1);
  return clamp(1 - (t - g.t0 - g.ramp - g.hold) / (g.decay + 0.6), 0, 1);
}

const Game = {
  mode: 'ready',   // ready（タップで始まる）／play／win／lose
  seed: CFG.seed, t: 0, grip: 1, tear: 0, exhaust: 0,
  holding: false, wind: 0, warn: 0, base: 0, gusts: [], phase1: 0, phase2: 0,
  overT: 0,        // 結果が出てからの時間
  tries: 0, events: [], result: null, stats: null,

  // 新しい 1 日（シードで突風の並びが決まる）
  reset(seed) {
    if (seed !== undefined) this.seed = seed;
    const rnd = mulberry32(this.seed), C = CFG;
    const rr = (a, b) => a + (b - a) * rnd();
    this.phase1 = rr(0, 6.28); this.phase2 = rr(0, 6.28);
    this.gusts = [];
    let t = rr(C.gustFirstMin, C.gustFirstMax);
    for (;;) {
      const g = { t0: t, ramp: C.gustRamp, hold: rr(C.gustHoldMin, C.gustHoldMax), decay: C.gustDecay, peak: rr(C.gustPeakMin, C.gustPeakMax) };
      const end = g.t0 + g.ramp + g.hold + g.decay;
      if (end > C.dayLen - C.gustEndMargin) break;
      this.gusts.push(g);
      t = end + rr(C.gustGapMin, C.gustGapMax);
    }
    this.mode = 'ready'; this.t = 0; this.grip = 1; this.tear = 0; this.exhaust = 0;
    this.holding = false; this.overT = 0; this.result = null; this.events.length = 0;
    this.stats = { holdTime: 0, exhaustCount: 0, maxTear: 0 };
    this.wind = this.baseAt(0); this.base = this.wind; this.warn = 0;
  },
  begin() { this.mode = 'play'; this.events.push({ type: 'begin' }); },
  baseAt(t) {
    const C = CFG;
    return Math.max(0, C.baseMean + C.baseAmp * (0.6 * Math.sin(C.baseW1 * t + this.phase1) + 0.4 * Math.sin(C.baseW2 * t + this.phase2)));
  },
  // しがみつけているか（押している＆力尽きていない）
  gripping() { return this.holding && this.exhaust <= 0 && this.mode === 'play'; },

  step(dt) {
    const C = CFG;
    if (this.mode === 'win' || this.mode === 'lose') { this.overT += dt; return; }
    if (this.mode !== 'play') {   // 始まる前は風だけ進める（時間は進めない）
      return;
    }
    this.t += dt;
    const t = this.t;
    // 風
    let g = 0, w = 0;
    for (const gu of this.gusts) { g = Math.max(g, gustEnv(gu, t)); w = Math.max(w, gustWarn(gu, t)); }
    this.base = this.baseAt(t); this.wind = Math.max(this.base, g); this.warn = w;
    // 握力
    if (this.exhaust > 0) {
      this.exhaust -= dt;
      this.grip = lerpN(0, C.exhaustReturn, 1 - Math.max(this.exhaust, 0) / C.exhaustTime);
      if (this.exhaust <= 0) { this.exhaust = 0; this.grip = C.exhaustReturn; this.events.push({ type: 'recover' }); }
    } else if (this.holding) {
      this.grip -= (C.gripDrain + C.gripWindDrain * this.wind) * dt;
      this.stats.holdTime += dt;
      if (this.grip <= 0) { this.grip = 0; this.exhaust = C.exhaustTime; this.stats.exhaustCount++; this.events.push({ type: 'exhaust' }); }
    } else {
      this.grip = Math.min(1, this.grip + C.gripRecover * dt);
    }
    // ちぎれ度
    if (this.wind > C.tearThreshold) {
      if (!this.gripping()) this.tear += (this.wind - C.tearThreshold) / (1 - C.tearThreshold) * C.tearRate * dt;
    } else {
      this.tear -= C.tearRecover * dt;
    }
    this.tear = clamp(this.tear, 0, 1);
    this.stats.maxTear = Math.max(this.stats.maxTear, this.tear);
    if (this.tear >= 1) { this.finish('lose'); return; }
    if (t >= C.dayLen) this.finish('win');
  },
  finish(kind) {
    this.mode = kind; this.overT = 0; this.tries++;
    this.result = { kind, t: this.t, grip: this.grip, tear: this.tear, seed: this.seed };
    this.events.push({ type: kind });
  },

  // ---- 入力 ----
  canRetry() { return (this.mode === 'win' || this.mode === 'lose') && this.overT >= CFG.retryWait; },
  onDown() {
    if (this.mode === 'ready') { this.begin(); this.holding = true; this.events.push({ type: 'press', ok: true }); return 'start'; }
    if (this.mode === 'win' || this.mode === 'lose') {
      if (!this.canRetry()) return 'wait';
      this.reset(this.seed + 1); this.begin(); this.holding = true; this.events.push({ type: 'press', ok: true });
      return 'retry';
    }
    if (this.holding) return 'none';
    this.holding = true;
    this.events.push({ type: 'press', ok: this.exhaust <= 0 });   // 力尽き中も反応は返す（ぷるぷる）が、力は入らない
    return 'press';
  },
  onUp() { if (!this.holding) return; this.holding = false; this.events.push({ type: 'release' }); },
  clearInput() { this.holding = false; },
};
function lerpN(a, b, k) { return a + (b - a) * k; }
Game.reset(CFG.seed);
