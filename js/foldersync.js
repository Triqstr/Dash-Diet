// Optional sync through a folder on this device, for Syncthing (or Nextcloud, Dropbox and similar).
// The app keeps one file, my-diet-helper-sync.json, in a folder you pick. Syncthing copies that
// folder between your devices; each copy of the app merges the file with what it has and writes
// the result back. Uses the browser's File System Access API (Chrome and Edge on a computer,
// Chrome 132 or newer on Android). Firefox and Safari don't have it.
(function () {
  "use strict";
  const NAME = "my-diet-helper-sync.json";
  const DB = "dashdiet-folder", STORE = "h", KEY = "sync";
  // which device wrote the file last, so the app can say when changes from another device last arrived
  const DEV = (() => { try { let d = localStorage.getItem("dashdiet.device"); if (!d) { d = Math.random().toString(36).slice(2, 10); localStorage.setItem("dashdiet.device", d); } return d; } catch (e) { return "x"; } })();
  const lastOther = () => { try { return +localStorage.getItem("dashdiet.fromOther") || 0; } catch (e) { return 0; } };
  let handle = null, kind = "", status = "", busy = false, again = false, timer = null, lastSeen = "", poll = null;
  const listeners = [];
  const say = s => { status = s; listeners.forEach(fn => { try { fn(); } catch (e) {} }); };
  const canUse = () => typeof window.showDirectoryPicker === "function" || typeof window.showOpenFilePicker === "function";

  // the picked folder (or file) is remembered on this device only, in IndexedDB
  function idb(mode, fn) {
    return new Promise((ok, bad) => {
      let rq; try { rq = indexedDB.open(DB, 1); } catch (e) { bad(e); return; }
      rq.onupgradeneeded = () => rq.result.createObjectStore(STORE);
      rq.onerror = () => bad(rq.error);
      rq.onsuccess = () => { const tx = rq.result.transaction(STORE, mode), r = fn(tx.objectStore(STORE)); tx.oncomplete = () => ok(r && r.result); tx.onerror = () => bad(tx.error); };
    });
  }
  const saveHandle = v => idb("readwrite", s => v ? s.put(v, KEY) : s.delete(KEY));
  const loadHandle = () => idb("readonly", s => s.get(KEY)).catch(() => null);

  async function allowed(ask) {
    if (!handle) return false;
    const o = { mode: "readwrite" };
    try {
      if ((await handle.queryPermission(o)) === "granted") return true;
      return ask ? (await handle.requestPermission(o)) === "granted" : false;
    } catch (e) { return false; }
  }
  async function fileHandle() { return kind === "dir" ? handle.getFileHandle(NAME, { create: true }) : handle; }
  async function readJson(fh) {
    const f = await fh.getFile(), text = await f.text();
    if (!text.trim()) return { text, data: null };
    try { const j = JSON.parse(text); return { text, data: j && j.data ? j.data : null, device: j && j.device, at: j && j.at }; } catch (e) { return { text, data: null, bad: true }; }
  }

  // read the file, merge it in, merge any Syncthing conflict copies, write the result back
  async function syncNow(ask) {
    if (!handle) return;
    if (busy) { again = true; return; }
    busy = true;
    try {
      if (!(await allowed(ask))) { say("Tap to sync with your folder (the browser needs your OK again)."); askOnTap(); return; }
      const fh = await fileHandle();
      const cur = await readJson(fh);
      if (cur.bad) { say("The sync file couldn't be read. It may be half-copied; trying again soon."); return; }
      if (cur.data) Store.mergeIn(cur.data);
      if (cur.device && cur.device !== DEV && cur.at > lastOther()) { try { localStorage.setItem("dashdiet.fromOther", String(cur.at)); } catch (e) {} }
      if (kind === "dir") {
        // Syncthing keeps both versions when two devices change the file at once: fold those in too
        for await (const [n, h] of handle.entries()) {
          if (h.kind !== "file" || n === NAME || !/^my-diet-helper-sync\.sync-conflict.*\.json$/.test(n)) continue;
          const c = await readJson(h);
          if (c.data) Store.mergeIn(c.data);
          if (!c.bad) { try { await handle.removeEntry(n); } catch (e) { /* leave it */ } }
        }
      }
      const data = Store.get(), body = JSON.stringify(data);
      let out = cur.text;
      if (!cur.data || JSON.stringify(cur.data) !== body) { out = JSON.stringify({ app: "Ward's Diet Helper", sync: 1, device: DEV, at: Date.now(), data }); const w = await fh.createWritable(); await w.write(out); await w.close(); }
      lastSeen = out;
      say("Synced with your folder at " + new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) + ".");
    } catch (e) {
      say(e && e.name === "NotFoundError" ? "The sync folder is gone. Choose it again." : "Folder sync didn't work this time. Tap to try again.");
    } finally {
      busy = false;
      if (again) { again = false; syncNow(false); }
    }
  }
  // Syncthing changed the file? check every 20 seconds while the app is open
  async function check() {
    if (!handle || busy || document.visibilityState !== "visible" || !(await allowed(false))) return;
    try { const fh = await fileHandle(), t = await (await fh.getFile()).text(); if (t && t !== lastSeen) syncNow(false); }
    catch (e) { syncNow(false); } // folder moved or gone: let syncNow say so, instead of still showing "Synced"
  }
  // After the app is reopened, the browser forgets its OK for the folder until you tap something.
  // So the first tap or key press anywhere asks again (Chrome then offers "Allow on every visit"),
  // instead of waiting for a tap on the sync button while changes pile up unsynced.
  let tapWait = false;
  function askOnTap() {
    if (tapWait || !handle) return; tapWait = true;
    const go = () => { document.removeEventListener("pointerdown", go, true); document.removeEventListener("keydown", go, true); tapWait = false; if (handle) syncNow(true); };
    document.addEventListener("pointerdown", go, true); document.addEventListener("keydown", go, true);
  }
  // write right away when the app is hidden or closed, so a change made just before isn't left behind
  function flushSoon() { if (handle && timer) { clearTimeout(timer); timer = null; syncNow(false); } }
  function soon() { if (!handle) return; clearTimeout(timer); timer = setTimeout(() => { timer = null; syncNow(false); }, 3000); }

  async function choose() {
    try {
      if (typeof window.showDirectoryPicker === "function") { handle = await window.showDirectoryPicker({ id: "mydiethelper", mode: "readwrite" }); kind = "dir"; }
      else {
        // no folder picker (some phones): pick the sync file itself, or make one
        try { [handle] = await window.showOpenFilePicker({ id: "mydiethelper", types: [{ description: "Sync file", accept: { "application/json": [".json"] } }] }); }
        catch (e) { if (e && e.name === "AbortError" && typeof window.showSaveFilePicker === "function") handle = await window.showSaveFilePicker({ suggestedName: NAME }); else throw e; }
        kind = "file";
      }
      await saveHandle({ handle, kind });
      start();
      await syncNow(true);
    } catch (e) { if (!(e && e.name === "AbortError")) say("Couldn't use that folder. Try another one."); }
  }
  function start() { clearInterval(poll); poll = setInterval(check, 20000); }
  async function stop() { clearInterval(poll); clearTimeout(timer); handle = null; kind = ""; try { await saveHandle(null); } catch (e) {} say("Folder sync is off on this device."); }

  window.FolderSync = {
    canUse, status: () => status, onStatus: fn => listeners.push(fn),
    isOn: () => !!handle, where: () => (handle ? handle.name : ""), kind: () => kind,
    choose, now: () => syncNow(true), stop, lastOther,
  };
  if (canUse()) {
    Store.onChange(soon);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && handle) syncNow(false); else flushSoon(); });
    window.addEventListener("pagehide", flushSoon);
    loadHandle().then(v => {
      if (!v || !v.handle) return;
      handle = v.handle; kind = v.kind || "dir"; start();
      say("Folder sync is on."); syncNow(false);
    });
  }
})();
