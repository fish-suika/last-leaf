
// テストプレイ用：URL の ?day=5 で 5 日目から始める（画面には出さない）
(function () {
  const m = /[?&]day=(\d+)/.exec(location.search);
  Game.reset(Math.floor(Math.random() * 1e9), m ? parseInt(m[1], 10) - 1 : 0);
})();
resize();
bindUI();
requestAnimationFrame(frame);
