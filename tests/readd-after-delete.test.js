// Checks that something you delete and then add again is not lost at the next sync.
// Run with:  node tests/readd-after-delete.test.js
// Needs only Node. It uses made-up data and two pretend devices sharing one sync file.
const fs = require("fs"), path = require("path"), vm = require("vm");
const code = fs.readFileSync(path.join(__dirname, "..", "js", "store.js"), "utf8");
const copy = x => JSON.parse(JSON.stringify(x));
const wait = () => new Promise(done => setTimeout(done, 5));   // so each change has a later time

function device() {
  const saved = {};
  const page = {
    localStorage: { getItem: k => (k in saved ? saved[k] : null), setItem: (k, v) => { saved[k] = String(v); } },
    document: { addEventListener() {} }, addEventListener() {}, console, setTimeout, clearTimeout,
  };
  page.window = page;
  vm.runInContext(code, vm.createContext(page));
  return page.Store;
}

let file = null, failures = 0;
// What folder sync does: merge the file in, then write the result back.
function sync(store) { if (file) store.mergeIn(copy(file)); file = copy(store.get()); }
const weigh = (store, ...lbs) => store.set({ weights: lbs.map(lb => ({ date: "2026-12-30", lb })) });
function check(what, store, want) {
  const got = (store.get().weights || []).map(w => w.lb);
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failures++;
  console.log((ok ? "PASS  " : "FAIL  ") + what + (ok ? "" : " (expected " + JSON.stringify(want) + ", got " + JSON.stringify(got) + ")"));
}

(async () => {
  const pc = device(), phone = device();
  weigh(pc, 999); sync(pc); sync(phone); await wait();
  check("A weight entered on the PC reaches the phone", phone, [999]);

  weigh(pc); sync(pc); sync(phone); await wait();
  check("Deleting it on the PC deletes it on the phone", phone, []);

  weigh(pc, 200); sync(pc);
  check("Entering that date again on the PC is kept", pc, [200]);
  sync(phone);
  check("...and reaches the phone", phone, [200]);
  sync(pc); sync(phone); sync(pc);
  check("...and is still there after more syncs", pc, [200]);
  await wait();

  weigh(phone); sync(phone); sync(pc);
  check("Deleting it a second time still works", pc, []);
  sync(phone); sync(pc);
  check("...and it does not come back", phone, []);

  // An item saved by an old version has no time of its own, so a delete must still win.
  phone.mergeIn({ weights: [{ date: "2026-12-30", lb: 150 }], savedAt: Date.now() + 1000 });
  check("An old copy does not bring back a deleted weight", phone, []);

  console.log(failures ? "\n" + failures + " test(s) FAILED." : "\nAll tests passed.");
  process.exit(failures ? 1 : 0);
})();
