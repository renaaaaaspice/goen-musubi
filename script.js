/* 結守のご縁むすび v2 — 動きの制御
   設定は config.js、占い結果は results.js にあります(このファイルは基本そのままでOK) */
(function (root) {
  'use strict';

  var STORAGE_KEY = 'goen_musubi_v2_last';

  /* 同じ色で、直前と同じ結果を除いてランダムに選ぶ(テストしやすい純粋関数) */
  function pickIndex(count, lastIndex, rand) {
    rand = rand || Math.random;
    var pool = [];
    for (var i = 0; i < count; i++) { if (i !== lastIndex || count < 2) pool.push(i); }
    return pool[Math.floor(rand() * pool.length)];
  }
  if (typeof module !== 'undefined' && module.exports) { module.exports = { pickIndex: pickIndex }; }
  if (typeof document === 'undefined') { return; }

  var CFG = root.GOEN_CONFIG.hero;
  var RES = root.GOEN_RESULTS;
  var W = CFG.width, H = CFG.height;

  /* 直前の結果の記憶(保存できない環境でも動く) */
  var last = {};
  try { last = JSON.parse(root.localStorage.getItem(STORAGE_KEY) || '{}') || {}; } catch (e) { last = {}; }
  function remember() { try { root.localStorage.setItem(STORAGE_KEY, JSON.stringify(last)); } catch (e) {} }

  var reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (id) { return document.getElementById(id); };
  var app = $('app'), stage = $('stage');
  var screenTop = $('screenTop'), screenResult = $('screenResult');
  var state = 'top', timers = [];
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function pct(v, total) { return (v / total * 100) + '%'; }

  /* ---------- 水引のタップ範囲を作る ---------- */
  function buildSlots() {
    CFG.slots.forEach(function (s) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'slot';
      b.setAttribute('data-color', s.key);
      b.setAttribute('aria-label', s.label + 'を選ぶ');
      b.style.left = pct(s.x, W); b.style.top = pct(s.y, H);
      b.style.width = pct(s.w, W); b.style.height = pct(s.h, H);

      var glow = document.createElement('span');
      glow.className = 'slot-glow';
      glow.style.setProperty('--gx', ((s.knot.x - s.x + s.w * 0.12) / (s.w * 1.24) * 100 + 0) + '%');
      glow.style.setProperty('--gy', ((s.knot.y - s.y + s.h * 0.04) / (s.h * 1.06) * 100 + 8) + '%');
      b.appendChild(glow);
      var dim = document.createElement('span');
      dim.className = 'slot-dim';
      b.appendChild(dim);

      var g = document.createElement('span');
      g.className = 'glint';
      g.style.left = ((s.knot.x - s.x) / s.w * 100) + '%';
      g.style.top = ((s.knot.y - s.y) / s.h * 100) + '%';
      b.appendChild(g);

      b.addEventListener('click', function () { choose(s, b); });
      stage.appendChild(b);
    });
  }

  /* ---------- 桜の花びら(控えめ) ---------- */
  function buildPetals() {
    if (reduce) return;
    var box = $('petals');
    for (var i = 0; i < 8; i++) {
      var p = document.createElement('span');
      p.className = 'petal';
      p.style.left = (Math.random() * 100) + '%';
      p.style.setProperty('--dx', ((Math.random() - 0.3) * 90) + 'px');
      p.style.animationDuration = p.style.webkitAnimationDuration = (14 + Math.random() * 12) + 's';
      p.style.animationDelay = p.style.webkitAnimationDelay = (-Math.random() * 20) + 's';
      box.appendChild(p);
    }
  }

  /* ---------- 水引をタップ ---------- */
  function choose(slot, btn) {
    if (state !== 'top') return;
    state = 'choosing';

    var set = RES[slot.key];
    var pool = set.items.filter(function (it) { return it.color === slot.key; });   // 他の色の結果は混ぜない
    var idx = pickIndex(pool.length, typeof last[slot.key] === 'number' ? last[slot.key] : -1);
    last[slot.key] = idx; remember();
    var item = pool[idx];
    [item.image, set.card.mid, set.card.bottom].forEach(function (u) { var p = new Image(); p.src = u; });   // 結果の画像を先に読み込んでおく

    app.classList.add('choosing');
    btn.classList.add('chosen');

    /* 0.7秒ほどの控えめな演出のあと、結果画面へ */
    later(function () { showResult(slot, item); }, 700);
  }

  /* 文の途中で変なところで折り返さないよう、言葉の切れ目に見えない区切りを入れる */
  var seg = (root.Intl && root.Intl.Segmenter) ? new root.Intl.Segmenter('ja', { granularity: 'word' }) : null;
  var NO_HEAD = '、。」』）！？…ー,.!?)';     // 行の頭に来てはいけない文字
  var NO_TAIL = '「『（(';                      // 行の終わりに来てはいけない文字
  function phrased(t) {
    t = String(t);
    if (!seg) { return t.replace(/([、。]」?)/g, '$1\u200b'); }
    var out = '', it = seg.segment(t)[Symbol.iterator](), r;
    while (!(r = it.next()).done) {
      var w = r.value.segment;
      if (out && NO_HEAD.indexOf(w.charAt(0)) < 0 && NO_TAIL.indexOf(out.charAt(out.length - 1)) < 0) { out += '\u200b'; }
      out += w;
    }
    return out;
  }

  /* ---------- 結果を出す ---------- */
  function showResult(slot, item) {
    var set = RES[slot.key];
    var card = $('card');
    card.setAttribute('data-color', slot.key);
    card.classList.toggle('has-seg', !!seg);
    card.style.setProperty('--mid', 'url("' + set.card.mid + '")');
    var top = $('cardTop');
    top.onerror = function () { top.style.visibility = 'hidden'; };
    top.style.visibility = '';
    top.src = item.image;
    top.alt = set.name + 'のご縁を伝える動物と水引';
    $('cardBottom').src = set.card.bottom;
    $('threadName').textContent = set.name;
    var t = $('resultTitle');
    t.firstChild.textContent = item.title;
    t.style.setProperty('--n', Math.max(4, item.title.length * 1.06));   // 長いタイトルは文字を少し小さくして1行に収める
    $('resultMessage').textContent = phrased(item.message);
    $('resultOracle').textContent = phrased(item.oracle);

    screenTop.hidden = true;
    screenResult.hidden = false;
    app.classList.add('show-result');
    state = 'result';
    root.scrollTo(0, 0);
    try { t.focus({ preventScroll: true }); } catch (e) {}
  }

  /* ---------- もう一度 ---------- */
  function reset() {
    timers.forEach(clearTimeout); timers = [];
    state = 'top';
    app.classList.remove('choosing', 'show-result');
    var chosen = stage.querySelector('.slot.chosen');
    if (chosen) chosen.classList.remove('chosen');
    screenResult.hidden = true;
    screenTop.hidden = false;
    root.scrollTo(0, 0);
  }
  $('againBtn').addEventListener('click', reset);

  buildSlots();
  buildPetals();
})(typeof window !== 'undefined' ? window : globalThis);
