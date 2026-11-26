/* ==========================================================================
   matrix.js — 决策矩阵
   ========================================================================== */
(function () {
  'use strict';

  const $ = sel => document.querySelector(sel);
  const esc = s => window.App.esc(s);
  const LS = () => window.App.LS;

  function uid(prefix) {
    return prefix + '_' + Math.random().toString(36).slice(2, 8);
  }

  /* ── 范本 ─────────────────────────────────────────────────────────
     每份：id / 标签 / c: [标准名, 权重] / o: [方案名, 各标准得分]
     权重合到 100，得分 1–5。分数只是「照着大多数人的直觉填的初稿」，
     用户可以照着改，所以每个数字都要讲得通，不能乱填。
     ───────────────────────────────────────────────────────────────── */
  const PRESETS = [
    {
      id: 'job', name: '换工作', g: 'life',
      c: [['收入', 30], ['成长', 30], ['稳定', 20], ['生活质量', 20]],
      o: [
        ['留在大厂', [4, 3, 5, 3]],
        ['去创业公司', [3, 5, 2, 3]],
        ['自由职业', [2, 4, 2, 5]]
      ]
    },
    {
      id: 'rent', name: '租房', g: 'life',
      c: [['通勤方便', 30], ['租金划算', 25], ['采光', 20], ['周边配套', 25]],
      o: [
        ['老破小近地铁', [5, 2, 2, 4]],
        ['远郊新小区', [2, 5, 5, 3]],
        ['和朋友合租', [4, 4, 3, 3]]
      ]
    },
    {
      id: 'laptop', name: '买电脑', g: 'life',
      c: [['性能', 30], ['便携', 30], ['屏幕', 20], ['价格友好', 20]],
      o: [
        ['轻薄本', [3, 5, 4, 4]],
        ['游戏本', [5, 2, 4, 3]],
        ['台式机', [5, 1, 5, 5]]
      ]
    },
    {
      id: 'trip', name: '去哪儿玩', g: 'life',
      c: [['花费少', 30], ['好吃', 30], ['出片', 20], ['省事', 20]],
      o: [
        ['大理', [4, 3, 5, 2]],
        ['泉州', [5, 5, 3, 4]],
        ['北海道', [2, 5, 5, 2]],
        ['家里蹲', [5, 2, 1, 5]]
      ]
    },
    {
      id: 'car', name: '买不买车', g: 'life',
      c: [['价格友好', 30], ['用车省钱', 25], ['空间', 25], ['保值', 20]],
      o: [
        ['油车', [3, 3, 4, 4]],
        ['混动', [3, 4, 4, 3]],
        ['纯电', [4, 5, 3, 2]],
        ['继续打车', [5, 5, 1, 5]]
      ]
    },

    /* 学业：大学生真正会卡住的那几个岔路口 */
    {
      id: 'class', name: '报哪个班', g: 'study',
      c: [['价格友好', 30], ['时间灵活', 25], ['口碑', 25], ['通勤方便', 20]],
      o: [
        ['线上大班', [5, 5, 3, 5]],
        ['线下一对一', [2, 2, 5, 3]],
        ['自己啃书', [5, 3, 2, 5]]
      ]
    },
    {
      id: 'grad', name: '毕业去向', g: 'study',
      c: [['上岸概率', 30], ['收入前景', 25], ['稳定程度', 20], ['上升空间', 25]],
      o: [
        ['保研', [4, 4, 4, 3]],
        ['考研', [2, 4, 3, 4]],
        ['考公', [2, 3, 5, 2]],
        ['选调', [3, 3, 5, 5]],
        ['校招就业', [3, 4, 2, 4]]
      ]
    },
    {
      id: 'school', name: '考研择校', g: 'study',
      c: [['上岸概率', 35], ['平台提升', 30], ['导师资源', 20], ['备考把握', 15]],
      o: [
        ['本校', [5, 2, 4, 5]],
        ['冲刺名校', [2, 5, 5, 2]],
        ['求稳外校', [4, 3, 4, 4]],
        ['跨专业', [2, 4, 2, 2]]
      ]
    },
    {
      id: 'civil', name: '考公选岗', g: 'study',
      c: [['上岸概率', 30], ['城市', 25], ['待遇', 25], ['离家近', 20]],
      o: [
        ['省直', [2, 5, 5, 2]],
        ['市直', [3, 4, 5, 3]],
        ['区县', [5, 3, 3, 4]],
        ['乡镇', [5, 2, 2, 5]]
      ]
    },
    {
      id: 'recommend', name: '保内保外', g: 'study',
      c: [['稳妥程度', 30], ['平台提升', 30], ['导师资源', 20], ['学费划算', 20]],
      o: [
        ['保本校', [5, 2, 4, 5]],
        ['冲外校', [3, 5, 5, 3]],
        ['放弃保研', [2, 3, 2, 2]]
      ]
    },
    {
      id: 'contest', name: '要不要参赛', g: 'study',
      c: [['保研加分', 30], ['简历价值', 25], ['时间宽裕', 25], ['稳妥程度', 20]],
      o: [
        ['冲国赛', [5, 5, 2, 3]],
        ['跟队打打', [3, 3, 4, 4]],
        ['去实习', [2, 4, 3, 4]],
        ['刷绩点', [4, 2, 4, 5]]
      ]
    },

    {
      id: 'blank', name: '从零开始', g: 'none',
      c: [['标准一', 34], ['标准二', 33], ['标准三', 33]],
      o: [
        ['方案 A', [3, 3, 3]],
        ['方案 B', [3, 3, 3]]
      ]
    }
  ];

  function build(p) {
    const criteria = p.c.map((row, i) => ({ id: 'c' + (i + 1), name: row[0], w: row[1] }));
    const options = p.o.map((row, i) => {
      const s = {};
      criteria.forEach((c, j) => { s[c.id] = clampScore(row[1][j]); });
      return { id: 'o' + (i + 1), name: row[0], s: s };
    });
    return { criteria: criteria, options: options };
  }

  /* 首次打开的那张表：这台机器的受众是学生，先给「毕业去向」——
     保研 / 考研 / 考公 / 选调 / 校招，一眼就知道这工具是给自己用的。
     老用户存过表就照旧用存的那张，不会被换掉。 */
  const DEFAULT_PID = 'grad';

  function sample() {
    return build(PRESETS.find(p => p.id === DEFAULT_PID) || PRESETS[0]);
  }

  /* 一份表指纹：只比内容，不比 id，这样旧存档也能认出属于哪个范本 */
  function sigOf(st) {
    const c = st.criteria.map(x => [x.name, Number(x.w) || 0]);
    const o = st.options.map(x => [x.name, st.criteria.map(k => clampScore(x.s[k.id]))]);
    return JSON.stringify([c, o]);
  }

  const presetSigs = {};
  function sigOfPreset(p) {
    if (!presetSigs[p.id]) presetSigs[p.id] = sigOf(build(p));
    return presetSigs[p.id];
  }

  let state = null;
  let table, head, body, tabsEl;

  function load() {
    const saved = LS().get('matrix', null);
    const usable = saved && Array.isArray(saved.criteria) && Array.isArray(saved.options) &&
      saved.criteria.length && saved.options.length >= 1 &&
      saved.options.every(o => o && typeof o === 'object' && o.s && typeof o.s === 'object');
    state = usable ? saved : sample();
  }

  function save() {
    LS().set('matrix', state);
    syncTabs();
  }

  /* ── 计算 ───────────────────────────────────────────────────────── */
  function sumW() {
    return state.criteria.reduce((acc, c) => acc + (Number(c.w) || 0), 0);
  }

  function scoreOf(opt) {
    const sw = sumW();
    if (!sw) return 0;
    let s = 0;
    state.criteria.forEach(c => {
      const v = Number(opt.s[c.id]);
      s += (Number(c.w) || 0) * ((Number.isFinite(v) ? v : 3) / 5);
    });
    return (s / sw) * 100;
  }

  function ranked() {
    return state.options
      .map(o => ({ o, v: scoreOf(o) }))
      .sort((a, b) => b.v - a.v);
  }

  /* ── 渲染 ───────────────────────────────────────────────────────── */
  function render() {
    if (!table) return;
    head.innerHTML = '<tr>' +
      '<th scope="col">方案 / 标准</th>' +
      state.criteria.map(c => (
        '<th scope="col">' +
          '<div class="mx-crit">' +
            '<div class="mx-crit-head">' +
              '<input class="input" value="' + esc(c.name) + '" data-cid="' + c.id + '" maxlength="8" aria-label="标准名称">' +
              '<button type="button" class="mx-del" data-delcol="' + c.id + '" aria-label="删除标准 ' + esc(c.name) + '" title="删除标准">×</button>' +
            '</div>' +
            '<div class="mx-weight">' +
              '<input type="range" min="0" max="100" step="5" value="' + (Number(c.w) || 0) + '" data-w="' + c.id + '" aria-label="' + esc(c.name) + ' 的权重">' +
              '<output>' + (Number(c.w) || 0) + '</output>' +
            '</div>' +
          '</div>' +
        '</th>'
      )).join('') +
      '<th scope="col">加权总分</th>' +
      '</tr>';

    body.innerHTML = state.options.map(o => (
      '<tr data-oid="' + o.id + '">' +
        '<td>' +
          '<div class="mx-row">' +
            '<span class="mx-mark" aria-hidden="true"></span>' +
            '<input class="input" value="' + esc(o.name) + '" data-oname="' + o.id + '" maxlength="10" aria-label="方案名称">' +
            '<button type="button" class="mx-del" data-delrow="' + o.id + '" aria-label="删除方案 ' + esc(o.name) + '" title="删除方案">×</button>' +
          '</div>' +
        '</td>' +
        state.criteria.map(c => {
          const v = clampScore(o.s[c.id]);
          return '<td>' +
            '<button type="button" class="score" data-oid="' + o.id + '" data-cid="' + c.id + '" ' +
            'aria-label="' + esc(o.name) + ' · ' + esc(c.name) + ' 得分 ' + v + '，按上下方向键调整">' +
              '<span class="num">' + v + '</span>' +
              '<span class="score-bar" aria-hidden="true"><i style="width:' + (v / 5 * 100) + '%"></i></span>' +
            '</button>' +
          '</td>';
        }).join('') +
        '<td class="mx-total"><div class="mx-total-wrap">' +
          '<span class="mx-num">0.0</span><span class="mx-rank">—</span>' +
        '</div></td>' +
      '</tr>'
    )).join('');

    recalc();
    renderTabs();
    window.App.setMeta(state.options.length + ' 个方案 · ' + state.criteria.length + ' 个标准', 'matrix');
  }

  function clampScore(v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return 3;
    return Math.min(5, Math.max(1, Math.round(n)));
  }

  function recalc() {
    const list = ranked();
    const sw = sumW();
    const bestId = sw > 0 && list.length ? list[0].o.id : null;

    state.options.forEach(o => {
      const tr = body.querySelector('tr[data-oid="' + o.id + '"]');
      if (!tr) return;
      const rankIdx = list.findIndex(x => x.o.id === o.id);
      const v = scoreOf(o);
      const num = tr.querySelector('.mx-num');
      const rank = tr.querySelector('.mx-rank');
      if (num) num.textContent = v.toFixed(1);
      if (rank) rank.textContent = rankIdx >= 0 ? String(rankIdx + 1) : '—';
      tr.classList.toggle('is-best', o.id === bestId);
    });
    syncTabs();
  }

  function updateScore(btn, oid, cid, value) {
    const opt = state.options.find(o => o.id === oid);
    if (!opt) return;
    opt.s[cid] = clampScore(value);
    const num = btn.querySelector('.num');
    const bar = btn.querySelector('.score-bar i');
    if (num) num.textContent = opt.s[cid];
    if (bar) bar.style.width = (opt.s[cid] / 5 * 100) + '%';
    save();
    recalc();
  }

  /* ── 结构增删 ───────────────────────────────────────────────────── */
  function addCriterion() {
    if (state.criteria.length >= 7) {
      window.App.toast('七个标准已经是上限了');
      return;
    }
    const id = uid('c');
    state.criteria.push({ id: id, name: '新标准', w: 20 });
    state.options.forEach(o => { o.s[id] = 3; });
    save();
    render();
    window.App.toast('加了一条标准，记得改名字和权重');
  }

  function addOption() {
    if (state.options.length >= 8) {
      window.App.toast('八个方案够比了');
      return;
    }
    const s = {};
    state.criteria.forEach(c => { s[c.id] = 3; });
    state.options.push({ id: uid('o'), name: '新方案', s: s });
    save();
    render();
  }

  function delCriterion(id) {
    if (state.criteria.length <= 1) {
      window.App.toast('至少留一个标准');
      return;
    }
    state.criteria = state.criteria.filter(c => c.id !== id);
    state.options.forEach(o => { delete o.s[id]; });
    save();
    render();
  }

  function delOption(id) {
    if (state.options.length <= 2) {
      window.App.toast('至少留两个方案');
      return;
    }
    state.options = state.options.filter(o => o.id !== id);
    save();
    render();
  }

  function adopt() {
    const list = ranked();
    if (!list.length || !sumW()) {
      window.App.toast('先给标准配点权重');
      return;
    }
    const best = list[0];
    const second = list[1];
    const gap = second ? best.v - second.v : 0;
    const meta = second
      ? '综合 ' + best.v.toFixed(1) + ' 分，领先第二名 ' + gap.toFixed(1) + ' 分'
      : '只有一个方案，那就它了';
    window.App.stamp({ value: best.o.name, meta: meta, tool: 'matrix' });
    if (window.App.Sfx) window.App.Sfx.win();
  }

  /* ── 范本标签 ───────────────────────────────────────────────────── */
  function renderTabs() {
    if (!tabsEl) return;
    let html = '';
    let group = null;
    PRESETS.forEach(p => {
      const g = p.g || 'life';
      if (group && g !== group) html += '<span class="mx-tab-sep" aria-hidden="true"></span>';
      group = g;
      html += '<button type="button" class="mx-tab" data-pid="' + p.id + '">' + esc(p.name) + '</button>';
    });
    tabsEl.innerHTML = html;
    syncTabs();
    syncTabEdge();
  }

  /* 标签条右边还有东西时，给个渐隐的边，别让人以为到底了 */
  function syncTabEdge() {
    if (!tabsEl) return;
    const max = tabsEl.scrollWidth - tabsEl.clientWidth;
    tabsEl.classList.toggle('is-cut-r', max > 1 && tabsEl.scrollLeft < max - 1);
    tabsEl.classList.toggle('is-cut-l', tabsEl.scrollLeft > 1);
  }

  /* 默认那张表在标签条靠右的位置，窄屏上首次进来若没滚过去，
     会像「一个都没选中」。只在第一次进入时做一次，之后尊重用户自己的滚动。 */
  let tabCentered = false;

  function centerActiveTab() {
    if (!tabsEl || tabCentered) return;
    const active = tabsEl.querySelector('.mx-tab[aria-pressed="true"]');
    if (!active) return;
    const box = tabsEl.getBoundingClientRect();
    if (!box.width) return; // 面板还没显示，等下一次
    tabCentered = true;
    const a = active.getBoundingClientRect();
    const delta = (a.left - box.left) - (box.width - a.width) / 2;
    if (Math.abs(delta) < 2) return;
    tabsEl.scrollLeft = Math.max(0, tabsEl.scrollLeft + delta);
    syncTabEdge();
  }

  function syncTabs() {
    if (!tabsEl) return;
    const cur = sigOf(state);
    Array.prototype.forEach.call(tabsEl.querySelectorAll('.mx-tab'), btn => {
      const p = PRESETS.find(x => x.id === btn.dataset.pid);
      btn.setAttribute('aria-pressed', p && sigOfPreset(p) === cur ? 'true' : 'false');
    });
  }

  let armedId = null;
  let armTimer = 0;

  function disarm() {
    clearTimeout(armTimer);
    armedId = null;
    if (!tabsEl) return;
    const on = tabsEl.querySelector('.is-armed');
    if (on) on.classList.remove('is-armed');
  }

  function applyPreset(p) {
    state = build(p);
    disarm();
    save();
    render();
    if (window.App.Sfx) window.App.Sfx.click();
    window.App.toast(p.id === 'blank'
      ? '空表：先给三条标准改名，再逐格打分'
      : '已换上「' + p.name + '」这张表');
    const active = tabsEl && tabsEl.querySelector('[aria-pressed="true"]');
    if (active && active.scrollIntoView) {
      active.scrollIntoView({ block: 'nearest', inline: 'center' });
    }
  }

  function pickPreset(p) {
    const cur = sigOf(state);
    if (sigOfPreset(p) === cur) {
      window.App.toast('现在用的就是「' + p.name + '」');
      return;
    }
    if (armedId === p.id) { applyPreset(p); return; }

    // 还是原样的表 → 直接换；手改过 → 先确认一次，别把打分白扔掉
    if (PRESETS.some(x => sigOfPreset(x) === cur)) { applyPreset(p); return; }

    disarm();
    armedId = p.id;
    const btn = tabsEl && tabsEl.querySelector('[data-pid="' + p.id + '"]');
    if (btn) btn.classList.add('is-armed');
    armTimer = setTimeout(disarm, 3600);
    window.App.toast('这张表你改过，再点一次「' + p.name + '」才会覆盖');
  }

  /* ── 事件 ───────────────────────────────────────────────────────── */
  function bind() {
    table.addEventListener('click', e => {
      const score = e.target.closest('.score');
      if (score) {
        const oid = score.dataset.oid;
        const cid = score.dataset.cid;
        const opt = state.options.find(o => o.id === oid);
        if (!opt) return;
        const cur = clampScore(opt.s[cid]);
        updateScore(score, oid, cid, cur >= 5 ? 1 : cur + 1);
        window.App.Sfx.click();
        return;
      }
      const delCol = e.target.closest('[data-delcol]');
      if (delCol) { delCriterion(delCol.dataset.delcol); return; }
      const delRow = e.target.closest('[data-delrow]');
      if (delRow) { delOption(delRow.dataset.delrow); }
    });

    table.addEventListener('keydown', e => {
      const score = e.target.closest('.score');
      if (!score) return;
      if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      const oid = score.dataset.oid;
      const cid = score.dataset.cid;
      const opt = state.options.find(o => o.id === oid);
      if (!opt) return;
      const cur = clampScore(opt.s[cid]);
      const next = (e.key === 'ArrowUp' || e.key === 'ArrowRight') ? cur + 1 : cur - 1;
      updateScore(score, oid, cid, next);
      window.App.Sfx.tick();
    });

    table.addEventListener('input', e => {
      const nameInput = e.target.closest('[data-cid]');
      if (nameInput) {
        const c = state.criteria.find(x => x.id === nameInput.dataset.cid);
        if (c) { c.name = nameInput.value.slice(0, 8); save(); }
        return;
      }
      const optInput = e.target.closest('[data-oname]');
      if (optInput) {
        const o = state.options.find(x => x.id === optInput.dataset.oname);
        if (o) { o.name = optInput.value.slice(0, 10); save(); }
        return;
      }
      const range = e.target.closest('[data-w]');
      if (range) {
        const c = state.criteria.find(x => x.id === range.dataset.w);
        if (!c) return;
        c.w = Number(range.value) || 0;
        const out = range.parentElement.querySelector('output');
        if (out) out.textContent = c.w;
        save();
        recalc();
      }
    });

    table.addEventListener('change', e => {
      const nameInput = e.target.closest('[data-cid]');
      if (nameInput && !nameInput.value.trim()) {
        const c = state.criteria.find(x => x.id === nameInput.dataset.cid);
        if (c) { c.name = '未命名'; nameInput.value = c.name; save(); }
      }
      const optInput = e.target.closest('[data-oname]');
      if (optInput && !optInput.value.trim()) {
        const o = state.options.find(x => x.id === optInput.dataset.oname);
        if (o) { o.name = '未命名'; optInput.value = o.name; save(); }
      }
    });

    const addCol = $('#mxAddCol');
    if (addCol) addCol.addEventListener('click', addCriterion);
    const addRow = $('#mxAddRow');
    if (addRow) addRow.addEventListener('click', addOption);
    const adoptBtn = $('#mxAdopt');
    if (adoptBtn) adoptBtn.addEventListener('click', adopt);

    if (tabsEl) {
      tabsEl.addEventListener('click', e => {
        const btn = e.target.closest('.mx-tab');
        if (!btn) return;
        const p = PRESETS.find(x => x.id === btn.dataset.pid);
        if (p) pickPreset(p);
      });
      tabsEl.addEventListener('scroll', syncTabEdge, { passive: true });
      window.addEventListener('resize', syncTabEdge);
    }
  }

  function init() {
    table = $('#mxTable');
    head = $('#mxHead');
    body = $('#mxBody');
    tabsEl = $('#mxTabs');
    if (!table) return;
    load();
    render();
    bind();
    syncTabEdge();
    centerActiveTab();
  }

  window.App.onTool(name => {
    if (name !== 'matrix' || !table) return;
    recalc();
    syncTabEdge();
    centerActiveTab();
    window.App.setMeta(state.options.length + ' 个方案 · ' + state.criteria.length + ' 个标准', 'matrix');
  });

  document.addEventListener('DOMContentLoaded', init);
})();
