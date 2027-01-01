// Food group links on the left of "Build a meal" and "Grocery list".
// Run: node tests/food-group-links.test.js "$PWD/index.html"
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');

let failed = 0;
const check = (ok, what) => { console.log((ok ? 'PASS  ' : 'FAIL  ') + what); if (!ok) failed++; };

const TABS = [
  { name: 'Build a meal', hash: '#meal', links: '#mealGroups', list: '#chips', count: 10 },
  { name: 'Grocery list', hash: '#have', links: '#haveGroups', list: '#haveList', count: 11 }, // 10 groups + Seasoning
];

(async () => {
  const browser = await chromium.launch();
  const url = 'file://' + process.argv[2];
  const errors = [];

  for (const size of [{ width: 1366, height: 650 }, { width: 1920, height: 950 }, { width: 1024, height: 600 }]) {
    for (const t of TABS) {
      console.log('\n' + t.name + ' on a ' + size.width + ' x ' + size.height + ' window');
      const page = await browser.newPage({ viewport: size, reducedMotion: 'reduce' });
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(url + t.hash);
      if (await page.isVisible('#welcomeSkip')) await page.click('#welcomeSkip');
      await page.waitForTimeout(200);

      const box = () => page.$eval(t.links, e => { const b = e.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, right: b.right, scrolls: e.scrollHeight > e.clientHeight + 1 }; });
      const buttons = await page.$$(t.links + ' button');
      check(buttons.length === t.count, t.count + ' links are shown (found ' + buttons.length + ')');

      const start = await box(), listLeft = await page.$eval(t.list, e => e.getBoundingClientRect().left);
      check(start.right <= listLeft, 'The links are to the left of the foods');
      check(!start.scrolls && start.bottom <= size.height, 'All the links fit with no scrolling');
      check(await page.$$eval(t.links + ' button', bs => bs.every(b => b.scrollHeight <= b.clientHeight + 1)), 'No link text is cut off');

      await page.evaluate(() => window.scrollTo(0, 500)); await page.waitForTimeout(100);
      const a = await box();
      await page.evaluate(() => window.scrollTo(0, 800)); await page.waitForTimeout(100);
      const b = await box();
      check(a.top === b.top && b.top > 0 && b.bottom <= size.height, 'The links stay still while the foods scroll');

      let landed = true, lit = true;
      for (const btn of buttons) {
        await btn.click(); await page.waitForTimeout(80);
        const r = await page.evaluate(([links, list]) => {
          const on = document.querySelectorAll(links + ' [aria-current]'), go = on[0] && on[0].dataset.go;
          const g = go && document.querySelector(list + ' [data-g="' + go + '"]');
          const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
          const top = g ? g.getBoundingClientRect().top : 1e9, tabs = document.querySelector('.tabs').getBoundingClientRect().bottom;
          return { n: on.length, go, ok: Math.abs(top - tabs) < 4 || (atEnd && top > tabs && top < window.innerHeight) };
        }, [t.links, t.list]);
        if (!r.ok) { landed = false; console.log('      missed: ' + r.go); }
        if (r.n !== 1 || r.go !== await btn.getAttribute('data-go')) lit = false;
      }
      check(landed, 'Every link jumps to its group, with the heading in view');
      check(lit, 'The link you clicked is highlighted');
      await page.close();
    }
  }

  console.log('\nSearching on Build a meal');
  const page = await browser.newPage({ viewport: { width: 1366, height: 650 } });
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(url + '#meal'); await page.fill('#q', 'apple');
  const same = await page.evaluate(() => document.querySelectorAll('#mealGroups button').length === document.querySelectorAll('#chips .cgroup').length);
  check(same, 'Only groups with a matching food keep a link');
  await page.fill('#q', 'zzzz');
  check(await page.$eval('.picker', e => e.getBoundingClientRect().width > 250), 'The page keeps its shape when nothing matches');

  console.log('\nOn a phone');
  await page.setViewportSize({ width: 390, height: 800 }); await page.goto(url + '#have'); await page.waitForTimeout(200);
  const phone = await page.evaluate(() => ({ above: document.querySelector('#haveGroups').getBoundingClientRect().bottom <= document.querySelector('#haveList').getBoundingClientRect().top,
    wide: document.documentElement.scrollWidth > window.innerWidth }));
  check(phone.above && !phone.wide, 'The links sit above the list and nothing runs off the side');

  check(errors.length === 0, 'No page errors ' + errors.join('; '));
  await browser.close();
  console.log(failed ? '\n' + failed + ' check(s) FAILED' : '\nAll checks passed');
  process.exit(failed ? 1 : 0);
})();
