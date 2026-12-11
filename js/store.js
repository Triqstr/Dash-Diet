// Saves the profile, grocery ticks and current meal.
// Always keeps a copy in this browser; when the page runs as a Claude artifact
// with the db capability, it also keeps a private copy in the user's account.
(function () {
  "use strict";
  const KEY = "dashdiet.v1";
  const listeners = [];
  let state = { profile: null, have: [], meal: null, savedAt: 0 };
  let remote = null, timer = null, status = "local";
  // true while a Claude-hosted copy is still fetching the saved state from the account
  let pending = !!(window.claude && typeof window.claude.use === "function");

  try { const raw = localStorage.getItem(KEY); if (raw) state = Object.assign(state, JSON.parse(raw)); } catch (e) { /* no storage */ }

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
      state = Object.assign({}, state, patch, { savedAt: Date.now() });
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
      save();
    },
    on(fn) { listeners.push(fn); },
    // restore from a backup: replaces everything, then tells the app to reload its state
    replace(data) {
      state = Object.assign({ profile: null, have: [], meal: null }, JSON.parse(JSON.stringify(data)), { savedAt: Date.now() });
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
      save(); emit("remote");
    },
  };
  setTimeout(connect, 0);
})();
