/* ==========================================================================
   wheel.js — 转盘
   ========================================================================== */
(function () {
  'use strict';

  const $ = sel => document.querySelector(sel);
  const esc = s => window.App.esc(s);

  const INKS = [
    { bg: '#DE3A2B', fg: '#FFF6F0' },
    { bg: '#2B3A8C', fg: '#F4F5FF' },
    { bg: '#E4AC3C', fg: '#211C10' },
    { bg: '#2E6F5B', fg: '#F1FBF6' },
    { bg: '#7A4E86', fg: '#FBF3FD' },
    { bg: '#2C7C8C', fg: '#F1FBFD' },
    { bg: '#B8502F', fg: '#FFF4EE' },
    { bg: '#4C5B3A', fg: '#F6F9EF' }
  ];

  const DEFAULTS = ['爬山', '看展', '在家躺着', '逛市集', '骑车', '睡到自然醒'];
  const MAX = 12;

  let canvas = null;
  let ctx = null;
  let rot = 0;
  let spinning = false;
  let size = 420;
  let raf = 0;

  function options() {
    const list = window.App.LS.get('wheelOpts', null);
    if (!Array.isArray(list) || !list.length) return DEFAULTS.slice();
    return list;
  }

  function saveOptions(list) {
    window.App.LS.set('wheelOpts', list);
  }

  /* ── 绘制 ───────────────────────────────────────────────────────── */
  function draw() {
    if (!ctx) return;
    const list = options();
    const n = list.length;
    const slice = (Math.PI * 2) / n;
    const cx = size / 2;
    const cy = size / 2;
    const R = size / 2 - 20;

    ctx.clearRect(0, 0, size, size);

    // 外圈纸白轮缘
    ctx.beginPath();
    ctx.arc(cx, cy, R + 11, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(253,252,248,.94)';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(21,23,27,.14)';
    ctx.stroke();

    // 轮缘刻度
    ctx.save();
    ctx.translate(cx, cy);
    for (let d = 0; d < 72; d++) {
      const a = (d / 72) * Math.PI * 2;
      const long = d % 6 === 0;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (R + 5.5), Math.sin(a) * (R + 5.5));
      ctx.lineTo(Math.cos(a) * (R + (long ? 10 : 8)), Math.sin(a) * (R + (long ? 10 : 8)));
      ctx.strokeStyle = long ? 'rgba(21,23,27,.38)' : 'rgba(21,23,27,.16)';
      ctx.lineWidth = long ? 1.2 : 1;
      ctx.stroke();
    }
    ctx.restore();

    // 扇区
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    for (let i = 0; i < n; i++) {
      const a0 = -Math.PI / 2 + i * slice;
      const a1 = a0 + slice;
      const ink = INKS[i % INKS.length];

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, R, a0, a1);
      ctx.closePath();
      ctx.fillStyle = ink.bg;
      ctx.fill();

      // 扇区间留纸缝
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a0) * R, Math.sin(a0) * R);
      ctx.strokeStyle = 'rgba(253,252,248,.72)';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // 文字
      const label = list[i] || '';
      const mid = a0 + slice / 2;
      const norm = ((mid % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const flipped = norm > Math.PI / 2 && norm < Math.PI * 1.5;
      ctx.save();
      ctx.rotate(mid);
      if (flipped) ctx.rotate(Math.PI);
      let fs = n <= 6 ? 16 : n <= 9 ? 14 : 12.5;
      fs = Math.max(10.5, Math.min(fs, (R * 0.42) / Math.max(1, label.length) * 1.5));
      ctx.font = '600 ' + fs + 'px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.textAlign = flipped ? 'left' : 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = ink.fg;
      let text = label;
      const maxW = R * 0.62;
      if (ctx.measureText(text).width > maxW) {
        while (text.length > 1 && ctx.measureText(text + '…').width > maxW) {
          text = text.slice(0, -1);
        }
        text += '…';
      }
      ctx.fillText(text, flipped ? -(R - 16) : R - 16, 0);
      ctx.restore();
    }
    ctx.restore();

    // 边缘内阴影，给一点实体厚度
    const shade = ctx.createRadialGradient(cx, cy, R * 0.55, cx, cy, R);
    shade.addColorStop(0, 'rgba(0,0,0,0)');
    shade.addColorStop(1, 'rgba(21,23,27,.13)');
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fillStyle = shade;
    ctx.fill();

    // 中心轴
    ctx.beginPath();
    ctx.arc(cx, cy, 19, 0, Math.PI * 2);
    ctx.fillStyle = '#FBFAF5';
    ctx.fill();
    ctx.strokeStyle = 'rgba(21,23,27,.16)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#DE3A2B';
    ctx.fill();
  }

  function resize() {
    if (!canvas) return;
    const wrap = canvas.parentElement;
    const wrapW = wrap ? wrap.clientWidth : 420;
    if (!wrapW) return; // 面板隐藏时不测量，避免缩到最小
    const avail = Math.max(240, Math.min(470, wrapW - 4));
    size = avail;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.style.width = size + 'px';
    canvas.style.height = size + 'px';
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  /* ── 结果索引 ───────────────────────────────────────────────────── */
  function resultIndex() {
    const n = options().length;
    const slice = (Math.PI * 2) / n;
    let a = ((-rot) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    let i = Math.ceil(a / slice - 1e-9) - 1;
    if (i < 0) i += n;
    return i % n;
  }

  /* ── 旋转 ───────────────────────────────────────────────────────── */
  function spin() {
    if (spinning) return;
    const list = options();
    const n = list.length;

    if (n < 2) {
      window.App.toast('至少要有两个选项才转得起来');
      return;
    }

    spinning = true;
    const wrap = $('#wheelCanvas').parentElement;
    if (wrap) wrap.classList.add('is-spinning');
    const btn = $('#btnSpin');
    if (btn) btn.disabled = true;
    if (window.App.Sfx) window.App.Sfx.click();

    const slice = (Math.PI * 2) / n;
    const idx = Math.floor(Math.random() * n);
    const jitter = (Math.random() - 0.5) * slice * 0.6;
    const base = -(idx * slice + slice / 2) + jitter;
    const reduce = window.App.reduceMotion;
    const turns = reduce ? 1.2 : 5 + Math.random() * 3;
    const delta = ((base - rot) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    const target = rot + turns * Math.PI * 2 + delta;

    const start = rot;
    const t0 = performance.now();
    const dur = reduce ? 900 : 4400 + Math.random() * 700;
    let lastIdx = resultIndex();
    let lastTick = 0;

    function frame(now) {
      const t = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - t, 5);
      rot = start + (target - start) * eased;
      draw();

      const cur = resultIndex();
      if (cur !== lastIdx) {
        lastIdx = cur;
        if (now - lastTick > 46) {
          lastTick = now;
          if (window.App.Sfx) window.App.Sfx.tick();
        }
      }

      if (t < 1) {
        raf = requestAnimationFrame(frame);
      } else {
        finish();
      }
    }

    function finish() {
      spinning = false;
      rot = ((rot % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      if (wrap) wrap.classList.remove('is-spinning');
      if (btn) btn.disabled = false;

      const picked = list[resultIndex()];
      const stats = window.App.LS.get('wheelStats', {});
      stats[picked] = (stats[picked] || 0) + 1;
      window.App.LS.set('wheelStats', stats);
      renderStats();

      if (window.App.Sfx) window.App.Sfx.win();
      window.App.stamp({
        value: picked,
        meta: '从 ' + n + ' 个选项里转出来',
        tool: 'wheel'
      });
    }

    raf = requestAnimationFrame(frame);
  }

  /* ── 选项编辑 ───────────────────────────────────────────────────── */
  function commit(list) {
    saveOptions(list);
    renderOpts();
    resize();
    window.App.setMeta(list.length + ' 个选项', 'wheel');
  }

  function renderOpts() {
    const list = options();
    const ul = $('#optList');
    if (!ul) return;
    ul.innerHTML = list.map((name, i) => (
      '<li class="opt" data-i="' + i + '">' +
        '<span class="opt-swatch" style="background:' + INKS[i % INKS.length].bg + '" aria-hidden="true"></span>' +
        '<input class="input opt-input" maxlength="14" value="' + esc(name) + '" aria-label="选项 ' + (i + 1) + '">' +
        '<button type="button" class="opt-del" aria-label="删除 ' + esc(name) + '" title="删除">×</button>' +
      '</li>'
    )).join('');
    const count = $('#optCount');
    if (count) count.textContent = list.length;
    window.App.setMeta(list.length + ' 个选项', 'wheel');
  }

  function addOption() {
    const input = $('#optNew');
    if (!input) return;
    const val = input.value.trim();
    if (!val) { input.focus(); return; }
    const list = options();
    if (list.length >= MAX) { window.App.toast('最多 ' + MAX + ' 个选项'); return; }
    if (list.includes(val)) { window.App.toast('这个选项已经在里面了'); return; }
    list.push(val);
    input.value = '';
    commit(list);
    window.App.Sfx.click();
    input.focus();
  }

  function removeOption(i) {
    const list = options();
    if (list.length <= 2) { window.App.toast('至少留两个选项'); return; }
    list.splice(i, 1);
    commit(list);
  }

  function shuffle() {
    if (spinning) return;
    const list = options();
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    commit(list);
    window.App.Sfx.click();
    window.App.toast('顺序打乱了');
  }

  /* ── 统计 ───────────────────────────────────────────────────────── */
  function renderStats() {
    const box = $('#wheelStats');
    if (!box) return;
    const list = options();
    const stats = window.App.LS.get('wheelStats', {});
    const rows = list.map((name, i) => ({ name, n: stats[name] || 0, color: INKS[i % INKS.length].bg }))
      .sort((a, b) => b.n - a.n);
    const max = Math.max(1, ...rows.map(r => r.n));

    box.innerHTML = rows.map(r => (
      '<div class="stat">' +
        '<span class="stat-name" title="' + esc(r.name) + '">' + esc(r.name) + '</span>' +
        '<span class="stat-bar"><i style="width:' + Math.round((r.n / max) * 100) + '%;background:' + r.color + '"></i></span>' +
        '<span class="stat-n">' + r.n + '</span>' +
      '</div>'
    )).join('');
  }

  /* ── 初始化 ─────────────────────────────────────────────────────── */
  function init() {
    canvas = $('#wheelCanvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');

    renderOpts();
    resize();
    renderStats();

    const btn = $('#btnSpin');
    if (btn) btn.addEventListener('click', spin);

    const shuffleBtn = $('#btnShuffle');
    if (shuffleBtn) shuffleBtn.addEventListener('click', shuffle);

    const addBtn = $('#optAdd');
    if (addBtn) addBtn.addEventListener('click', addOption);

    const newInput = $('#optNew');
    if (newInput) {
      newInput.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); addOption(); }
      });
    }

    const list = $('#optList');
    if (list) {
      list.addEventListener('input', e => {
        const input = e.target.closest('.opt-input');
        if (!input) return;
        const i = Number(input.closest('.opt').dataset.i);
        const arr = options();
        if (!arr[i] && arr[i] !== '') return;
        arr[i] = input.value.slice(0, 14);
        saveOptions(arr);
        draw();
        renderStats();
        const count = $('#optCount');
        if (count) count.textContent = arr.length;
      });
      list.addEventListener('change', e => {
        const input = e.target.closest('.opt-input');
        if (!input) return;
        const i = Number(input.closest('.opt').dataset.i);
        const arr = options();
        if (!arr[i] && arr[i] !== '') return;
        arr[i] = input.value.trim() || ('选项 ' + (i + 1));
        input.value = arr[i];
        saveOptions(arr);
        draw();
        renderStats();
      });
      list.addEventListener('click', e => {
        const del = e.target.closest('.opt-del');
        if (!del) return;
        removeOption(Number(del.closest('.opt').dataset.i));
      });
    }

    const clearStats = $('#statClear');
    if (clearStats) {
      clearStats.addEventListener('click', () => {
        window.App.LS.set('wheelStats', {});
        renderStats();
        window.App.toast('统计已清零');
      });
    }

    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(() => {
        if (canvas.parentElement) resize();
      });
      ro.observe(canvas.parentElement);
    } else {
      window.addEventListener('resize', resize);
    }
  }

  window.App.onTool(name => {
    if (name !== 'wheel' || !canvas) return;
    resize();
    renderStats();
    window.App.setMeta(options().length + ' 个选项', 'wheel');
  });

  document.addEventListener('DOMContentLoaded', init);
})();
