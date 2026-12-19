// verify のロジックを node でも回す（画面なし）。使い方: node verify-node.js
const fs = require('fs'), path = require('path');
const src = f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
const lines = [];
const el = () => ({ className: '', textContent: '', appendChild(c) { lines.push(c); }, insertBefore(c) { lines.unshift(c); }, get firstChild() { return null; } });
const out = el();
const document = { getElementById: () => out, createElement: () => el() };
const window = {};
const code = ['10-config.js', '20-logic.js', '30-bots.js', 'verify-tests.js'].map(src).join('\n');
new Function('document', 'window', code)(document, window);
for (const l of lines) console.log(l.textContent);
// 描画・UI・起動のソースも構文だけ確認する（実行はしない）
for (const f of ['40-render.js', '42-art.js', '44-scene.js', '60-ui.js', '90-boot.js']) {
  try { new Function(src('10-config.js') + '\n' + src('20-logic.js') + '\n' + src(f)); console.log('構文OK  ' + f); }
  catch (e) { console.log('構文NG  ' + f + ' : ' + e.message); window.__verifyFail = (window.__verifyFail || 0) + 1; }
}
process.exit(window.__verifyFail ? 1 : 0);
