/* ==========================================================================
   coin.js — 抛硬币
   ========================================================================== */
(function () {
  'use strict';

  const $ = sel => document.querySelector(sel);
  const LS = () => window.App.LS;

  let coin = null;
  let scene = null;
  let angle = 0;
  let busy = false;
  let tally = { a: 0, b: 0 };

  function labels() {
    const a = (LS().get('coinA', '去') || '去').slice(0, 8);
    const b = (LS().get('coinB', '不去') || '不去').slice(0, 8);
    return { a, b };
  }

  function loadTally() {
    const t = LS().get('coinTally', { a: 0, b: 0 });
    tally = {
      a: Number.isFinite(t.a) ? t.a : 0,
      b: Number.isFinite(t.b) ? t.b : 0
    };
  }

  function renderTally() {
    const tA = $('#tallyA');
    const tB = $('#tallyB');
    if (tA) tA.textContent = tally.a;
    if (tB) tB.textContent = tally.b;

    const total = tally.a + tally.b;
    const pa = total ? Math.round((tally.a / total) * 100) : 50;
    const pb = 100 - pa;
    const barA = $('#splitA');
    const barB = $('#splitB');
    if (barA) barA.style.width = pa + '%';
    if (barB) barB.style.width = pb + '%';

    const note = $('#coinNote');
    if (note) {
      note.textContent = total
        ? '共 ' + total + ' 次，正面 ' + pa + '%，反面 ' + pb + '%。'
        : '还没有数据。';
    }

    window.App.setMeta('正 ' + tally.a + ' / 反 ' + tally.b, 'coin');
    return total;
  }

  /* ── 动画 ───────────────────────────────────────────────────────── */
  function setFace(face, quick) {
    return new Promise(resolve => {
      const mod = ((angle % 360) + 360) % 360;
      const want = face === 'back' ? 180 : 0;
      const diff = ((want - mod) % 360 + 360) % 360;
      const turns = 4 + Math.floor(Math.random() * 3);
      angle += turns * 360 + diff;

      coin.classList.toggle('is-quick', !!quick);
      coin.style.transform = 'rotateX(-11deg) rotateY(' + angle + 'deg)';
      if (scene) scene.classList.add('is-air');
      window.App.Sfx.flip();

      const wait = window.App.reduceMotion ? 60 : (quick ? 470 : 1460);
      setTimeout(() => {
        if (scene) scene.classList.remove('is-air');
        window.App.Sfx.land();
        resolve();
      }, wait);
    });
  }

  function pickFace() {
    return Math.random() < 0.5 ? 'front' : 'back';
  }

  function applyCount(face) {
    if (face === 'front') tally.a += 1;
    else tally.b += 1;
  }

  async function flipOnce() {
    if (busy) return;
    busy = true;
    const btn = $('#btnFlip');
    const btn5 = $('#btnFlip5');
    if (btn) btn.disabled = true;
    if (btn5) btn5.disabled = true;

    const face = pickFace();
    await setFace(face, false);
    applyCount(face);
    LS().set('coinTally', tally);
    renderTally();

    const L = labels();
    const isFront = face === 'front';
    window.App.stamp({
      value: (isFront ? L.a : L.b),
      meta: (isFront ? '正面' : '反面') + ' · 累计正 ' + tally.a + ' 反 ' + tally.b,
      tool: 'coin'
    });

    busy = false;
    if (btn) btn.disabled = false;
    if (btn5) btn5.disabled = false;
  }

  async function flipFive() {
    if (busy) return;
    busy = true;
    const btn = $('#btnFlip');
    const btn5 = $('#btnFlip5');
    if (btn) btn.disabled = true;
    if (btn5) btn5.disabled = true;

    let a = 0;
    let b = 0;
    const btn5label = btn5 ? btn5.textContent : '';
    for (let i = 0; i < 5; i++) {
      if (btn5) btn5.textContent = '第 ' + (i + 1) + ' / 5 次';
      const face = pickFace();
      await setFace(face, true);
      if (face === 'front') { a += 1; tally.a += 1; } else { b += 1; tally.b += 1; }
      renderTally();
    }
    if (btn5) btn5.textContent = btn5label;
    LS().set('coinTally', tally);
    renderTally();

    const L = labels();
    const value = a > b ? L.a : b > a ? L.b : '平手';
    window.App.stamp({
      value: value,
      meta: '连抛五次 · 正 ' + a + ' : ' + b + ' 反',
      tool: 'coin'
    });
    if (a !== b) window.App.Sfx.win();

    busy = false;
    if (btn) btn.disabled = false;
    if (btn5) btn5.disabled = false;
  }

  /* ── 初始化 ─────────────────────────────────────────────────────── */
  function init() {
    coin = $('#coin');
    scene = document.querySelector('.coin-scene');
    if (!coin) return;

    loadTally();
    renderTally();

    const L = labels();
    const inputA = $('#coinA');
    const inputB = $('#coinB');
    if (inputA) inputA.value = L.a;
    if (inputB) inputB.value = L.b;

    function syncLabels() {
      const a = inputA ? (inputA.value.trim() || '去').slice(0, 8) : '去';
      const b = inputB ? (inputB.value.trim() || '不去').slice(0, 8) : '不去';
      LS().set('coinA', a);
      LS().set('coinB', b);
    }
    if (inputA) inputA.addEventListener('input', syncLabels);
    if (inputB) inputB.addEventListener('input', syncLabels);

    const btn = $('#btnFlip');
    if (btn) btn.addEventListener('click', flipOnce);
    const btn5 = $('#btnFlip5');
    if (btn5) btn5.addEventListener('click', flipFive);

    const clear = $('#coinClear');
    if (clear) {
      clear.addEventListener('click', () => {
        if (busy) return;
        tally = { a: 0, b: 0 };
        LS().set('coinTally', tally);
        renderTally();
        window.App.toast('累计已清零');
      });
    }

    // 入场：让硬币轻轻落定
    requestAnimationFrame(() => {
      coin.style.transform = 'rotateX(-11deg) rotateY(0deg)';
    });
  }

  window.App.onTool(name => {
    if (name !== 'coin') return;
    loadTally();
    renderTally();
    if (!coin) return;
    const L = labels();
    const inputA = $('#coinA');
    const inputB = $('#coinB');
    if (document.activeElement !== inputA && inputA) inputA.value = L.a;
    if (document.activeElement !== inputB && inputB) inputB.value = L.b;
  });

  document.addEventListener('DOMContentLoaded', init);
})();
