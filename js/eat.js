/* ==========================================================================
   eat.js — 今天吃什么
   ========================================================================== */
(function () {
  'use strict';

  const $ = sel => document.querySelector(sel);
  const esc = s => window.App.esc(s);
  const LS = () => window.App.LS;

  const TAGS = ['辣', '清淡', '带汤', '硬菜', '快手', '素食'];

  const DISHES = [
    { n: '麻辣香锅', c: '中餐', t: ['辣', '硬菜'] },
    { n: '水煮鱼', c: '中餐', t: ['辣', '硬菜'] },
    { n: '麻婆豆腐', c: '中餐', t: ['辣', '素食'] },
    { n: '宫保鸡丁', c: '中餐', t: ['辣'] },
    { n: '小炒黄牛肉', c: '中餐', t: ['辣'] },
    { n: '番茄炒蛋', c: '中餐', t: ['清淡', '快手', '素食'] },
    { n: '清蒸鲈鱼', c: '中餐', t: ['清淡'] },
    { n: '蒜蓉西兰花', c: '中餐', t: ['清淡', '快手', '素食'] },
    { n: '红烧肉', c: '中餐', t: ['硬菜'] },
    { n: '地三鲜', c: '中餐', t: ['素食'] },
    { n: '干锅花菜', c: '中餐', t: ['辣', '素食'] },
    { n: '酸辣土豆丝', c: '中餐', t: ['辣', '快手', '素食'] },
    { n: '可乐鸡翅', c: '中餐', t: ['快手'] },
    { n: '冬瓜排骨汤', c: '中餐', t: ['带汤', '清淡'] },
    { n: '韭菜猪肉饺子', c: '中餐', t: ['硬菜'] },
    { n: '火锅', c: '中餐', t: ['辣', '硬菜'] },

    { n: '兰州拉面', c: '米面', t: ['带汤'] },
    { n: '重庆小面', c: '米面', t: ['辣', '带汤'] },
    { n: '螺蛳粉', c: '米面', t: ['辣', '带汤'] },
    { n: '番茄牛腩面', c: '米面', t: ['带汤'] },
    { n: '炸酱面', c: '米面', t: [] },
    { n: '鲜虾云吞面', c: '米面', t: ['带汤', '清淡'] },
    { n: '隆江猪脚饭', c: '米面', t: [] },
    { n: '黄焖鸡米饭', c: '米面', t: ['快手'] },
    { n: '腊味煲仔饭', c: '米面', t: [] },
    { n: '扬州炒饭', c: '米面', t: ['快手'] },
    { n: '台式卤肉饭', c: '米面', t: [] },

    { n: '寿司', c: '日韩', t: ['清淡'] },
    { n: '豚骨拉面', c: '日韩', t: ['带汤'] },
    { n: '日式咖喱饭', c: '日韩', t: [] },
    { n: '韩式烤肉', c: '日韩', t: ['硬菜'] },
    { n: '石锅拌饭', c: '日韩', t: [] },
    { n: '天妇罗', c: '日韩', t: ['清淡'] },
    { n: '部队锅', c: '日韩', t: ['辣', '带汤'] },
    { n: '朝鲜冷面', c: '日韩', t: ['清淡', '带汤'] },

    { n: '意大利面', c: '西式', t: [] },
    { n: '披萨', c: '西式', t: ['硬菜'] },
    { n: '汉堡', c: '西式', t: ['快手'] },
    { n: '炸鸡', c: '西式', t: ['硬菜'] },
    { n: '蔬菜沙拉', c: '西式', t: ['清淡', '素食', '快手'] },
    { n: '牛排', c: '西式', t: ['硬菜'] },
    { n: '三明治', c: '西式', t: ['快手', '清淡'] },
    { n: '墨西哥卷', c: '西式', t: ['快手'] },

    { n: '麻辣烫', c: '快餐', t: ['辣', '带汤'] },
    { n: '冒菜', c: '快餐', t: ['辣'] },
    { n: '煎饼果子', c: '快餐', t: ['快手'] },
    { n: '关东煮', c: '快餐', t: ['清淡', '带汤'] },
    { n: '便利店饭团', c: '快餐', t: ['快手', '清淡'] },
    { n: '烧烤', c: '快餐', t: ['硬菜'] },
    { n: '自己煮碗面', c: '快餐', t: ['快手', '素食'] },
    { n: '剩菜加热', c: '快餐', t: ['快手'] }
  ];

  let selected = [];
  let rolling = false;

  function recent() {
    const r = LS().get('eatRecent', []);
    return Array.isArray(r) ? r.slice(0, 3) : [];
  }

  function pool() {
    let list = DISHES.slice();
    if (selected.length) {
      list = list.filter(d => selected.every(tag => d.t.indexOf(tag) >= 0));
    }
    if ($('#eatAvoid') && $('#eatAvoid').checked) {
      const skip = recent();
      const filtered = list.filter(d => skip.indexOf(d.n) < 0);
      if (filtered.length) list = filtered;
    }
    return list;
  }

  function renderChips() {
    const box = $('#eatChips');
    if (!box) return;
    box.innerHTML = TAGS.map(t => (
      '<button type="button" class="chip" data-tag="' + t + '" aria-pressed="' +
      (selected.indexOf(t) >= 0 ? 'true' : 'false') + '">' + t + '</button>'
    )).join('');
  }

  function renderRecent() {
    const box = $('#eatRecent');
    if (!box) return;
    const r = recent();
    if (!r.length) {
      box.innerHTML = '<span class="muted">还没有记录</span>';
      return;
    }
    box.innerHTML = r.map(n => '<span class="tag">' + esc(n) + '</span>').join('');
  }

  function updateMeta() {
    const n = pool().length;
    window.App.setMeta(n + ' 道可选', 'eat');
    const hint = $('#eatHint');
    if (hint) {
      hint.textContent = n === 0
        ? '这个组合一个都不剩了，少勾一个试试。'
        : '勾选的条件要同时满足。没有结果时，少勾一个试试。';
    }
  }

  function setDish(dish, isResult) {
    const nameEl = $('#eatName');
    const catEl = $('#eatCat');
    const tagsEl = $('#eatTags');
    if (!nameEl) return;
    nameEl.textContent = dish.n;
    if (catEl) catEl.textContent = dish.c + (dish.t.length ? ' · ' + dish.t.join(' / ') : '');
    if (tagsEl) tagsEl.innerHTML = dish.t.map(t => '<span>' + t + '</span>').join('');
    if (isResult) {
      nameEl.animate(
        [{ transform: 'scale(.97)' }, { transform: 'scale(1)' }],
        { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' }
      );
    }
  }

  function wait(ms) {
    return new Promise(r => setTimeout(r, ms));
  }

  async function roll() {
    if (rolling) return;
    const list = pool();
    if (!list.length) {
      window.App.toast('一个都不剩了，少勾一个条件');
      return;
    }
    if (list.length === 1) {
      finish(list[0], true);
      return;
    }

    rolling = true;
    const btn = $('#btnEat');
    if (btn) btn.disabled = true;

    const nameEl = $('#eatName');
    const tagsEl = $('#eatTags');
    const catEl = $('#eatCat');
    if (tagsEl) tagsEl.innerHTML = '';
    if (catEl) catEl.textContent = '正在翻菜谱…';

    if (window.App.reduceMotion) {
      finish(list[Math.floor(Math.random() * list.length)], false);
      rolling = false;
      if (btn) btn.disabled = false;
      return;
    }

    const steps = 15;
    for (let i = 0; i < steps; i++) {
      const delay = 42 + 240 * Math.pow(i / steps, 3);
      await wait(delay);
      const d = list[Math.floor(Math.random() * list.length)];
      if (nameEl) {
        nameEl.textContent = d.n;
        nameEl.classList.remove('is-rolling');
        void nameEl.offsetWidth;
        nameEl.classList.add('is-rolling');
      }
      window.App.Sfx.tick();
    }
    nameEl && nameEl.classList.remove('is-rolling');

    const picked = list[Math.floor(Math.random() * list.length)];
    await wait(90);
    finish(picked, false);

    rolling = false;
    if (btn) btn.disabled = false;
  }

  function finish(dish, instant) {
    setDish(dish, true);
    window.App.Sfx.win();
    window.App.stamp({
      value: dish.n,
      meta: dish.c + (dish.t.length ? ' · ' + dish.t.join(' / ') : '') + (instant ? ' · 唯一符合' : ''),
      tool: 'eat'
    });

    const r = recent().filter(n => n !== dish.n);
    r.unshift(dish.n);
    LS().set('eatRecent', r.slice(0, 3));
    renderRecent();
    updateMeta();
  }

  function init() {
    const box = $('#eatChips');
    if (box) {
      box.addEventListener('click', e => {
        const chip = e.target.closest('.chip');
        if (!chip) return;
        const tag = chip.dataset.tag;
        const i = selected.indexOf(tag);
        if (i >= 0) selected.splice(i, 1);
        else selected.push(tag);
        renderChips();
        updateMeta();
        window.App.Sfx.click();
      });
    }

    const clear = $('#eatClearTags');
    if (clear) {
      clear.addEventListener('click', () => {
        selected = [];
        renderChips();
        updateMeta();
      });
    }

    const avoid = $('#eatAvoid');
    if (avoid) {
      avoid.checked = LS().get('eatAvoid', false);
      avoid.addEventListener('change', () => {
        LS().set('eatAvoid', avoid.checked);
        updateMeta();
      });
    }

    const btn = $('#btnEat');
    if (btn) btn.addEventListener('click', roll);

    const reset = $('#btnEatReset');
    if (reset) {
      reset.addEventListener('click', () => {
        selected = [];
        if ($('#eatAvoid')) {
          $('#eatAvoid').checked = false;
          LS().set('eatAvoid', false);
        }
        renderChips();
        updateMeta();
        window.App.toast('筛选已清空');
      });
    }

    renderChips();
    renderRecent();
    updateMeta();

    const nameEl = $('#eatName');
    if (nameEl) nameEl.textContent = '还没想好';
    const catEl = $('#eatCat');
    if (catEl) catEl.textContent = '勾几个口味，或者直接摇';

    const tagsEl = $('#eatTags');
    if (tagsEl) tagsEl.innerHTML = '';
  }

  window.App.onTool(name => {
    if (name !== 'eat') return;
    renderRecent();
    updateMeta();
  });

  document.addEventListener('DOMContentLoaded', init);
})();
