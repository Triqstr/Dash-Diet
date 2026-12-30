// Food with meat in it can be added by the piece (1 chimi), and only the meat in it counts toward the meat limit.
// Run: node tests/meat-by-piece.test.js "$PWD/index.html"
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  const url = 'file://' + process.argv[2];
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  let fails = 0;
  const check = (good, what) => { console.log(good ? 'PASS ' : 'FAIL ', what); if (!good) fails++; };

  const KEY = 'dashdiet.v1', form = '#addForm ';
  const saved = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
  const message = () => page.textContent('#addMsg');
  const near = (a, b) => Math.abs(a - b) < 0.01;
  const open = async tab => { await page.goto(url + '#' + tab); await page.reload(); await page.waitForTimeout(300); };

  // Start with 6 oz of meat a day over 3 meals: 2 oz a meal
  await page.goto(url);
  await page.evaluate(k => localStorage.setItem(k, JSON.stringify({ profile: { meatOz: 6, meals: 3 }, meal: [] })), KEY);
  await open('have');
  await page.$eval('#addBox', box => { box.open = true; });

  // The new box only shows for meat that is counted
  await page.selectOption(form + '[name=group]', 'meat');
  await page.selectOption(form + '[name=unit]', 'oz');
  check(!(await page.isVisible(form + '[name=ozEach]')), 'Meat in ounces does not ask for ounces in one');
  await page.selectOption(form + '[name=unit]', 'each:other');
  check(await page.isVisible(form + '[name=ozEach]'), 'Meat you count asks for the ounces of meat in one');
  await page.selectOption(form + '[name=group]', 'veg');
  check(!(await page.isVisible(form + '[name=ozEach]')), 'Vegetables do not ask');

  // Add 1 chimi: 300 calories, 36 g carbs, 480 mg sodium, 9 g protein, 1 1/2 oz of beef
  await page.selectOption(form + '[name=group]', 'meat');
  const label = { name: 'Test chimichanga', qty: '1', unitOther: 'chimi', kcal: '300', carb: '36', na: '480', pro: '9' };
  for (const [box, value] of Object.entries(label)) await page.fill(form + '[name=' + box + ']', value);
  const add = async () => { await page.click(form + 'button[type=submit]'); await page.waitForTimeout(150); };
  await add();
  check(/ounces of meat in one chimi/.test(await message()), 'It asks if the ounces are left blank');
  await page.fill(form + '[name=ozEach]', '142'); await add();
  check(/not grams/.test(await message()), 'It catches grams typed by mistake');
  await page.fill(form + '[name=ozEach]', '1 1/2'); await add();
  const food = ((await saved()).custom || []).find(f => f.name === 'Test chimichanga');
  check(food && food.group === 'meat' && food.ozEach === 1.5, 'Saved under meat with 1½ oz in one');

  // The numbers shown and typed are for one whole chimi
  const sodium = '[data-na="' + food.id + '"]';
  check(await page.inputValue(sodium) === '480', 'Grocery list shows the sodium in one chimi');
  await page.fill(sodium, '600'); await page.press(sodium, 'Tab');
  check(near((await saved()).custom[0].na * 1.5, 600), 'Changing it saves the sodium for one chimi');
  await page.fill(sodium, '480'); await page.press(sodium, 'Tab');
  await open('facts');
  check(await page.inputValue('[data-fe="' + food.id + '"][data-key=kcal]') === '300', 'Food facts shows the calories in one chimi');

  // On the plate
  await page.evaluate(([k, id]) => { const s = JSON.parse(localStorage.getItem(k)); s.meal = [id]; localStorage.setItem(k, JSON.stringify(s)); }, [KEY, food.id]);
  await open('meal');
  const plate = () => page.$eval('#portions li', li => li.innerText);
  let row = await plate();
  check(/^1 chimi$/m.test(row) && /300 cal/.test(row), 'The plate says 1 chimi, 300 calories');
  check(/1 chimi counts as 1½ oz of meat/.test(row), 'The plate explains how much meat it counts as');
  await page.click('[data-up="' + food.id + '"]'); await page.waitForTimeout(100);
  check(/^1½ chimis$/m.test(await plate()), 'The + button adds half a chimi');
  check(/Meat is 2\.3 oz, over your 2 oz/.test(await page.textContent('#mealWarn')), 'It warns when the meat goes over the limit');
  await page.click('[data-dn="' + food.id + '"]'); await page.waitForTimeout(100);

  // In the log
  await page.click('#ateIt'); await page.waitForTimeout(150);
  const logged = JSON.stringify((await saved()).log);
  const item = (function find(x) { if (!x || typeof x !== 'object') return null; if (x.id === food.id && x.serv) return x; for (const v of Object.values(x)) { const hit = find(v); if (hit) return hit; } return null; })(JSON.parse(logged));
  check(item && near(item.serv, 1.5) && near(item.kcal, 300) && near(item.na, 480), 'The log counts 1½ oz of meat, 300 calories, 480 mg sodium');

  // A label serving of 2 pieces
  await open('have');
  await page.$eval('#addBox', box => { box.open = true; });
  await page.selectOption(form + '[name=group]', 'meat'); await page.selectOption(form + '[name=unit]', 'piece');
  const two = { name: 'Test patties', qty: '2', ozEach: '1', kcal: '200', carb: '2' };
  for (const [box, value] of Object.entries(two)) await page.fill(form + '[name=' + box + ']', value);
  await add();
  const patty = (await saved()).custom.find(f => f.name === 'Test patties');
  check(patty && patty.kcal === 100 && patty.qty === 1, 'A serving of 2 pieces is split into single pieces');

  check(await page.evaluate(() => Calc.eachWord({ word: 'patty' }, 2)) === 'patties', 'More than one patty is written patties');

  check(!errors.length, 'No page errors ' + errors.join('; '));
  console.log(fails ? '\n' + fails + ' failed.' : '\nAll tests passed.');
  await browser.close(); process.exit(fails ? 1 : 0);
})();
