// Checks the new name, Ward's Diet Helper, and that files saved under the old name still load.
// Run with:  node tests/rename.test.js "$PWD"
// It uses made-up data only. Each line prints ok or FAIL.
const { chromium } = require(process.env.PLAYWRIGHT || "playwright");
const fs = require("fs"), path = require("path");
const root = process.argv[2];
const OLD = "My Diet Helper", NEW = "Ward's Diet Helper", SITE = "https://triqstr.github.io/Dash-Diet/";
let fails = 0;
const check = (what, good, extra) => { if (!good) fails++; console.log(good ? "ok  " : "FAIL", what, good || extra === undefined ? "" : JSON.stringify(extra)); };

// Serve the app's own files at the web address, without using the internet.
async function openSite(browser, width) {
  const ctx = await browser.newContext({ viewport: { width, height: 800 }, acceptDownloads: true });
  await ctx.route("**/*", r => {
    const u = r.request().url();
    if (!u.startsWith(SITE)) return r.fulfill({ status: 200, contentType: "text/plain", body: "" });
    const f = path.join(root, new URL(u).pathname.replace("/Dash-Diet/", "") || "index.html");
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: "" });
    r.fulfill({ contentType: { ".js": "text/javascript", ".css": "text/css", ".html": "text/html" }[path.extname(f)] || "text/plain", body: fs.readFileSync(f) });
  });
  await ctx.addInitScript(() => { window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle("Sync", { create: true }); });
  const page = await ctx.newPage();
  page.on("pageerror", e => check("no page errors", false, e.message));
  await page.goto(SITE + "#settings"); await page.waitForTimeout(400);
  return page;
}

(async () => {
  const b = await chromium.launch();

  // 1. The new name shows, and fits on phones
  for (const width of [390, 320]) {
    const p = await openSite(b, width);
    check(width + " px: tab title and heading", await p.title() === NEW && await p.textContent("h1") === NEW);
    check(width + " px: welcome note", (await p.textContent("#welcomeH")) === "Welcome to " + NEW);
    check(width + " px: name stays inside the screen", await p.evaluate(() => { const h = document.querySelector("h1"); return h.scrollWidth <= h.clientWidth && h.getBoundingClientRect().right <= innerWidth; }));
    await p.context().close();
  }

  // 2. A backup made under the old name still loads
  let p = await openSite(b, 390);
  const data = { profile: { weightLb: 222 }, weights: [{ id: "w1", at: Date.now(), lb: 222 }], shop: [{ id: "s1", name: "Old backup item", qty: "", got: false }] };
  await p.click("#welcomeSkip"); await p.goto(SITE + "#settings"); await p.waitForTimeout(300); // Skip can move to another tab
  await p.evaluate(() => { document.querySelector("#bkText").closest("details").open = true; });
  await p.fill("#bkText", JSON.stringify({ app: OLD, backup: 1, saved: new Date().toISOString(), data })); await p.click("#bkRead");
  await p.click("#bkGo"); await p.click("#bkGo"); await p.waitForTimeout(300);
  check("old backup loads", await p.evaluate(() => { const s = Store.get(); return s.profile.weightLb === 222 && s.shop.some(x => x.name === "Old backup item"); }));

  // 3. A sync file made under the old name still loads, under the same file name
  await p.evaluate(async text => {
    const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("Sync", { create: true });
    const w = await (await d.getFileHandle("my-diet-helper-sync.json", { create: true })).createWritable(); await w.write(text); await w.close();
  }, JSON.stringify({ app: OLD, sync: 1, device: "olddev", at: Date.now(), data: { shop: [{ id: "s2", name: "Old sync item", qty: "", got: false }] } }));
  await p.click("#fsChoose"); await p.waitForTimeout(1000);
  check("old sync file loads", await p.evaluate(() => Store.get().shop.some(x => x.name === "Old sync item")));
  const files = await p.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("Sync"), n = []; for await (const [k] of d.entries()) n.push(k); return n; });
  check("sync file keeps its name", files.join() === "my-diet-helper-sync.json", files);

  // 4. New backups carry the new name
  const [dl] = await Promise.all([p.waitForEvent("download"), p.click("#bkSave")]);
  const saved = JSON.parse(fs.readFileSync(await dl.path(), "utf8"));
  check("new backup has the new name and both items", saved.app === NEW && saved.data.shop.length === 2, saved.app);

  await b.close();
  console.log(fails ? fails + " FAILED" : "ALL PASSED"); process.exit(fails ? 1 : 0);
})();
