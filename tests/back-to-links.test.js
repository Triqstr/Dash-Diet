// On a phone, Back after tapping a food group link returns to the links, not to the last page.
// Run: node tests/back-to-links.test.js "$PWD/index.html"
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');

let failed = 0;
const check = (ok, what) => { console.log((ok ? 'PASS  ' : 'FAIL  ') + what); if (!ok) failed++; };

(async () => {
  const browser = await chromium.launch();
  const url = 'file://' + process.argv[2], errors = [];
  const open = async (size, hash) => {
    const page = await (await browser.newContext({ viewport: size, hasTouch: true })).newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(url + '#log'); // the "last page"
    if (await page.isVisible('#welcomeSkip')) await page.click('#welcomeSkip');
    await page.click('.tabs a[href="' + hash + '"]'); await page.waitForTimeout(200);
    return page;
  };
  const back = async page => { await page.evaluate(() => history.back()); await page.waitForTimeout(900); };
  const tab = page => page.evaluate(() => location.hash);
  const linksInView = (page, links) => page.$eval(links, e => { const b = e.getBoundingClientRect(); return b.top >= document.querySelector('.tabs').getBoundingClientRect().bottom - 1 && b.top < window.innerHeight / 2; });
  const jump = async (page, links, group) => { await page.tap(links + ' [data-go="' + group + '"]'); await page.waitForTimeout(1200); };

  for (const t of [{ name: 'Build a meal', hash: '#meal', links: '#mealGroups', list: '#chips' }, { name: 'Grocery list', hash: '#have', links: '#haveGroups', list: '#haveList' }]) {
    console.log('\n' + t.name + ' on a phone');
    const page = await open({ width: 390, height: 800 }, t.hash);

    await jump(page, t.links, 'fruit');
    check(!(await linksInView(page, t.links)), 'Tapping Fruit scrolls down to Fruit');
    await back(page);
    check(await tab(page) === t.hash && await linksInView(page, t.links), 'Back returns to the links');
    await back(page);
    check(await tab(page) === '#log', 'Back again goes to the last page');

    await page.click('.tabs a[href="' + t.hash + '"]'); await page.waitForTimeout(200);
    for (const g of ['fruit', 'dairy', 'drink']) await jump(page, t.links, g);
    const box = await page.$(t.list + ' [data-g="drink"] ' + (t.hash === '#meal' ? '.chip' : 'input'));
    const ticked = () => box.evaluate(e => e.type === 'checkbox' ? e.checked : e.getAttribute('aria-pressed') === 'true');
    if (t.hash === '#have') { const was = await ticked(); await box.tap(); check(await ticked() !== was, 'A food can be ticked after a jump'); }
    const now = t.hash === '#have' ? await ticked() : null;
    await back(page);
    check(await tab(page) === t.hash && await linksInView(page, t.links), 'After three jumps, one Back returns to the links');
    if (now !== null) check(await ticked() === now, 'The food stays as you left it');

    await jump(page, t.links, 'fruit');
    await page.click('.tabs a[href="#facts"]'); await page.waitForTimeout(200);
    await back(page);
    check(await tab(page) === t.hash, 'Back from another tab returns to this one');
    await back(page);
    check(await tab(page) === t.hash && await linksInView(page, t.links), 'and then Back returns to the links');
    await page.context().close();
  }

  console.log('\nOn a computer');
  const pc = await open({ width: 1366, height: 700 }, '#have');
  await pc.click('#haveGroups [data-go="fruit"]'); await pc.waitForTimeout(900);
  await back(pc);
  check(await tab(pc) === '#log', 'Back goes to the last page, as before');

  check(errors.length === 0, 'No page errors ' + errors.join('; '));
  await browser.close();
  console.log(failed ? '\n' + failed + ' check(s) FAILED' : '\nAll checks passed');
  process.exit(failed ? 1 : 0);
})();
