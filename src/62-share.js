// ===== 日記の画像と、X への共有（画面側）=====
// 画像は、結果の日記をそのまま 1 枚の絵にしたもの（罫線の紙）。共有は、押された瞬間に同じ手の動きの中で呼ぶ必要があるので、
// 画像は結果が出たときに先に作っておく
const MINCHO = '"Yu Mincho","Hiragino Mincho ProN","Noto Serif JP","MS PMincho",serif';
let shareFile = null, shareBusy = false;

function diaryCanvas(result) {
  const d = Diary.make(result), c = document.createElement('canvas'), W0 = 1080, H0 = 1350;
  c.width = W0; c.height = H0;
  const g = c.getContext('2d');
  // 机
  g.fillStyle = '#aaa496'; g.fillRect(0, 0, W0, H0);
  // 紙（少し傾けて、影をつける）
  g.save(); g.translate(W0 / 2, H0 / 2); g.rotate(-0.012);
  g.shadowColor = 'rgba(40,30,20,0.35)'; g.shadowBlur = 40; g.shadowOffsetY = 12;
  g.fillStyle = '#f3ecd9'; g.fillRect(-440, -560, 880, 1120);
  g.shadowColor = 'transparent';
  // 罫線と余白の線
  const lh = 104, y0 = -560 + 210;
  g.strokeStyle = 'rgba(120,100,80,0.30)'; g.lineWidth = 2;
  for (let y = y0; y < 560 - 70; y += lh) { g.beginPath(); g.moveTo(-440, y); g.lineTo(440, y); g.stroke(); }
  g.strokeStyle = 'rgba(176,84,70,0.35)'; g.beginPath(); g.moveTo(-340, -560); g.lineTo(-340, 560); g.stroke();
  // 見出し（日付）
  g.fillStyle = '#4a4036'; g.textBaseline = 'alphabetic';
  g.font = 'bold 68px ' + MINCHO; g.fillText(d.head, -296, y0 - 28);
  // 本文
  g.font = '60px ' + MINCHO;
  const rows = Diary.wrap(d.lines, s => g.measureText(s).width, 700);
  rows.forEach((r, i) => g.fillText(r, -296, y0 + lh * (i + 1) - 28));
  // 紙の右下に、小さな葉と題
  g.save(); g.translate(310, 440); g.rotate(0.5); g.scale(1.5, 1.5);
  g.fillStyle = '#c5782f'; g.strokeStyle = '#7a4a22'; g.lineWidth = 1.4;
  g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(16, 8, 15, 28, 0, 44); g.bezierCurveTo(-15, 28, -16, 8, 0, 0); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(0, 2); g.lineTo(0, 40); g.stroke();
  g.restore();
  g.restore();
  g.fillStyle = 'rgba(60,50,40,0.75)'; g.font = '34px ' + MINCHO; g.textAlign = 'right';
  g.fillText('最後の一葉（仮）', W0 - 90, H0 - 60);
  return c;
}

// 結果が出たときに、共有する画像を先に作る
function prepareShare(result) {
  shareFile = null;
  try {
    diaryCanvas(result).toBlob(b => { if (b) { try { shareFile = new File([b], 'last-leaf-diary.png', { type: 'image/png' }); } catch (_) { shareFile = null; } } }, 'image/png');
  } catch (_) { shareFile = null; }
}

// スマホ：共有シート（画像つき）。使えなければ文面と URL。PC：X の投稿画面を開く
function shareDiary() {
  const res = Game.result;
  if (!res || shareBusy) return;
  const p = Diary.sharePayload(res);
  const coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  const openX = () => { window.open(Diary.intentUrl(res), '_blank', 'noopener'); };
  if (coarse && navigator.share) {
    shareBusy = true;
    let job;
    try {
      if (shareFile && navigator.canShare && navigator.canShare({ files: [shareFile] })) job = navigator.share({ text: p.text + '\n' + p.url, files: [shareFile] });
      else job = navigator.share({ text: p.text, url: p.url });
    } catch (_) { job = Promise.reject(new Error('share')); }
    job.then(() => { shareBusy = false; }, e => { shareBusy = false; if (!e || e.name !== 'AbortError') openX(); });
    return;
  }
  openX();
}
