/* ==========================================================================
   app.js — 内核：主题/标签、本地存储、音效、票根与档案
   ========================================================================== */
(function () {
  'use strict';

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const KEY = 'yongyin.v1.';

  const LS = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(KEY + key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch (e) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(KEY + key, JSON.stringify(value)); } catch (e) {}
    }
  };

  function esc(str) {
    return String(str).replace(/[&<>"']/g, c => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }

  /* ── 音效 ───────────────────────────────────────────────────────── */
  const Sfx = (function () {
    let ctx = null;
    let on = LS.get('sound', true);

    function ac() {
      if (!on) return null;
      try {
        if (!ctx) {
          const C = window.AudioContext || window.webkitAudioContext;
          if (!C) return null;
          ctx = new C();
        }
        if (ctx.state === 'suspended') ctx.resume();
        return ctx;
      } catch (e) { return null; }
    }

    function tone(freq, dur, type, gain, slideTo) {
      const c = ac(); if (!c) return;
      const t = c.currentTime;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type || 'square';
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain || 0.03, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g); g.connect(c.destination);
      osc.start(t); osc.stop(t + dur + 0.03);
    }

    function noise(dur, gain, cutoff) {
      const c = ac(); if (!c) return;
      const len = Math.floor(c.sampleRate * dur);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
      }
      const src = c.createBufferSource(); src.buffer = buf;
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff || 1100;
      const g = c.createGain(); g.gain.value = gain || 0.10;
      src.connect(f); f.connect(g); g.connect(c.destination);
      src.start();
    }

    return {
      isOn() { return on; },
      set(v) { on = !!v; LS.set('sound', on); if (on) tone(880, .04, 'sine', .02); },
      tick() { tone(2000 + Math.random() * 500, .018, 'square', .012); },
      click() { tone(520, .045, 'triangle', .035); },
      flip() { tone(300, .06, 'sine', .05, 620); },
      land() { noise(.14, .07, 900); tone(160, .13, 'sine', .05, 90); },
      stamp() { noise(.16, .11, 1400); tone(96, .2, 'sine', .075, 62); },
      win() { tone(660, .08, 'sine', .05); setTimeout(() => tone(990, .12, 'sine', .045), 90); }
    };
  })();

  /* ── 工具元信息 ─────────────────────────────────────────────────── */
  const TOOLS = {
    wheel: {
      title: '转盘',
      desc: '选项摆上去，交给转速。',
      empty: '还没转',
      emptyMeta: '按下「转一下」，让指针替你选。'
    },
    coin: {
      title: '抛硬币',
      desc: '两个选择，一次抛掷。',
      empty: '还没抛',
      emptyMeta: '正反各一半，最古老也最好用。'
    },
    eat: {
      title: '今天吃什么',
      desc: '先筛口味，再摇一道菜。',
      empty: '还没摇',
      emptyMeta: '勾几个口味标签，剩下的交给运气。'
    },
    matrix: {
      title: '决策矩阵',
      desc: '把直觉拆成标准，让分数说话。',
      empty: '还没打分',
      emptyMeta: '给方案打分、给标准配权重，总分自己会说话。'
    }
  };

  const reduceMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const state = {
    tool: 'wheel',
    log: LS.get('log', []),
    serial: LS.get('serial', 0),
    last: {},          // 每个工具上次的票根内容
    listeners: { tool: [] }
  };

  /* ── 票根 ───────────────────────────────────────────────────────── */
  function pad(n) { return String(n).padStart(4, '0'); }

  function renderLast(tool) {
    const ticket = $('#ticket');
    if (!ticket) return;
    const last = state.last[tool];
    const meta = TOOLS[tool];
    if (!last) {
      ticket.dataset.empty = 'true';
      ticket.classList.remove('is-stamped');
      $('#ticketValue').textContent = meta.empty;
      $('#ticketMeta').textContent = meta.emptyMeta;
      $('#ticketNo').textContent = '——';
      return;
    }
    ticket.dataset.empty = 'false';
    $('#ticketValue').textContent = last.value;
    $('#ticketMeta').textContent = last.meta || '';
    $('#ticketNo').textContent = last.no ? pad(last.no) : '——';
    ticket.classList.toggle('is-stamped', !!last.no);
  }

  function stamp(opts) {
    // opts: { value, meta, tool, log=true }
    const tool = opts.tool || state.tool;
    const ticket = $('#ticket');
    let no = null;

    if (opts.log !== false) {
      no = log(tool, opts.value, opts.meta || '');
    }

    state.last[tool] = { value: opts.value, meta: opts.meta || '', no: no };

    // 用户已经切到别的工具时（比如转盘还在减速），结果只记账，
    // 等切回该工具再由 renderLast 呈现，避免串台。
    if (tool !== state.tool) return;

    ticket.dataset.empty = 'false';
    $('#ticketValue').textContent = opts.value;
    $('#ticketMeta').textContent = opts.meta || '';
    $('#ticketNo').textContent = no ? pad(no) : '——';

    const stampEl = $('#stamp');
    if (stampEl) stampEl.style.setProperty('--rot', (-7 - Math.random() * 5).toFixed(1) + 'deg');

    ticket.classList.remove('is-stamped');
    void ticket.offsetWidth;
    requestAnimationFrame(() => {
      ticket.classList.add('is-stamped');
      Sfx.stamp();
    });
  }

  /* ── 档案 ───────────────────────────────────────────────────────── */
  function log(tool, result, meta) {
    state.serial += 1;
    const entry = {
      no: state.serial,
      t: Date.now(),
      tool: TOOLS[tool] ? TOOLS[tool].title : tool,
      result: String(result),
      meta: meta || ''
    };
    state.log.unshift(entry);
    state.log = state.log.slice(0, 30);
    LS.set('log', state.log);
    LS.set('serial', state.serial);
    renderLog();
    return entry.no;
  }

  function timeLabel(ts) {
    const d = new Date(ts);
    const now = new Date();
    const sameDay = d.toDateString() === now.toDateString();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    if (sameDay) return '今天 ' + hh + ':' + mm;
    const md = (d.getMonth() + 1) + '/' + d.getDate();
    return md + ' ' + hh + ':' + mm;
  }

  function renderLog() {
    const list = $('#logList');
    const count = $('#logCount');
    if (!list) return;
    if (count) count.textContent = state.log.length;

    if (!state.log.length) {
      list.innerHTML = '<li class="log-empty">档案还是空的。上面随便挑一个工具，做一个决定。</li>';
      return;
    }

    const shown = state.log.slice(0, 12);
    list.innerHTML = shown.map(e => {
      const meta = e.meta ? ' <em>' + esc(e.meta) + '</em>' : '';
      return '<li class="log-item">' +
        '<span class="log-no">' + pad(e.no) + '</span>' +
        '<div class="log-main"><span class="log-tool">' + esc(e.tool) + '</span>' +
        '<span class="log-res">' + esc(e.result) + meta + '</span></div>' +
        '<span class="log-time">' + timeLabel(e.t) + '</span>' +
        '</li>';
    }).join('') + (state.log.length > shown.length
      ? '<li class="log-more">更早的决定就不列了，最多留 30 条。</li>'
      : '');
  }

  /* ── 提示 ───────────────────────────────────────────────────────── */
  let toastTimer = 0;
  function toast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-on'), 2200);
  }

  /* ── 标签切换 ───────────────────────────────────────────────────── */
  const tabsEl = $('#tabs');
  const pill = $('#tabsPill');

  function movePill(animate) {
    if (!tabsEl || !pill) return;
    const btn = tabsEl.querySelector('button[data-tool="' + state.tool + '"]');
    if (!btn) return;
    if (animate === false) pill.style.transition = 'none';
    pill.style.left = btn.offsetLeft + 'px';
    pill.style.width = btn.offsetWidth + 'px';
    if (animate === false) {
      void pill.offsetWidth;
      pill.style.transition = '';
    }
  }

  function setTool(name, opts) {
    if (!TOOLS[name]) return;
    const changed = state.tool !== name;
    state.tool = name;
    document.body.dataset.tool = name;

    $$('[role="tab"]', tabsEl).forEach(btn => {
      const on = btn.dataset.tool === name;
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
      btn.tabIndex = on ? 0 : -1;
    });

    $$('.tpanel').forEach(p => { p.hidden = p.id !== 'panel-' + name; });
    $$('.side-panel').forEach(p => { p.hidden = p.dataset.for !== name; });

    const desk = $('#desk');
    if (desk) desk.classList.toggle('is-wide', name === 'matrix');
    const card = $('.stage-card');
    if (card) card.scrollLeft = 0;

    const meta = TOOLS[name];
    $('#stageTitle').textContent = meta.title;
    $('#stageDesc').textContent = meta.desc;
    if (changed) {
      const head = $('.stage-head');
      if (head) {
        head.classList.remove('is-swap');
        void head.offsetWidth;
        head.classList.add('is-swap');
      }
    }

    renderLast(name);
    movePill();

    if (changed && name !== 'matrix') {
      try {
        history.replaceState(null, '', '#' + name);
      } catch (e) { location.hash = name; }
    }

    if (changed) {
      state.listeners.tool.forEach(fn => {
        try { fn(name); } catch (e) { console.error(e); }
      });
    }

    if (window.innerWidth <= 720) {
      const btn = tabsEl.querySelector('button[data-tool="' + name + '"]');
      if (btn) btn.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    }
  }

  function bindTabs() {
    if (!tabsEl) return;
    tabsEl.addEventListener('click', e => {
      const btn = e.target.closest('button[data-tool]');
      if (!btn) return;
      Sfx.click();
      setTool(btn.dataset.tool);
    });

    tabsEl.addEventListener('keydown', e => {
      const keys = ['ArrowRight', 'ArrowLeft', 'Home', 'End'];
      if (!keys.includes(e.key)) return;
      e.preventDefault();
      const list = $$('button[data-tool]', tabsEl);
      const idx = list.findIndex(b => b.dataset.tool === state.tool);
      let next = idx;
      if (e.key === 'ArrowRight') next = (idx + 1) % list.length;
      if (e.key === 'ArrowLeft') next = (idx - 1 + list.length) % list.length;
      if (e.key === 'Home') next = 0;
      if (e.key === 'End') next = list.length - 1;
      list[next].focus();
      setTool(list[next].dataset.tool);
    });

    window.addEventListener('resize', () => movePill());

    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(() => movePill());
      ro.observe(tabsEl);
    }
  }

  /* ── 音效开关 / 档案清空 ────────────────────────────────────────── */
  function bindChrome() {
    const soundBtn = $('#soundToggle');
    if (soundBtn) {
      const sync = () => {
        soundBtn.setAttribute('aria-pressed', Sfx.isOn() ? 'true' : 'false');
        soundBtn.title = Sfx.isOn() ? '关闭音效' : '打开音效';
      };
      sync();
      soundBtn.addEventListener('click', () => {
        Sfx.set(!Sfx.isOn());
        sync();
        if (Sfx.isOn()) Sfx.click();
        toast(Sfx.isOn() ? '音效已打开' : '音效已关闭');
      });
    }

    const clearBtn = $('#logClear');
    if (clearBtn) {
      let armed = false;
      let timer = 0;
      clearBtn.addEventListener('click', () => {
        if (!armed) {
          armed = true;
          clearBtn.textContent = '再点一次清空';
          clearBtn.style.color = 'var(--stamp)';
          timer = setTimeout(() => {
            armed = false;
            clearBtn.textContent = '清空';
            clearBtn.style.color = '';
          }, 3200);
          return;
        }
        clearTimeout(timer);
        armed = false;
        clearBtn.textContent = '清空';
        clearBtn.style.color = '';
        state.log = [];
        state.serial = 0;
        state.last = {};
        LS.set('log', []);
        LS.set('serial', 0);
        renderLog();
        renderLast(state.tool);
        toast('档案已清空');
      });
    }
  }

  /* ── 对外 ───────────────────────────────────────────────────────── */
  window.App = {
    LS, esc, Sfx, TOOLS, state, reduceMotion,
    stamp, log, toast,
    setTool,
    getTool() { return state.tool; },
    setMeta(text, tool) {
      if (tool && state.tool !== tool) return;
      const el = $('#stageMeta');
      if (el) el.textContent = text;
    },
    onTool(fn) { state.listeners.tool.push(fn); }
  };

  /* ── 启动 ───────────────────────────────────────────────────────── */
  document.addEventListener('DOMContentLoaded', function () {
    bindTabs();
    bindChrome();
    renderLog();
    const hash = (location.hash || '').replace('#', '');
    const start = TOOLS[hash] ? hash : 'wheel';
    state.tool = start;
    setTool(start);
    // 首帧后再量一次，避免字体未就绪导致胶囊错位
    setTimeout(() => movePill(false), 60);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => movePill(false));
    }
  });
})();
