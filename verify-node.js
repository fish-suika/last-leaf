// verify のロジックを node でも回す（画面なし）。使い方: node verify-node.js
const fs = require('fs'), path = require('path');
const src = f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
const lines = [];
const el = () => ({ className: '', textContent: '', appendChild(c) { lines.push(c); }, insertBefore(c) { lines.unshift(c); }, get firstChild() { return null; } });
const out = el();
const document = { getElementById: () => out, createElement: () => el() };
const window = {};
const code = ['10-config.js', '20-logic.js', '22-diary.js', '30-bots.js', 'verify-tests.js'].map(src).join('\n');
new Function('document', 'window', code)(document, window);
for (const l of lines) console.log(l.textContent);
// 描画・UI・起動のソースも構文だけ確認する（実行はしない）
for (const f of ['40-render.js', '42-art.js', '44-scene.js', '50-audio.js', '60-ui.js', '62-share.js', '90-boot.js']) {
  try { new Function(src('10-config.js') + '\n' + src('20-logic.js') + '\n' + src('22-diary.js') + '\n' + src(f)); console.log('構文OK  ' + f); }
  catch (e) { console.log('構文NG  ' + f + ' : ' + e.message); window.__verifyFail = (window.__verifyFail || 0) + 1; }
}
// 音：WebAudio の代わりに「何でも受ける偽物」を渡して、呼び出しの流れ（最初のタップ → 風 → 予告 → 握る・離す → 日替わり → 失敗 / 退院）が例外なく通ることを確認する
{
  const calls = { nodes: 0, starts: 0, warn: 0 };
  const mk = () => {
    const store = {};
    const p = new Proxy(function () {}, {
      get(t, k) {
        if (k in store) return store[k];
        if (k === 'getChannelData') return n => new Float32Array(1);
        if (k === 'sampleRate') return 8000;
        if (k === 'currentTime') return 0;
        if (k === 'state') return 'running';
        if (k === 'start') return () => { calls.starts++; };
        if (typeof k === 'symbol') return undefined;
        return mk();
      },
      set(t, k, v) { store[k] = v; return true; },
      apply() { return mk(); },
    });
    return p;
  };
  const fakeBuf = () => ({ getChannelData: () => new Float32Array(16000) });
  class FakeAC {
    constructor() { this.sampleRate = 8000; this.currentTime = 0; this.state = 'running'; this.destination = mk(); }
    createBuffer() { return fakeBuf(); }
    createGain() { calls.nodes++; return mk(); } createBiquadFilter() { calls.nodes++; return mk(); }
    createBufferSource() { calls.nodes++; return mk(); } createOscillator() { calls.nodes++; return mk(); }
    createStereoPanner() { calls.nodes++; return mk(); }
    resume() {} suspend() {}
  }
  const win = { AudioContext: FakeAC };
  const body = [src('10-config.js'), src('20-logic.js'), src('30-bots.js'), src('50-audio.js'), `
    const log = [];
    // 最初のタップより前は、何を呼んでも何も起きない
    Snd.event({ type: 'press', ok: true }); Snd.update(0.016, 0.3, 0);
    const before = Snd.ready;
    Snd.unlock();
    const after = Snd.ready;
    // 失敗まで：押しっぱなし
    Game.reset(5, 0); Game.onDown();
    let steps = 0, evs = 0, lose = false;
    while (Game.mode !== 'lose' && steps++ < 120 * 100) {
      Game.step(CFG.h);
      if (steps % 2 === 0) { for (const e of Game.events) { Snd.event(e); evs++; if (e.type === 'lose') lose = true; } Game.events.length = 0; Snd.update(1 / 60, Game.wind, Game.windDir * Game.wind); }
    }
    // 退院まで：本人式ボット
    let sd = 100; while (runBot((g, q) => Bots.player(g, q, 0.4), sd, 0).kind !== 'win') sd++;
    Game.reset(sd, 0); const st = {}; steps = 0; let win = false, days = 0;
    while (Game.mode !== 'win' && Game.mode !== 'lose' && steps++ < 120 * 200) {
      Bots.player(Game, st, 0.4); Game.step(CFG.h);
      for (const e of Game.events) { Snd.event(e); if (e.type === 'win') win = true; if (e.type === 'day') days++; } Game.events.length = 0;
      if (steps % 2 === 0) Snd.update(1 / 60, Game.wind, Game.windDir * Game.wind);
    }
    // 失敗のあとの再開（intro で音が戻る）
    Snd.event({ type: 'intro' }); Snd.event({ type: 'press', ok: true });
    return { before, after, lose, win, days, evs };
  `].join('\n');
  let r = null, err = null;
  try { r = new Function('window', body)(win); } catch (e) { err = e; }
  const ok = r && r.before === false && r.after === true && r.lose && r.win && r.days === 6 && calls.starts > 0 && calls.nodes > 20;
  console.log((ok ? 'OK  ' : 'NG  ') + '音：偽の WebAudio で、最初のタップ前は無音・タップで開始・失敗と退院までの呼び出しが例外なく通る  [' + (err ? err.message : JSON.stringify(r) + ' nodes=' + calls.nodes) + ']');
  if (!ok) window.__verifyFail = (window.__verifyFail || 0) + 1;
}
process.exit(window.__verifyFail ? 1 : 0);
