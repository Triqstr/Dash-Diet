// Saves the profile, grocery ticks and current meal.
// Always keeps a copy in this browser; when the page runs as a Claude artifact
// with the db capability, it also keeps a private copy in the user's account.
(function () {
  "use strict";
  const KEY = "dashdiet.v1";
  const listeners = [], changed = [];
  let state = { profile: null, have: [], meal: null, savedAt: 0 };
  let remote = null, timer = null, status = "local";
  // true while a Claude-hosted copy is still fetching the saved state from the account
  let pending = !!(window.claude && typeof window.claude.use === "function");

  try { const raw = localStorage.getItem(KEY); if (raw) state = Object.assign(state, JSON.parse(raw)); } catch (e) { /* no storage */ }

  // lists that two copies (PC and phone) can merge item by item; the key names each item
  const LISTS = { log: x => x.id, bg: x => x.id, weights: x => "w:" + x.date, snacks: x => x.id, custom: x => x.id, favs: x => x.id, shop: x => x.id, meds: x => x.id, medTaken: x => x.id, myRecipes: x => x.id, mealHist: x => x.id, checks: x => "c:" + x.date };
  const keysOf = (k, a) => new Set((Array.isArray(a) ? a : []).filter(Boolean).map(LISTS[k]));
  // remember what was deleted, so a merge doesn't bring it back
  function noteGone(old, patch) {
    let gone = null;
    Object.keys(LISTS).forEach(k => {
      if (!Array.isArray(patch[k])) return;
      const before = keysOf(k, old[k]), after = keysOf(k, patch[k]);
      before.forEach(id => { if (!after.has(id)) { gone = gone || Object.assign({}, old.gone || {}); gone[id] = Date.now(); } });
      after.forEach(id => { if ((gone || old.gone || {})[id]) { gone = gone || Object.assign({}, old.gone || {}); delete gone[id]; } });
    });
    return gone;
  }
  // combine two copies: settings from the newer one, every list item from both, minus deletions
  function merge(a, b) {
    a = a || {}; b = b || {};
    const newer = (a.savedAt || 0) >= (b.savedAt || 0) ? a : b, older = newer === a ? b : a;
    // each setting comes from the copy that changed it last (a new device's defaults never win)
    const out = {}, sa = a.stamps || {}, sb = b.stamps || {}, stamps = {};
    new Set(Object.keys(a).concat(Object.keys(b))).forEach(k => {
      if (LISTS[k] || k === "gone" || k === "stamps" || k === "savedAt") return;
      const ta = sa[k] || 0, tb = sb[k] || 0;
      const from = ta === tb ? (k in newer ? newer : older) : ta > tb ? a : b;
      if (k in from) out[k] = JSON.parse(JSON.stringify(from[k]));
      else if (k in (from === a ? b : a)) out[k] = JSON.parse(JSON.stringify((from === a ? b : a)[k]));
      stamps[k] = Math.max(ta, tb);
    });
    out.stamps = stamps;
    const gone = Object.assign({}, older.gone || {});
    Object.entries(newer.gone || {}).forEach(([k, t]) => { gone[k] = Math.max(gone[k] || 0, t); });
    const cut = Date.now() - 120 * 864e5;
    Object.keys(gone).forEach(k => { if (gone[k] < cut) delete gone[k]; });
    Object.keys(LISTS).forEach(k => {
      if (!Array.isArray(a[k]) && !Array.isArray(b[k])) return;
      // each item comes from the copy that changed it last (_t); with no stamps, the newer copy wins
      const m = new Map();
      (Array.isArray(older[k]) ? older[k] : []).concat(Array.isArray(newer[k]) ? newer[k] : []).forEach(x => {
        if (!x) return;
        const id = LISTS[k](x), had = m.get(id);
        if (!had || (x._t || 0) >= (had._t || 0)) m.set(id, x);
      });
      // a delete wins, unless the item was added again or changed after it
      m.forEach((x, id) => { if (gone[id] && (x._t || 0) > gone[id]) delete gone[id]; });
      out[k] = JSON.parse(JSON.stringify([...m.entries()].filter(([id]) => !gone[id]).map(e => e[1])));
    });
    out.gone = gone;
    out.savedAt = Math.max(a.savedAt || 0, b.savedAt || 0);
    return out;
  }

  // stamp each list item that is new or changed, so a merge keeps the latest edit of each item
  const bare = x => { const c = Object.assign({}, x); delete c._t; return JSON.stringify(c); };
  function stampItems(old, patch) {
    const now = Date.now(), out = Object.assign({}, patch);
    Object.keys(LISTS).forEach(k => {
      if (!Array.isArray(patch[k])) return;
      const was = new Map((Array.isArray(old[k]) ? old[k] : []).filter(Boolean).map(x => [LISTS[k](x), x]));
      out[k] = patch[k].map(x => {
        if (!x || typeof x !== "object") return x;
        const o = was.get(LISTS[k](x));
        if (o && bare(o) === bare(x)) return o._t && x._t !== o._t ? Object.assign({}, x, { _t: o._t }) : x;
        return Object.assign({}, x, { _t: now });
      });
    });
    return out;
  }
  function emit(why) { listeners.forEach(fn => { try { fn(state, why); } catch (e) { console.error(e); } }); }

  async function connect() {
    const giveUp = setTimeout(() => { if (pending) { pending = false; emit("status"); } }, 5000);
    try {
      if (!window.claude || typeof window.claude.use !== "function") return;
      const [db, user] = await Promise.all([window.claude.use("db"), window.claude.use("user")]);
      if (!db || !user) return;
      const id = await user.id();
      if (!id) return;
      const doc = db.doc("data/users/" + id + "/state");
      const snap = await doc.get();
      remote = doc;
      if (snap.exists) {
        const d = snap.data();
        if ((d.savedAt || 0) > (state.savedAt || 0)) {
          state = Object.assign({}, state, JSON.parse(JSON.stringify(d)));
          try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
          status = "account"; pending = false; emit("remote");
          return;
        }
      }
      status = "account";
      if (state.savedAt) save();
    } catch (e) { console.warn("account storage unavailable", e); }
    finally { clearTimeout(giveUp); if (pending) { pending = false; emit("status"); } }
  }

  async function flush() {
    clearTimeout(timer); timer = null;
    if (!remote) return;
    try { await remote.set(JSON.parse(JSON.stringify(state))); status = "account"; }
    catch (e) { status = "local"; console.warn("save failed", e); }
    emit("status");
  }
  function save() { clearTimeout(timer); timer = setTimeout(flush, 300); }
  // save right away when the page is hidden or closed, so nothing is lost
  const flushNow = () => { if (timer) flush(); };
  window.addEventListener("pagehide", flushNow);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flushNow(); });

  window.Store = {
    get: () => state,
    status: () => status,
    pending: () => pending,
    set(patch) {
      patch = stampItems(state, patch);
      const gone = noteGone(state, patch);
      const now = Date.now(), stamps = Object.assign({}, state.stamps || {});
      Object.keys(patch).forEach(k => { stamps[k] = now; });
      state = Object.assign({}, state, patch, gone ? { gone } : {}, { stamps, savedAt: now });
      changed.forEach(fn => { try { fn(); } catch (e) { console.error(e); } });
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
      save();
    },
    on(fn) { listeners.push(fn); },
    onChange(fn) { changed.push(fn); },
    merge,
    // merge another copy into this one (from a backup file or Google Drive); returns true if anything changed
    mergeIn(other) {
      const before = JSON.stringify(Object.assign({}, state, { savedAt: 0 }));
      const m = merge(state, other);
      if (JSON.stringify(Object.assign({}, m, { savedAt: 0 })) === before) return false;
      state = Object.assign(m, { savedAt: Date.now() });
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
      save(); emit("remote");
      return true;
    },
    // restore from a backup: replaces everything, then tells the app to reload its state
    replace(data) {
      state = Object.assign({ profile: null, have: [], meal: null }, JSON.parse(JSON.stringify(data)), { savedAt: Date.now() });
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
      save(); emit("remote");
    },
  };
  setTimeout(connect, 0);
})();
