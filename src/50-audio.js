// ===== 音（WebAudio でその場で作る。外部ファイルなし・小さめ）=====
// 最初のタップで始まる（Snd.unlock）。ロジックの状態は引数で受け取り、画面には触れない
const Snd = (() => {
  const MASTER = 0.5;
  let ac = null, master = null, ok = true, silent = false;
  let brown = null, white = null;
  let windG = null, windF = null, windP = null;
  let prevWarn = 0, prevMode = '';

  const now = () => ac.currentTime;
  const clampv = (v, a, b) => Math.max(a, Math.min(b, v));

  function makeBuf(kind) {
    const n = Math.floor(ac.sampleRate * 2), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    let l = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'brown') { l = (l + 0.04 * w) / 1.04; d[i] = l * 3.2; } else d[i] = w;
    }
    return b;
  }
  function panner(p) {
    if (!ac.createStereoPanner) return null;
    const n = ac.createStereoPanner(); n.pan.value = p; return n;
  }
  function loopNoise(buf) {
    const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; return s;
  }

  // 初めてのタップ（キー）で呼ぶ。2 回目以降は、止まっていれば動かすだけ
  function unlock() {
    if (!ok) return;
    try {
      if (!ac) {
        const AC = (typeof window !== 'undefined') && (window.AudioContext || window.webkitAudioContext);
        if (!AC) { ok = false; return; }
        ac = new AC();
        master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
        brown = makeBuf('brown'); white = makeBuf('white');
        // 風のもと：ゆっくりした雑音を、帯域で削って、風の強さで明るく・大きく
        const src = loopNoise(brown);
        windF = ac.createBiquadFilter(); windF.type = 'bandpass'; windF.frequency.value = 300; windF.Q.value = 0.8;
        windG = ac.createGain(); windG.gain.value = 0;
        windP = panner(0);
        src.connect(windF); windF.connect(windG);
        if (windP) { windG.connect(windP); windP.connect(master); } else windG.connect(master);
        src.start();
        if (typeof document !== 'undefined' && document.addEventListener) {
          document.addEventListener('visibilitychange', () => {
            if (!ac) return;
            if (document.hidden) ac.suspend(); else ac.resume();
          });
        }
      }
      if (ac.state === 'suspended') ac.resume();
      master.gain.setTargetAtTime(silent ? 0 : MASTER, now(), 0.25);
    } catch (e) { ok = false; }
  }

  // 雑音の短い一吹き。freq = 帯域の中心、vol = 大きさ、dur = 長さ。from→to に帯域を動かす
  function puff(o) {
    const t0 = now() + (o.at || 0);
    const src = ac.createBufferSource(); src.buffer = o.white ? white : brown;
    src.loopStart = 0; src.loop = true;
    const f = ac.createBiquadFilter(); f.type = o.type || 'bandpass'; f.Q.value = o.q || 1;
    f.frequency.setValueAtTime(o.from, t0); if (o.to) f.frequency.linearRampToValueAtTime(o.to, t0 + o.dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(o.vol, t0 + (o.attack || 0.02));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
    src.connect(f); f.connect(g);
    let end = g;
    const pn = panner(o.pan || 0);
    if (pn) {
      if (o.pan2 !== undefined) pn.pan.linearRampToValueAtTime(o.pan2, t0 + o.dur);
      g.connect(pn); end = pn;
    }
    end.connect(master);
    src.start(t0, Math.random()); src.stop(t0 + o.dur + 0.05);
  }
  // やわらかい単音（日替わり・退院）
  function tone(freq, at, dur, vol) {
    const t0 = now() + at;
    const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = freq;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  // 葉のこすれる音：ごく短い、高めの雑音を 2〜3 回
  function rustle(vol, n) {
    for (let i = 0; i < n; i++) {
      puff({ white: true, type: 'bandpass', from: 3600 + Math.random() * 1500, q: 1.2, vol: vol * (1 - i * 0.22), dur: 0.05 + 0.02 * Math.random(), attack: 0.008, at: i * 0.04 });
    }
  }

  function event(e) {
    if (!ac || !ok) return;
    try {
      const t = e.type;
      if (t === 'intro') { silent = false; master.gain.setTargetAtTime(MASTER, now(), 0.3); return; }
      if (silent) return;
      if (t === 'press') { if (e.ok) rustle(0.05, 3); else rustle(0.012, 1); }
      else if (t === 'release') rustle(0.025, 2);
      else if (t === 'exhaust') {   // 力が抜ける：低くて短い、息のような音
        puff({ type: 'lowpass', from: 700, to: 200, q: 0.5, vol: 0.07, dur: 0.9, attack: 0.05 });
        tone(130, 0, 0.8, 0.012);
      }
      else if (t === 'recover') tone(523, 0, 0.5, 0.012);
      else if (t === 'day') { tone(392, 0, 1.6, 0.035); tone(587, 0.28, 2.0, 0.028); }
      else if (t === 'lose') {   // 音が止まり、あとは静か
        silent = true;
        master.gain.cancelScheduledValues(now());
        master.gain.setTargetAtTime(0, now(), 0.12);
      }
      else if (t === 'win') {    // 退院：やさしい音が、葉が手のひらに降りるころに重なる
        const notes = [523, 659, 784, 1047];
        notes.forEach((f, i) => tone(f, 3.9 + i * 0.75, 3.2 - i * 0.2, 0.03));
        tone(262, 3.9, 6, 0.018);
      }
    } catch (err) { ok = false; }
  }

  // 毎フレーム：風の音を、いまの風（0〜）と向き（右向きが正）に合わせる。予告が立ち上がったら、予告の音を 1 回
  function update(dt, w, sw) {
    if (!ac || !ok) return;
    try {
      const g = Game, m = g.mode, t = now();
      let lvl = 0.03 + 0.17 * clampv(w, 0, 1.2);
      if (m === 'winEnd') lvl *= 1 - 0.85 * clampv(g.endT / 3.5, 0, 1);
      else if (m === 'win') lvl *= 0.15;
      else if (m === 'ready') lvl *= 0.7;
      if (silent) lvl = 0;
      windG.gain.setTargetAtTime(lvl, t, 0.12);
      windF.frequency.setTargetAtTime(240 + 900 * clampv(w, 0, 1.2), t, 0.15);
      if (windP) windP.pan.setTargetAtTime(clampv(sw, -1, 1) * 0.6, t, 0.2);
      // 突風の予告：風のくる側から、中央へ寄りながら立ち上がる
      if (!silent && (m === 'play' || m === 'between') && g.warn > 0.05 && prevWarn <= 0.05) {
        const d = g.warnDir || 1, lead = g.dayCfg().warnLead || 1;
        puff({ type: 'bandpass', from: 380, to: 1200, q: 1.1, vol: 0.085, dur: lead + 0.3, attack: lead * 0.8, pan: -d * 0.8, pan2: -d * 0.15 });
      }
      prevWarn = g.warn; prevMode = m;
    } catch (err) { ok = false; }
  }

  return { unlock, event, update, get ready() { return !!ac && ok; } };
})();
