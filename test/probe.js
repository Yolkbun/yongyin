const { chromium } = require('playwright');

// APP_URL 可指向任意部署地址（默认本地 8137）
const BASE = process.env.APP_URL || 'http://127.0.0.1:8137/';

const fails = [];
function ok(cond, name, extra) {
  if (!cond) fails.push(name + (extra ? ' :: ' + extra : ''));
}

(async () => {
  const browser = await chromium.launch({ channel: 'msedge' });
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  page.on('console', m => { if (m.type() === 'error') errors.push('[console] ' + m.text()); });
  page.on('pageerror', e => errors.push('[pageerror] ' + e.message));

  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1300);
  await page.screenshot({ path: 'test/shots/d1-wheel.png', fullPage: true });

  const pill = await page.evaluate(() => {
    const b = document.querySelector('#tab-wheel');
    const p = document.querySelector('#tabsPill');
    return { bl: b.offsetLeft, bw: b.offsetWidth, pl: parseFloat(p.style.left), pw: parseFloat(p.style.width) };
  });
  ok(Math.abs(pill.bl - pill.pl) < 1 && Math.abs(pill.bw - pill.pw) < 1, 'tab pill aligns', JSON.stringify(pill));

  await page.click('#btnSpin');
  await page.waitForTimeout(5600);
  await page.screenshot({ path: 'test/shots/d2-wheel-result.png', fullPage: true });
  const wheelResult = await page.evaluate(() => ({
    value: document.querySelector('#ticketValue').textContent,
    no: document.querySelector('#ticketNo').textContent,
    stamped: document.querySelector('#ticket').classList.contains('is-stamped'),
    log: document.querySelectorAll('.log-item').length
  }));
  ok(wheelResult.stamped && wheelResult.no !== '——' && wheelResult.log >= 1, 'wheel stamps + logs', JSON.stringify(wheelResult));

  await page.fill('#optNew', '看电影');
  await page.press('#optNew', 'Enter');
  await page.waitForTimeout(300);
  ok((await page.locator('#optList .opt').count()) === 7, 'add option');
  await page.click('#optList .opt:last-child .opt-del');
  await page.waitForTimeout(300);
  ok((await page.locator('#optList .opt').count()) === 6, 'delete option');

  await page.click('#tab-coin');
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'test/shots/d3-coin.png', fullPage: true });
  await page.click('#btnFlip');
  await page.waitForTimeout(1900);
  await page.screenshot({ path: 'test/shots/d4-coin-result.png', fullPage: true });
  const coin = await page.evaluate(() => ({
    v: document.querySelector('#ticketValue').textContent,
    a: document.querySelector('#tallyA').textContent,
    b: document.querySelector('#tallyB').textContent,
    transform: document.querySelector('#coin').style.transform
  }));
  ok(coin.v === '去' || coin.v === '不去', 'coin result label', JSON.stringify(coin));
  ok(Number(coin.a) + Number(coin.b) === 1, 'coin tally', JSON.stringify(coin));

  await page.click('#tab-eat');
  await page.waitForTimeout(400);
  await page.click('.chip[data-tag="辣"]');
  await page.click('.chip[data-tag="带汤"]');
  await page.click('#btnEat');
  await page.waitForTimeout(2800);
  await page.screenshot({ path: 'test/shots/d5-eat.png', fullPage: true });
  const eat = await page.evaluate(() => ({
    v: document.querySelector('#ticketValue').textContent,
    meta: document.querySelector('#ticketMeta').textContent,
    tags: [...document.querySelectorAll('#eatTags span')].map(s => s.textContent),
    recent: document.querySelector('#eatRecent').textContent.trim()
  }));
  ok(eat.tags.includes('辣') && eat.tags.includes('带汤'), 'eat filters applied', JSON.stringify(eat));

  await page.click('#tab-matrix');
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'test/shots/d6-matrix.png', fullPage: true });
  const m0 = await page.evaluate(() => ({
    totals: [...document.querySelectorAll('.mx-num')].map(n => n.textContent),
    best: document.querySelector('tr.is-best .mx-num').textContent,
    count: document.querySelectorAll('#mxBody tr').length,
    tab: (document.querySelector('.mx-tab[aria-pressed="true"]') || {}).textContent
  }));
  ok(m0.tab === '毕业去向' && m0.count === 5 &&
    m0.totals.join(',') === '75.0,64.0,57.0,78.0,66.0',
    'matrix opens on 毕业去向', JSON.stringify(m0));

  // 范本：原样的表点一下就该整表换掉
  const tabCount = await page.evaluate(() => document.querySelectorAll('.mx-tab').length);
  await page.click('.mx-tab[data-pid="civil"]');
  await page.waitForTimeout(420);
  const p0 = await page.evaluate(() => ({
    active: (document.querySelector('.mx-tab[aria-pressed="true"]') || {}).textContent,
    cols: document.querySelectorAll('#mxHead .mx-crit').length,
    rows: document.querySelectorAll('#mxBody tr').length,
    best: document.querySelector('#mxBody tr.is-best [data-oname]').value,
    total: document.querySelector('#mxBody tr.is-best .mx-num').textContent
  }));
  ok(tabCount === 12 && p0.active === '考公选岗' && p0.cols === 4 && p0.rows === 4 &&
    p0.best === '区县' && p0.total === '76.0', 'matrix preset load', JSON.stringify({ tabCount, p0 }));

  // 手改过的表，点范本要先确认一次
  await page.locator('#mxBody tr:first-child .score').first().click();
  await page.waitForTimeout(150);
  await page.click('.mx-tab[data-pid="school"]');
  await page.waitForTimeout(250);
  const p1 = await page.evaluate(() => ({
    armed: document.querySelectorAll('.mx-tab.is-armed').length,
    active: document.querySelectorAll('.mx-tab[aria-pressed="true"]').length
  }));
  ok(p1.armed === 1 && p1.active === 0, 'matrix preset confirm', JSON.stringify(p1));
  await page.click('.mx-tab[data-pid="school"]');
  await page.waitForTimeout(300);
  const p2 = await page.evaluate(() => (document.querySelector('.mx-tab[aria-pressed="true"]') || {}).textContent);
  ok(p2 === '考研择校', 'matrix preset confirm applies', p2);

  // 回到换工作，后面的键盘调分才有 74/80 的基线
  await page.click('.mx-tab[data-pid="job"]');
  await page.waitForTimeout(300);

  const scoreBtn = page.locator('#mxBody tr:first-child .score').first();
  await scoreBtn.focus();
  await page.keyboard.press('ArrowUp');
  await page.waitForTimeout(250);
  const m1 = await page.evaluate(() => ({
    score: document.querySelector('#mxBody tr:first-child .score .num').textContent,
    total: document.querySelector('#mxBody tr:first-child .mx-num').textContent
  }));
  ok(m1.score === '5' && m1.total === '80.0', 'matrix keyboard score', JSON.stringify(m1));

  await page.evaluate(() => {
    const r = document.querySelector('input[data-w="c4"]');
    r.value = 100;
    r.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.waitForTimeout(200);
  const m2 = await page.evaluate(() => [...document.querySelectorAll('.mx-num')].map(n => n.textContent));
  ok(m2[0] !== '80.0', 'weight recalc', JSON.stringify(m2));

  await page.click('#mxAdopt');
  await page.waitForTimeout(500);
  const adopted = await page.evaluate(() => ({
    v: document.querySelector('#ticketValue').textContent,
    stamped: document.querySelector('#ticket').classList.contains('is-stamped')
  }));
  ok(adopted.stamped, 'matrix adopt stamps', JSON.stringify(adopted));

  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  const persisted = await page.evaluate(() => ({
    log: document.querySelectorAll('.log-item').length,
    badge: document.querySelector('#logCount').textContent,
    svg: !!document.querySelector('#wheelCanvas')
  }));
  ok(persisted.log >= 4 && persisted.badge === String(persisted.log), 'persistence', JSON.stringify(persisted));

  const m = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  m.on('pageerror', e => errors.push('[mobile pageerror] ' + e.message));
  await m.goto(BASE, { waitUntil: 'networkidle' });
  await m.waitForTimeout(1100);
  await m.screenshot({ path: 'test/shots/m1-wheel.png', fullPage: true });
  const nav = await m.evaluate(() => {
    const t = document.querySelector('.tabs').getBoundingClientRect();
    return { top: Math.round(t.top), bottom: Math.round(t.bottom), vh: innerHeight, scrollW: document.documentElement.scrollWidth, w: innerWidth };
  });
  ok(nav.bottom > nav.vh - 30 && nav.top > nav.vh - 90, 'mobile nav fixed at bottom', JSON.stringify(nav));
  ok(nav.scrollW <= nav.w + 1, 'no horizontal scroll', JSON.stringify(nav));
  await m.click('#tab-matrix');
  await m.waitForTimeout(600);
  await m.screenshot({ path: 'test/shots/m2-matrix.png', fullPage: true });
  await m.click('#tab-eat');
  await m.waitForTimeout(400);
  await m.screenshot({ path: 'test/shots/m3-eat.png', fullPage: true });

  console.log(JSON.stringify({ fails, errors, wheelResult, coin, eat, m0, m1, m2, adopted, persisted, nav }, null, 2));
  await browser.close();
  process.exit(fails.length || errors.length ? 1 : 0);
})();
