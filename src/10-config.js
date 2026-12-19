
// ===== 調整用の数値（世界の座標は「遊ぶ場所の幅 = 100、高さ = 178」。y は下向きが正）=====
const CFG = {
  h: 1 / 120,            // 固定刻み（画面のコマ数に関係なく同じ動きにする）
  fieldW: 100, fieldH: 178,
  seed: 20261219,        // 検証で使う最初のシード（画面では毎回ランダム）

  // ---- 日・全体 ----
  dayLen: 12,            // 1日の長さ（秒）
  dayCount: 7,           // 入院の日数
  dayBreak: 1.5,         // 日替わりの演出（秒）。この間は風が弱く、ちぎれ度はたまらない
  carryGrip: 0.4,       // 日をまたぐとき、握力を足す量（夜に少し休む）。握力そのものは持ち越す
  carryTear: 0.31,        // 日をまたぐとき、ちぎれ度から引く量（ちぎれ度は少し残る）
  retryWait: 0.6,        // 結果が出てから、タップを受け付けるまで（秒。誤タップ防止）
  gustEndMargin: 0.4,    // 1日の終わりのこの秒数より前に、突風は終わらせる

  // ---- 演出（Phase 3）----
  introLen: 3.9,         // 開始：患者の窓に明かりが灯る → 寝ている患者が見える → 枝の葉が順に散る、まで（秒。4 秒以内）
  introLight: 1.0,       // 患者の窓の明かりが灯りきるまで（秒）
  introScatter: [1.8, 2.1, 2.4, 2.7, 3.0],   // 散る葉それぞれが飛び出す時刻（秒）。患者が見えてから
  introFly: 1.1,         // 散る葉が見えなくなるまで（秒）
  loseFly: 1.6,          // 失敗：葉が舞って画面の外へ出るまで（秒）。そのあと明かりが消え始める
  loseLightFade: 0.9,    // 病室の明かりが静かに消えるまで（秒）
  loseEndLen: 2.6,       // 失敗の結末の長さ（秒）。終わったら結果を出す
  winEndLen: 7.0,        // クリアの結末の長さ（秒）。終わったら結果を出す
  // クリアの結末の時刻表（秒）：患者が起き上がって窓辺へ → 葉に手を振る → 部屋を出る → 空っぽのベッドと、朝日の葉（雪が積もる）
  win: { rise: 0.4, wave: 1.9, waveEnd: 3.9, gone: 5.0, sun: 4.4, snow: 5.0 },

  // ---- 風（共通）----
  baseW1: 0.9, baseW2: 2.3,   // ベースの揺らぎの速さ
  gustRevHoldMul: 0.6,   // 逆向きの突風は短く（最大の強さが続く長さにかける）
  gustRevPeakAdd: 0.1,   // 逆向きの突風は強く（1 を超えない）
  gustRevRamp: 0.15,     // 逆向きの突風は立ち上がりも速い（秒）

  // ---- 握力（0〜1）----
  gripDrain: 0.24,       // しがみつき中の減り（毎秒）
  gripWindDrain: 0.16,   // 風の強さに比例して、さらに減る分（毎秒 × 風）
  gripRecover: 0.95,      // 力を抜いているときの回復（毎秒）
  exhaustTime: 3.5,      // 力尽き：しがみつけない時間（秒）
  exhaustReturn: 0.4,    // 力尽きから戻ったときの握力

  // ---- ちぎれ度（0〜1）----
  tearThreshold: 0.45,   // この風より強いと、力を抜いたまま受けたときにちぎれ度がたまる
  tearRate: 1.15,        // しきい値を超えた分（0〜1 に直したもの）× この値 が毎秒たまる
  tearRecover: 0.22,     // 風が弱いとき（突風が収まりはじめてからも）の戻り（毎秒）

  // ---- 見た目（描画だけで使う）----
  pressAttack: 26, pressRelease: 9,   // しがみつく／力を抜くときの縮みの速さ
  skyLerp: 1.6,          // 空の色が変わる速さ（毎秒）

  // ---- 日ごとの天気（1日目は Phase 1 の数値のまま。基準）----
  // 難しさの曲線：1 日目から 5 日目（嵐の夜）まで少しずつ厳しくなり、5 日目がピーク。6 日目はやや易しく、7 日目（初雪の朝）は 1〜2 日目ほどに易しい（最後は静かに越える）
  // first = 最初の突風の時刻、gap = 突風の終わりから次の始まりまで、hold = 最大の強さが続く長さ、peak = 突風の強さ（すべて [最小, 最大]）
  // drainMul / windDrainMul / recoverMul = 握力の減り・風による減り・回復にかける倍率
  // tearMul = ちぎれ度のたまる速さにかける倍率（予告に遅れたとき・力尽きたときに効く）
  // reverseP = 逆向きの突風になる確率（予告のとき、木の傾き・落ち葉の向きで分かる）
  // dark = 背景の暗さ、rain / snow = 雨粒・雪の量（見た目だけ）
  days: [
    { name: 'そよ風', sky: ['#cfc8b8', '#b4ad9f', '#8e897d'], dark: 0, rain: 0, snow: 0,
      baseMean: 0.2, baseAmp: 0.12, warnLead: 1.0, ramp: 0.25, decay: 0.3,
      first: [1.8, 2.1], gap: [1.5, 2.0], hold: [0.8, 1.0], peak: [0.85, 1.0],
      drainMul: 1, windDrainMul: 1, recoverMul: 1, tearMul: 1, reverseP: 0 },
    { name: '雨', sky: ['#aeb4b6', '#97a0a3', '#767f82'], dark: 0.1, rain: 70, snow: 0,
      baseMean: 0.22, baseAmp: 0.12, warnLead: 1.0, ramp: 0.25, decay: 0.3,
      first: [1.8, 2.1], gap: [1.5, 2.0], hold: [0.85, 1.05], peak: [0.85, 1.0],
      drainMul: 1.08, windDrainMul: 1, recoverMul: 1, tearMul: 1.1, reverseP: 0 },
    { name: '強風', sky: ['#c4b9a0', '#a99d86', '#857b69'], dark: 0.05, rain: 0, snow: 0,
      baseMean: 0.26, baseAmp: 0.13, warnLead: 1.0, ramp: 0.22, decay: 0.3,
      first: [1.7, 2.0], gap: [1.4, 1.9], hold: [0.9, 1.15], peak: [0.93, 1.0],
      drainMul: 1, windDrainMul: 1.15, recoverMul: 1, tearMul: 1.25, reverseP: 0 },
    { name: '冷え込み', sky: ['#b9c3cf', '#a1adbb', '#7f8a97'], dark: 0.12, rain: 0, snow: 0,
      baseMean: 0.22, baseAmp: 0.12, warnLead: 0.95, ramp: 0.25, decay: 0.3,
      first: [1.8, 2.1], gap: [1.35, 1.85], hold: [1.0, 1.25], peak: [0.9, 1.0],
      drainMul: 1, windDrainMul: 1, recoverMul: 0.65, tearMul: 1.4, reverseP: 0 },
    { name: '嵐の夜', sky: ['#4a5260', '#3a414d', '#2a2f38'], dark: 0.5, rain: 95, snow: 0,
      baseMean: 0.25, baseAmp: 0.13, warnLead: 0.9, ramp: 0.22, decay: 0.3,
      first: [1.6, 1.9], gap: [1.2, 1.65], hold: [1.0, 1.25], peak: [0.95, 1.0],
      drainMul: 1.2, windDrainMul: 1, recoverMul: 1, tearMul: 1.6, reverseP: 0 },
    { name: '木枯らし', sky: ['#b8a68f', '#a08e78', '#7a6c5a'], dark: 0.12, rain: 0, snow: 0,
      baseMean: 0.23, baseAmp: 0.12, warnLead: 0.95, ramp: 0.25, decay: 0.3,
      first: [1.8, 2.1], gap: [1.25, 1.75], hold: [0.9, 1.1], peak: [0.88, 1.0],
      drainMul: 1.15, windDrainMul: 1, recoverMul: 1, tearMul: 1.3, reverseP: 0.5 },
    { name: '初雪の朝', sky: ['#dfe3e8', '#cdd3da', '#aab1b9'], dark: 0, rain: 0, snow: 60,
      baseMean: 0.24, baseAmp: 0.12, warnLead: 1.0, ramp: 0.25, decay: 0.3,
      first: [1.8, 2.1], gap: [1.45, 1.95], hold: [0.85, 1.05], peak: [0.88, 1.0],
      drainMul: 1, windDrainMul: 1, recoverMul: 0.9, tearMul: 0.9, reverseP: 0.2 },
  ],
};
