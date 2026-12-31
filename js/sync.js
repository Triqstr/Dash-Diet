// Optional sync through the person's own Google Drive.
// The app keeps one file, dash-state.json, in its private app folder in Drive
// (the drive.appdata scope: the app can't see any of your other Drive files).
// Works only in the online copy (https), because Google sign-in needs a web address.
(function () {
  "use strict";
  const CLIENT_ID = "247499483178-bhavgno22gpkcjule9iue7o2ojgj6mmt.apps.googleusercontent.com"; // Google OAuth client ID (…apps.googleusercontent.com) for the online copy
  const ONLINE = "https://triqstr.github.io/Dash-Diet/";
  const SCOPE = "https://www.googleapis.com/auth/drive.appdata";
  const FILE = "dash-state.json";
  const ON_KEY = "dashdiet.sync"; // this device's choice, not part of the synced data
  const API = "https://www.googleapis.com/drive/v3/files", UP = "https://www.googleapis.com/upload/drive/v3/files";
  let token = null, tokenUntil = 0, client = null, fileId = null, busy = false, again = false, timer = null, busySince = 0, run = 0;
  let status = "", last = 0, dirty = false, uploading = false;
  const hasToken = () => !!token && Date.now() < tokenUntil - 60e3;
  const listeners = [];
  const say = s => { status = s; listeners.forEach(fn => { try { fn(); } catch (e) {} }); };
  const canUse = () => !!CLIENT_ID && location.protocol === "https:";
  const isOn = () => { try { return localStorage.getItem(ON_KEY) === "on"; } catch (e) { return false; } };
  const setOn = v => { try { v ? localStorage.setItem(ON_KEY, "on") : localStorage.removeItem(ON_KEY); } catch (e) {} };

  function loadGis() {
    if (window.google && google.accounts && google.accounts.oauth2) return Promise.resolve();
    return new Promise((ok, bad) => {
      const s = document.createElement("script"); s.src = "https://accounts.google.com/gsi/client"; s.async = true;
      s.onload = ok; s.onerror = () => bad(new Error("Couldn't reach Google. Check your internet."));
      document.head.appendChild(s);
    });
  }
  // ask Google for a 1-hour key to the app folder; quiet = no account chooser if already allowed
  async function getToken(quiet) {
    if (token && Date.now() < tokenUntil - 60e3) return token;
    await loadGis();
    return new Promise((ok, bad) => {
      // some phones never report a closed or blocked sign-in window: give up after 2 minutes so a tap can try again
      const giveUp = setTimeout(() => bad(new Error("Sign-in didn't finish. Tap to try again.")), 120e3);
      const ok0 = ok, bad0 = bad; ok = v => { clearTimeout(giveUp); ok0(v); }; bad = e => { clearTimeout(giveUp); bad0(e); };
      client = google.accounts.oauth2.initTokenClient({
        client_id: CLIENT_ID, scope: SCOPE,
        callback: r => { if (r && r.access_token) { token = r.access_token; tokenUntil = Date.now() + (r.expires_in || 3600) * 1000; ok(token); } else bad(new Error(r && r.error || "Sign-in was cancelled.")); },
        error_callback: e => bad(new Error(e && e.type === "popup_closed" ? "Sign-in window was closed. Tap to try again." : e && e.type === "popup_failed_to_open" ? "Tap to sync (the sign-in window was blocked)." : "Sign-in didn't finish. Tap to try again.")),
      });
      client.requestAccessToken({ prompt: quiet ? "" : "consent" });
    });
  }
  async function api(url, opt) {
    const ctl = typeof AbortController === "function" ? new AbortController() : null, t = ctl && setTimeout(() => ctl.abort(), 45e3);
    let r;
    try { r = await fetch(url, Object.assign({}, opt, ctl ? { signal: ctl.signal } : {}, { headers: Object.assign({ Authorization: "Bearer " + token }, (opt && opt.headers) || {}) })); }
    catch (e) { throw new Error(e && e.name === "AbortError" ? "Google Drive didn't answer. Tap to try again." : "Couldn't reach Google Drive. Check your internet and tap to try again."); }
    finally { if (t) clearTimeout(t); }
    if (r.status === 401) { token = null; throw new Error("Google sign-in ran out. Tap Sync now."); }
    if (!r.ok) throw new Error("Google Drive said " + r.status + ".");
    return r;
  }
  async function findFile() {
    if (fileId) return fileId;
    const r = await api(API + "?spaces=appDataFolder&fields=files(id,modifiedTime)&q=" + encodeURIComponent("name='" + FILE + "'"));
    const j = await r.json();
    fileId = j.files && j.files[0] ? j.files[0].id : null;
    return fileId;
  }
  async function upload(data) {
    const body = JSON.stringify({ app: "Ward's Diet Helper", sync: 1, data });
    if (fileId) { await api(UP + "/" + fileId + "?uploadType=media", { method: "PATCH", headers: { "Content-Type": "application/json" }, body }); return; }
    const meta = { name: FILE, parents: ["appDataFolder"] }, b = "dashsync" + Date.now();
    const multi = "--" + b + "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" + JSON.stringify(meta) + "\r\n--" + b + "\r\nContent-Type: application/json\r\n\r\n" + body + "\r\n--" + b + "--";
    const r = await api(UP + "?uploadType=multipart&fields=id", { method: "POST", headers: { "Content-Type": "multipart/related; boundary=" + b }, body: multi });
    fileId = (await r.json()).id;
  }
  // pull the Drive copy, merge it with this device, push the result back
  async function syncNow(quiet, tap) {
    if (!canUse()) return;
    // a tap while an old try is stuck (over 15 seconds) starts fresh instead of waiting forever
    if (busy && !(quiet === false || (Date.now() - busySince > (tap ? 5e3 : 15e3) && !uploading))) { again = true; return; }
    const me = ++run; busy = true; busySince = Date.now(); again = false; say("Syncing…");
    try {
      await getToken(quiet);
      if (me !== run) return;
      const id = await findFile();
      if (me !== run) return;
      if (id) {
        const j = await (await api(API + "/" + id + "?alt=media")).json();
        if (j && j.data) Store.mergeIn(j.data);
      }
      if (me !== run) return;
      uploading = true; dirty = false;
      try { await upload(Store.get()); } finally { uploading = false; }
      setOn(true); last = Date.now();
      if (me !== run) return;
      say("Synced at " + new Date(last).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) + ".");
    } catch (e) {
      if (me === run) say(e.message || "Sync didn't work this time. Tap to try again.");
    } finally {
      if (me === run) {
        busy = false;
        if (again) { again = false; syncNow(true); }
      }
    }
  }
  // a change on this device: send it soon, or (when Google's 1-hour sign-in has run out) say plainly it isn't synced yet
  function soon() {
    if (!isOn() || uploading) return;
    dirty = true;
    if (hasToken()) { clearTimeout(timer); timer = setTimeout(() => syncNow(true), 4000); }
    else if (!busy) say("Not synced yet. Tap to sync.");
  }

  window.Sync = {
    canUse, isOn, online: ONLINE, status: () => status, onStatus: fn => listeners.push(fn),
    start: () => syncNow(false),
    now: () => syncNow(true, true),
    stop() { setOn(false); token = null; fileId = null; clearTimeout(timer); say("Sync is off on this device. Your data stays here and in your Drive."); },
  };
  if (canUse()) {
    Store.onChange(soon);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState !== "visible" || !isOn()) return;
      if (hasToken()) syncNow(true);
      else if (!busy) say(dirty ? "Not synced yet. Tap to sync." : "Tap to sync to get changes from your other devices.");
    });
    if (isOn()) setTimeout(() => syncNow(true), 800); // try quietly; if the browser blocks it, the Sync now button works
  }
})();
