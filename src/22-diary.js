// ===== 結果の文章（患者の日記の 1 ページ）と共有の文面 =====
// 画面を使わない部分。verify でも回す。1 行は「言葉のまとまり」の配列（まとまりの途中では改行しない）
const Diary = {
  URL: 'https://fish-suika.github.io/last-leaf/',
  TAG: '#窓の外の一葉',
  // 日記の日付の見出しに使う、その日の呼び名（0 始まりの日の番号で引く）
  dayNames: ['そよ風の日', '雨の日', '強風の日', '冷え込む日', '嵐の夜', '木枯らしの日', '初雪の朝'],
  // 飛ばされた日の、2 つめの文（その日の天気に合わせる）
  loseNote: [
    ['やさしい風', 'だったのに。'],
    ['雨の音だけが、', 'ずっと続いている。'],
    ['風の音で、', '目が覚めた。'],
    ['毛布を、', 'かけ直した。'],
    ['嵐のあいだ、', 'ずっと見ていた。'],
    ['木枯らしが、', '窓をたたいている。'],
    ['雪の白に、', 'あの色はもうない。'],
  ],

  // result は Game.result（{kind:'lose'|'win', day, ...}）。戻り値：
  //   head … 日記の見出し（日付）／ lines … 本文（各行は言葉のまとまりの配列）／ plain … 続けて読む 1 本の文
  make(result) {
    const C = CFG, r = result || { kind: 'lose', day: 0 };
    const head = [];
    const lines = [];
    if (r.kind === 'win') {
      const n = C.dayCount;
      head.push('退院の日');
      lines.push([n + '日間、', '窓の外の葉を', '見ていた。']);
      const w = [];
      C.days.forEach((d, i) => w.push(d.name + (i < C.days.length - 1 ? '・' : '')));
      w.push('を、'); w.push('しのいだ。');
      lines.push(['あの葉は、'].concat(w));
      lines.push(['窓から、', '手を振った。', '葉はまだ、', '枝にいた。']);
    } else {
      const i = clamp(r.day | 0, 0, C.dayCount - 1);
      head.push((i + 1) + '日目', this.dayNames[i]);
      lines.push(['窓の外の葉が', '見えなくなった。']);
      lines.push(this.loseNote[i].slice());
      if (i >= 1) lines.push(['葉は、', i + '日のあいだ', '枝にいた。']);
    }
    const headText = r.kind === 'win' ? head[0] : head[0] + ' ' + head[1];
    const body = lines.map(l => l.join('')).join('');
    return { kind: r.kind === 'win' ? 'win' : 'lose', head: headText, lines, plain: headText + '。' + body };
  },

  // 共有の文面（URL は含めない）。日記に合わせた短い 1 文＋タグ
  shareText(result) {
    const r = result || { kind: 'lose', day: 0 };
    if (r.kind === 'win') return '退院の日。' + CFG.dayCount + '日間、窓の外の葉は枝にいた。 ' + this.TAG;
    const i = clamp(r.day | 0, 0, CFG.dayCount - 1);
    return (i + 1) + '日目 ' + this.dayNames[i] + '。窓の外の葉が見えなくなった。 ' + this.TAG;
  },
  // Web Share に渡すもの（画像は画面側で足す）
  sharePayload(result) { return { text: this.shareText(result), url: this.URL }; },
  // X の投稿画面（PC など、共有が使えないとき）
  intentUrl(result) {
    const p = this.sharePayload(result);
    return 'https://x.com/intent/post?text=' + encodeURIComponent(p.text) + '&url=' + encodeURIComponent(p.url);
  },

  // 言葉のまとまりを折り返さずに、幅 maxW に収まる行へ詰める（画像用）。measure(文字列) = 幅
  wrap(lines, measure, maxW) {
    const rows = [];
    for (const line of lines) {
      let cur = '';
      for (const ph of line) {
        if (cur && measure(cur + ph) > maxW) { rows.push(cur); cur = ph; } else cur += ph;
      }
      if (cur) rows.push(cur);
    }
    return rows;
  },
};
