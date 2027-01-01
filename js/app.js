{
  "use strict";
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = n => Math.round(n).toLocaleString("en-US");
  const BASE = window.FOODS, GROUPS = window.GROUPS, RECIPES = window.RECIPES, C = window.Calc;
  let custom = Array.isArray(Store.get().custom) ? Store.get().custom.filter(f => f && f.id && f.group) : [];
  let FOODS = BASE.concat(custom), byId = Object.fromEntries(FOODS.map(f => [f.id, f]));
  function rebuildFoods() { FOODS = BASE.concat(custom); byId = Object.fromEntries(FOODS.map(f => [f.id, f])); }
  const COLOR = { drink: "#6b7f8c", meat: "#c8553d", veg: "#3f8f4a", grain: "#d9a441", starch: "#b07b3e", fruit: "#8e3b74", dairy: "#4b86b4", fat: "#9a9a3a", nuts: "#7a5230", sweet: "#d46a8f" };
  const SAMPLE = ["chicken", "green_beans", "rice", "olive_oil"];

  let st = Store.get();
  let profile = C.normalize(st.profile);
  let meal = Array.isArray(st.meal) ? st.meal.filter(id => byId[id]) : SAMPLE.slice();
  let have = new Set((st.have || []).filter(id => byId[id] || String(id).startsWith("sx_")));
  let isSample = !Array.isArray(st.meal);
  let adj = st.adj && typeof st.adj === "object" ? Object.assign({}, st.adj) : {}; // the person's own amounts
  // amounts already on the plate when another food is added: kept as they are, so adding a food never shrinks the others
  let keep = st.keep && typeof st.keep === "object" ? Object.assign({}, st.keep) : {};
  let showAs = st.showAs && typeof st.showAs === "object" ? Object.assign({}, st.showAs) : {}; // Build a meal: how each food's amount is shown
  let lastRows = [];
  const openNut = new Set(); // foods whose nutrient details are open on Build a meal

  // ---------- routing ----------
  const VIEWS = ["disclaimer", "meal", "log", "progress", "meds", "plan", "have", "facts", "shop", "recipes", "settings", "help", "features"];
  let shop = Array.isArray(st.shop) ? st.shop.filter(x => x && x.id && x.name) : [];
  let prices = st.prices && typeof st.prices === "object" ? Object.assign({}, st.prices) : {};
  let aisles = st.aisles && typeof st.aisles === "object" ? Object.assign({}, st.aisles) : {}; // remembered aisle, by item name
  let shopSort = st.shopSort === "aisle" ? "aisle" : "";
  // sales tax: state picked + local rate typed (rates in %); see TAX_RATES
  let tax = st.tax && typeof st.tax === "object" ? Object.assign({}, st.tax) : {};
  // [name, general state rate %, state rate on groceries %] (Tax Foundation midyear 2026; grocery rates per state rules 2026).
  // Virginia and Utah include their statewide local share.
  const TAX_RATES = { AL: ["Alabama", 4, 2], AK: ["Alaska", 0, 0], AZ: ["Arizona", 5.6, 0], AR: ["Arkansas", 6.5, 0], CA: ["California", 7.25, 0], CO: ["Colorado", 2.9, 0],
    CT: ["Connecticut", 6.35, 0], DE: ["Delaware", 0, 0], DC: ["District of Columbia", 6, 0], FL: ["Florida", 6, 0], GA: ["Georgia", 4, 0], HI: ["Hawaii", 4, 4], ID: ["Idaho", 6, 6],
    IL: ["Illinois", 6.25, 0], IN: ["Indiana", 7, 0], IA: ["Iowa", 6, 0], KS: ["Kansas", 6.5, 0], KY: ["Kentucky", 6, 0], LA: ["Louisiana", 5, 0], ME: ["Maine", 5.5, 0],
    MD: ["Maryland", 6, 0], MA: ["Massachusetts", 6.25, 0], MI: ["Michigan", 6, 0], MN: ["Minnesota", 6.875, 0], MS: ["Mississippi", 7, 5], MO: ["Missouri", 4.225, 1.225],
    MT: ["Montana", 0, 0], NE: ["Nebraska", 5.5, 0], NV: ["Nevada", 6.85, 0], NH: ["New Hampshire", 0, 0], NJ: ["New Jersey", 6.625, 0], NM: ["New Mexico", 4.875, 0],
    NY: ["New York", 4, 0], NC: ["North Carolina", 4.75, 0], ND: ["North Dakota", 5, 0], OH: ["Ohio", 5.75, 0], OK: ["Oklahoma", 4.5, 0], OR: ["Oregon", 0, 0],
    PA: ["Pennsylvania", 6, 0], RI: ["Rhode Island", 7, 0], SC: ["South Carolina", 6, 0], SD: ["South Dakota", 4.2, 4.2], TN: ["Tennessee", 7, 4], TX: ["Texas", 6.25, 0],
    UT: ["Utah", 6.1, 3], VT: ["Vermont", 6, 0], VA: ["Virginia", 5.3, 1], WA: ["Washington", 6.5, 0], WV: ["West Virginia", 6, 0], WI: ["Wisconsin", 5, 0], WY: ["Wyoming", 4, 0] };
  function taxRates() {
    const r = TAX_RATES[tax.st]; if (!r) return null;
    const local = +tax.local > 0 && +tax.local < 15 ? +tax.local : 0, lf = tax.localFood != null ? !!tax.localFood : r[2] > 0;
    return { name: r[0], general: r[1] + local, food: r[2] + (lf ? local : 0), stGeneral: r[1], stFood: r[2], local, lf };
  }
  const isFood = x => !x.nonfood;
  let snotes = st.snotes && typeof st.snotes === "object" ? Object.assign({}, st.snotes) : {}; // remembered item notes, by item name // remembered price per unit, by item name
  let tickMode = "have";
  let log = Array.isArray(st.log) ? st.log : [];
  // snacks: label facts for one label serving; logged on their own, not as a meal
  const SNACK_SEED = [
    { id: "sn_icecream", name: "Ice cream, vanilla", qty: 0.5, unit: "cup", kcal: 137, carb: 16, pro: 2.3, na: 53, k: 131, ph: 69, fat: 7.3, sat: 4.5, fl: 0.5, sweet: true },
    { id: "sn_crackers", name: "Crackers, saltine", qty: 5, unit: "crackers", kcal: 63, carb: 11, pro: 1.4, na: 140, k: 19, ph: 17, fat: 1.3, sat: 0.3, sweet: false },
  ];
  const cleanSnacks = a => (Array.isArray(a) ? a.filter(x => x && x.id && x.name && x.qty > 0) : SNACK_SEED.slice());
  let snacks = cleanSnacks(st.snacks);
  let weights = Array.isArray(st.weights) ? st.weights.filter(w => w && w.date && w.lb > 0) : [];
  let bg = Array.isArray(st.bg) ? st.bg.filter(x => x && x.date && x.v > 0) : [];
  let favs = Array.isArray(st.favs) ? st.favs.filter(x => x && x.id && Array.isArray(x.meal)) : [];
  let logEdit = st.logEdit && st.logEdit.id ? st.logEdit : null; // a logged meal being changed on Build a meal
  let loggedId = st.loggedId || null; // the log entry made from the meal on screen, so it isn't counted twice
  function route() {
    st = Store.get();
    const h = location.hash.replace("#", "");
    const v = VIEWS.includes(h) ? h : (st.profile ? "meal" : "plan");
    VIEWS.forEach(x => { $("#v-" + x).hidden = x !== v; });
    document.querySelectorAll(".tabs a").forEach(a => a.setAttribute("aria-current", a.dataset.v === v ? "page" : "false"));
    const cur = document.querySelector('.tabs a[data-v="' + v + '"]'), nav = document.querySelector(".tabs"); // keep the open tab in view on a phone
    if (cur && nav) nav.scrollLeft = Math.max(0, cur.offsetLeft - (nav.clientWidth - cur.offsetWidth) / 2);
  }
  window.addEventListener("hashchange", route);

  // ---------- build a meal ----------
  function tag(f) {
    const why = C.prefFor(profile, f), pref = why ? ' <span class="tag pref" title="' + esc(why) + '">preferred food</span>' : "";
    return pref + tag0(f);
  }
  function tag0(f) {
    const r = C.rinseOf(profile, f), salty = (profile.lymph && f.na > 140 ? ' <span class="tag salty" title="Over 140 mg sodium a serving">salty</span>' : "") +
      (r ? ' <span class="tag rinse" title="Drain and rinse canned food in a strainer under cold water. It washes off about a third of the salt.">' + (r === "if" ? "rinse if canned" : "rinse") + "</span>" : "");
    if (!profile.kidney) return salty;
    if (f.kidney === "avoid") return '<span class="tag avoid">not on list</span>' + salty;
    if (f.kidney === "limit") return '<span class="tag limit">limit</span>' + salty;
    return salty;
  }
  // ---------- food group links: stay put on the left of Build a meal and Grocery list ----------
  // One link for each group now showing in the list, so a search or "Only my groceries" never leaves a dead link.
  function groupLinks(nav, list) {
    nav.innerHTML = [...list.querySelectorAll("[data-g]")].map(g => {
      const h = g.querySelector("h3");
      return '<button type="button" data-go="' + g.dataset.g + '">' + h.querySelector("i").outerHTML + "<span>" + esc(g.dataset.short || h.textContent) + "</span></button>";
    }).join("");
    markGroup(nav, list);
  }
  let pickedGroup = ""; // the link just clicked stays lit until you scroll yourself (the last groups can't reach the top)
  const jumpStep = () => history.state && typeof history.state.jump === "string" ? history.state : null;
  let lastJump = jumpStep();
  window.addEventListener("popstate", () => {
    const from = lastJump; lastJump = jumpStep();
    if (!from || lastJump || from.jump !== location.hash) return; // not a Back from a jump on this same tab
    const nav = [...document.querySelectorAll(".gnav")].find(n => n.offsetParent); if (!nav) return;
    pickedGroup = "";
    const show = () => nav.scrollIntoView({ block: "start" });
    show(); requestAnimationFrame(show); // again after the browser puts back its own scroll position
  });
  function markGroup(nav, list) {
    if (!list.offsetParent) return; // that tab isn't open
    const line = $(".tabs").getBoundingClientRect().bottom + 60, gs = [...list.querySelectorAll("[data-g]")];
    const now = gs.find(g => g.dataset.g === pickedGroup) || gs.filter(g => g.getBoundingClientRect().top <= line).pop();
    nav.querySelectorAll("[data-go]").forEach(b => now && b.dataset.go === now.dataset.g ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"));
  }
  [["#mealGroups", "#chips"], ["#haveGroups", "#haveList"]].forEach(([n, l]) => {
    const nav = $(n), list = $(l), mark = () => markGroup(nav, list);
    nav.addEventListener("click", e => {
      const b = e.target.closest("[data-go]"); if (!b) return;
      const g = list.querySelector('[data-g="' + b.dataset.go + '"]'); if (!g) return;
      // On a phone the links scroll away, so a jump counts as one step: Back returns to the links. More jumps don't add steps.
      if (matchMedia("(max-width:999px)").matches && !jumpStep()) { history.pushState({ jump: location.hash }, ""); lastJump = jumpStep(); }
      pickedGroup = b.dataset.go; mark();
      g.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
    });
    window.addEventListener("scroll", mark, { passive: true });
    window.addEventListener("hashchange", () => { pickedGroup = ""; setTimeout(mark, 0); });
  });
  ["wheel", "touchmove", "keydown", "pointerdown"].forEach(t => window.addEventListener(t, () => { pickedGroup = ""; }, { passive: true }));
  function renderChips() {
    const q = $("#q").value.trim().toLowerCase();
    const only = $("#onlyHave").checked;
    const html = GROUPS.map(g => {
      const list = FOODS.filter(f => f.group === g.id && (!q || f.name.toLowerCase().includes(q)) && (!only || have.has(f.id) || meal.includes(f.id)));
      if (!list.length) return "";
      return '<div class="cgroup" data-g="' + g.id + '"><h3><i style="background:' + COLOR[g.id] + '"></i>' + esc(g.label) + "</h3><div class=\"chiprow\">" +
        list.map(f => '<button type="button" class="chip" data-id="' + f.id + '" aria-pressed="' + meal.includes(f.id) + '">' + esc(f.name) + tag(f) + "</button>").join("") + "</div></div>";
    }).join("");
    $("#chips").innerHTML = html || '<p class="empty">' + (only ? "Nothing ticked on your grocery list yet. Untick \"Only my groceries\" or tick foods on the Grocery list tab." : "No food matches that search.") + "</p>";
    groupLinks($("#mealGroups"), $("#chips"));
  }

  function volume(r) { // rough plate space for the drawing
    const f = r.food, a = r.d.amount;
    switch (f.unit) {
      case "cup": return a;
      case "oz": return a / 5;
      case "egg": return a * 0.3;
      case "slice": case "piece": return a * 0.6;
      case "item": return a / 25;
      case "tsp": return a * 0.04;
      case "tbsp": return a * 0.1;
      default: return 0.3;
    }
  }
  function drawPlate(rows) {
    const live = rows.filter(r => r.d);
    const W = 300, c = 150, R = 118;
    let s = '<defs><radialGradient id="pg" cx="45%" cy="40%" r="65%"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e9eee9"/></radialGradient></defs>' +
      '<ellipse cx="' + c + '" cy="' + (c + 8) + '" rx="142" ry="140" fill="rgba(0,0,0,.12)"/>' +
      '<circle cx="' + c + '" cy="' + c + '" r="144" fill="url(#pg)" stroke="#d5ddd6"/>' +
      '<circle cx="' + c + '" cy="' + c + '" r="' + (R + 6) + '" fill="none" stroke="#dbe4dc" stroke-width="2"/>';
    if (!live.length) {
      s += '<text x="150" y="155" text-anchor="middle" class="ptext">Pick foods to fill the plate</text>';
    } else {
      const vols = live.map(r => Math.max(0.06, volume(r)));
      const sum = vols.reduce((a, b) => a + b, 0);
      let ang = -Math.PI / 2;
      live.forEach((r, i) => {
        const sweep = (vols[i] / sum) * Math.PI * 2;
        const a2 = ang + sweep;
        const col = COLOR[r.food.group];
        if (live.length === 1) s += '<circle cx="' + c + '" cy="' + c + '" r="' + R + '" fill="' + col + '"/>';
        else {
          const x1 = c + R * Math.cos(ang), y1 = c + R * Math.sin(ang), x2 = c + R * Math.cos(a2), y2 = c + R * Math.sin(a2);
          s += '<path d="M' + c + " " + c + "L" + x1.toFixed(1) + " " + y1.toFixed(1) + "A" + R + " " + R + " 0 " + (sweep > Math.PI ? 1 : 0) + " 1 " + x2.toFixed(1) + " " + y2.toFixed(1) + 'Z" fill="' + col + '" stroke="#fff" stroke-width="2.5"><title>' + esc(r.food.name) + "</title></path>";
        }
        ang = a2;
      });
      s += '<circle cx="' + c + '" cy="' + c + '" r="' + R + '" fill="url(#pg)" opacity=".12"/>';
    }
    $("#plate").innerHTML = s;
  }

  // nutrients of one food at its portion, with the share of this meal's limits
  function nutPanel(r, pm) {
    const it = C.logItem(r);
    const lines = [
      ["Calories", fmt(it.kcal), "", null],
      ["Carbs", Math.round(it.carb) + " g", "", pm.carbCap],
      ["Protein", (Math.round(it.pro * 10) / 10) + " g", "", pm.protein],
      ["Sodium", fmt(it.na) + " mg", "", pm.sodium],
      ["Potassium", r.food.k == null ? "not entered" : fmt(it.k) + " mg", "", r.food.k == null ? null : pm.potassium],
      ["Phosphorus", r.food.ph == null ? "not entered" : fmt(it.ph) + " mg", "", r.food.ph == null ? null : pm.phosphorus],
      ["Fat", (Math.round(it.fat * 10) / 10) + " g", "", profile.fatG ? profile.fatG / profile.meals : null],
    ];
    const raw = { Carbs: it.carb, Protein: it.pro, Sodium: it.na, Potassium: it.k, Phosphorus: it.ph, Fat: it.fat };
    return '<div class="nut">' + lines.map(([l, v, , lim]) => {
      const pct = lim ? Math.round((raw[l] / lim) * 100) : null;
      return "<span>" + l + "</span><b>" + v + "</b>" + (pct != null ? '<em' + (pct >= 50 ? ' class="hi"' : "") + ">" + pct + "% of " + fmt(lim) + " meal limit</em>" : "<em></em>");
    }).join("") + "</div>";
  }
  function computeMeal(ids, a, k) {
    const gi = id => GROUPS.findIndex(g => g.id === byId[id].group) * 1000 + FOODS.indexOf(byId[id]); // food-group order
    const fixed = Object.assign({}, k || {}, a || {}); // kept and your own amounts stay; the rest is planned around them
    const base = C.planMeal(profile, ids.filter(id => byId[id]).sort((x, y) => gi(x) - gi(y)).map(id => byId[id]), fixed);
    return C.adjustMeal(profile, base, a || {});
  }
  // ---------- favorite meals ----------
  // With more than one meal, show a drop-down to pick one, then that meal's buttons
  let favSel = null, histSel = null;
  function pickList(list, sel, label, kind) {
    if (list.length < 2) return { shown: list, html: "" };
    const cur = list.find(x => x.id === sel) || list[0];
    return { shown: [cur], html: '<label class="mealpick">Pick a meal (' + list.length + ')<select data-pick="' + kind + '">' + list.map(x => '<option value="' + esc(x.id) + '"' + (x === cur ? " selected" : "") + ">" + esc(label(x)) + "</option>").join("") + "</select></label>" };
  }
  function renderFavs() {
    const fp = pickList(favs, favSel, f => f.name, "fav");
    $("#favs").innerHTML = favs.length ? "<h3>Favorite meals</h3>" + fp.html + fp.shown.map(f => '<div class="fav"><div><b>' + esc(f.name) + "</b><small>" + esc(f.meal.filter(id => byId[id]).map(id => byId[id].name.split(",")[0]).join(", ")) + '</small></div><button type="button" class="ghost" data-fuse="' + esc(f.id) + '">Use</button><button type="button" class="solid" data-fate="' + esc(f.id) + '">I ate this</button><button type="button" class="x" data-fdel="' + esc(f.id) + '" aria-label="Remove favorite ' + esc(f.name) + '">×</button></div>').join("") + '<p class="hint" id="favMsg" role="status"></p>' : '<h3>Favorite meals</h3><p class="hint">None yet. Build a meal, then press <b>Save as favorite</b> under "Eat this much" to keep it here.</p>';
  }
  $("#favSave").addEventListener("click", () => {
    if (!meal.length) { $("#ateMsg").textContent = "Pick some foods first."; return; }
    const f = $("#favForm"); f.hidden = false; f.name.value = ""; f.name.placeholder = meal.slice(0, 2).map(id => byId[id].name.split(",")[0]).join(" and "); f.name.focus();
  });
  $("#favCancel").addEventListener("click", () => { $("#favForm").hidden = true; });
  $("#favForm").addEventListener("submit", e => {
    e.preventDefault();
    const f = e.target, name = (f.name.value.trim() || f.name.placeholder).slice(0, 50);
    favs = favs.concat({ id: "f" + Date.now().toString(36), name, meal: meal.slice(), adj: Object.assign({}, adj), keep: Object.assign({}, keep) });
    Store.set({ favs }); f.hidden = true; renderFavs();
    $("#ateMsg").textContent = "Saved \"" + name + "\" to your favorite meals, at the top of the food list.";
  });
  $("#favs").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    const id = b.dataset.fuse || b.dataset.fate || b.dataset.fdel, fav = favs.find(x => x.id === id); if (!fav) return;
    if (b.dataset.fdel) { favs = favs.filter(x => x.id !== id); Store.set({ favs }); renderFavs(); return; }
    if (b.dataset.fuse) {
      isSample = false; meal = fav.meal.filter(x => byId[x]); adj = Object.assign({}, fav.adj || {}); keep = Object.assign({}, fav.keep || {}); loggedId = null; $("#ateMsg").textContent = "Loaded " + fav.name + ".";
      Store.set({ meal, adj, keep, loggedId }); renderChips(); renderMeal(); return;
    }
    const rows = computeMeal(fav.meal, fav.adj, fav.keep).rows.filter(r => r.d);
    if (!rows.length) return;
    const now = new Date();
    log = log.concat({ id: "m" + now.getTime().toString(36), date: dayKey(now), time: pad(now.getHours()) + ":" + pad(now.getMinutes()), fav: fav.name, items: rows.map(C.logItem) });
    saveLog(); renderLog(); renderMeal();
    $("#favMsg").innerHTML = esc(fav.name) + ' logged for today. <a href="#log">See today\'s totals</a>';
  });

  // every daily limit (carbs included) and weekly limit (sweets, nuts) for a day, with some items added
  function limitChecks(day, items) {
    const t = C.sumItems(items), carbOn = profile.diabetes || profile.carbLimit;
    const d = C.dayChecks(profile, t).filter(c => !c.goal && !c.nolimit).map(c => ({ key: c.label, text: c.label.toLowerCase(), over: c.over }));
    if (carbOn) d.push({ key: "Carbs", text: "carbs", over: t.carb > profile.carbCap * profile.meals + 1e-6 });
    return d;
  }
  function weekOf(day) { const mon = shift(day, -((fromKey(day).getDay() + 6) % 7)); return [mon, shift(mon, 6)]; }
  function overCheck(day, add, skip) {
    const keep = m => !(skip && skip.includes(m.id));
    const dayItems = log.filter(m => m.date === day && keep(m)).flatMap(m => m.items);
    const [mon, sun] = weekOf(day), wkItems = log.filter(m => m.date >= mon && m.date <= sun && keep(m)).flatMap(m => m.items);
    const was = limitChecks(day, dayItems).filter(c => c.over).map(c => c.key), now = limitChecks(day, dayItems.concat(add)).filter(c => c.over);
    const wWas = C.weekChecks(profile, C.sumItems(wkItems)).filter(c => c.over).map(c => c.label), wNow = C.weekChecks(profile, C.sumItems(wkItems.concat(add))).filter(c => c.over);
    return {
      dayBefore: now.filter(c => was.includes(c.key)).map(c => c.text), dayNew: now.filter(c => !was.includes(c.key)).map(c => c.text),
      weekBefore: wNow.filter(c => wWas.includes(c.label)).map(c => c.label.toLowerCase()), weekNew: wNow.filter(c => !wWas.includes(c.label)).map(c => c.label.toLowerCase()),
    };
  }
  // one short warning for a snack or drink just logged (or about to be)
  function addWarn(day, add, verb) {
    const o = overCheck(day, add), dn = dayName(day), out = [];
    if (o.dayNew.length) out.push(verb + " over your daily limit for " + andList(o.dayNew) + " for " + dn + ".");
    if (o.weekNew.length) out.push(verb + " over this week's limit for " + andList(o.weekNew) + ".");
    const stillDay = o.dayBefore, stillWk = o.weekBefore;
    if (stillDay.length) out.push("You were already over for " + andList(stillDay) + " " + (dn === "today" ? "today" : "that day") + ".");
    if (stillWk.length) out.push("You were already over this week's limit for " + andList(stillWk) + ".");
    return out;
  }
  const warnHtml = a => a.map(n => '<span class="note warn" style="display:block;margin-top:6px">' + esc(n) + "</span>").join("");
  const andList = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
  function missingFor(f) {
    const m = [];
    if (f.naSet !== true && !f.na) m.push("sodium");
    if (profile.kidney) { if (f.k == null) m.push("potassium"); if (f.ph == null) m.push("phosphorus"); if (f.pro == null) m.push("protein"); }
    return m;
  }
  // which day the meal on Build a meal is for: "" = today, else YYYY-MM-DD (a past day falls back to today)
  let capHit = null; // the food whose + just hit its per-meal limit
  let planDate = typeof st.planDate === "string" ? st.planDate : "";
  let planDateAt = +st.planDateAt || 0; // when another day was picked: it goes back to today an hour later
  function planKey() { const t = dayKey(new Date()); return planDate && planDate > t ? planDate : t; }
  function dayName(k) {
    const t = dayKey(new Date());
    if (k === t) return "today"; if (k === shift(t, 1)) return "tomorrow";
    return fromKey(k).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
  }
  function showPlanDay() {
    const k = planKey(), t = dayKey(new Date()), sel = $("#planDay"), inp = $("#planDate");
    sel.value = k === t ? "0" : k === shift(t, 1) ? "1" : "pick";
    inp.hidden = sel.value !== "pick"; inp.min = t; inp.value = k;
  }
  function setPlanDay(k) {
    const t = dayKey(new Date()); planDate = k && k > t ? k : ""; planDateAt = planDate ? Date.now() : 0;
    loggedId = null; $("#ateMsg").textContent = "";
    Store.set({ planDate, planDateAt, loggedId }); showPlanDay(); renderMeal();
  }
  function planDayTick() {
    if (!planDate) return;
    if (!planDateAt) { planDateAt = Date.now(); Store.set({ planDateAt }); return; } // picked before this version: start the hour now
    if (Date.now() - planDateAt >= 3600e3) { setPlanDay(""); $("#ateMsg").textContent = "Planning for today again (the other day was picked over an hour ago)."; }
  }
  setInterval(planDayTick, 60e3);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) planDayTick(); });
  $("#planDay").addEventListener("change", e => {
    const v = e.target.value, t = dayKey(new Date());
    if (v === "pick") { $("#planDate").hidden = false; $("#planDate").focus(); if (planKey() === t) setPlanDay(shift(t, 2)); return; }
    setPlanDay(shift(t, +v));
  });
  $("#planDate").addEventListener("change", e => { if (/^\d{4}-\d\d-\d\d$/.test(e.target.value)) setPlanDay(e.target.value); });
  function renderMeal() {
    showPlanDay();
    $("#sampleNote").hidden = !isSample;
    const res = computeMeal(meal, adj, keep);
    lastRows = res.rows;
    drawPlate(res.rows);
    const pm = res.pm;
    // foods you added that are missing a number the app tracks: say exactly which
    const noK = res.rows.filter(r => r.d && r.food.mine).map(r => ({ name: r.food.name, miss: missingFor(r.food) })).filter(x => x.miss.length);
    const E = C.estimate(profile, BASE), lo = Math.round(E.floorMeal / 10) * 10, hi = Math.round(E.ceilingMeal / 10) * 10, k = res.tot.kcal;
    const where = k < lo ? '<em class="left">' + fmt(lo - k) + " more to reach " + fmt(lo) + "</em>" : k > hi ? '<em class="over">' + fmt(k - hi) + " over " + fmt(hi) + "</em>" : '<em class="left">in your range</em>';
    $("#plateSum").innerHTML = meal.length
      ? '<b>' + fmt(k) + "</b> calories " + where + "<br><span>Good range " + fmt(lo) + " to " + fmt(hi) + " a meal</span><br><span>" + Math.round(res.tot.carb) + (pm.carbCap ? " of " + pm.carbCap : "") + " g carbs · " + fmt(res.tot.pro) + (pm.protein ? " of " + fmt(pm.protein) : "") + " g protein · " + (pm.potassium ? fmt(res.tot.k) + " of " + fmt(pm.potassium) + " mg potassium · " + fmt(res.tot.ph) + " of " + fmt(pm.phosphorus) + " mg phosphorus · " : "") + fmt(res.tot.na) + " mg sodium</span>" + (noK.length ? '<br><span class="nok">' + noK.map(x => esc(x.name) + ": " + esc(andList(x.miss)) + (x.miss.length > 1 ? " aren't" : " isn't") + " entered yet, so " + (x.miss.length > 1 ? "they count" : "it counts") + " as 0.").join(" ") + ' Add ' + (noK.length > 1 || noK[0].miss.length > 1 ? "them" : "it") + ' under the food on the <a href="#have">Grocery list</a>.</span>' : "")
      : "<span>Good range " + fmt(lo) + " to " + fmt(hi) + " calories a meal</span>";
    // newest food first: the list shows foods in the reverse of the order you added them (the math is unchanged)
    const shown = res.rows.slice().sort((a, b) => meal.indexOf(b.food.id) - meal.indexOf(a.food.id));
    $("#portions").innerHTML = shown.map(r => {
      const f = r.food;
      const nm = esc(f.name);
      const stepper = '<div class="step"><button type="button" data-dn="' + f.id + '" aria-label="Less ' + nm + '"' + (r.d ? "" : " disabled") + '>−</button><button type="button" data-up="' + f.id + '" aria-label="More ' + nm + '">+</button></div>';
      const reset = r.adjusted ? '<button type="button" class="reset" data-reset="' + f.id + '">Back to suggested</button>' : "";
      const x = '<button class="x" data-rm="' + f.id + '" aria-label="Remove ' + nm + '">×</button>';
      const open = openNut.has(f.id);
      const nb = r.d ? '<button type="button" class="nutbtn" data-nut="' + f.id + '" aria-expanded="' + open + '">' + (open ? "Hide nutrients" : "Nutrients") + "</button>" : "";
      const np = r.d && open ? nutPanel(r, pm) : "";
      const ms = C.measures(f), mode = ms.some(m => m.id === showAs[f.id]) ? showAs[f.id] : "native";
      const sel = ms.length > 1 ? '<label class="showas">Show as <select data-show="' + f.id + '" aria-label="Show ' + nm + ' as">' + ms.map(m => '<option value="' + m.id + '"' + (m.id === mode ? " selected" : "") + ">" + esc(m.label) + "</option>").join("") + "</select></label>" : "";
      const dd = r.d ? C.showAs(f, r.d.amount, mode) : null;
      const lbl = r.d && f.ozEach ? '<small class="fnote">' + esc(pieceText(f)) + " of meat. Only the meat counts toward your limit of " + esc(String(profile.meatOz)) + " oz a day. " + (r.adjusted ? "The amount above is the one you set." : "The amount above is your share for this meal.") + "</small>" : r.d && f.group === "meat" && f.label && f.label.qty > 0 ? (() => {
        const oz = f.label.unit === "g" ? f.label.qty / 28.35 : f.label.qty, ls = f.label.unit === "g" ? Math.round(f.label.qty) + " g (" + C.frac(Math.round(oz * 4) / 4) + " oz)" : C.frac(Math.round(oz * 4) / 4) + " oz (" + Math.round(oz * 28.35) + " g)";
        return '<small class="fnote">Your label serving is ' + esc(ls) + ". " + (r.adjusted ? "The amount above is the one you set." : "Eat the amount above, not the label serving: it comes from your meat limit of " + esc(String(profile.meatOz)) + " oz a day, shared across your meals.") + " The label only tells the app the calories, sodium and protein in each ounce.</small>";
      })() : r.d && f.group === "meat" && f.mine && !r.adjusted ? '<small class="fnote">Eat the amount above, not the label serving: it comes from your meat limit of ' + esc(String(profile.meatOz)) + " oz a day, shared across your meals. Pick grams under Show as to see it in grams.</small>" : "";
      const cap = C.capOf(profile, f), capTxt = isFinite(cap) ? C.frac(cap * f.qty) + " " + (f.unit === "each" ? C.eachWord(f, cap * f.qty) : f.unit) : "";
      const lim = !r.d || !capTxt ? "" : r.serv > cap + 0.01 ? '<small class="limover">Over your limit of ' + esc(capTxt) + " a meal. Tap − to come back down.</small>" : r.serv >= cap - 0.01 ? '<small class="limat">' + (capHit === f.id ? "Can't add more. " : "") + "This is your limit of " + esc(capTxt) + " a meal.</small>" : "";
      if (!r.d) return '<li class="skip"><i style="background:' + COLOR[f.group] + '"></i><div><span class="fname">' + nm + '</span><b class="amt">none</b><small>' + esc(r.skip) + "</small>" + reset + "</div>" + stepper + '<span class="kc">0 cal</span>' + x + "</li>";
      return '<li' + (r.adjusted ? ' class="mine"' : "") + '><i style="background:' + COLOR[f.group] + '"></i><div><span class="fname">' + nm + (r.adjusted ? " · your amount" : "") + tag(f) + '</span><b class="amt">' + esc(dd.big) + "</b>" +
        (dd.small ? "<small>" + esc(dd.small) + "</small>" : "") + lim + lbl + sel + (f.note && profile.kidney ? '<small class="fnote">' + esc(f.note) + "</small>" : "") + nb + reset +
        "</div>" + stepper + '<span class="kc">' + fmt(r.kcal) + " cal</span>" + x + np + "</li>";
    }).join("") || '<li class="empty">Nothing picked yet. Tap the foods you have on the left.</li>';
    // what the day this meal is for would look like with it added
    const day = planKey(), dname = dayName(day);
    const soFar = log.filter(m => m.date === day && m.id !== loggedId && !(logEdit && m.id === logEdit.id)).flatMap(m => m.items);
    const dayWarn = [];
    if (meal.length) {
      const o = overCheck(day, res.rows.filter(r => r.d).map(C.logItem), [loggedId, logEdit && logEdit.id].filter(Boolean));
      if (o.dayBefore.length) dayWarn.push("What's already logged for " + dname + " is over your daily limit for " + andList(o.dayBefore) + ", before this meal." + (day === dayKey(new Date()) ? " Planning a meal for tomorrow? Change \"Planning this meal for\" above." : ""));
      if (o.dayNew.length) dayWarn.push((soFar.length ? "With what's already logged for " + dname + ", this meal" : "This meal") + " puts you over your daily limit for " + andList(o.dayNew) + ".");
      if (o.weekBefore.length) dayWarn.push("You're already over this week's limit for " + andList(o.weekBefore) + ".");
      if (o.weekNew.length) dayWarn.push("This meal puts you over this week's limit for " + andList(o.weekNew) + ".");
    }
    if (Store.pending()) { $("#mealWarn").innerHTML = '<p class="note warn">Loading your saved settings…</p>'; }
    else {
      let wh = res.warn.length ? '<p class="wlabel">This meal</p>' + res.warn.map(n => '<p class="note warn">' + esc(n) + "</p>").join("") : "";
      if (dayWarn.length) {
        if (!res.warn.length) wh += '<p class="note ok">This meal on its own is within your limits for one meal.</p>';
        wh += '<p class="wlabel">For ' + esc(dname) + "</p>" + dayWarn.map(n => '<p class="note warn">' + esc(n) + "</p>").join("");
      }
      $("#mealWarn").innerHTML = wh;
    }
    let notes = res.notes.map(n => '<p class="note">' + esc(n) + "</p>").join("");
    if (meal.length && res.room.length) notes += '<p class="note ok">Still room for: ' + esc(res.room.join(", ")) + ".</p>";
    if (Object.keys(keep).some(id => meal.includes(id))) notes += '<p class="note">When you add a food, the amounts already on your plate stay the same and the new food gets the room that\'s left. <button type="button" class="reset" id="rebalance">Share the amounts evenly again</button></p>';
    if (meal.length && !Object.keys(adj).length) notes += '<p class="note ok">Use − and + to change any amount. The calories above update as you go.</p>';
    if (meal.length && k < lo) notes += '<p class="note">This meal is under ' + fmt(lo) + " calories. To fill it without more carbs or meat, add an egg (if your meat allows), a dairy serving, or a teaspoon of oil on your vegetables.</p>";
    const rinse = meal.map(id => byId[id]).filter(f => f && C.rinseOf(profile, f));
    if (rinse.length) notes += '<p class="note"><b>Rinse first:</b> ' + esc(rinse.map(f => f.name + (C.rinseOf(profile, f) === "if" ? " (if canned)" : "")).join("; ")) + ". Drain in a strainer and rinse under cold water to wash off about a third of the salt.</p>";
    $("#mealNotes").innerHTML = notes;
  }

  function toggleFood(id) {
    if (isSample) { isSample = false; }
    if (meal.includes(id)) { meal = meal.filter(x => x !== id); delete adj[id]; delete keep[id]; }
    else {
      // keep what's already on the plate; the new food gets whatever room is left
      lastRows.forEach(r => { if (r.d && !(r.food.id in adj)) keep[r.food.id] = r.d.amount; });
      meal = meal.concat(id);
    }
    loggedId = null; $("#ateMsg").textContent = "";
    Store.set({ meal, adj, keep, loggedId });
    renderChips(); renderMeal();
  }
  $("#chips").addEventListener("click", e => { const b = e.target.closest(".chip"); if (b) toggleFood(b.dataset.id); });
  $("#portions").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.rm) return toggleFood(b.dataset.rm);
    if (b.dataset.nut) {
      const n = b.dataset.nut; openNut.has(n) ? openNut.delete(n) : openNut.add(n); renderMeal();
      const again = document.querySelector('#portions [data-nut="' + n + '"]'); if (again) again.focus();
      return;
    }
    const id = b.dataset.up || b.dataset.dn || b.dataset.reset; if (!id) return;
    if (b.dataset.reset) { delete adj[id]; delete keep[id]; }
    else {
      // changing one food leaves the others as they are
      lastRows.forEach(r => { if (r.d && r.food.id !== id && !(r.food.id in adj)) keep[r.food.id] = r.d.amount; });
      const f = byId[id], r = lastRows.find(x => x.food.id === id);
      const now = r && r.d ? r.d.amount : 0, s = C.step(f);
      let next = b.dataset.up ? Math.floor(now / s + 1e-6) * s + s : Math.ceil(now / s - 1e-6) * s - s;
      const capAmt = C.capOf(profile, f) * f.qty; // your per-meal limit, in the food's own unit
      capHit = null;
      if (b.dataset.up && next > capAmt + 1e-6) { capHit = id; next = Math.max(now, capAmt); }
      adj[id] = Math.max(0, Math.round(next * 1000) / 1000);
    }
    isSample = false; loggedId = null; $("#ateMsg").textContent = "";
    Store.set({ adj, keep, loggedId });
    renderMeal();
    const again = document.querySelector('#portions [data-' + (b.dataset.up ? "up" : b.dataset.dn ? "dn" : "up") + '="' + id + '"]');
    if (again) again.focus();
  });
  $("#portions").addEventListener("change", e => {
    const s = e.target.closest("[data-show]"); if (!s) return;
    const id = s.dataset.show;
    if (s.value === "native") delete showAs[id]; else showAs[id] = s.value;
    Store.set({ showAs }); renderMeal();
    const again = document.querySelector('#portions [data-show="' + id + '"]'); if (again) again.focus();
  });
  $("#q").addEventListener("input", renderChips);
  $("#onlyHave").addEventListener("change", renderChips);
  $("#mealNotes").addEventListener("click", e => { if (!e.target.closest("#rebalance")) return; keep = {}; loggedId = null; Store.set({ keep, loggedId }); renderMeal(); });
  $("#clearMeal").addEventListener("click", () => { isSample = false; meal = []; adj = {}; keep = {}; loggedId = null; $("#ateMsg").textContent = ""; Store.set({ meal, adj, keep, loggedId }); renderChips(); renderMeal(); });

  // ---------- food log ----------
  const pad = n => String(n).padStart(2, "0");
  function dayKey(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function fromKey(k) { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); }
  function shift(k, n) { const d = fromKey(k); d.setDate(d.getDate() + n); return dayKey(d); }
  function saveLog() {
    setTimeout(() => { renderReport(); renderPatterns(); }, 0);
    const cut = shift(dayKey(new Date()), -90); // keep about three months
    log = log.filter(m => m.date >= cut);
    if (loggedId && !log.some(m => m.id === loggedId)) loggedId = null;
    Store.set({ log, loggedId });
    renderBg();
  }
  $("#ateIt").addEventListener("click", () => {
    const rows = lastRows.filter(r => r.d);
    if (!rows.length) { $("#ateMsg").textContent = "Pick some foods first."; return; }
    const now = new Date(), day = planKey();
    loggedId = "m" + now.getTime().toString(36);
    log = log.concat({ id: loggedId, date: day, time: pad(now.getHours()) + ":" + pad(now.getMinutes()), items: rows.map(C.logItem) });
    saveLog();
    logDay = day;
    $("#ateMsg").innerHTML = "Saved to " + esc(dayName(day)) + "'s log. <a href=\"#log\">See " + esc(dayName(day)) + "'s totals</a>";
    renderMeal(); renderLog();
  });
  let logDay = dayKey(new Date());
  function bar(c) {
    const pct = c.lim > 0 ? Math.min(100, (c.v / c.lim) * 100) : (c.v > 0 ? 100 : 0);
    const num = ["mg", "g", "cal"].includes(c.unit);
    const v = num ? fmt(c.v) : C.frac(Math.round(c.v * 4) / 4);
    const lim = num ? fmt(c.lim) : C.frac(c.lim);
    if (c.goal) { const met = c.v >= c.lim - 1e-6; return '<div class="lrow goal' + (met ? " met" : "") + '"><span class="ll">' + esc(c.label) + '</span><span class="lv">' + (c.v ? v : "0") + " of " + lim + " " + esc(c.unit) + (met ? " · goal met" : " · " + C.frac(Math.round((c.lim - c.v) * 4) / 4) + " to go") + '</span><span class="lb"><span style="width:' + pct.toFixed(0) + '%"></span></span></div>'; }
    if (c.nolimit) return '<div class="lrow"><span class="ll">' + esc(c.label) + '</span><span class="lv">' + (num ? fmt(c.v) : C.frac(Math.round(c.v * 4) / 4)) + " " + esc(c.unit) + " (no limit set)</span></div>";
    return '<div class="lrow' + (c.over ? " over" : "") + '"><span class="ll">' + esc(c.label) + '</span><span class="lv">' + (c.v ? v : "0") + " of " + lim + " " + esc(c.unit) + (c.over ? " · over" : "") +
      '</span><span class="lb"><span style="width:' + pct.toFixed(0) + '%"></span></span></div>';
  }
  function renderLog() {
    $("#logDate").value = logDay;
    const meals = log.filter(m => m.date === logDay).sort((a, b) => a.time < b.time ? -1 : 1);
    $("#logMeals").innerHTML = meals.map(m => {
      const t = C.sumItems(m.items);
      return '<li><div class="lmh"><b><input type="time" class="ltime" data-ltime="' + esc(m.id) + '" value="' + esc(m.time) + '" aria-label="Time you ate this" title="Change the time you ate this"><input type="date" class="ldate" data-ldate="' + esc(m.id) + '" value="' + esc(m.date) + '" max="' + dayKey(new Date()) + '" aria-label="Day you ate this" title="Change the day you ate this">' + (m.snack ? '<span class="snacktag">snack</span>' : m.drink ? '<span class="snacktag">drink</span>' : m.fav ? '<span class="snacktag">' + esc(m.fav) + "</span>" : "") + "</b><span>" + fmt(t.kcal) + ' cal</span>' + (!m.drink && m.items.some(i => byId[i.id]) ? '<button type="button" class="reset" data-ledit="' + esc(m.id) + '">Change</button>' : "") + '<button type="button" class="reset" data-unlog="' + esc(m.id) + '">Delete</button></div><ul>' +
        m.items.map(i => "<li>" + esc(i.big || "") + " · " + esc(i.name) + "</li>").join("") + "</ul></li>";
    }).join("") || '<li class="empty">Nothing logged for this day. On Build a meal, press "I ate this" after you eat.</li>';
    const day = C.sumItems(meals.flatMap(m => m.items));
    const E = C.estimate(profile, BASE);
    const d = fromKey(logDay);
    $("#dayTitle").textContent = d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
    const cal = { label: "Calories", v: day.kcal, lim: E.ceiling, unit: "cal", over: day.kcal > E.ceiling };
    const carbOn = profile.diabetes || profile.carbLimit;
    const carb = carbOn ? { label: "Carbs", v: day.carb, lim: profile.carbCap * profile.meals, unit: "g", over: day.carb > profile.carbCap * profile.meals + 1e-6 } : { label: "Carbs", v: day.carb, lim: 0, unit: "g", over: false, nolimit: true };
    $("#dayTotals").innerHTML = bar(cal) + (meals.length && day.kcal < E.floor ? '<p class="hint">Under ' + fmt(E.floor) + " calories so far.</p>" : "") + bar(carb) + C.dayChecks(profile, day).map(bar).join("");
    const mon = shift(logDay, -((d.getDay() + 6) % 7)), sun = shift(mon, 6);
    const wk = C.sumItems(log.filter(m => m.date >= mon && m.date <= sun).flatMap(m => m.items));
    $("#weekTitle").textContent = "Week of " + fromKey(mon).toLocaleDateString("en-US", { month: "short", day: "numeric" }) + " to " + fromKey(sun).toLocaleDateString("en-US", { month: "short", day: "numeric" });
    const days = [...Array(7)].map((_, i) => shift(mon, i)).map(k => ({ k, kcal: C.sumItems(log.filter(m => m.date === k).flatMap(m => m.items)).kcal }));
    $("#weekTotals").innerHTML = C.weekChecks(profile, wk).map(bar).join("") +
      '<div class="wk">' + days.map(x => '<button type="button" data-day="' + x.k + '"' + (x.k === logDay ? ' aria-current="true"' : "") + "><span>" + fromKey(x.k).toLocaleDateString("en-US", { weekday: "short" }) + "</span><b>" + (x.kcal ? fmt(x.kcal) : "–") + "</b></button>").join("") + "</div>";
  }
  // ---------- snacks ----------
  const SNACK_KEYS = ["kcal", "carb", "pro", "na", "k", "ph", "fat", "sat", "fl"];
  let snackSel = snacks.length ? snacks[0].id : "new";
  function snackText(sn, serv) {
    const r = k => sn[k] * serv;
    return fmt(r("kcal")) + " cal · " + Math.round(r("carb")) + " g carbs · " + (Math.round(r("pro") * 10) / 10) + " g protein · " + fmt(r("na")) + " mg sodium · " + fmt(r("k")) + " mg potassium · " + fmt(r("ph")) + " mg phosphorus · " + (Math.round(r("fat") * 10) / 10) + " g fat" + (sn.fl ? " · " + C.frac(Math.round(sn.fl * serv * 4) / 4) + " cup fluid" : "") + (sn.sweet ? " · " + C.frac(Math.round(serv * 4) / 4) + " sweet" + (serv > 1 ? "s" : "") : "");
  }
  function snackPreview() {
    const sn = snacks.find(x => x.id === snackSel);
    if (!sn) { $("#snackPreview").textContent = "Fill in the label facts below and save, then log it."; return; }
    const raw = $("#snackAmt").value.trim(), amt = raw ? parseAmt(raw) : sn.qty;
    $("#snackPreview").textContent = amt > 0 ? (raw ? "" : "One label serving (" + C.frac(sn.qty) + " " + sn.unit + "): ") + snackText(sn, amt / sn.qty) : "Type how much, like 1/2 or 8.";
    if (amt > 0) { const it = { group: sn.sweet ? "sweet" : "snack", serv: amt / sn.qty }; SNACK_KEYS.forEach(k => { it[k] = sn[k] * amt / sn.qty; }); const w = addWarn(logDay, [it], "Logging this would put you").filter(x => !/already/.test(x)); if (w.length) $("#snackPreview").innerHTML = esc($("#snackPreview").textContent) + warnHtml(w); }
  }
  function fillSnackForm() {
    const f = $("#snackForm"), sn = snacks.find(x => x.id === snackSel);
    f.reset();
    if (sn) { f.name.value = sn.name; f.qty.value = C.frac(sn.qty); f.unit.value = sn.unit; SNACK_KEYS.forEach(k => { f[k].value = sn[k] ? Math.round(sn[k] * 10) / 10 : ""; }); f.sweet.checked = !!sn.sweet; }
    $("#snackDel").hidden = !sn;
    $("#snackEditSum").textContent = sn ? "Change this snack's label facts" : "New snack: enter its label facts";
    if (!sn) $("#snackEdit").open = true;
  }
  function renderSnacks() {
    if (snackSel !== "new" && !snacks.some(x => x.id === snackSel)) snackSel = snacks.length ? snacks[0].id : "new";
    $("#snackPick").innerHTML = snacks.map(x => '<option value="' + esc(x.id) + '">' + esc(x.name) + "</option>").join("") + '<option value="new">+ New snack…</option>';
    $("#snackPick").value = snackSel;
    const sn = snacks.find(x => x.id === snackSel);
    $("#snackUnit").textContent = sn ? sn.unit : "";
    $("#snackAmt").placeholder = sn ? C.frac(sn.qty) : "";
    $("#snackAmt").disabled = $("#snackLog").disabled = !sn;
    fillSnackForm(); snackPreview();
  }
  $("#snackPick").addEventListener("change", e => { snackSel = e.target.value; $("#snackAmt").value = ""; $("#snackMsg").textContent = ""; renderSnacks(); if (snackSel === "new") $("#snackForm").name.focus(); });
  $("#snackAmt").addEventListener("input", snackPreview);
  $("#snackForm").addEventListener("submit", e => {
    e.preventDefault();
    const f = e.target, qty = parseAmt(f.qty.value), name = f.name.value.trim().slice(0, 60), unit = f.unit.value.trim().slice(0, 20);
    if (!name || !(qty > 0) || !unit) { $("#snackMsg").textContent = "Please fill in the name, serving size (like 1/2) and what it's measured in."; return; }
    const sn = { id: snackSel !== "new" ? snackSel : "sn_" + Date.now().toString(36), name, qty, unit, sweet: f.sweet.checked };
    SNACK_KEYS.forEach(k => { const n = parseFloat(f[k].value); sn[k] = n >= 0 ? n : 0; });
    snacks = snackSel !== "new" ? snacks.map(x => x.id === sn.id ? sn : x) : snacks.concat(sn);
    snackSel = sn.id; Store.set({ snacks });
    $("#snackEdit").open = false; $("#snackMsg").textContent = name + " saved to your snacks.";
    renderSnacks();
  });
  $("#snackDel").addEventListener("click", () => {
    const sn = snacks.find(x => x.id === snackSel); if (!sn) return;
    snacks = snacks.filter(x => x.id !== sn.id); Store.set({ snacks });
    $("#snackMsg").textContent = sn.name + " removed from your snacks. Snacks you already logged stay in your log.";
    snackSel = snacks.length ? snacks[0].id : "new"; renderSnacks();
  });
  $("#snackLog").addEventListener("click", () => {
    const sn = snacks.find(x => x.id === snackSel); if (!sn) return;
    const raw = $("#snackAmt").value.trim(), amt = raw ? parseAmt(raw) : sn.qty;
    if (!(amt > 0)) { $("#snackMsg").textContent = "I couldn't read how much. Type a number like 1/2 or 8."; return; }
    const serv = amt / sn.qty, now = new Date();
    const item = { id: sn.id, name: sn.name, group: sn.sweet ? "sweet" : "snack", big: C.frac(Math.round(amt * 100) / 100) + " " + sn.unit, serv, amount: amt, unit: sn.unit };
    SNACK_KEYS.forEach(k => { item[k] = sn[k] * serv; });
    const warn = addWarn(logDay, [item], "This snack put you");
    log = log.concat({ id: "s" + now.getTime().toString(36), date: logDay, time: pad(now.getHours()) + ":" + pad(now.getMinutes()), snack: true, items: [item] });
    saveLog();
    $("#snackMsg").textContent = item.big + " " + sn.name.toLowerCase() + " logged" + (logDay === dayKey(now) ? " for today." : " for " + fromKey(logDay).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" }) + ".");
    $("#snackMsg").innerHTML = esc($("#snackMsg").textContent) + warnHtml(warn);
    $("#snackAmt").value = ""; snackPreview();
    renderLog(); renderMeal();
  });

  // ---------- drinks ----------
  $("#drinkType").addEventListener("change", e => { const a = e.target.value === "Alcohol"; $("#drinkUnit").hidden = a; $("#drinkAmt").placeholder = a ? "1 drink" : "1"; });
  $("#drinkLog").addEventListener("click", () => {
    const raw = $("#drinkAmt").value.trim(), amt = raw ? parseAmt(raw) : 1, u = $("#drinkUnit").value;
    if (!(amt > 0)) { $("#drinkMsg").textContent = "I couldn't read how much. Type a number like 1 or 1/2."; return; }
    const type = $("#drinkType").value, now = new Date(), alc = type === "Alcohol" ? amt : 0;
    const cups = alc ? 0 : u === "oz" ? amt / 8 : u === "ml" ? amt / 240 : amt;
    const big = C.frac(Math.round(amt * 100) / 100) + " " + (alc ? (amt > 1 ? "drinks" : "drink") : u === "cup" ? (amt > 1 ? "cups" : "cup") : u === "ml" ? "mL" : "oz");
    const ditem = { id: "drink", name: type, group: "fluid", big, serv: 0, amount: cups, unit: "cup", kcal: 0, carb: 0, na: 0, k: 0, ph: 0, pro: 0, fat: 0, sat: 0, fl: cups, alc };
    const dwarn = addWarn(logDay, [ditem], "This drink put you");
    log = log.concat({ id: "d" + now.getTime().toString(36), date: logDay, time: pad(now.getHours()) + ":" + pad(now.getMinutes()), drink: true, items: [ditem] });
    saveLog(); $("#drinkAmt").value = "";
    $("#drinkMsg").innerHTML = esc(big + " " + type.toLowerCase() + " logged" + (logDay === dayKey(now) ? " for today." : " for " + fromKey(logDay).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" }) + ".")) + warnHtml(dwarn.filter(w => !/already/.test(w)));
    renderLog(); renderMeal();
  });

  // Save time/date edits quietly while the box is in use (Chrome fires "change" after each part,
  // so redrawing then would throw the cursor out); redraw once the box loses focus.
  let tbEdit = null; // set once a time/date box has saved a change; cleared when the list redraws
  $("#logMeals").addEventListener("change", e => {
    const ti = e.target.closest("[data-ltime]"), di = e.target.closest("[data-ldate]");
    if (ti && /^\d\d:\d\d/.test(ti.value)) log = log.map(m => m.id === ti.dataset.ltime ? Object.assign({}, m, { time: ti.value.slice(0, 5) }) : m);
    else if (di && /^\d{4}-\d\d-\d\d$/.test(di.value) && di.value <= dayKey(new Date())) log = log.map(m => m.id === di.dataset.ldate ? Object.assign({}, m, { date: di.value }) : m);
    else return;
    saveLog(); tbEdit = tbEdit || {};
    if (di) tbEdit.day = di.value;
  });
  function finishLogEdit() {
    if (!tbEdit) return;
    if (tbEdit.day) logDay = tbEdit.day;
    tbEdit = null; renderLog(); renderMeal();
  }
  // Redraw once focus has left every time/date box, so moving from time to date with Tab keeps working.
  $("#logMeals").addEventListener("focusout", e => { if (e.target.closest("[data-ltime],[data-ldate]")) setTimeout(() => { const a = document.activeElement; if (!(a && $("#logMeals").contains(a) && a.closest("[data-ltime],[data-ldate]"))) finishLogEdit(); }, 0); });
  $("#logMeals").addEventListener("keydown", e => { if (e.key === "Enter" && e.target.closest("[data-ltime],[data-ldate]")) { e.preventDefault(); e.target.blur(); } });
  // change a logged meal: open it on Build a meal, then save the new foods back into the same log entry
  function showEditBar() {
    if (logEdit && !log.some(m => m.id === logEdit.id)) { logEdit = null; Store.set({ logEdit: null }); }
    const m = logEdit && log.find(x => x.id === logEdit.id);
    $("#editBar").hidden = !m; $("#ateIt").hidden = !!m;
    if (m) $("#editText").textContent = "Changing your " + (m.snack ? "snack" : "meal") + " from " + niceDate(m.date, { weekday: "short", month: "short", day: "numeric" }) + " at " + clock(m.time) + ". Swap foods, add or remove foods, or change amounts, then save.";
  }
  $("#logMeals").addEventListener("click", e => {
    const b = e.target.closest("[data-ledit]"); if (!b) return;
    const m = log.find(x => x.id === b.dataset.ledit); if (!m) return;
    const items = m.items.filter(i => byId[i.id]);
    isSample = false; meal = [...new Set(items.map(i => i.id))]; adj = {}; keep = {};
    items.forEach(i => { adj[i.id] = Math.round(((adj[i.id] || 0) + (+i.amount || (+i.serv || 0) * byId[i.id].qty)) * 1000) / 1000; });
    logEdit = { id: m.id }; loggedId = null;
    Store.set({ meal, adj, keep, loggedId, logEdit });
    renderChips(); renderMeal(); showEditBar(); location.hash = "meal"; window.scrollTo(0, 0);
    $("#ateMsg").textContent = m.items.length > items.length ? "Some items in this entry aren't on the food list any more, so they'll be left out." : "";
  });
  $("#editSave").addEventListener("click", () => {
    const m = logEdit && log.find(x => x.id === logEdit.id); if (!m) { showEditBar(); return; }
    const rows = lastRows.filter(r => r.d);
    if (!rows.length) { $("#ateMsg").textContent = "The plate is empty. Add a food, or delete the meal on My log instead."; return; }
    log = log.map(x => x.id === m.id ? Object.assign({}, x, { items: rows.map(C.logItem) }) : x);
    loggedId = m.id; logEdit = null; Store.set({ logEdit: null }); saveLog(); logDay = m.date;
    showEditBar(); renderMeal(); renderLog();
    $("#ateMsg").innerHTML = "Saved your changes to " + esc(dayName(m.date)) + "'s log. <a href=\"#log\">See the totals</a>";
  });
  $("#editCancel").addEventListener("click", () => { logEdit = null; Store.set({ logEdit: null }); showEditBar(); renderMeal(); $("#ateMsg").textContent = "Stopped. Your log wasn't changed."; });
  $("#logMeals").addEventListener("click", e => { const b = e.target.closest("[data-unlog]"); if (!b) return; log = log.filter(m => m.id !== b.dataset.unlog); saveLog(); renderLog(); renderMeal(); });
  $("#weekTotals").addEventListener("click", e => { const b = e.target.closest("[data-day]"); if (b) { logDay = b.dataset.day; renderLog(); } });
  $("#logDate").addEventListener("change", e => { if (e.target.value) { logDay = e.target.value; renderLog(); } });
  $("#dayPrev").addEventListener("click", () => { logDay = shift(logDay, -1); renderLog(); });
  $("#dayNext").addEventListener("click", () => { logDay = shift(logDay, 1); renderLog(); });
  $("#dayToday").addEventListener("click", () => { logDay = dayKey(new Date()); renderLog(); });

  // ---------- weight ----------
  const wForm = $("#wForm");
  const niceDate = (k, o) => fromKey(k).toLocaleDateString("en-US", o || { month: "short", day: "numeric" });
  const r1 = n => Math.round(n * 10) / 10;
  let wPts = [];
  function renderWeight() {
    if (!wForm.date.value) wForm.date.value = dayKey(new Date());
    const w = weights.slice().sort((a, b) => a.date < b.date ? -1 : 1);
    const goal = profile.goalLb;
    if (!w.length) {
      $("#wSummary").innerHTML = '<p class="hint">No weigh-ins yet. Your plan uses ' + fmt(profile.weightLb) + " lb from My plan. Save your first weigh-in to start the chart.</p>";
      $("#wChart").innerHTML = ""; $("#wList").innerHTML = ""; $("#wWeeks").innerHTML = '<tr><td colspan="4">No weigh-ins yet.</td></tr>'; wPts = []; return;
    }
    const first = w[0], last = w[w.length - 1], startW = startWeight(w);
    const lost = startW - last.lb, toGo = Math.max(0, last.lb - goal);
    const back = w.filter(x => x.date >= shift(last.date, -28) && x.date < last.date);
    let rate = null;
    if (back.length) { const a = back[0], days = (fromKey(last.date) - fromKey(a.date)) / 864e5; if (days >= 6) rate = (a.lb - last.lb) / days * 7; }
    const next = shift(last.date, 7);
    const stat = (l, v) => "<div><span>" + l + "</span><b>" + v + "</b></div>";
    $("#wSummary").innerHTML = '<div class="wstats">' + stat("Now", r1(last.lb) + " lb") + stat(lost >= 0 ? "Lost since start" : "Gained since start", r1(Math.abs(lost)) + " lb") + stat("To goal", r1(toGo) + " lb") +
      (rate != null ? stat("Per week lately", (rate >= 0 ? "−" : "+") + C.frac(Math.round(Math.abs(rate) * 4) / 4) + " lb") : "") + "</div>" +
      '<p class="hint">Starting weight ' + r1(startW) + " lb" + (profile.startLb ? " (from My plan)" : " (your first weigh-in)") + '. Next weigh-in: ' + niceDate(next, { weekday: "long", month: "short", day: "numeric" }) + ". Your plan uses " + fmt(profile.weightLb) + " lb.</p>";
    // chart: one line, goal as a dashed reference line
    const W = 640, H = 260, L = 48, R = 16, T = 16, B = 30;
    const t0 = fromKey(first.date).getTime(), t1 = Math.max(fromKey(last.date).getTime(), t0 + 7 * 864e5);
    const lo = Math.floor((Math.min(goal, ...w.map(x => x.lb)) - 5) / 10) * 10, hi = Math.ceil((Math.max(...w.map(x => x.lb)) + 5) / 10) * 10;
    const X = d => L + (fromKey(d).getTime() - t0) / (t1 - t0) * (W - L - R), Y = v => T + (hi - v) / (hi - lo) * (H - T - B);
    const stepV = Math.max(10, Math.ceil((hi - lo) / 5 / 10) * 10);
    let g = "";
    for (let v = Math.ceil(lo / stepV) * stepV; v <= hi; v += stepV) g += '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text class="ax" x="' + (L - 6) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + v + "</text>";
    g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(goal) + '" y2="' + Y(goal) + '" stroke="var(--accent)" stroke-width="2" stroke-dasharray="6 5"/><text class="ax" x="' + (W - R) + '" y="' + (Y(goal) - 6) + '" text-anchor="end">Goal ' + fmt(goal) + " lb</text>";
    g += '<text class="ax" x="' + L + '" y="' + (H - 8) + '">' + niceDate(first.date) + '</text><text class="ax" x="' + (W - R) + '" y="' + (H - 8) + '" text-anchor="end">' + niceDate(last.date) + "</text>";
    wPts = w.map(x => ({ x: X(x.date), y: Y(x.lb), d: x }));
    if (wPts.length > 1) g += '<polyline fill="none" stroke="var(--on)" stroke-width="2" stroke-linejoin="round" points="' + wPts.map(p => p.x.toFixed(1) + "," + p.y.toFixed(1)).join(" ") + '"/>';
    g += wPts.map(p => '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="4.5" fill="var(--on)" stroke="var(--card)" stroke-width="2"/>').join("");
    g += '<circle id="wHi" r="7" fill="none" stroke="var(--ink)" stroke-width="2" visibility="hidden"/>';
    const svg = $("#wChart"); svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.innerHTML = g;
    svg.setAttribute("aria-label", "Weight from " + fmt(first.lb) + " lb on " + niceDate(first.date) + " to " + fmt(last.lb) + " lb on " + niceDate(last.date) + ". Goal " + fmt(goal) + " lb.");
    // week by week, Monday to Sunday, newest first
    const monOf = k => shift(k, -((fromKey(k).getDay() + 6) % 7)), weeks = [];
    for (let m = monOf(first.date), cur = monOf(dayKey(new Date())); m <= cur; m = shift(m, 7)) weeks.push(m);
    const ch = n => (n > 0.05 ? "lost " : n < -0.05 ? "gained " : "") + (Math.abs(n) < 0.05 ? "no change" : r1(Math.abs(n)) + " lb");
    $("#wWeeks").innerHTML = weeks.reverse().slice(0, 104).map(m => {
      const sun = shift(m, 6), wl = weekLoss(w, m, sun), label = niceDate(m) + " to " + niceDate(sun);
      if (!wl) return "<tr><td>" + label + '</td><td class="n" colspan="3">no weigh-in</td></tr>';
      return "<tr><td>" + label + '</td><td class="n">' + r1(wl.last.lb) + ' lb</td><td class="n' + (wl.lost < -0.05 ? " over" : "") + '">' + ch(wl.lost) + '</td><td class="n">' + ch(startW - wl.last.lb) + "</td></tr>";
    }).join("");
    $("#wList").innerHTML = w.slice().reverse().map(x => "<li><span>" + niceDate(x.date, { weekday: "short", month: "short", day: "numeric", year: "numeric" }) + "</span><b>" + r1(x.lb) + ' lb</b><button type="button" class="reset" data-wdel="' + x.date + '">Delete</button></li>').join("");
  }
  $("#wChart").addEventListener("pointermove", e => {
    if (!wPts.length) return;
    const r = e.currentTarget.getBoundingClientRect(), sx = (e.clientX - r.left) * (640 / r.width);
    const p = wPts.reduce((a, b) => Math.abs(b.x - sx) < Math.abs(a.x - sx) ? b : a);
    const hiC = $("#wHi"); hiC.setAttribute("cx", p.x); hiC.setAttribute("cy", p.y); hiC.setAttribute("visibility", "visible");
    const tip = $("#wTip"); tip.hidden = false; tip.textContent = niceDate(p.d.date) + ": " + r1(p.d.lb) + " lb";
    tip.style.left = (p.x * r.width / 640) + "px"; tip.style.top = (p.y * r.width / 640) + "px";
  });
  $("#wChart").addEventListener("pointerleave", () => { $("#wTip").hidden = true; const h = $("#wHi"); if (h) h.setAttribute("visibility", "hidden"); });
  function useLatestWeight() {
    const last = weights.slice().sort((a, b) => a.date < b.date ? -1 : 1).pop();
    if (last && Math.abs(last.lb - profile.weightLb) > 0.01) { profile = C.normalize(Object.assign({}, profile, { weightLb: last.lb })); return true; }
    return false;
  }
  wForm.addEventListener("submit", e => {
    e.preventDefault();
    const lb = parseFloat(wForm.lb.value.replace(",", ".")), date = wForm.date.value;
    if (!(lb >= 80 && lb <= 900) || !date) { $("#wMsg").textContent = "Type your weight in pounds, like 352.5."; return; }
    weights = weights.filter(x => x.date !== date).concat({ date, lb: r1(lb) });
    const changed = useLatestWeight();
    Store.set(changed ? { weights, profile } : { weights });
    wForm.lb.value = "";
    $("#wMsg").textContent = "Saved " + r1(lb) + " lb for " + niceDate(date) + "." + (changed ? " Your calories and portions now use this weight." : "");
    fillForm(); renderAll();
  });
  $("#wList").addEventListener("click", e => {
    const b = e.target.closest("[data-wdel]"); if (!b) return;
    weights = weights.filter(x => x.date !== b.dataset.wdel);
    const changed = useLatestWeight(); Store.set(changed ? { weights, profile } : { weights }); fillForm(); renderAll();
  });

  // ---------- medicines and daily check ----------
  // meds: [{id, name, dose, times (0 = only when needed), note, kpill}]; medTaken: [{id, date, med, n}]; checks: [{date, swell, sys, dia, pulse, note}]
  const cleanMeds = a => (Array.isArray(a) ? a.filter(x => x && x.id && x.name) : []);
  let meds = cleanMeds(st.meds);
  let medTaken = Array.isArray(st.medTaken) ? st.medTaken.filter(x => x && x.id && x.date && x.med) : [];
  let checks = Array.isArray(st.checks) ? st.checks.filter(x => x && x.date) : [];
  let medDay = dayKey(new Date()), medSel = null;
  const SWELL = ["None", "Mild", "Moderate", "Bad"];
  const doseWord = (m, n) => m.times === 1 ? "Taken" : m.times === 2 ? ["Morning", "Evening"][n] : m.times === 3 ? ["Morning", "Midday", "Evening"][n] : ["Dose 1", "Dose 2", "Dose 3", "Dose 4"][n];
  const takenId = (d, m, n) => d + "|" + m + "|" + n;
  function renderMeds() {
    $("#medDay").value = medDay; $("#medDay").max = dayKey(new Date());
    const day = medTaken.filter(x => x.date === medDay);
    const sched = meds.filter(m => m.times > 0), need = sched.reduce((s, m) => s + m.times, 0);
    const got = day.filter(x => sched.some(m => m.id === x.med && x.n < m.times)).length;
    $("#medCount").textContent = !meds.length ? "" : need ? got + " of " + need + " doses taken" + (medDay === dayKey(new Date()) ? " today." : " on " + niceDate(medDay, { weekday: "long", month: "short", day: "numeric" }) + ".") : "";
    $("#medToday").innerHTML = meds.map(m => {
      const n = m.times || 1, boxes = [...Array(n)].map((_, i) => {
        const on = day.some(x => x.id === takenId(medDay, m.id, i));
        return '<label class="medtick"><input type="checkbox" data-take="' + esc(m.id) + '" data-n="' + i + '"' + (on ? " checked" : "") + "> " + (m.times ? doseWord(m, i) : "Took one") + "</label>";
      }).join("");
      return '<li><div class="medname"><b>' + esc(m.name) + "</b>" + (m.dose ? " " + esc(m.dose) : "") + (m.times ? "" : ' <span class="snacktag">when needed</span>') + (m.kpill ? ' <span class="tag">potassium pill</span>' : "") + (m.note ? '<br><small class="srv">' + esc(m.note) + "</small>" : "") + '</div><div class="medboxes">' + boxes + "</div></li>";
    }).join("") || '<li class="empty">No medicines yet. Add each one below, with its dose and how many times a day you take it.</li>';
    $("#medList").innerHTML = meds.map(m => "<li><span><b>" + esc(m.name) + "</b>" + (m.dose ? ", " + esc(m.dose) : "") + ", " + (m.times ? ["", "once a day", "twice a day", "3 times a day", "4 times a day"][m.times] : "only when needed") + '</span><button type="button" class="reset" data-medit="' + esc(m.id) + '">Change</button></li>').join("");
    $("#medKNote").hidden = !meds.some(m => m.kpill);
    renderChecks(); renderPatterns();
  }
  function fillMedForm() {
    const f = $("#medForm"), m = meds.find(x => x.id === medSel);
    f.reset();
    if (m) { f.name.value = m.name; f.dose.value = m.dose || ""; f.times.value = String(m.times); f.note.value = m.note || ""; f.kpill.checked = !!m.kpill; }
    $("#medDel").hidden = !m;
    $("#medEditSum").textContent = m ? "Change " + m.name : "Add a medicine";
  }
  $("#medDay").addEventListener("change", e => { if (/^\d{4}-\d\d-\d\d$/.test(e.target.value)) { medDay = e.target.value; renderMeds(); } });
  $("#medToday").addEventListener("change", e => {
    const b = e.target.closest("[data-take]"); if (!b) return;
    const id = takenId(medDay, b.dataset.take, +b.dataset.n);
    medTaken = medTaken.filter(x => x.id !== id);
    if (b.checked) medTaken = medTaken.concat({ id, date: medDay, med: b.dataset.take, n: +b.dataset.n, at: Date.now() });
    const cut = shift(dayKey(new Date()), -90); medTaken = medTaken.filter(x => x.date >= cut);
    Store.set({ medTaken }); renderMeds(); renderReport();
  });
  $("#medList").addEventListener("click", e => {
    const b = e.target.closest("[data-medit]"); if (!b) return;
    medSel = b.dataset.medit; fillMedForm(); $("#medEdit").open = true; $("#medForm").name.focus();
  });
  $("#medCancel").addEventListener("click", () => { medSel = null; fillMedForm(); $("#medEdit").open = false; });
  $("#medForm").addEventListener("submit", e => {
    e.preventDefault();
    const f = e.target, name = f.name.value.trim().slice(0, 60);
    if (!name) { $("#medMsg").textContent = "Please type the medicine's name."; return; }
    const m = { id: medSel || "md_" + Date.now().toString(36), name, dose: f.dose.value.trim().slice(0, 40), times: Math.max(0, Math.min(4, parseInt(f.times.value, 10) || 0)), note: f.note.value.trim().slice(0, 80), kpill: f.kpill.checked };
    meds = medSel ? meds.map(x => x.id === m.id ? m : x) : meds.concat(m);
    Store.set({ meds }); $("#medMsg").textContent = name + " saved.";
    medSel = null; fillMedForm(); $("#medEdit").open = false; renderMeds();
  });
  $("#medDel").addEventListener("click", () => {
    const m = meds.find(x => x.id === medSel); if (!m) return;
    meds = meds.filter(x => x.id !== m.id); Store.set({ meds });
    $("#medMsg").textContent = m.name + " removed from your list. Days you already ticked stay in your history.";
    medSel = null; fillMedForm(); $("#medEdit").open = false; renderMeds();
  });
  // daily check
  const ckForm = $("#ckForm");
  function fillCheck() {
    const d = ckForm.date.value || dayKey(new Date()), c = checks.find(x => x.date === d) || {}, w = weights.find(x => x.date === d);
    ckForm.date.value = d; ckForm.date.max = dayKey(new Date());
    ckForm.lb.value = w ? r1(w.lb) : ""; ckForm.swell.value = c.swell != null ? String(c.swell) : "";
    ckForm.sys.value = c.sys || ""; ckForm.dia.value = c.dia || ""; ckForm.pulse.value = c.pulse || ""; ckForm.note.value = c.note || "";
  }
  ckForm.date.addEventListener("change", () => { $("#ckMsg").textContent = ""; fillCheck(); });
  ckForm.addEventListener("submit", e => {
    e.preventDefault();
    const date = ckForm.date.value; if (!date) return;
    const num = (v, lo, hi) => { const n = parseFloat(String(v).replace(",", ".")); return n >= lo && n <= hi ? n : null; };
    const lbRaw = ckForm.lb.value.trim(), lb = lbRaw ? num(lbRaw, 80, 900) : null;
    const sys = ckForm.sys.value.trim() ? num(ckForm.sys.value, 60, 260) : null, dia = ckForm.dia.value.trim() ? num(ckForm.dia.value, 30, 160) : null;
    if (lbRaw && lb == null) { $("#ckMsg").textContent = "Type your weight in pounds, like 352.5."; return; }
    if ((ckForm.sys.value.trim() || ckForm.dia.value.trim()) && (sys == null || dia == null)) { $("#ckMsg").textContent = "Type both blood pressure numbers, like 128 / 78."; return; }
    const c = { date };
    if (ckForm.swell.value !== "") c.swell = +ckForm.swell.value;
    if (sys != null) { c.sys = Math.round(sys); c.dia = Math.round(dia); }
    const pulse = ckForm.pulse.value.trim() ? num(ckForm.pulse.value, 25, 220) : null; if (pulse != null) c.pulse = Math.round(pulse);
    const note = ckForm.note.value.trim().slice(0, 100); if (note) c.note = note;
    checks = checks.filter(x => x.date !== date); if (Object.keys(c).length > 1) checks = checks.concat(c);
    const patch = { checks };
    let changed = false;
    if (lb != null) { weights = weights.filter(x => x.date !== date).concat({ date, lb: r1(lb) }); changed = useLatestWeight(); patch.weights = weights; if (changed) patch.profile = profile; }
    Store.set(patch);
    $("#ckMsg").textContent = "Saved for " + niceDate(date) + "." + (changed ? " Your calories and portions now use this weight." : "");
    if (changed) fillForm();
    renderAll();
  });
  $("#ckList").addEventListener("click", e => {
    const b = e.target.closest("[data-ckedit]"); if (!b) return;
    ckForm.date.value = b.dataset.ckedit; fillCheck(); ckForm.scrollIntoView({ block: "start" });
  });
  function renderChecks() {
    if (!ckForm.date.value || document.activeElement === null || !ckForm.contains(document.activeElement)) fillCheck();
    const today = dayKey(new Date()), days = [...Array(14)].map((_, i) => shift(today, -i));
    const wOf = d => weights.find(x => x.date === d), prevW = d => weights.filter(x => x.date < d).sort((a, b) => a.date < b.date ? 1 : -1)[0];
    $("#ckList").innerHTML = days.map(d => {
      const c = checks.find(x => x.date === d) || {}, w = wOf(d), p = w && prevW(d);
      const diff = w && p && p.date >= shift(d, -1) ? w.lb - p.lb : null;
      if (!w && !checks.some(x => x.date === d)) return "";
      return "<tr><td>" + niceDate(d, { weekday: "short", month: "short", day: "numeric" }) + '</td><td class="n' + (diff != null && diff >= 2 ? " over" : "") + '">' + (w ? r1(w.lb) + " lb" + (diff != null && Math.abs(diff) >= 0.1 ? " (" + (diff > 0 ? "+" : "−") + r1(Math.abs(diff)) + ")" : "") : "") + "</td><td>" + (c.swell != null ? SWELL[c.swell] : "") + (c.note ? ' <small class="srv">' + esc(c.note) + "</small>" : "") + '</td><td class="n">' + (c.sys ? c.sys + "/" + c.dia : "") + '</td><td class="n">' + (c.pulse || "") + '</td><td><button type="button" class="reset" data-ckedit="' + d + '">Change</button></td></tr>';
    }).join("") || '<tr><td colspan="6" class="empty">Nothing saved yet.</td></tr>';
    // quick summary: weight change this week, blood pressure average
    const wk = shift(today, -6), ws = weights.filter(x => x.date >= shift(today, -7)).sort((a, b) => a.date < b.date ? -1 : 1);
    const bp = checks.filter(x => x.date >= wk && x.sys);
    const lines = [];
    if (ws.length >= 2) { const ch = ws[ws.length - 1].lb - ws[0].lb; lines.push("Weight " + (ch >= 0 ? "up " : "down ") + r1(Math.abs(ch)) + " lb since " + niceDate(ws[0].date) + "."); }
    if (bp.length) lines.push("Blood pressure average this week " + Math.round(bp.reduce((s, x) => s + x.sys, 0) / bp.length) + "/" + Math.round(bp.reduce((s, x) => s + x.dia, 0) / bp.length) + " (" + bp.length + " reading" + (bp.length > 1 ? "s" : "") + ").");
    $("#ckSummary").innerHTML = lines.map(l => '<p class="sub">' + esc(l) + "</p>").join("");
  }

  // ---------- patterns chart: weight, swelling, sodium and missed doses on one shared day axis ----------
  let patDays = 30;
  function patData() {
    const today = dayKey(new Date()), days = [...Array(patDays)].map((_, i) => shift(today, i - patDays + 1));
    const sched = meds.filter(m => m.times > 0);
    const made = m => { const t = parseInt(String(m.id).replace(/^md_/, ""), 36); return t > 1e12 ? dayKey(new Date(t)) : ""; };
    return days.map(d => {
      const w = weights.find(x => x.date === d), c = checks.find(x => x.date === d);
      const items = log.filter(m => m.date === d).flatMap(m => m.items);
      const on = sched.filter(m => made(m) <= d);
      const need = on.reduce((s, m) => s + m.times, 0);
      const got = medTaken.filter(x => x.date === d && on.some(m => m.id === x.med && x.n < m.times)).length;
      return { d, w: w ? w.lb : null, sw: c && c.swell != null ? c.swell : null, na: items.length ? C.sumItems(items).na : null, miss: need ? need - got : null, need };
    });
  }
  function renderPatterns() {
    const svg = $("#patChart"); if (!svg) return;
    const data = patData(), W = Math.round(Math.max(300, Math.min(900, svg.clientWidth || svg.parentNode.clientWidth || 640))), L = 58, R = 14, PH = 64, GAP = 34, n = data.length, bw = (W - L - R) / n;
    const xc = i => L + bw * i + bw / 2;
    const panels = [
      { key: "w", title: "Weight, lb", kind: "line", color: "var(--pat-w)" },
      { key: "sw", title: "Swelling", kind: "bar", color: "var(--pat-sw)", max: 3, ticks: [[0, "None"], [3, "Bad"]] },
      { key: "na", title: "Sodium, mg · limit " + fmt(profile.sodiumCap) + " (dashed)", kind: "bar", color: "var(--pat-na)", limit: profile.sodiumCap },
      { key: "miss", title: "Missed doses", kind: "bar", color: "var(--pat-miss)" },
    ];
    let y0 = 8, h = "";
    panels.forEach(p => {
      const vals = data.map(x => x[p.key]).filter(v => v != null);
      const top = y0 + 22, bot = top + PH;
      h += '<text class="pt" x="4" y="' + (y0 + 14) + '">' + p.title + "</text>";
      h += '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + bot + '" y2="' + bot + '"/>';
      if (!vals.length) { h += '<text class="ax" x="' + (L + 8) + '" y="' + (top + PH / 2 + 5) + '">' + (p.key === "miss" ? (meds.some(m => m.times > 0) ? "No doses due yet" : "No medicines added yet") : "Nothing saved yet") + "</text>"; }
      else if (p.kind === "line") {
        let lo = Math.min(...vals), hi = Math.max(...vals); if (hi - lo < 4) { const m = (hi + lo) / 2; lo = m - 2; hi = m + 2; }
        const y = v => bot - 4 - (v - lo) / (hi - lo) * (PH - 8);
        h += '<text class="ax" x="' + (L - 6) + '" y="' + (y(hi) + 5) + '" text-anchor="end">' + fmt(hi) + '</text><text class="ax" x="' + (L - 6) + '" y="' + (y(lo) + 5) + '" text-anchor="end">' + fmt(lo) + "</text>";
        const pts = data.map((x, i) => x.w != null ? [xc(i), y(x.w)] : null).filter(Boolean);
        h += '<polyline fill="none" stroke="' + p.color + '" stroke-width="2" stroke-linejoin="round" points="' + pts.map(q => q.map(v => v.toFixed(1)).join(",")).join(" ") + '"/>';
        h += pts.map(q => '<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="4" fill="' + p.color + '" stroke="var(--card)" stroke-width="2"/>').join("");
      } else {
        const hi = Math.max(p.max || 0, ...vals, p.limit && p.key === "na" ? p.limit : 0, 1);
        const y = v => bot - v / hi * PH;
        if (p.ticks) p.ticks.forEach(([v, t]) => { h += '<text class="ax" x="' + (L - 6) + '" y="' + (y(v) + (v ? 10 : 0)) + '" text-anchor="end">' + t + "</text>"; });
        else h += '<text class="ax" x="' + (L - 6) + '" y="' + (y(hi) + 10) + '" text-anchor="end">' + fmt(hi) + '</text><text class="ax" x="' + (L - 6) + '" y="' + bot + '" text-anchor="end">0</text>';
        data.forEach((x, i) => {
          const v = x[p.key]; if (v == null) return;
          const over = p.limit && v > p.limit, hh = Math.max(v ? 3 : 0, bot - y(v)), bx = L + bw * i + 1, ww = Math.max(1, bw - 2);
          if (!v) { h += '<rect x="' + bx.toFixed(1) + '" y="' + (bot - 2) + '" width="' + ww.toFixed(1) + '" height="2" fill="var(--mute)" opacity=".5"/>'; return; }
          h += '<rect x="' + bx.toFixed(1) + '" y="' + (bot - hh).toFixed(1) + '" width="' + ww.toFixed(1) + '" height="' + hh.toFixed(1) + '" rx="' + Math.min(4, ww / 2).toFixed(1) + '" fill="' + (over ? "var(--pat-over)" : p.color) + '"/>';
        });
        if (p.limit) h += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(p.limit).toFixed(1) + '" y2="' + y(p.limit).toFixed(1) + '" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="5 4"/>';
      }
      y0 = bot + GAP - 22 + 12;
    });
    // day labels: first, middle, last, plus Mondays when there is room
    const lab = data.map((x, i) => (i === 0 || i === n - 1 || (fromKey(x.d).getDay() === 1 && bw * 7 >= 60 && i > 2 && i < n - 3)) ? '<text class="ax" x="' + xc(i).toFixed(1) + '" y="' + (y0 + 6) + '" text-anchor="middle">' + niceDate(x.d) + "</text>" : "").join("");
    const H = y0 + 14;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.innerHTML = h + lab + '<line id="patHi" x1="0" x2="0" y1="8" y2="' + (y0 - 10) + '" stroke="var(--mute)" stroke-width="1" visibility="hidden"/><rect x="' + L + '" y="0" width="' + (W - L - R) + '" height="' + H + '" fill="transparent"/>';
    svg._pat = { data, L, bw, W, H };
    // table view for screen readers and anyone who prefers numbers
    $("#patTable").innerHTML = data.slice().reverse().filter(x => x.w != null || x.sw != null || x.na != null || x.miss).map(x => "<tr><td>" + niceDate(x.d, { weekday: "short", month: "short", day: "numeric" }) + '</td><td class="n">' + (x.w != null ? r1(x.w) : "") + "</td><td>" + (x.sw != null ? SWELL[x.sw] : "") + '</td><td class="n' + (x.na > profile.sodiumCap ? " over" : "") + '">' + (x.na != null ? fmt(x.na) : "") + '</td><td class="n' + (x.miss ? " over" : "") + '">' + (x.miss != null ? x.miss + " of " + x.need : "") + "</td></tr>").join("") || '<tr><td colspan="5">Nothing saved yet.</td></tr>';
  }
  function patTip(e) {
    const svg = $("#patChart"), P = svg._pat; if (!P) return;
    const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) * P.W / r.width, i = Math.min(P.data.length - 1, Math.floor((x - P.L) / P.bw));
    const tip = $("#patTip"), hi = $("#patHi");
    if (i < 0 || i >= P.data.length) { tip.hidden = true; hi.setAttribute("visibility", "hidden"); return; }
    const d = P.data[i], cx = P.L + P.bw * i + P.bw / 2;
    hi.setAttribute("x1", cx); hi.setAttribute("x2", cx); hi.setAttribute("visibility", "visible");
    tip.innerHTML = "<b>" + niceDate(d.d, { weekday: "short", month: "short", day: "numeric" }) + "</b><br>Weight " + (d.w != null ? r1(d.w) + " lb" : "–") + "<br>Swelling " + (d.sw != null ? SWELL[d.sw].toLowerCase() : "–") + "<br>Sodium " + (d.na != null ? fmt(d.na) + " mg" + (d.na > profile.sodiumCap ? " (over)" : "") : "not logged") + "<br>Missed doses " + (d.miss != null ? d.miss + " of " + d.need : "–");
    tip.hidden = false;
    const left = cx * r.width / P.W; tip.style.left = Math.min(Math.max(left, 80), r.width - 80) + "px"; tip.style.top = "8px";
  }
  $("#patChart").addEventListener("pointermove", patTip);
  $("#patChart").addEventListener("pointerdown", patTip);
  $("#patChart").addEventListener("pointerleave", () => { $("#patTip").hidden = true; const h = $("#patHi"); if (h) h.setAttribute("visibility", "hidden"); });
  $("#patRange").addEventListener("change", e => { patDays = +e.target.value || 30; renderPatterns(); });
  let patW = 0; window.addEventListener("resize", () => { const w = $("#patChart").clientWidth; if (w && Math.abs(w - patW) > 20) { patW = w; renderPatterns(); } });
  window.addEventListener("hashchange", () => { if (location.hash === "#meds") setTimeout(renderPatterns, 0); });

  // ---------- blood sugar ----------
  const bgForm = $("#bgForm");
  const WHEN = { after: "after a meal", fasting: "fasting", before: "before a meal", bedtime: "bedtime", other: "" };
  const clock = t => { const [h, m] = t.split(":").map(Number); return ((h + 11) % 12 + 1) + ":" + pad(m) + (h < 12 ? " AM" : " PM"); };
  const bgHigh = r => r.v > (r.when === "after" || r.when === "other" || r.when === "bedtime" ? profile.bgHighAfter : profile.bgHighFast);
  const bgLow = r => r.v < profile.bgLow;
  const mealName = m => m.items.map(i => i.name.split(",")[0]).join(", ");
  function bgMealOptions() {
    const d = bgForm.date.value, t = bgForm.time.value || "23:59";
    const meals = log.filter(m => m.date === d && !m.drink && m.time <= t).sort((a, b) => a.time < b.time ? 1 : -1);
    const cur = bgForm.meal.value;
    bgForm.meal.innerHTML = meals.map(m => '<option value="' + esc(m.id) + '">' + esc(clock(m.time) + (m.snack ? " snack: " : ": ") + mealName(m)).slice(0, 90) + "</option>").join("") + '<option value="">Not linked to a meal</option>';
    if (cur && meals.some(m => m.id === cur)) bgForm.meal.value = cur;
    $("#bgMealWrap").hidden = bgForm.when.value !== "after";
  }
  function renderBg() {
    const now = new Date();
    if (!bgForm.date.value) bgForm.date.value = dayKey(now);
    if (!bgForm.time.value) bgForm.time.value = pad(now.getHours()) + ":" + pad(now.getMinutes());
    bgMealOptions();
    const list = bg.slice().sort((a, b) => (a.date + a.time) < (b.date + b.time) ? 1 : -1);
    const since = shift(dayKey(now), -13), recent = list.filter(r => r.date >= since);
    const avg = a => a.length ? Math.round(a.reduce((s, r) => s + r.v, 0) / a.length) : null;
    const fast = recent.filter(r => r.when === "fasting" || r.when === "before"), after = recent.filter(r => r.when === "after");
    const stat = (l, v) => "<div><span>" + l + "</span><b>" + v + "</b></div>";
    $("#bgSummary").innerHTML = recent.length ? '<p class="hint">Last 14 days, ' + recent.length + " reading" + (recent.length > 1 ? "s" : "") + ':</p><div class="wstats">' +
      stat("Fasting / before meals", avg(fast) != null ? avg(fast) + " avg" : "–") + stat("After meals", avg(after) != null ? avg(after) + " avg" : "–") +
      stat("High", recent.filter(bgHigh).length) + stat("Low", recent.filter(bgLow).length) + "</div>" : '<p class="hint">No readings yet.</p>';
    const highs = recent.filter(r => bgHigh(r) && r.meal).map(r => ({ r, m: log.find(m => m.id === r.meal) })).filter(x => x.m);
    $("#bgHighMeals").innerHTML = highs.length ? "<h4>Meals before high readings</h4><ul class=\"bgmeals\">" + highs.map(({ r, m }) => {
      const t = C.sumItems(m.items);
      return '<li><b class="bghi">' + r.v + "</b> at " + clock(r.time) + ", " + niceDate(r.date) + "<br>After: " + esc(m.items.map(i => (i.big ? i.big + " " : "") + i.name.split(",")[0].toLowerCase()).join(", ")) + "<br><span class=\"hint\">" + Math.round(t.carb) + " g carbs, " + fmt(t.kcal) + " calories</span></li>";
    }).join("") + "</ul>" : "";
    $("#bgList").innerHTML = list.map(r => "<li><span>" + niceDate(r.date) + " " + clock(r.time) + (WHEN[r.when] ? ", " + WHEN[r.when] : "") + '</span><b class="' + (bgHigh(r) ? "bghi" : bgLow(r) ? "bglo" : "") + '">' + r.v + (bgHigh(r) ? " high" : bgLow(r) ? " low" : "") + '</b><button type="button" class="reset" data-bgdel="' + esc(r.id) + '">Delete</button></li>').join("") || '<li class="empty">No readings yet.</li>';
  }
  const _renderBg = renderBg; renderBg = function () { _renderBg(); renderReport(); };
  ["date", "time", "when"].forEach(k => bgForm[k].addEventListener("change", bgMealOptions));
  bgForm.addEventListener("submit", e => {
    e.preventDefault();
    const v = Math.round(parseFloat(bgForm.v.value));
    if (!(v >= 20 && v <= 600)) { $("#bgMsg").textContent = "Type the number from your meter in mg/dL, like 142."; return; }
    const r = { id: "b" + Date.now().toString(36), date: bgForm.date.value, time: bgForm.time.value, v, when: bgForm.when.value, meal: bgForm.when.value === "after" ? bgForm.meal.value || null : null };
    bg = bg.concat(r); Store.set({ bg });
    bgForm.v.value = "";
    $("#bgMsg").textContent = "Saved " + v + (bgHigh(r) ? ". That's above your high line." : bgLow(r) ? ". That's below your low line: treat a low the way your doctor told you." : ".");
    renderBg();
  });
  $("#bgList").addEventListener("click", e => { const b = e.target.closest("[data-bgdel]"); if (!b) return; bg = bg.filter(x => x.id !== b.dataset.bgdel); Store.set({ bg }); renderBg(); });

  // ---------- doctor report ----------
  let repText = "";
  // starting weight: the one set in My plan, or else the first weigh-in
  function startWeight(sorted) { return profile.startLb || (sorted.length ? sorted[0].lb : profile.weightLb); }
  // weight change in a date range: from the last weigh-in before it (or the start) to the last one in it
  function weekLoss(sorted, from, to) {
    const inR = sorted.filter(x => x.date >= from && x.date <= to); if (!inR.length) return null;
    const before = sorted.filter(x => x.date < from), base = before.length ? before[before.length - 1] : (profile.startLb ? { lb: profile.startLb, date: "" } : inR[0]);
    return { base, last: inR[inR.length - 1], lost: base.lb - inR[inR.length - 1].lb };
  }
  function renderReport() {
    if (!$("#repEnd").value) $("#repEnd").value = dayKey(new Date());
    const end = $("#repEnd").value, start = shift(end, -6), inRange = d => d >= start && d <= end;
    const E = C.estimate(profile, BASE), days = [...Array(7)].map((_, i) => shift(start, i));
    const logged = days.map(d => ({ d, items: log.filter(m => m.date === d).flatMap(m => m.items), meals: log.filter(m => m.date === d && !m.snack && !m.drink).length })).filter(x => x.items.length);
    const n = logged.length;
    const rows = [["Calories", "kcal", E.ceiling, "", 0], ["Carbs", "carb", profile.carbCap * profile.meals, "g", 0], ["Protein", "pro", profile.proG, "g", 0], ["Sodium", "na", profile.sodiumCap, "mg", 0],
      ["Potassium", "k", profile.potCap, "mg", 0], ["Phosphorus", "ph", profile.phCap, "mg", 0], ["Total fat", "fat", profile.fatG, "g", 0], ["Saturated fat", "sat", profile.satG, "g", 0],
      ["Fluids", "fl", profile.fluidCup, "cups", 1], ["Meat, fish, eggs", "meat", profile.meatOz, "oz", 1]]
      .filter(r => profile.kidney || !["pro", "k", "ph", "fl"].includes(r[1]))
      .map(r => r[1] === "carb" && !(profile.diabetes || profile.carbLimit) ? [r[0], r[1], 0, r[3], r[4]] : r);
    const sums = logged.map(x => C.sumItems(x.items));
    const range = niceDate(start, { month: "short", day: "numeric" }) + " to " + niceDate(end, { month: "short", day: "numeric", year: "numeric" });
    const txt = ["DASH diet report, " + range, ""];
    let h = "<h3>DASH diet report</h3><p class=\"sub\">" + range + ". Plan: " + fmt(E.floor) + " to " + fmt(E.ceiling) + " calories a day, " + profile.meals + " meals" + (profile.kidney && profile.diabetes ? ", kidney disease and diabetes limits on" : profile.kidney ? ", kidney disease limits on" : profile.diabetes ? ", diabetes limits on" : "") + ".</p>";
    h += "<h4>Food, daily average</h4>";
    if (!n) { h += '<p class="hint">Nothing was logged this week.</p>'; txt.push("Food: nothing logged this week."); }
    else {
      h += '<p class="sub">From ' + n + " day" + (n > 1 ? "s" : "") + " with food logged, " + (c => c + (c === 1 ? " meal" : " meals"))(logged.reduce((s, x) => s + x.meals, 0)) + ".</p><div class=\"scroll\"><table><thead><tr><th>Nutrient</th><th class=\"n\">Average a day</th><th class=\"n\">Limit</th><th class=\"n\">Days over</th></tr></thead><tbody>";
      txt.push("Food, daily average over " + n + " logged days (limit, days over):");
      rows.forEach(([label, key, lim, unit, frac]) => {
        const avg = sums.reduce((s, t) => s + t[key], 0) / n, over = lim ? sums.filter(t => t[key] > lim + 1e-6).length : 0;
        const show = v => frac ? C.frac(Math.round(v * 4) / 4) : fmt(v);
        h += "<tr><td>" + label + '</td><td class="n">' + show(avg) + " " + unit + '</td><td class="n">' + (lim ? show(lim) + " " + unit : "none set") + '</td><td class="n' + (over ? " over" : "") + '">' + (lim ? over + " of " + n : "") + "</td></tr>";
        txt.push("- " + label + ": " + show(avg) + " " + unit + (lim ? " (limit " + show(lim) + " " + unit + ", over on " + over + " of " + n + " days)" : ""));
      });
      const wk = C.sumItems(logged.flatMap(x => x.items));
      h += "</tbody></table></div><p class=\"sub\">For the week: " + C.frac(Math.round(wk.sweet * 4) / 4) + " sweets (limit " + profile.sweetWeek + "), " + C.frac(Math.round(wk.nuts * 4) / 4) + " servings of nuts, seeds and beans (limit " + profile.nutsWeek + ").</p>";
      txt.push("- Sweets this week: " + C.frac(Math.round(wk.sweet * 4) / 4) + " (limit " + profile.sweetWeek + "); nuts, seeds, beans: " + C.frac(Math.round(wk.nuts * 4) / 4) + " (limit " + profile.nutsWeek + ")");
    }
    // weight
    const w = weights.slice().sort((a, b) => a.date < b.date ? -1 : 1), wIn = w.filter(x => inRange(x.date)), wTo = w.filter(x => x.date <= end);
    h += "<h4>Weight</h4>"; txt.push("", "Weight:");
    if (!wTo.length) { h += '<p class="hint">No weigh-ins yet.</p>'; txt.push("- No weigh-ins yet."); }
    else {
      const last = wTo[wTo.length - 1], first = w[0];
      const lines = ["Latest: " + r1(last.lb) + " lb on " + niceDate(last.date) + ". Goal " + fmt(profile.goalLb) + " lb."];
      const wl = weekLoss(w, start, end), sw = startWeight(w), tot = sw - last.lb;
      const word = n => (n >= 0 ? "lost " : "gained ") + r1(Math.abs(n)) + " lb";
      lines.push(wl ? "This week: " + word(wl.lost) + " (" + r1(wl.base.lb) + " to " + r1(wl.last.lb) + " lb)." : "This week: no weigh-in.");
      lines.push("In total: " + word(tot) + " since starting at " + r1(sw) + " lb" + (profile.startLb ? "" : " on " + niceDate(first.date, { month: "short", day: "numeric", year: "numeric" })) + ".");
      h += lines.map(l => "<p>" + esc(l) + "</p>").join(""); lines.forEach(l => txt.push("- " + l));
    }
    // daily check: blood pressure and swelling
    const ck = checks.filter(x => inRange(x.date)).sort((a, b) => a.date < b.date ? -1 : 1);
    if (ck.length) {
      const bp = ck.filter(x => x.sys), sw = ck.filter(x => x.swell != null);
      const l = [];
      if (bp.length) l.push("Blood pressure: average " + Math.round(bp.reduce((s, x) => s + x.sys, 0) / bp.length) + "/" + Math.round(bp.reduce((s, x) => s + x.dia, 0) / bp.length) + " from " + bp.length + " reading" + (bp.length > 1 ? "s" : "") + " (" + bp.map(x => niceDate(x.date) + " " + x.sys + "/" + x.dia).join(", ") + ").");
      if (sw.length) l.push("Swelling: " + sw.map(x => niceDate(x.date) + " " + SWELL[x.swell].toLowerCase()).join(", ") + ".");
      const nt = ck.filter(x => x.note); if (nt.length) l.push("Notes: " + nt.map(x => niceDate(x.date) + " " + x.note).join("; ") + ".");
      if (l.length) { h += "<h4>Daily check</h4>" + l.map(x => "<p>" + esc(x) + "</p>").join(""); txt.push("", "Daily check:"); l.forEach(x => txt.push("- " + x)); }
    }
    // medicines
    if (meds.length) {
      h += "<h4>Medicines</h4><ul>"; txt.push("", "Medicines (doses ticked as taken this week):");
      meds.forEach(m => {
        const t = medTaken.filter(x => x.med === m.id && inRange(x.date)).length;
        const line = m.name + (m.dose ? " " + m.dose : "") + ", " + (m.times ? (["", "once", "twice", "3 times", "4 times"][m.times]) + " a day: " + t + " of " + m.times * 7 + " doses ticked" : "when needed: taken " + t + " time" + (t === 1 ? "" : "s"));
        h += "<li>" + esc(line) + "</li>"; txt.push("- " + line);
      });
      h += "</ul>";
    }
    // blood sugar
    const rd = bg.filter(r => inRange(r.date)).sort((a, b) => (a.date + a.time) < (b.date + b.time) ? -1 : 1);
    if (!profile.diabetes && !rd.length) { /* no diabetes: leave blood sugar out */ }
    else if ((h += "<h4>Blood sugar (mg/dL)</h4>", txt.push("", "Blood sugar (mg/dL):"), !rd.length)) { h += '<p class="hint">No readings this week.</p>'; txt.push("- No readings this week."); }
    else {
      const avg = a => a.length ? Math.round(a.reduce((s, r) => s + r.v, 0) / a.length) : "–";
      const fast = rd.filter(r => r.when === "fasting" || r.when === "before"), after = rd.filter(r => r.when === "after");
      const sumLine = rd.length + (rd.length === 1 ? " reading." : " readings.") + " Average fasting or before meals " + avg(fast) + ", after meals " + avg(after) + ". High " + rd.filter(bgHigh).length + ", low " + rd.filter(bgLow).length + ".";
      h += "<p>" + sumLine + '</p><div class="scroll"><table><thead><tr><th>When</th><th class="n">Reading</th><th>After</th></tr></thead><tbody>' + rd.map(r => {
        const m = r.meal && log.find(x => x.id === r.meal), t = m ? C.sumItems(m.items) : null;
        return "<tr><td>" + niceDate(r.date, { weekday: "short", month: "short", day: "numeric" }) + " " + clock(r.time) + (WHEN[r.when] ? ", " + WHEN[r.when] : "") + '</td><td class="n' + (bgHigh(r) || bgLow(r) ? " over" : "") + '">' + r.v + "</td><td>" + (m ? esc(mealName(m)) + " (" + Math.round(t.carb) + " g carbs)" : "") + "</td></tr>";
      }).join("") + "</tbody></table></div>";
      txt.push("- " + sumLine); rd.forEach(r => txt.push("- " + niceDate(r.date) + " " + clock(r.time) + (WHEN[r.when] ? " " + WHEN[r.when] : "") + ": " + r.v));
    }
    h += '<p class="hint">From Ward\'s Diet Helper, © 2026 Ward\'s Computing. Food numbers are estimates from USDA averages and food labels.</p>';
    $("#report").innerHTML = h; repText = txt.join("\n");
  }
  $("#repEnd").addEventListener("change", renderReport);
  $("#repPrint").addEventListener("click", () => {
    renderReport(); document.body.classList.add("print-report");
    try { window.print(); } catch (err) {}
    setTimeout(() => document.body.classList.remove("print-report"), 500);
  });
  window.addEventListener("afterprint", () => document.body.classList.remove("print-report"));
  $("#repCopy").addEventListener("click", async () => {
    renderReport();
    try { await navigator.clipboard.writeText(repText); $("#repMsg").textContent = "Copied. Paste it into an email or a patient portal message."; }
    catch (err) { $("#repMsg").textContent = "Couldn't copy here. Select the report below and copy it."; }
  });

  // ---------- backup and restore ----------
  function backupText() { return JSON.stringify({ app: "Ward's Diet Helper", backup: 1, saved: new Date().toISOString(), data: Store.get() }, null, 1); }
  $("#bkSave").addEventListener("click", () => {
    try {
      const url = URL.createObjectURL(new Blob([backupText()], { type: "application/json" }));
      const a = document.createElement("a"); a.href = url; a.download = "DASH-helper-backup-" + dayKey(new Date()) + ".json";
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
      $("#bkMsg").textContent = "Saved as " + a.download + " in your Downloads folder. Keep it somewhere safe, like a USB stick or email it to yourself." + (inFrame ? " If nothing downloaded, use Copy backup as text and paste it into a note or email." : "");
    } catch (err) { $("#bkMsg").textContent = "This window can't save files. Use Copy backup as text instead."; }
  });
  $("#bkCopy").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(backupText()); $("#bkMsg").textContent = "Copied. Paste it into an email to yourself or a note, and keep it."; }
    catch (err) { $("#bkText").value = backupText(); $("#bkText").closest("details").open = true; $("#bkMsg").textContent = "Couldn't copy here. The backup text is in the box below: select it all and copy it."; }
  });
  let pendingBackup = null, bkArmed = false;
  function checkBackup(txt) {
    let o; try { o = JSON.parse(txt); } catch (e) { o = null; }
    const d = o && o.data && typeof o.data === "object" ? o.data : null;
    if (!d || !(d.profile || Array.isArray(d.log) || Array.isArray(d.have))) { pendingBackup = null; $("#bkPreview").hidden = true; $("#bkMsg").textContent = "That doesn't look like a backup from this app. Pick the .json file the app saved."; return; }
    pendingBackup = d; bkArmed = false; $("#bkGo").textContent = "Replace my data with this backup";
    const n = (a, one, many) => { const c = Array.isArray(a) ? a.length : 0; return c + " " + (c === 1 ? one : many); };
    const when = o.saved ? new Date(o.saved).toLocaleString("en-US", { month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }) : "an unknown date";
    $("#bkInfo").textContent = "Backup from " + when + ": " + [n(d.log, "log entry", "log entries"), n(d.weights, "weigh-in", "weigh-ins"), n(d.bg, "blood sugar reading", "blood sugar readings"), n(d.snacks, "saved snack", "saved snacks"), n(d.custom, "food you added", "foods you added"), n(d.favs, "favorite meal", "favorite meals")].join(", ") + ".";
    $("#bkPreview").hidden = false; $("#bkMsg").textContent = "";
  }
  $("#bkFile").addEventListener("change", e => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    if (f.size > 5e6) { $("#bkMsg").textContent = "That file is too big to be a backup."; return; }
    const r = new FileReader(); r.onload = () => checkBackup(String(r.result)); r.readAsText(f); e.target.value = "";
  });
  $("#bkRead").addEventListener("click", () => checkBackup($("#bkText").value));
  $("#bkCancel").addEventListener("click", () => { pendingBackup = null; $("#bkPreview").hidden = true; });
  $("#bkMerge").addEventListener("click", () => {
    if (!pendingBackup) return;
    const changed = Store.mergeIn(pendingBackup); pendingBackup = null; $("#bkPreview").hidden = true; $("#bkText").value = "";
    $("#bkMsg").textContent = changed ? "Merged. Entries from the backup were added to what you had, and nothing you had was removed." : "Nothing new in that backup: you already had all of it.";
  });
  // ---------- Google Drive sync ----------
  function showSync() {
    const S = window.Sync;
    // always-visible sync status in the header, so you can tell if this copy syncs
    const pill = $("#syncPill"), F = window.FolderSync;
    if (F && F.isOn()) { const st = F.status(), ok = /^Synced|^Folder sync is on/.test(st); pill.innerHTML = '<button type="button" id="pillFolder"' + (ok ? "" : ' class="warnpill"') + ' title="' + esc(st) + '">📁 ' + esc(ok ? st.replace(/ with your folder/, "").replace(/\.$/, "") : /gone/.test(st) ? "Sync folder missing: choose it again" : "Tap to sync folder") + "</button>"; }
    else if ((!S || !S.canUse() || !S.isOn()) && F && F.canUse()) pill.innerHTML = '<a href="#settings" id="pillSetup" title="Sync with a Syncthing folder or Google Drive">Not synced: set up sync</a>';
    else if (!S || !S.canUse()) pill.innerHTML = '<a href="' + (S ? S.online : "#") + '" target="_blank" rel="noopener" title="This copy keeps data on this computer only">Offline copy: not synced. Open online copy</a>';
    else if (!S.isOn()) pill.innerHTML = '<button type="button" id="pillSignIn" title="Saves to a private folder in your own Google Drive">Sign in with Google to save and sync</button>';
    else { const st = S.status(), ok = /^Synced|^Syncing/.test(st), failed = !ok && /try again|internet|blocked|said \d/i.test(st);
      pill.innerHTML = '<button type="button" id="pillSync"' + (ok ? "" : ' class="warnpill"') + (failed ? ' title="' + esc(st) + '"' : "") + '>⟳ ' + esc(ok ? st.replace(/\.$/, "") : failed ? "Didn't sync. Tap to try again" : "Tap to sync") + "</button>"; }
    if (!S || !S.canUse()) {
      $("#syncInfo").innerHTML = location.protocol === "https:" ? "Sync isn't set up for this copy yet." : 'Automatic sync works in the online copy of the app: <a href="' + (S ? S.online : "#") + '" target="_blank" rel="noopener">' + (S ? S.online.replace("https://", "") : "") + "</a>. Open it on your PC and your phone, sign in to Google on both, and they stay in step. This downloaded copy can still merge with a backup file below.";
      $("#syncBtns").hidden = true; return;
    }
    $("#syncBtns").hidden = false;
    $("#syncInfo").textContent = S.isOn() ? "Sync is on for this device. Changes go to a private app folder in your Google Drive, and your other devices pick them up when they open the app." : "Sign in once on each device (PC and phone) with the same Google account. The app saves to its own private folder in your Drive; it can't see your other files.";
    $("#syncGo").textContent = S.isOn() ? "Sync now" : "Sign in to Google and sync";
    $("#syncOff").hidden = !S.isOn();
    $("#syncMsg").textContent = S.status();
  }
  $("#syncPill").addEventListener("click", e => {
    if (!window.Sync) return;
    if (e.target.closest("#pillSync")) window.Sync.now();
    if (e.target.closest("#pillSignIn")) window.Sync.start();
  });
  $("#syncPill").addEventListener("click", e => {
    if (e.target.closest("#pillFolder") && window.FolderSync) window.FolderSync.now();
  });
  // ---------- folder sync (Syncthing) ----------
  function showFolder() {
    const F = window.FolderSync;
    if (!F || !F.canUse()) {
      $("#fsInfo").innerHTML = "This browser can't open a folder for the app. Folder sync works in <b>Chrome</b> or <b>Edge</b> on a computer and <b>Chrome</b> on Android. In <b>Brave</b>, turn on folder access first: type <code>brave://flags</code> in the address bar, search for <b>File System Access API</b>, set it to Enabled and relaunch. In Firefox, you can still use <b>Save a backup file</b> and <b>Merge</b> below with a file in your Syncthing folder.";
      $("#fsBtns").hidden = true; return;
    }
    $("#fsBtns").hidden = false;
    $("#fsChoose").textContent = F.isOn() ? "Choose a different folder" : "Choose sync folder";
    $("#fsNow").hidden = $("#fsOff").hidden = !F.isOn();
    const lo = F.lastOther ? F.lastOther() : 0;
    $("#fsMsg").textContent = (F.isOn() ? "Syncing with " + (F.kind() === "dir" ? "folder" : "file") + " \u201c" + F.where() + "\u201d. " : "") + F.status() +
      (F.isOn() ? " " + (lo ? "Last changes from your other device arrived " + new Date(lo).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) + "." : "No changes from another device have arrived yet.") : "");
    showSync();
  }
  $("#fsChoose").addEventListener("click", () => window.FolderSync && window.FolderSync.choose());
  $("#fsNow").addEventListener("click", () => window.FolderSync && window.FolderSync.now());
  $("#fsOff").addEventListener("click", async () => { if (window.FolderSync) { await window.FolderSync.stop(); showFolder(); } });
  if (window.FolderSync) window.FolderSync.onStatus(showFolder);
  // first visit to the online copy: say where data lives and offer Google sign-in (remembered on this device only)
  const WELCOME_KEY = "dashdiet.welcomed";
  const seenWelcome = () => { try { return !!localStorage.getItem(WELCOME_KEY); } catch (e) { return true; } };
  const doneWelcome = () => { try { localStorage.setItem(WELCOME_KEY, "1"); } catch (e) {} $("#welcome").hidden = true; };
  (() => {
    const S = window.Sync, s = Store.get();
    const used = (s.log || []).length || (s.weights || []).length || (s.shop || []).length || (s.custom || []).length;
    if (S && S.canUse() && !S.isOn() && !used && !seenWelcome()) $("#welcome").hidden = false;
  })();
  $("#welcomeGo").addEventListener("click", () => { doneWelcome(); if (window.Sync) window.Sync.start(); });
  $("#welcomeFolder").addEventListener("click", () => { doneWelcome(); if (window.FolderSync && window.FolderSync.canUse()) window.FolderSync.choose(); else { location.hash = "#settings"; } });
  $("#welcomeSkip").addEventListener("click", () => { doneWelcome(); location.hash = "#plan"; });
  $("#syncGo").addEventListener("click", () => { const S = window.Sync; if (!S) return; S.isOn() ? S.now() : S.start(); });
  $("#syncOff").addEventListener("click", () => { window.Sync && window.Sync.stop(); showSync(); });
  if (window.Sync) window.Sync.onStatus(showSync);
  $("#bkGo").addEventListener("click", () => {
    if (!pendingBackup) return;
    if (!bkArmed) { bkArmed = true; $("#bkGo").textContent = "Tap again to replace everything"; return; }
    Store.replace(pendingBackup); pendingBackup = null; $("#bkPreview").hidden = true; $("#bkText").value = "";
    $("#bkMsg").textContent = "Restored. Everything from the backup is back.";
  });

  // ---------- my plan ----------
  const LIMITS = ["sweetWeek", "nutsWeek", "fatTsp", "fatG", "satG", "dairyDay", "juiceCup", "coffeeCup", "fluidCup", "fluidMin", "alcDay", "bgHighFast", "bgHighAfter", "bgLow"];
  const form = $("#profile");
  form.activity.innerHTML = Object.entries(C.ACTIVITY).map(([k, v]) => '<option value="' + k + '">' + esc(v.label) + "</option>").join("");
  function fillForm() {
    ["sex", "age", "heightFt", "heightIn", "weightLb", "goalLb", "startLb", "activity", "meals", "carbCap", "sodiumCap", "potCap", "phCap", "proG", "meatOz", ...LIMITS].forEach(k => { form[k].value = k === "startLb" && !profile[k] ? "" : profile[k]; });
    form.pace.value = String(profile.pace);
    form.kidney.checked = profile.kidney;
    form.lymph.checked = profile.lymph;
    form.diabetes.checked = profile.diabetes;
    form.carbLimit.checked = profile.carbLimit || profile.diabetes;
    showConditions();
  }
  function readForm() {
    const p = {};
    ["sex", "age", "heightFt", "heightIn", "weightLb", "goalLb", "startLb", "activity", "pace", "meals", "carbCap", "sodiumCap", "potCap", "phCap", "proG", "meatOz", ...LIMITS].forEach(k => { p[k] = form[k].value; });
    p.kidney = form.kidney.checked;
    p.lymph = form.lymph.checked;
    p.diabetes = form.diabetes.checked;
    p.carbLimit = form.diabetes.checked ? profile.carbLimit : form.carbLimit.checked; // diabetes always limits carbs
    return p;
  }
  // show only the settings and cards for the conditions the person has
  function showConditions() {
    document.querySelectorAll("[data-cond]").forEach(el => { el.hidden = !el.dataset.cond.split(" ").some(c => profile[c]); });
    form.sodiumCap.max = profile.lymph ? 2300 : 3000;
    form.carbLimit.disabled = profile.diabetes;
    if (profile.diabetes) form.carbLimit.checked = true;
    $("#carbLimitText").textContent = profile.diabetes ? "Limit carbs at each meal (always on with diabetes)" : "Limit carbs at each meal (helps with weight loss even without diabetes)";
    form.carbCap.closest("label").classList.toggle("off", !(profile.diabetes || profile.carbLimit));
  }
  // a group's serving count in kitchen measures
  function amountFor(k, n) {
    const f = C.frac, cup = x => f(x) + (x > 1 ? " cups" : " cup");
    switch (k) {
      case "veg": return cup(n / 2) + " cooked or cut up (or " + cup(n) + " raw leafy greens)";
      case "fruit": return cup(n / 2) + " fruit, or " + f(n) + " medium " + (n > 1 ? "pieces" : "piece");
      case "grain": return cup(n / 2) + " cooked rice or pasta, or " + f(n) + (n > 1 ? " slices" : " slice") + " of bread";
      case "dairy": return cup(n / 2) + " milk or yogurt, or " + f(n) + " oz cheese";
      case "meat": return (Math.round(n * 10) / 10) + " oz, " + f(n / 3) + " deck" + (n / 3 > 1.1 ? "s" : "") + " of cards";
      case "fat": return f(n) + " tsp";
      default: return "now and then";
    }
  }
  // meat you count (1 chimi, 2 patties): one serving is 1 oz of meat, and ozEach is the oz of meat in one
  function perOne(f) { return f.ozEach || 1; } // nutrients are shown and typed for one piece, and kept per oz of meat
  function oneOf(f) { return "1 " + C.eachWord(f, 1); }
  function pieceText(f) { return oneOf(f) + " counts as " + C.frac(f.ozEach) + " oz"; }
  function servingText(food) {
    if (food.ozEach) return oneOf(food) + " = " + C.frac(food.ozEach) + " oz meat";
    const f = C.frac, q = food.qty;
    switch (food.unit) {
      case "cup": return f(q) + " cup";
      case "oz": return food.group === "dairy" ? f(q) + " oz" : food.measure === "oz" ? f(q) + " oz" : "3 oz = 1 deck of cards";
      case "egg": return food.measure === "whites" ? "2 whites = 1 oz" : "1 egg = 1 oz";
      case "slice": return "1 slice";
      case "piece": return food.measure === "small" ? "1 small" : food.measure === "medium" ? f(q) + " medium" : food.measure === "bagel" ? "¼ bagel" : f(q) + (q > 1 ? " pieces" : " piece");
      case "item": return q + " " + food.name.toLowerCase();
      case "each": return f(q) + " " + C.eachWord(food, q);
      default: return f(q) + " " + food.unit;
    }
  }
  function servLine(k, n) {
    const f = C.frac;
    switch (k) {
      case "grain": return [f(n) + " servings", "1 slice bread or ½ cup cooked rice or pasta. Corn and potato count here."];
      case "veg": return [f(n) + " servings", "½ cup cooked or cut up, 1 cup raw leafy greens"];
      case "fruit": return [f(n) + " servings", "1 medium fruit or ½ cup. Juice: ½ cup a day at most."];
      case "dairy": return [f(n) + " servings", profile.kidney ? "½ cup milk or yogurt, or 1 oz cheese (grocery list size)" : "½ cup milk or yogurt, or 1 oz cheese"];
      case "meat": return [n + " oz (" + f(n / 3) + " deck" + (n / 3 > 1.1 ? "s" : "") + " of cards)", "3 oz cooked meat, fish or poultry, about 1 deck of cards. 1 egg = 1 oz."];
      case "fat": return [f(n) + " tsp", "oil or soft margarine"];
      case "nuts": return [f(n) + " a week", "⅓ cup nuts, 2 tbsp peanut butter or ½ cup cooked beans"];
      case "sweet": return [f(n) + " a week", "1 tbsp jam or sugar, ½ cup sorbet"];
    }
  }
  function renderPlan() {
    $("#ageHint").hidden = !!Store.get().profile;
    const pm = C.perMeal(profile), c = pm.cal;
    const yrs = c.weeks ? (c.weeks > 104 ? " (about " + (c.weeks / 52).toFixed(1) + " years)" : c.weeks > 8 ? " (about " + Math.round(c.weeks / 4.35) + " months)" : "") : "";
    const rows = ["meat", "veg", "grain", "fruit", "dairy", "fat", "nuts", "sweet"].map(k => {
      const [a, b] = servLine(k, pm.day[k]);
      const weekly = k === "nuts" || k === "sweet";
      const day = weekly ? a : a + (k === "meat" || k === "fat" ? "" : " = " + amountFor(k, pm.day[k]));
      const per = weekly ? "now and then" : (k === "meat" || k === "fat" ? "" : C.frac(pm.meal[k]) + (pm.meal[k] > 1 ? " servings = " : " serving = ")) + amountFor(k, pm.meal[k]);
      return "<tr><td><i style=\"background:" + COLOR[k] + '"></i>' + esc(GROUPS.find(g => g.id === k).label) + "</td><td>" + esc(day) + "</td><td><b>" + esc(per) + '</b></td><td class="what">' + esc(b) + "</td></tr>";
    }).join("");
    const E = C.estimate(profile, BASE);
    let warn = "";
    if (c.floorHit) warn += '<p class="note">Your pace was capped so you eat at least ' + fmt(c.floor) + " calories a day. Going lower is not safe without a doctor.</p>";
    if (E.underFloor) warn += '<p class="note">Your carb, meat and dairy limits only add up to about ' + fmt(E.day) + " calories a day, under the " + fmt(E.floor) + " minimum. Ask your doctor or dietitian whether to raise a limit or add a meal.</p>";
    $("#planOut").innerHTML =
      '<p class="kick">Eat between</p><p class="big">' + fmt(E.floor) + "–" + fmt(c.target) + '<span> calories a day</span></p>' +
      '<p class="lede">That is <b>' + fmt(E.floorMeal) + " to " + fmt(E.ceilingMeal) + "</b> per meal over " + profile.meals + " meal" + (profile.meals > 1 ? "s" : "") + ". " + fmt(c.target) + " is a ceiling, not a goal you must reach. " +
      (!E.underFloor && E.day < c.target ? "Your DASH servings with your carb, dairy and meat limits add up to about <b>" + fmt(E.day) + "</b> a day, and that's fine. " : "") +
      "Your body uses about " + fmt(c.tdee) + " a day, so you should lose " + C.frac(Math.round(c.pace * 2) / 2) + (E.pace > c.pace + 0.25 ? " to " + C.frac(Math.round(E.pace * 2) / 2) : "") + " lb a week" + (c.toLose && c.weeks ? " and reach " + fmt(profile.goalLb) + " lb in about " + c.weeks + " weeks or sooner" + yrs : "") + ".</p>" +
      '<p class="hint">Body mass index now ' + c.bmi.toFixed(1) + ", at goal " + c.goalBmi.toFixed(1) + ". Update your weight every 10 lb or so: the numbers go down as you lose.</p>" + warn +
      '<h3>Your DASH servings</h3><div class="scroll"><table class="stack"><thead><tr><th>Group</th><th>Per day</th><th>Per meal</th><th>One serving is</th></tr></thead><tbody>' + rows + "</tbody></table></div>" +
      '<p class="hint">Calories use the Mifflin-St Jeor formula. Servings follow the DASH tables for ' + fmt(c.target) + " calories" + (profile.kidney ? ", with dairy capped at 2 small servings and carbs at " + profile.carbCap + " g a meal from your grocery list" : "") + ".</p>";
  }
  form.addEventListener("input", () => {
    profile = C.normalize(readForm());
    Store.set({ profile });
    showConditions();
    keep = {}; Store.set({ keep }); // new limits: plan the whole meal again
    renderPlan(); renderMeal(); renderChips(); renderHave(); renderLog(); renderFacts(); renderWeight(); renderBg();
  });
  form.addEventListener("submit", e => e.preventDefault());
  // when a box loses focus, show the value the app really uses (numbers out of range are clamped)
  form.addEventListener("change", e => { if (e.target.type === "number") e.target.value = profile[e.target.name]; });

  // ---------- grocery list ----------
  // forgiving search: any part of the name, any order, no capitals or plurals, small typos OK
  const sing = w => w.length > 4 && /ies$/.test(w) ? w.slice(0, -3) + "y" : w.length > 4 && /(ch|sh|x|o)es$/.test(w) ? w.slice(0, -2) : w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w;
  const words = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean).map(sing);
  function near(a, b, max) { // edit distance no more than max
    if (Math.abs(a.length - b.length) > max) return false;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i]; let low = i;
      for (let j = 1; j <= b.length; j++) { cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); low = Math.min(low, cur[j]); }
      if (low > max) return false; prev = cur;
    }
    return prev[b.length] <= max;
  }
  function wordScore(q, w) {
    if (w === q) return 4;
    if (w.startsWith(q)) return 3;
    if (q.length >= 3 && w.includes(q)) return 2;
    const max = q.length >= 7 ? 2 : q.length >= 4 ? 1 : 0;
    if (!max) return 0;
    if (near(q, w, max) || (w.length > q.length && near(q, w.slice(0, q.length), max))) return 1;
    if (q[0] === w[0] && q.length >= 3) { let i = 0; for (const ch of w) if (ch === q[i]) i++; if (i === q.length) return 1; } // "grnd" for ground
    return 0;
  }
  function findFoods(text) {
    const qs = words(text); if (!qs.length) return [];
    return FOODS.concat(EXTRAS).map(f => {
      const ws = words(f.name), gs = words(f.extra ? "seasonings spices herbs" : (GROUPS.find(g => g.id === f.group) || {}).label || ""), flat = ws.join("");
      let total = 0;
      for (const q of qs) {
        let best = 0; ws.forEach(w => { best = Math.max(best, wordScore(q, w)); });
        if (!best) gs.forEach(w => { if (wordScore(q, w) >= 3) best = 0.5; }); // the food group, e.g. "fruit"
        if (!best && q.length >= 4 && flat.includes(q)) best = 2; // "sweetpotato"
        if (!best) return null;
        total += best;
      }
      return { f, s: total * 10 - ws.length * 0.1 };
    }).filter(Boolean).sort((a, b) => b.s - a.s).slice(0, 8).map(x => x.f);
  }
  function jumpTo(id) {
    const row = document.getElementById("h-" + id); if (!row) return;
    row.scrollIntoView({ block: "center", behavior: "smooth" });
    row.classList.remove("flash"); void row.offsetWidth; row.classList.add("flash");
    const box = row.querySelector("input[type=checkbox]"); if (box) box.focus({ preventScroll: true });
    $("#gqHits").innerHTML = "";
  }
  function showHits() {
    const t = $("#gq").value.trim();
    if (!t) { $("#gqHits").innerHTML = ""; return; }
    const hits = findFoods(t);
    $("#gqHits").innerHTML = hits.length ? hits.map((f, i) => '<button type="button" role="option" data-go="' + f.id + '"' + (i ? "" : ' class="best"') + ">" + esc(f.name) + "</button>").join("")
      : '<p class="hint">Not on the list. You can add it with <b>Add a food that isn\'t on the list</b> above.</p>';
  }
  $("#gq").addEventListener("input", showHits);
  $("#gq").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); const b = $("#gqHits [data-go]"); if (b) jumpTo(b.dataset.go); } });
  $("#gqHits").addEventListener("click", e => { const b = e.target.closest("[data-go]"); if (b) jumpTo(b.dataset.go); });
  // search the shopping list
  function findShop(text) {
    const qs = words(text); if (!qs.length) return [];
    return shop.map(x => {
      const ws = words(x.name), flat = ws.join(""); let total = 0;
      for (const q of qs) {
        let best = 0; ws.forEach(w => { best = Math.max(best, wordScore(q, w)); });
        if (!best && q.length >= 4 && flat.includes(q)) best = 2;
        if (!best && x.aisle && q === String(x.aisle).toLowerCase()) best = 3;
        if (!best) return null;
        total += best;
      }
      return { x, s: total * 10 - ws.length * 0.1 };
    }).filter(Boolean).sort((a, b) => b.s - a.s).slice(0, 8).map(r => r.x);
  }
  function shopJump(id) {
    const row = [...document.querySelectorAll("#shopList li[data-sid]")].find(li => li.dataset.sid === id); if (!row) return;
    row.scrollIntoView({ block: "center", behavior: "smooth" });
    row.classList.remove("flash"); void row.offsetWidth; row.classList.add("flash");
    $("#sqHits").innerHTML = "";
  }
  function showShopHits() {
    const t = $("#sq").value.trim();
    if (!t) { $("#sqHits").innerHTML = ""; return; }
    const hits = findShop(t);
    $("#sqHits").innerHTML = hits.length ? hits.map((x, i) => '<button type="button" role="option" data-sgo="' + esc(x.id) + '"' + (i ? "" : ' class="best"') + ">" + esc(x.name) + (x.cart ? " 🛒" : "") + "</button>").join("")
      : '<p class="hint">Not on your shopping list.</p>';
  }
  $("#sq").addEventListener("input", showShopHits);
  $("#sq").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); const b = $("#sqHits [data-sgo]"); if (b) shopJump(b.dataset.sgo); } });
  $("#sqHits").addEventListener("click", e => { const b = e.target.closest("[data-sgo]"); if (b) shopJump(b.dataset.sgo); });
  const EXTRAS = window.EXTRAS || [];
  const onShop = it => shop.some(x => x.id === it.id || priceKey(x.name) === priceKey(it.name));
  function extrasHtml() {
    const row = (it, mine) => '<div class="hrow" id="h-' + esc(it.id) + '"><label class="hitem"><input type="checkbox" data-h="' + esc(it.id) + '"' + ((tickMode === "shop" ? onShop(it) : have.has(it.id)) ? " checked" : "") + "><span>" + esc(it.name) +
      (it.note ? ' <small class="srv">' + esc(it.note) + "</small>" : "") + (mine ? ' <span class="tag mine">added by you</span>' : "") + "</span></label></div>";
    let h = '<div class="hgroup" data-g="seasoning" data-short="Seasoning"><h3><i style="background:#5f7d6b"></i>Seasoning (salt-free)</h3><div class="hrows">' + EXTRAS.map(it => row(it)).join("") + "</div></div>";
    const known = new Set(FOODS.concat(EXTRAS).map(f => priceKey(f.name))), other = shop.filter(x => !byId[x.id] && !known.has(priceKey(x.name)));
    if (other.length && tickMode === "shop") h += '<div class="hgroup" data-g="other" data-short="Other items"><h3><i style="background:#8a8a8a"></i>Other items on your shopping list</h3><div class="hrows">' + other.map(x => row({ id: x.id, name: x.name, note: x.note && x.note.length < 80 ? x.note : "" }, true)).join("") + "</div></div>";
    return h;
  }
  function renderHave() {
    $("#haveList").innerHTML = GROUPS.map(g => {
      const list = FOODS.filter(f => f.group === g.id);
      return '<div class="hgroup" data-g="' + g.id + '"><h3><i style="background:' + COLOR[g.id] + '"></i>' + esc(g.label) + '</h3><div class="hrows">' +
        list.map(f => '<div class="hrow" id="h-' + f.id + '"><label class="hitem"><input type="checkbox" data-h="' + f.id + '"' + ((tickMode === "shop" ? shop.some(x => x.id === f.id) : have.has(f.id)) ? " checked" : "") + "><span>" + esc(f.name) + tag(f) + ' <small class="srv">' + esc(servingText(f)) + "</small>" + (f.mine ? ' <span class="tag mine">added by you</span>' : "") + "</span></label>" + (f.mine ? '<label class="lim">Sodium <input type="text" inputmode="decimal" data-na="' + f.id + '" value="' + (f.naSet === true || f.na ? Math.round(f.na * perOne(f)) : "") + '" placeholder="?" aria-label="Sodium for ' + esc(f.name) + '"> mg</label><label class="lim">Most per meal <input type="text" inputmode="text" data-lim="' + f.id + '" value="' + (f.maxMeal ? esc(C.frac(f.maxMeal * f.qty)) : "") + '" placeholder="none" aria-label="Most per meal for ' + esc(f.name) + '"> ' + esc(f.unit === "each" ? C.eachWord(f, 2) : UNIT_WORD[f.unit] || f.unit) + '</label><label class="lim">Potassium <input type="text" inputmode="decimal" data-k="' + f.id + '" value="' + (f.k != null ? Math.round(f.k * perOne(f)) : "") + '" placeholder="?" aria-label="Potassium for ' + esc(f.name) + '"> mg</label><label class="lim">Protein <input type="text" inputmode="decimal" data-pro="' + f.id + '" value="' + (f.pro != null ? Math.round(f.pro * perOne(f) * 10) / 10 : "") + '" placeholder="?" aria-label="Protein for ' + esc(f.name) + '"> g</label><label class="lim">Phosphorus <input type="text" inputmode="decimal" data-ph="' + f.id + '" value="' + (f.ph != null ? Math.round(f.ph * perOne(f)) : "") + '" placeholder="?" aria-label="Phosphorus for ' + esc(f.name) + '"> mg per ' + esc(f.ozEach ? oneOf(f) : servingText(f)) + '</label><button type="button" class="reset" data-again="' + f.id + '">Add another form</button><button type="button" class="reset" data-del="' + f.id + '">Remove</button>' : "") + "</div>").join("") + "</div></div>";
    }).join("") + extrasHtml();
    groupLinks($("#haveGroups"), $("#haveList"));
  }
  $("#haveList").addEventListener("change", e => {
    const id = e.target.dataset.h; if (!id) return;
    const ex = !byId[id] && (EXTRAS.find(x => x.id === id) || shop.find(x => x.id === id));
    if (tickMode === "shop") {
      if (ex) {
        shop = e.target.checked ? (onShop(ex) ? shop : shop.concat(Object.assign(withPrice({ id: ex.id, name: ex.name, qty: "", got: false }), ex.note && !snotes[priceKey(ex.name)] ? { note: ex.note } : {})))
          : shop.filter(x => x.id !== ex.id && priceKey(x.name) !== priceKey(ex.name));
        Store.set({ shop }); renderShop(); renderHave(); return;
      }
      shop = e.target.checked ? shop.concat(withPrice({ id, name: byId[id].name, qty: "", got: false })) : shop.filter(x => x.id !== id);
      Store.set({ shop }); renderShop(); return;
    }
    if (!byId[id] && !EXTRAS.some(x => x.id === id)) return;
    e.target.checked ? have.add(id) : have.delete(id);
    Store.set({ have: [...have] }); renderRecipes(); renderChips();
  });
  // ---------- add your own food ----------
  // One DASH serving of each group, in calories (exchange-list averages).
  // A label serving is turned into DASH servings by its calories.
  const GROUP_KCAL = { veg: 25, grain: 80, starch: 80, fruit: 60, dairy: 60, fat: 45, nuts: 100, sweet: 60 };
  // reads "1/2", "1 1/2", "½", "1½", "0.5" or "0,5"
  const VULG = { "¼": 0.25, "½": 0.5, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": 0.125 };
  function parseAmt(s) {
    s = String(s || "").trim().replace(",", ".").replace(/([0-9])([¼½¾⅓⅔⅛])/, "$1 $2");
    if (!s) return NaN;
    let total = 0;
    for (const part of s.split(/\s+/)) {
      if (VULG[part] != null) total += VULG[part];
      else if (/^\d+(\.\d+)?\/\d+(\.\d+)?$/.test(part)) { const [a, b] = part.split("/").map(Number); if (!b) return NaN; total += a / b; }
      else if (/^\d*\.?\d+$/.test(part)) total += Number(part);
      else return NaN;
    }
    return total;
  }
  const UNIT_WORD = { cup: "cups", oz: "oz", g: "grams", piece: "pieces", slice: "slices", tbsp: "tablespoons", tsp: "teaspoons" };
  const addForm = $("#addForm");
  const unitWord = () => { const u = addForm.unit.value; if (!u.startsWith("each:")) return UNIT_WORD[u] || u; const w = u === "each:other" ? (addForm.unitOther.value.trim() || "pieces") : u.slice(5); return C.eachWord({ word: w }, 2); };
  const COUNTED = u => u === "piece" || u === "slice" || u.startsWith("each:");
  // "Ounces of meat in one" is only asked for meat you count, like 1 burrito
  const showOzEach = () => { $("#ozEachWrap").hidden = !(addForm.group.value === "meat" && COUNTED(addForm.unit.value)); $("#ozEachHint").hidden = $("#ozEachWrap").hidden; };
  addForm.group.addEventListener("change", showOzEach);
  addForm.unit.addEventListener("change", () => { $("#unitOtherWrap").hidden = addForm.unit.value !== "each:other"; $("#maxUnit").textContent = unitWord(); showOzEach(); });
  addForm.unitOther.addEventListener("input", () => { $("#maxUnit").textContent = unitWord(); });
  addForm.form.addEventListener("change", () => {
    $("#formHint").textContent = addForm.form.value === "Canned" ? "Canned foods are often much saltier than fresh, so copy the sodium from the can. Rinsing canned beans and vegetables removes some of it." : "Fresh, frozen and canned foods have different numbers, so add each form you buy as its own food, with its own label. The form is added to the name, like \"Sweet potatoes, canned\".";
  });
  addForm.group.innerHTML = GROUPS.map(g => '<option value="' + g.id + '">' + esc(g.label) + "</option>").join("");
  addForm.addEventListener("submit", e => {
    e.preventDefault();
    const v = k => parseFloat(addForm[k].value);
    const form = addForm.form.value, base = addForm.name.value.trim().slice(0, 60), group = addForm.group.value;
    const name = form && base && !base.toLowerCase().includes(form.toLowerCase()) ? base + ", " + form.toLowerCase() : base;
    let qty = parseAmt(addForm.qty.value), unit = addForm.unit.value, word = null;
    const meatPiece = group === "meat" && COUNTED(unit);
    if (meatPiece && !unit.startsWith("each:")) unit = "each:" + unit; // pieces and slices are counted too
    if (unit.startsWith("each:")) { word = unit === "each:other" ? addForm.unitOther.value.trim().toLowerCase().slice(0, 20) : unit.slice(5); unit = "each"; if (!word) { $("#addMsg").textContent = "Type what you count, like patty or bar."; return; } }
    const kcal = v("kcal"), carb = v("carb"), na = isFinite(v("na")) ? v("na") : 0, naSet = isFinite(v("na")), kp = isFinite(v("k")) ? v("k") : null, php = isFinite(v("ph")) ? v("ph") : null, prp = isFinite(v("pro")) ? v("pro") : null;
    const fatG = isFinite(v("fat")) ? v("fat") : 0, satG = isFinite(v("sat")) ? v("sat") : 0;
    let max = parseAmt(addForm.max.value);
    if (addForm.max.value.trim() && !(max > 0)) { $("#addMsg").textContent = "I couldn't read \"Most per meal\". Type a number like 1/2 or 0.5."; return; }
    if (!(max > 0)) max = 0;
    if (!name || !(qty > 0) || !(kcal >= 0) || !(carb >= 0)) { $("#addMsg").textContent = "Please fill in name, serving size (like 1/2), calories and carbs."; return; }
    const shownMax = max ? C.frac(max) + " " + (unit === "each" ? C.eachWord({ word }, max) : max <= 1 && unit !== "oz" ? unit : UNIT_WORD[unit] || unit) : "";
    const label = { qty, unit }; // the serving as typed from the label
    if (unit === "g") { qty = qty / 28.35; max = max / 28.35; unit = "oz"; }
    let f;
    if (meatPiece) {
      const oz = parseAmt(addForm.ozEach.value);
      if (!(oz > 0)) { $("#addMsg").textContent = "Type the ounces of meat in one " + word + ", like 1 1/2. If the package doesn't say, 7 g of protein is about 1 oz."; addForm.ozEach.focus(); return; }
      if (oz > 16) { $("#addMsg").textContent = "That's a lot of meat for one " + word + ". Type ounces, not grams (28 g is 1 oz)."; addForm.ozEach.focus(); return; }
      const all = qty * oz; // oz of meat in the label serving
      f = { qty: 1 / oz, unit: "each", ozEach: oz, kcal: kcal / all, carb: carb / all, na: na / all, measure: "each", fat: fatG / all, sat: satG / all }; // per ounce of meat
      if (kp != null) f.k = kp / all;
      if (php != null) f.ph = php / all;
      if (prp != null) f.pro = prp / all;
    } else if (group === "meat") {
      if (unit !== "oz") { $("#addMsg").textContent = "For meat and fish, enter the serving in oz or grams, or pick something you count, like pieces."; return; }
      f = { qty: 1, unit: "oz", kcal: kcal / qty, carb: carb / qty, na: na / qty, measure: "deck", label }; // per ounce
      if (kp != null) f.k = kp / qty;
      if (php != null) f.ph = php / qty;
      if (prp != null) f.pro = prp / qty;
      f.fat = fatG / qty; f.sat = satG / qty;
    } else {
      const serv = Math.max(0.25, Math.round((kcal / GROUP_KCAL[group]) * 4) / 4); // label serving = this many DASH servings
      const measure = unit === "piece" ? "pcs" : unit === "oz" ? (group === "dairy" ? "dice" : "oz") : unit;
      f = { qty: qty / serv, unit, kcal: kcal / serv, carb: carb / serv, na: na / serv, measure };
      if (kp != null) f.k = kp / serv;
      if (php != null) f.ph = php / serv;
      if (prp != null) f.pro = prp / serv;
      f.fat = fatG / serv; f.sat = satG / serv;
    }
    f = Object.assign(f, { naSet, id: "my_" + Date.now().toString(36), name, group, kidney: max ? "limit" : "ok", mine: true, note: "Added by you from the label." + (max ? " Most per meal: " + shownMax + "." : "") });
    if (word) f.word = word;
    if (max) f.maxMeal = max / f.qty; // in servings
    if (f.label && f.label.unit === "g") showAs[f.id] = "g"; // typed in grams: show grams on Build a meal
    custom = custom.concat(f); rebuildFoods(); have.add(f.id);
    Store.set({ custom, have: [...have], showAs });
    addForm.reset(); $("#unitOtherWrap").hidden = true; showOzEach();
    $("#addMsg").textContent = name + " added" + (max ? " with a limit of " + shownMax + " a meal" : "") + ". It's ticked on your list and in Build a meal under " + GROUPS.find(g => g.id === group).label + ".";
    $("#maxUnit").textContent = "cups";
    renderAll();
  });
  // nutrient boxes on foods you added: saved as you type, so nothing is lost if you leave the page
  function nutBox(el) {
    const d = el.dataset, kid = d.k || d.ph || d.pro || d.na; if (!kid) return false;
    const key = d.k ? "k" : d.ph ? "ph" : d.pro ? "pro" : "na";
    const raw = el.value.trim(), n = parseFloat(raw.replace(",", "."));
    custom = custom.map(f => {
      if (f.id !== kid) return f;
      const g = Object.assign({}, f);
      if (key === "na") { g.na = n >= 0 ? n / perOne(f) : 0; g.naSet = n >= 0; }
      else if (n >= 0) g[key] = n / perOne(f); else delete g[key];
      return g;
    });
    rebuildFoods(); Store.set({ custom });
    el.classList.toggle("bad", !!raw && !(n >= 0));
    return true;
  }
  $("#haveList").addEventListener("input", e => { if (nutBox(e.target)) renderMeal(); });
  $("#haveList").addEventListener("change", e => {
    if (nutBox(e.target)) { renderAll(); return; }
    const id = e.target.dataset.lim; if (!id) return;
    const raw = e.target.value.trim(), amt = parseAmt(raw);
    if (raw && !(amt > 0)) { e.target.value = ""; e.target.placeholder = "type like 1/2"; return; }
    custom = custom.map(f => {
      if (f.id !== id) return f;
      const g = Object.assign({}, f, { kidney: amt > 0 ? "limit" : "ok", note: "Added by you from the label." + (amt > 0 ? " Most per meal: " + C.frac(amt) + " " + (f.unit === "each" ? C.eachWord(f, amt) : f.unit) + "." : "") });
      if (amt > 0) g.maxMeal = amt / f.qty; else delete g.maxMeal;
      return g;
    });
    rebuildFoods(); Store.set({ custom }); renderAll();
  });
  // start a new entry for another form of a food you added (canned vs fresh, and so on)
  $("#haveList").addEventListener("click", e => {
    const b = e.target.closest("[data-again]"); if (!b) return;
    const f = byId[b.dataset.again]; if (!f) return;
    $("#addBox").open = true; addForm.reset(); $("#unitOtherWrap").hidden = true;
    addForm.name.value = f.name.replace(/, (fresh|frozen|canned|cooked|dried)$/i, ""); addForm.group.value = f.group; showOzEach();
    $("#addMsg").textContent = "Pick the form, then copy the numbers from that package's label.";
    $("#addBox").scrollIntoView({ block: "start" }); addForm.form.focus();
  });
  $("#haveList").addEventListener("click", e => {
    const b = e.target.closest("[data-del]"); if (!b) return;
    const id = b.dataset.del;
    custom = custom.filter(f => f.id !== id); have.delete(id); meal = meal.filter(x => x !== id); delete adj[id]; delete keep[id];
    rebuildFoods(); Store.set({ custom, have: [...have], meal, adj }); renderAll();
  });

  $("#haveAll").addEventListener("click", () => { have = new Set(FOODS.filter(f => f.kidney !== "avoid").map(f => f.id)); Store.set({ have: [...have] }); renderHave(); renderRecipes(); renderChips(); });
  $("#haveNone").addEventListener("click", () => { have = new Set(); Store.set({ have: [] }); renderHave(); renderRecipes(); renderChips(); });

  // ---------- food facts ----------
  const FCOLS = [["name", "Food"], ["serv", "Serving"], ["kcal", "Calories"], ["carb", "Carbs g"], ["pro", "Protein g"], ["na", "Sodium mg"], ["k", "Potassium mg"], ["ph", "Phosphorus mg"], ["fat", "Fat g"], ["sat", "Sat. fat g"]];
  const OPTIONAL = ["k", "ph", "pro"]; // blank means "not entered" for your own foods
  let fSort = { key: "name", dir: 1 };
  $("#fgroup").innerHTML = '<option value="">All groups</option>' + GROUPS.map(g => '<option value="' + g.id + '">' + esc(g.label) + "</option>").join("");
  const isMeatOz = f => f.group === "meat" && f.unit === "oz";
  const fMult = f => f.ozEach || (isMeatOz(f) && $("#fdeck").checked ? 3 : 1);
  function factServing(f) {
    if (isMeatOz(f)) return fMult(f) === 3 ? "3 oz cooked = 1 deck" : "1 oz cooked";
    return servingText(f);
  }
  function factVal(f, key) { const v = f[key]; return v == null || v === "" ? null : +v * fMult(f); }
  function renderFacts() {
    const pm = C.perMeal(profile);
    const lim = { carb: pm.carbCap, pro: pm.protein, na: pm.sodium, k: pm.potassium, ph: pm.phosphorus, fat: profile.fatG ? profile.fatG / profile.meals : null, sat: profile.satG ? profile.satG / profile.meals : null };
    $("#factLimits").textContent = "Your limits for one meal: " + [pm.carbCap ? pm.carbCap + " g carbs" : "", pm.protein ? fmt(pm.protein) + " g protein" : "", fmt(pm.sodium) + " mg sodium", pm.potassium ? fmt(pm.potassium) + " mg potassium" : "", pm.phosphorus ? fmt(pm.phosphorus) + " mg phosphorus" : ""].filter(Boolean).join(", ") + ". Change them on My plan.";
    const q = $("#fq").value.trim().toLowerCase(), g = $("#fgroup").value;
    const gi = f => GROUPS.findIndex(x => x.id === f.group) * 1000 + FOODS.indexOf(f);
    const list = FOODS.filter(f => (!q || f.name.toLowerCase().includes(q)) && (!g || f.group === g)).sort((a, b) => {
      const k = fSort.key;
      if (k === "name") return fSort.dir * (gi(a) - gi(b));
      if (k === "serv") return fSort.dir * factServing(a).localeCompare(factServing(b));
      const va = factVal(a, k), vb = factVal(b, k);
      if (va == null && vb == null) return 0; if (va == null) return 1; if (vb == null) return -1; // blanks last
      return fSort.dir * (va - vb);
    });
    const head = "<thead><tr>" + FCOLS.map(([k, l]) => '<th scope="col"' + (fSort.key === k ? ' aria-sort="' + (fSort.dir > 0 ? "ascending" : "descending") + '"' : "") + (k !== "name" && k !== "serv" ? ' class="n"' : "") + '><button type="button" data-fsort="' + k + '">' + l + "</button></th>").join("") + "</tr></thead>";
    const body = list.map(f => {
      const cells = FCOLS.slice(2).map(([k]) => {
        const v = factVal(f, k);
        const shown = v == null ? "" : (k === "pro" || k === "fat" || k === "sat") ? String(Math.round(v * 10) / 10) : String(Math.round(v));
        if (f.mine) return '<td class="n"><input type="text" inputmode="decimal" data-fe="' + f.id + '" data-key="' + k + '" value="' + shown + '" placeholder="' + (OPTIONAL.includes(k) ? "?" : "0") + '" aria-label="' + esc(FCOLS.find(c => c[0] === k)[1]) + " for " + esc(f.name) + '"></td>';
        const hi = lim[k] && v != null && v >= lim[k] / 4;
        return '<td class="n' + (hi ? " hi" : "") + '">' + (v == null ? "?" : shown) + "</td>";
      }).join("");
      return '<tr><td><i style="background:' + COLOR[f.group] + '"></i>' + esc(f.name) + (f.mine ? ' <span class="tag mine">added by you</span>' : "") + '<span class="grp">' + esc(GROUPS.find(x => x.id === f.group).label) + "</span></td><td>" + esc(factServing(f)) + "</td>" + cells + "</tr>";
    }).join("") || '<tr><td colspan="' + FCOLS.length + '" class="empty">No food matches that search.</td></tr>';
    $("#factTable").innerHTML = head + "<tbody>" + body + "</tbody>";
  }
  $("#factTable").addEventListener("click", e => {
    const b = e.target.closest("[data-fsort]"); if (!b) return;
    const k = b.dataset.fsort;
    fSort = fSort.key === k ? { key: k, dir: -fSort.dir } : { key: k, dir: k === "name" || k === "serv" ? 1 : -1 }; // numbers: highest first
    renderFacts();
    const again = document.querySelector('[data-fsort="' + k + '"]'); if (again) again.focus();
  });
  $("#factTable").addEventListener("change", e => {
    const id = e.target.dataset.fe, key = e.target.dataset.key; if (!id) return;
    const raw = e.target.value.trim(), n = parseFloat(raw.replace(",", "."));
    if (raw && !(n >= 0)) { e.target.value = ""; e.target.placeholder = "number"; return; }
    custom = custom.map(f => {
      if (f.id !== id) return f;
      const c = Object.assign({}, f);
      if (!raw) { if (OPTIONAL.includes(key)) delete c[key]; else c[key] = 0; }
      else c[key] = n / fMult(f);
      if (key === "na") c.naSet = !!raw;
      return c;
    });
    rebuildFoods(); Store.set({ custom }); renderAll();
  });
  $("#fq").addEventListener("input", renderFacts);
  $("#fgroup").addEventListener("change", renderFacts);
  $("#fdeck").addEventListener("change", renderFacts);

  // ---------- shopping list ----------
  document.querySelector(".seg").addEventListener("click", e => {
    const b = e.target.closest("[data-mode]"); if (!b) return;
    tickMode = b.dataset.mode;
    document.querySelectorAll(".seg button").forEach(x => x.setAttribute("aria-pressed", x === b));
    $("#modeHelp").innerHTML = tickMode === "shop" ? "Tick what you want to buy. Each ticked item goes on your shopping list, where you can type how much." : 'Tick what you have. "Build a meal" and "Recipe ideas" use these ticks. Foods marked <span class="tag limit">limit</span> or <span class="tag avoid">not on list</span> come from your kidney-friendly grocery list.';
    $("#haveBtns").hidden = tickMode === "shop";
    renderHave(); renderShop();
  });
  const inFrame = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
  $("#repPrint").hidden = inFrame;
  $("#shopPrint").hidden = inFrame; // printing is blocked inside Claude; it works in the PC version
  function shopOrder(x) { const f = byId[x.id]; return f ? GROUPS.findIndex(g => g.id === f.group) * 1000 + FOODS.indexOf(f) : 99999; }
  // prices: "How much" starts with how many (10 cans, 2.5 lb, 1/2 gallon; nothing = 1); cost = that × price per
  const priceKey = name => String(name).toLowerCase().trim();
  function withPrice(x) {
    const k = priceKey(x.name), p = prices[k], a = aisles[k], y = Object.assign({}, x);
    if (p > 0 && !(y.price > 0)) y.price = p;
    if (a && !y.aisle) y.aisle = a;
    if (snotes[k] && !y.note) y.note = snotes[k];
    return y;
  }
  // aisle order: letter, then number (A2 before A10); items without an aisle go last
  function aisleKey(a) { const m = String(a || "").trim().toUpperCase().match(/^([A-Z]*)\s*-?\s*(\d*)/); return m && (m[1] || m[2]) ? [m[1], m[2] ? +m[2] : -1] : null; }
  function byShopOrder(a, b) {
    if (shopSort === "aisle") {
      const x = aisleKey(a.aisle), y = aisleKey(b.aisle);
      if (x && !y) return -1; if (y && !x) return 1;
      if (x && y) { if (x[0] !== y[0]) return x[0] < y[0] ? -1 : 1; if (x[1] !== y[1]) return x[1] - y[1]; }
    }
    return shopOrder(a) - shopOrder(b);
  }
  function howMany(qty) { const m = String(qty || "").trim().match(/^(\d+\s+\d+\/\d+|\d+\/\d+|\d*\.?\d+\s*[¼½¾⅓⅔]?|[¼½¾⅓⅔])/); const n = m ? parseAmt(m[1]) : NaN; return n > 0 ? n : 1; }
  const money = n => "$" + (Math.round(n * 100) / 100).toFixed(2);
  const costOf = x => x.price > 0 ? howMany(x.qty) * x.price : 0;
  const costText = x => { if (!(x.price > 0)) return ""; const n = howMany(x.qty); return (n !== 1 ? +n.toFixed(2) + " × " + money(x.price) + " = " : "") + money(costOf(x)); };
  function perWord(qty) { const w = String(qty || "").trim().replace(/^[\d\s.\/¼½¾⅓⅔]+/, "").split(/\s+/)[0]; return w ? "per " + w.replace(/s$/, "") : "each"; }
  function shopTotals() {
    // only the items ticked in the $ column count toward the total
    const got = shop.filter(x => x.got), sum = got.reduce((s, x) => s + costOf(x), 0), unpriced = got.filter(x => !(x.price > 0)).length;
    const R = taxRates(), tx = R ? got.reduce((s, x) => s + costOf(x) * (isFood(x) ? R.food : R.general) / 100, 0) : 0;
    $("#shopBarTop").hidden = !shop.length;
    $("#shopUntick").disabled = !shop.some(x => x.got || x.cart);
    const note = "for " + got.length + (got.length === 1 ? " item" : " items") + " ticked in $" + (unpriced ? ", " + unpriced + " without a price" : "");
    $("#shopTotal").innerHTML = !shop.length ? "" : !got.length ? '<b>Total $0.00</b> <span class="hint">Tick the $ box on items to add them up.</span>'
      : !R ? "<b>Total " + money(sum) + '</b> <span class="hint">' + note + "</span>"
      : '<span class="sub2">Subtotal ' + money(sum) + " · Tax " + money(tx) + "</span><b>Total " + money(sum + tx) + '</b> <span class="hint">' + note + "</span>";
  }
  function renderShop() {
    $("#shopBar").hidden = tickMode !== "shop";
    $("#shopCount").textContent = shop.length + (shop.length === 1 ? " item" : " items") + " on your list";
    const list = shop.slice().sort(byShopOrder);
    $("#shopSortAisle").checked = shopSort === "aisle";
    $("#shopList").innerHTML = list.map(x => '<li data-sid="' + esc(x.id) + '" class="' + (x.cart ? "incart" : "") + '"><span class="gotit"><input type="checkbox" class="cartbox" data-cart="' + esc(x.id) + '"' + (x.cart ? " checked" : "") + ' aria-label="' + esc(x.name) + ' is in my cart" title="In my cart"><input type="checkbox" data-got="' + esc(x.id) + '"' + (x.got ? " checked" : "") + ' aria-label="Add ' + esc(x.name) + ' to the total" title="Count in the total"></span>' +
      '<span class="sname">' + esc(x.name) + (taxRates() ? '<label class="nonfood"><input type="checkbox" data-nonfood="' + esc(x.id) + '"' + (x.nonfood ? " checked" : "") + "> not food</label>" : "") + (r => r ? ' <span class="tag rinse" title="Drain and rinse before using to wash off salt">' + (r === "if" ? "rinse if canned" : "rinse") + "</span>" : "")(C.rinseOf(profile, byId[x.id] || { name: x.name })) + "</span>" +
      '<input class="saisle" data-aisle="' + esc(x.id) + '" value="' + esc(x.aisle || "") + '" placeholder="Aisle" aria-label="Aisle for ' + esc(x.name) + '" maxlength="5" autocapitalize="characters">' +
      '<span class="paisle">' + esc(x.aisle || "") + "</span>" +
      '<input class="sqty" data-qty="' + esc(x.id) + '" value="' + esc(x.qty || "") + '" placeholder="How much? e.g. 10 cans" aria-label="How much ' + esc(x.name) + '" maxlength="40">' +
      '<span class="pqty">' + esc(x.qty || "") + "</span>" +
      '<label class="sprice"><span class="sper">' + esc(perWord(x.qty)) + '</span> $<input data-price="' + esc(x.id) + '" type="text" inputmode="decimal" value="' + (x.price > 0 ? (Math.round(x.price * 100) / 100).toFixed(2) : "") + '" placeholder="0.00" aria-label="Price ' + esc(perWord(x.qty)) + " for " + esc(x.name) + '"></label>' +
      '<span class="scost" data-cost="' + esc(x.id) + '">' + costText(x) + "</span>" +
      '<button type="button" class="x" data-sdel="' + esc(x.id) + '" aria-label="Remove ' + esc(x.name) + '">×</button>' +
      '<textarea class="snote" data-snote="' + esc(x.id) + '" rows="1" placeholder="Notes: brand, size, coupon…" aria-label="Notes for ' + esc(x.name) + '" maxlength="500">' + esc(x.note || "") + "</textarea>" +
      '<span class="pnote">' + esc(x.note || "") + "</span></li>").join("") ||
      '<li class="empty">Your shopping list is empty. On the Grocery list tab, choose "Tick what to buy" and tick items, or add any item here.</li>';
    shopTotals();
    document.querySelectorAll("#shopList .snote").forEach(growNote);
  }
  function setPrice(id, raw, redraw) {
    const n = parseFloat(String(raw).replace(/[$,\s]/g, ""));
    shop = shop.map(x => { if (x.id !== id) return x; const y = Object.assign({}, x); if (n > 0) y.price = n; else delete y.price; return y; });
    const it = shop.find(x => x.id === id);
    if (it) { if (n > 0) prices[priceKey(it.name)] = n; else delete prices[priceKey(it.name)]; }
    Store.set({ shop, prices });
    if (redraw) renderShop(); else { const c = document.querySelector('[data-cost="' + id + '"]'); if (c && it) c.textContent = costText(it); shopTotals(); }
  }
  $("#shopList").addEventListener("change", e => {
    const g = e.target.dataset.got, q = e.target.dataset.qty;
    if (g) { shop = shop.map(x => x.id === g ? Object.assign({}, x, { got: e.target.checked }) : x); Store.set({ shop }); renderShop(); const again = document.querySelector('[data-got="' + g + '"]'); if (again) again.focus({ preventScroll: true }); }
    const ct = e.target.dataset.cart; // in my cart: crosses the item off, and counts it in the total
    if (ct) { shop = shop.map(x => x.id === ct ? Object.assign({}, x, { cart: e.target.checked }, e.target.checked ? { got: true } : {}) : x); Store.set({ shop }); renderShop(); const again = document.querySelector('[data-cart="' + ct + '"]'); if (again) again.focus({ preventScroll: true }); }
    if (q) { shop = shop.map(x => x.id === q ? Object.assign({}, x, { qty: e.target.value.slice(0, 40) }) : x); Store.set({ shop }); renderShop(); }
    if (e.target.dataset.price) setPrice(e.target.dataset.price, e.target.value, true);
    if (e.target.dataset.aisle) setAisle(e.target.dataset.aisle, e.target.value, shopSort === "aisle");
  });
  function setAisle(id, raw, redraw) {
    const v = String(raw).trim().toUpperCase().slice(0, 5);
    shop = shop.map(x => { if (x.id !== id) return x; const y = Object.assign({}, x); if (v) y.aisle = v; else delete y.aisle; return y; });
    const it = shop.find(x => x.id === id);
    if (it) { if (v) aisles[priceKey(it.name)] = v; else delete aisles[priceKey(it.name)]; }
    Store.set({ shop, aisles });
    if (redraw) renderShop();
  }
  function growNote(t) { t.style.height = "auto"; if (t.scrollHeight) t.style.height = t.scrollHeight + 2 + "px"; else t.style.height = ""; }
  window.addEventListener("hashchange", () => { if (location.hash === "#shop") setTimeout(() => document.querySelectorAll("#shopList .snote").forEach(growNote), 0); }); // the note box grows as you type
  function setNote(id, raw) {
    const v = String(raw).slice(0, 500);
    shop = shop.map(x => { if (x.id !== id) return x; const y = Object.assign({}, x); if (v.trim()) y.note = v; else delete y.note; return y; });
    const it = shop.find(x => x.id === id);
    if (it) { if (v.trim()) snotes[priceKey(it.name)] = v; else delete snotes[priceKey(it.name)]; }
    Store.set({ shop, snotes });
  }
  // sales tax controls
  function renderTax() {
    const sel = $("#taxState");
    if (!sel.options.length) sel.innerHTML = '<option value="">No sales tax</option>' + Object.entries(TAX_RATES).sort((a, b) => a[1][0] < b[1][0] ? -1 : 1).map(([k, r]) => '<option value="' + k + '">' + esc(r[0]) + "</option>").join("");
    sel.value = TAX_RATES[tax.st] ? tax.st : "";
    if (document.activeElement !== $("#taxLocal")) $("#taxLocal").value = tax.local > 0 ? tax.local : "";
    const R = taxRates(); $("#taxLocal").disabled = $("#taxLocalFood").disabled = !R; $("#taxLocalFood").checked = !!(R && R.lf);
    const pct = n => (Math.round(n * 1000) / 1000) + "%";
    $("#taxSum").textContent = R ? R.name + ", food " + pct(R.food) + ", other items " + pct(R.general) : "none";
    $("#taxRates").textContent = !R ? "" : R.name + ": state " + pct(R.stFood) + " on food and " + pct(R.stGeneral) + " on other items" + (R.local ? ", plus your local " + pct(R.local) + (R.lf ? " on both" : " on other items") : "") +
      ". You pay " + pct(R.food) + " on food and " + pct(R.general) + " on other items.";
  }
  const saveTax = () => { Store.set({ tax }); renderTax(); renderShop(); };
  $("#taxState").addEventListener("change", e => { tax = { st: e.target.value, local: tax.local }; delete tax.localFood; saveTax(); });
  $("#taxLocal").addEventListener("change", e => { const n = parseFloat(String(e.target.value).replace(/[%\s]/g, "")); tax = Object.assign({}, tax, { local: n > 0 && n < 15 ? n : 0 }); saveTax(); });
  $("#taxLocalFood").addEventListener("change", e => { tax = Object.assign({}, tax, { localFood: e.target.checked }); saveTax(); });
  $("#shopList").addEventListener("change", e => { const id = e.target.dataset && e.target.dataset.nonfood; if (!id) return;
    shop = shop.map(x => x.id === id ? Object.assign({}, x, { nonfood: e.target.checked }) : x); Store.set({ shop }); shopTotals(); });
  renderTax();
  $("#shopSortAisle").addEventListener("change", e => { shopSort = e.target.checked ? "aisle" : ""; Store.set({ shopSort }); renderShop(); });
  $("#shopList").addEventListener("input", e => {
    if (e.target.dataset.price) { setPrice(e.target.dataset.price, e.target.value, false); return; }
    if (e.target.dataset.snote) { growNote(e.target); setNote(e.target.dataset.snote, e.target.value); const pn = e.target.nextElementSibling; if (pn) pn.textContent = e.target.value; return; }
    if (e.target.dataset.aisle) { e.target.value = e.target.value.toUpperCase(); setAisle(e.target.dataset.aisle, e.target.value, false); const pa = e.target.nextElementSibling; if (pa) pa.textContent = e.target.value; return; }
    const q = e.target.dataset.qty; if (!q) return;
    shop = shop.map(x => x.id === q ? Object.assign({}, x, { qty: e.target.value.slice(0, 40) }) : x); Store.set({ shop });
    const p = e.target.nextElementSibling; if (p) p.textContent = e.target.value;
  });
  $("#shopList").addEventListener("click", e => { const b = e.target.closest("[data-sdel]"); if (!b) return; shop = shop.filter(x => x.id !== b.dataset.sdel); Store.set({ shop }); renderShop(); renderHave(); });
  $("#shopAdd").addEventListener("submit", e => {
    e.preventDefault();
    const f = e.target, name = f.item.value.trim().slice(0, 60); if (!name) return;
    shop = shop.concat(withPrice({ id: "x_" + Date.now().toString(36), name, qty: f.qty.value.trim().slice(0, 40), got: false }));
    Store.set({ shop }); f.reset(); f.item.focus(); renderShop();
  });
  const shopText = () => { const l = shop.slice().sort(byShopOrder).filter(x => !x.cart);
    return l.map(x => "- " + (x.aisle ? "[" + x.aisle + "] " : "") + x.name + (x.qty ? ": " + x.qty : "") + (x.price > 0 ? " (" + money(costOf(x)) + ")" : "") + (x.note ? "\n    " + x.note : "")).join("\n"); };
  $("#shopCopy").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText("Shopping list\n" + shopText()); $("#shopMsg").textContent = "Copied. Paste it into a text or note."; }
    catch (err) { $("#shopMsg").textContent = "Couldn't copy here. Select the list and copy it yourself."; }
  });
  $("#shopPrint").addEventListener("click", () => { try { window.print(); } catch (err) {} });
  $("#shopUntick").addEventListener("click", () => { shop = shop.map(x => x.got || x.cart ? Object.assign({}, x, { got: false, cart: false }) : x); Store.set({ shop }); renderShop(); });
  $("#shopClearGot").addEventListener("click", () => { shop = shop.filter(x => !x.cart); Store.set({ shop }); renderShop(); renderHave(); });
  // ---------- load store prices (a file of kind "my-diet-helper-prices"; never part of the app itself) ----------
  let spData = null;
  function spParse(text) {
    let d; try { d = JSON.parse(text); } catch (e) { return "That file couldn't be read."; }
    if (d && d.kind === "my-diet-helper-list" && Array.isArray(d.items)) {
      const rows = d.items.filter(x => x && (typeof x.name === "string" && x.name.trim() || byId[x.id])).map(x => {
        const f = x.id && byId[x.id], name = (f ? f.name : String(x.name).trim()).slice(0, 60);
        return { id: f ? f.id : "", name, qty: String(x.qty || "").trim().slice(0, 40), note: String(x.note || "").trim().slice(0, 500) };
      });
      return rows.length ? { list: true, rows, title: String(d.title || "") } : "That list has no items in it.";
    }
    if (!d || d.kind !== "my-diet-helper-prices" || !Array.isArray(d.items)) return "That isn't a Ward's Diet Helper prices file.";
    const rows = d.items.filter(x => x && typeof x.name === "string" && x.name.trim()).map(x => {
      const price = Number(x.price), per = String(x.per || "").trim().slice(0, 40), note = String(x.note || "").trim();
      const store = String(d.store || "Store").split(",")[0].replace(/\s*(Supercenter|Neighborhood Market)?\s*#?\d*$/i, "").trim() || "Store";
      return { k: priceKey(x.name), id: x.id, price: price > 0 && price < 10000 ? Math.round(price * 100) / 100 : 0,
        note: note ? (store + (per ? ", per " + per : "") + ": " + note).slice(0, 500) : "" };
    }).filter(r => r.price || r.note);
    if (!rows.length) return "That file has no prices in it.";
    return { rows, store: String(d.store || ""), checked: String(d.checked || "") };
  }
  function spShow(r) {
    spData = typeof r === "string" ? null : r; $("#spBtns").hidden = !spData || !!spData.list; $("#spAddRow").hidden = !spData || !spData.list;
    if (spData && spData.list) {
      const on = spData.rows.filter(x => shopHas(x)).length, n = spData.rows.length - on;
      $("#spPreview").innerHTML = "<p>" + esc(spData.title || "A list of items") + ": <b>" + n + " to add</b>" + (on ? ", " + on + " already on your list (skipped)" : "") + ".</p>";
      if (!n) $("#spAddRow").hidden = true; return;
    }
    if (!spData) { $("#spPreview").innerHTML = '<p class="hint">' + esc(r) + "</p>"; return; }
    const pr = spData.rows.filter(x => x.price), nt = spData.rows.filter(x => x.note);
    const mineP = pr.filter(x => prices[x.k] > 0 && prices[x.k] !== x.price).length, mineN = nt.filter(x => snotes[x.k] && snotes[x.k] !== x.note).length;
    $("#spPreview").innerHTML = "<p>" + esc(spData.store || "Store prices") + (spData.checked ? ", checked " + esc(spData.checked) : "") + ": <b>" + pr.length + " prices</b> and <b>" + nt.length + " notes</b>" + ". " +
      (mineP || mineN ? mineP + " of the prices and " + mineN + " of the notes would replace ones you already have." : "None of them would replace anything you typed.") + "</p>";
  }
  function spApply(replace) {
    if (!spData) return; let np = 0, nn = 0;
    spData.rows.forEach(r => {
      if (r.price && (replace || !(prices[r.k] > 0))) { if (prices[r.k] !== r.price) np++; prices[r.k] = r.price; }
      if (r.note && (replace || !snotes[r.k])) { if (snotes[r.k] !== r.note) nn++; snotes[r.k] = r.note; }
    });
    const byK = {}; spData.rows.forEach(r => { byK[r.k] = r; });
    shop = shop.map(x => { const r = byK[priceKey(x.name)]; if (!r) return x; const y = Object.assign({}, x);
      if (r.price && (replace || !(y.price > 0))) y.price = r.price;
      if (r.note && (replace || !y.note)) y.note = r.note; return y; });
    Store.set({ prices, snotes, shop }); renderShop();
    $("#spPreview").innerHTML = '<p>Done: ' + np + " prices and " + nn + " notes" + " filled in. Your shopping list uses them now, and new items pick them up when you add them.</p>";
    $("#spBtns").hidden = true; spData = null; $("#spText").value = ""; $("#spFile").value = "";
  }
  $("#spFile").addEventListener("change", e => { const f = e.target.files && e.target.files[0]; if (!f) return;
    if (f.size > 2e6) { spShow("That file is too big to be a prices file."); return; }
    const rd = new FileReader(); rd.onload = () => spShow(spParse(String(rd.result))); rd.readAsText(f); });
  $("#spCheck").addEventListener("click", () => spShow(spParse($("#spText").value)));
  function shopHas(r) { return shop.some(x => (r.id && x.id === r.id) || priceKey(x.name) === priceKey(r.name)); }
  $("#spAdd").addEventListener("click", () => {
    if (!spData || !spData.list) return; let n = 0;
    spData.rows.forEach((r, i) => { if (shopHas(r)) return; n++;
      const y = withPrice({ id: r.id || "x_" + Date.now().toString(36) + i, name: r.name, qty: r.qty, got: false });
      if (r.note && !y.note) { y.note = r.note; snotes[priceKey(r.name)] = r.note; }
      shop = shop.concat(y); });
    Store.set({ shop, snotes }); renderShop(); renderHave();
    $("#spPreview").innerHTML = "<p>Done: " + n + (n === 1 ? " item" : " items") + " added to your list.</p>";
    $("#spAddRow").hidden = true; spData = null; $("#spText").value = ""; $("#spFile").value = "";
  });
  $("#spBlanks").addEventListener("click", () => spApply(false));
  $("#spAll").addEventListener("click", () => spApply(true));
  let clearArmed = false;
  $("#shopClear").addEventListener("click", () => {
    if (!clearArmed) { clearArmed = true; $("#shopClear").textContent = "Tap again to clear everything"; setTimeout(() => { clearArmed = false; $("#shopClear").textContent = "Clear the whole list"; }, 4000); return; }
    clearArmed = false; shop = []; Store.set({ shop }); $("#shopClear").textContent = "Clear the whole list"; renderShop(); renderHave();
  });

  // ---------- recipes ----------
  // ---------- my own recipes ----------
  let myRecipes = Array.isArray(st.myRecipes) ? st.myRecipes.filter(r => r && r.id && r.name) : [];
  let recSel = null, recFoods = [];
  const allRecipes = () => myRecipes.map(r => Object.assign({}, r, { foods: (r.foods || []).filter(id => byId[id]), mine: true })).concat(RECIPES);
  function renderRecIng() {
    $("#recIng").innerHTML = recFoods.map(id => "<li>" + esc(byId[id] ? byId[id].name : id) + '<button type="button" data-recrm="' + esc(id) + '" aria-label="Remove ' + esc(byId[id] ? byId[id].name : id) + '">×</button></li>').join("") || '<li class="hint" style="background:none;padding:0">No ingredients yet.</li>';
  }
  // a food typed in a recipe that isn't on the food list: add it to the Grocery list with typical numbers for its group
  function typicalFood(name, group) {
    const g = BASE.filter(f => f.group === group && !f.mine);
    const units = {}; g.forEach(f => { units[f.unit] = (units[f.unit] || 0) + 1; });
    const unit = Object.keys(units).sort((a, b) => units[b] - units[a])[0] || "cup", same = g.filter(f => f.unit === unit);
    const med = k => { const v = same.map(f => f[k]).filter(x => typeof x === "number").sort((a, b) => a - b); return v.length ? v[Math.floor(v.length / 2)] : 0; };
    const f = { id: "my_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: name.slice(0, 60), group, unit, qty: med("qty") || 1, mine: true, fromRecipe: true, kidney: "ok",
      measure: (same.find(x => x.measure) || {}).measure || unit, note: "Added from a recipe, with typical numbers for " + GROUPS.find(x => x.id === group).label.toLowerCase() + ". Enter the label facts on the Grocery list for better portions." };
    ["kcal", "carb", "na", "k", "ph", "pro", "fat", "sat"].forEach(k => { f[k] = med(k); });
    return f;
  }
  function addRecipeFood(name, group) {
    const f = typicalFood(name, group);
    custom = custom.concat(f); rebuildFoods(); Store.set({ custom });
    recFoods.push(f.id); $("#recQ").value = ""; recHits(); renderRecIng(); renderHave(); renderFacts();
    $("#recMsg").textContent = f.name + " added to your Grocery list under " + GROUPS.find(x => x.id === group).label + ".";
    return f;
  }
  const newFoodButtons = t => '<p class="hint">Not on the food list. Add <b>' + esc(t) + '</b> to your Grocery list as:</p><div class="gqhits">' + GROUPS.map(g => '<button type="button" data-recnew="' + g.id + '">' + esc(g.label) + "</button>").join("") + "</div>";
  function recHits() {
    const t = $("#recQ").value.trim();
    const hits = t ? findFoods(t).filter(f => byId[f.id] && !recFoods.includes(f.id)) : [];
    $("#recHits").innerHTML = !t ? "" : hits.length ? hits.slice(0, 12).map((f, i) => '<button type="button" role="option" data-recadd="' + f.id + '"' + (i ? "" : ' class="best"') + ">+ " + esc(f.name) + "</button>").join("") +
      (hits.some(f => f.name.toLowerCase() === t.toLowerCase()) ? "" : '<details class="recnewd"><summary>None of these? Add "' + esc(t) + '" as a new food</summary>' + newFoodButtons(t) + "</details>") : newFoodButtons(t);
  }
  function fillRecForm() {
    const f = $("#recForm"), r = myRecipes.find(x => x.id === recSel);
    f.reset(); $("#recQ").value = ""; $("#recHits").innerHTML = "";
    recFoods = r ? (r.foods || []).filter(id => byId[id]) : [];
    if (r) { f.name.value = r.name; f.other.value = r.other || ""; f.extras.value = r.extras || ""; f.steps.value = (r.steps || []).join("\n"); }
    $("#recDel").hidden = !r; $("#recEditSum").textContent = r ? "Change " + r.name : "Add my own recipe";
    renderRecIng();
  }
  $("#recQ").addEventListener("input", recHits);
  $("#recQ").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); const b = $("#recHits [data-recadd]"); if (b) b.click(); } });
  $("#recHits").addEventListener("click", e => { const nb = e.target.closest("[data-recnew]"); if (nb) { const t = $("#recQ").value.trim(); if (t) addRecipeFood(t[0].toUpperCase() + t.slice(1), nb.dataset.recnew); $("#recQ").focus(); return; } const b = e.target.closest("[data-recadd]"); if (!b) return; recFoods.push(b.dataset.recadd); $("#recQ").value = ""; recHits(); renderRecIng(); $("#recQ").focus(); });
  $("#recIng").addEventListener("click", e => { const b = e.target.closest("[data-recrm]"); if (!b) return; recFoods = recFoods.filter(id => id !== b.dataset.recrm); renderRecIng(); });
  $("#recCancel").addEventListener("click", () => { recSel = null; fillRecForm(); $("#recEdit").open = false; });
  $("#recForm").addEventListener("submit", e => {
    e.preventDefault();
    const f = e.target, name = f.name.value.trim().slice(0, 80);
    if (!name) { $("#recMsg").textContent = "Please give the recipe a name."; return; }
    // text still in the ingredient box: add the best match, or keep it as an other ingredient
    const left = $("#recQ").value.trim();
    if (left) { const hit = findFoods(left).find(x => byId[x.id] && !recFoods.includes(x.id)); if (hit) recFoods.push(hit.id); else { recHits(); $("#recMsg").textContent = "\"" + left + "\" isn't on the food list yet. Pick what kind of food it is above, and it's added to your Grocery list."; $("#recQ").focus(); return; } }
    const r = { id: recSel || "rc_" + Date.now().toString(36), name, foods: recFoods.slice(), other: f.other.value.trim().slice(0, 200), extras: f.extras.value.trim().slice(0, 150), steps: f.steps.value.split(/\n+/).map(s => s.trim()).filter(Boolean).slice(0, 30) };
    myRecipes = recSel ? myRecipes.map(x => x.id === r.id ? r : x) : [r].concat(myRecipes);
    Store.set({ myRecipes }); recSel = null; fillRecForm(); $("#recEdit").open = false;
    $("#recMsg").textContent = ""; renderRecipes();
    $("#recSaved").textContent = "Saved " + name + "." + (r.foods.length ? "" : " It has no foods from the food list, so the app can't portion it. Use Change to add some.");
    const card = document.querySelector('[data-r="' + r.id + '"]'); if (card) card.closest(".rcard").scrollIntoView({ block: "center" });
  });
  $("#recDel").addEventListener("click", () => {
    const r = myRecipes.find(x => x.id === recSel); if (!r) return;
    myRecipes = myRecipes.filter(x => x.id !== r.id); Store.set({ myRecipes });
    recSel = null; fillRecForm(); $("#recEdit").open = false; renderRecipes();
    $("#recSaved").textContent = "Deleted " + r.name + ".";
  });
  $("#recEditSum").addEventListener("click", () => { $("#recSaved").textContent = ""; });
  renderRecIng();
  function renderRecipes() {
    const share = x => x.r.foods.length ? x.got / x.r.foods.length : 0;
    const list = allRecipes().map(r => ({ r, got: r.foods.filter(id => have.has(id)).length })).sort((a, b) => (b.r.mine ? 1 : 0) - (a.r.mine ? 1 : 0) || share(b) - share(a) || a.r.foods.length - b.r.foods.length);
    $("#recipeList").innerHTML = list.map(({ r, got }) => {
      const missing = r.foods.filter(id => !have.has(id));
      const plan = r.foods.length ? C.planMeal(profile, r.foods.map(id => byId[id])) : { rows: [], tot: { kcal: 0 } };
      const amt = Object.fromEntries(plan.rows.map(x => [x.food.id, x.d ? x.d.big : "skip"]));
      return '<article class="rcard"><div class="rbar">' + r.foods.map(id => '<i style="background:' + COLOR[byId[id].group] + '"></i>').join("") + "</div>" +
        (r.mine ? '<span class="tag mine">my recipe</span>' : "") + "<h3>" + esc(r.name) + '</h3><p class="got">' + (!r.foods.length ? "No foods from the food list yet" : have.size ? "You have " + got + " of " + r.foods.length : r.foods.length + " ingredients") + "</p>" +
        '<ul class="ing">' + r.foods.map(id => "<li" + (have.size && !have.has(id) ? ' class="miss"' : "") + "><b>" + esc(amt[id]) + "</b>" + (["piece", "item"].includes(byId[id].unit) ? "" : " " + esc(byId[id].name.toLowerCase())) + "</li>").join("") + "</ul>" +
        (r.foods.length ? '<p class="hint">Amounts are your portion for one meal, about ' + fmt(plan.tot.kcal) + " calories.</p>" : "") +
        (r.other ? '<p class="extras">Also: ' + esc(r.other) + ".</p>" : "") +
        (r.extras ? '<p class="extras">Season with ' + esc(r.extras) + ".</p>" : "") +
        ((r.steps || []).length ? "<details><summary>How to make it</summary><ol>" + r.steps.map(s => "<li>" + esc(s) + "</li>").join("") + "</ol></details>" : "") +
        (have.size && missing.length ? '<p class="hint">Need: ' + esc(missing.map(id => byId[id].name).join(", ")) + "</p>" : "") +
        '<div class="row">' + (r.foods.length ? '<button type="button" class="solid" data-r="' + esc(r.id) + '">Portion this meal</button>' : "") + (r.mine ? '<button type="button" class="ghost" data-redit="' + esc(r.id) + '">Change</button>' : "") + "</div></article>";
    }).join("");
  }
  $("#recipeList").addEventListener("click", e => {
    const ed = e.target.closest("[data-redit]");
    if (ed) { recSel = ed.dataset.redit; fillRecForm(); $("#recEdit").open = true; $("#recEdit").scrollIntoView({ block: "start" }); return; }
    const b = e.target.closest("[data-r]"); if (!b) return;
    const r = allRecipes().find(x => x.id === b.dataset.r); if (!r) return;
    isSample = false; meal = r.foods.slice(); adj = {}; keep = {}; loggedId = null; $("#ateMsg").textContent = ""; Store.set({ meal, adj, keep, loggedId });
    renderChips(); renderMeal(); location.hash = "meal"; window.scrollTo(0, 0);
  });

  // ---------- storage status ----------
  function showStatus() { $("#saveState").textContent = Store.status() === "account" ? "Saved to your Claude account, so it follows you to other devices." : "Saved on this device."; }
  Store.on((s, why) => {
    showStatus();
    if (why !== "remote") { if (!Store.pending()) renderMeal(); return; }
    custom = Array.isArray(s.custom) ? s.custom.filter(f => f && f.id && f.group) : []; rebuildFoods();
    mealHist = Array.isArray(s.mealHist) ? s.mealHist.filter(h => h && h.id && Array.isArray(h.meal)) : []; mealSince = s.mealSince && typeof s.mealSince === "object" ? s.mealSince : null;
    myRecipes = Array.isArray(s.myRecipes) ? s.myRecipes.filter(r => r && r.id && r.name) : [];
    st = s; profile = C.normalize(s.profile); have = new Set((s.have || []).filter(id => byId[id] || String(id).startsWith("sx_")));
    if (Array.isArray(s.meal)) { meal = s.meal.filter(id => byId[id]); isSample = false; }
    adj = s.adj && typeof s.adj === "object" ? Object.assign({}, s.adj) : {};
    keep = s.keep && typeof s.keep === "object" ? Object.assign({}, s.keep) : {};
    showAs = s.showAs && typeof s.showAs === "object" ? Object.assign({}, s.showAs) : {};
    log = Array.isArray(s.log) ? s.log : [];
    loggedId = s.loggedId || null;
    logEdit = s.logEdit && s.logEdit.id ? s.logEdit : null;
    planDate = typeof s.planDate === "string" ? s.planDate : ""; planDateAt = +s.planDateAt || 0;
    shop = Array.isArray(s.shop) ? s.shop.filter(x => x && x.id && x.name) : [];
    prices = s.prices && typeof s.prices === "object" ? Object.assign({}, s.prices) : {};
    aisles = s.aisles && typeof s.aisles === "object" ? Object.assign({}, s.aisles) : {};
    shopSort = s.shopSort === "aisle" ? "aisle" : "";
    snotes = s.snotes && typeof s.snotes === "object" ? Object.assign({}, s.snotes) : {};
    tax = s.tax && typeof s.tax === "object" ? Object.assign({}, s.tax) : {}; renderTax();
    favs = Array.isArray(s.favs) ? s.favs.filter(x => x && x.id && Array.isArray(x.meal)) : [];
    snacks = cleanSnacks(s.snacks);
    bg = Array.isArray(s.bg) ? s.bg.filter(x => x && x.date && x.v > 0) : [];
    weights = Array.isArray(s.weights) ? s.weights.filter(w => w && w.date && w.lb > 0) : [];
    meds = cleanMeds(s.meds); medTaken = Array.isArray(s.medTaken) ? s.medTaken.filter(x => x && x.id && x.date && x.med) : []; checks = Array.isArray(s.checks) ? s.checks.filter(x => x && x.date) : [];
    if (useLatestWeight()) Store.set({ profile }); // the newest weigh-in from any device sets the plan weight
    fillForm(); renderAll(); route();
  });

  // frozen header: the title scrolls away, the tabs stay pinned at the top
  function pinTabs() {
    const top = $(".top"), nav = $(".tabs"), r = document.documentElement.style;
    const shift = nav.getBoundingClientRect().top - top.getBoundingClientRect().top;
    r.setProperty("--topShift", -Math.round(shift) + "px");
    r.setProperty("--tabsH", Math.round(nav.getBoundingClientRect().height) + "px");
  }
  window.addEventListener("resize", pinTabs);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(pinTabs);
  pinTabs();

  // ---------- updates: the web copy checks for a newer version ----------
  const APP_VER = (document.querySelector('meta[name="app-version"]') || {}).content || "";
  $("#appVer").textContent = APP_VER || "?";
  async function checkUpdate(asked) {
    if (!/github\.io$/.test(location.hostname) || !APP_VER) { if (asked) $("#verMsg").textContent = " This copy doesn't update itself. Get the newest from the online app."; return; } // only the online copy
    try {
      const r = await fetch(location.pathname + "?check=" + Date.now(), { cache: "no-store" });
      const m = (await r.text()).match(/<meta name="app-version" content="([^"]+)">/);
      if (!m || m[1] === APP_VER) { if (asked) $("#verMsg").textContent = " You have the newest version."; return; }
      if (asked) { Store.flush && Store.flush(); location.replace(location.pathname + "?v=" + encodeURIComponent(m[1]) + location.hash); return; }
      const bar = $("#updateBar");
      bar.innerHTML = '<button type="button" id="doUpdate">Version ' + esc(m[1]) + " is ready. Tap to update.</button>";
      bar.hidden = false;
      $("#doUpdate").onclick = () => { Store.flush && Store.flush(); location.replace(location.pathname + "?v=" + encodeURIComponent(m[1]) + location.hash); };
    } catch (e) { if (asked) $("#verMsg").textContent = " Couldn't check. Are you online?"; }
  }
  $("#checkVer").addEventListener("click", () => { $("#verMsg").textContent = " Checking…"; checkUpdate(true); });
  checkUpdate();
  setInterval(checkUpdate, 10 * 60 * 1000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") checkUpdate(); });
  // ---------- meal history: a meal left on Build a meal for an hour is kept for 2 days ----------
  const HIST_MS = 3600e3, HIST_KEEP = 2 * 864e5;
  let mealHist = Array.isArray(st.mealHist) ? st.mealHist.filter(h => h && h.id && Array.isArray(h.meal)) : [];
  let mealSince = st.mealSince && typeof st.mealSince === "object" ? st.mealSince : null;
  const mealSig = () => JSON.stringify([meal.slice().sort(), Object.keys(adj).sort().map(k => [k, adj[k]])]);
  function histTick() {
    const now = Date.now(), patch = {};
    const kept = mealHist.filter(h => now - h.at < HIST_KEEP);
    if (kept.length !== mealHist.length) { mealHist = kept; patch.mealHist = mealHist; }
    if (isSample || !meal.length) { if (mealSince) { mealSince = null; patch.mealSince = null; } }
    else {
      const sig = mealSig();
      if (!mealSince || mealSince.sig !== sig) { mealSince = { sig, at: now }; patch.mealSince = mealSince; }
      else if (now - mealSince.at >= HIST_MS && now - mealSince.at < HIST_KEEP && !mealHist.some(h => h.since === mealSince.at && h.sig === sig)) {
        const res = computeMeal(meal, adj, keep), rows = res.rows.filter(r => r.d);
        if (rows.length) {
          mealHist = [{ id: "h" + mealSince.at.toString(36), at: mealSince.at, since: mealSince.at, sig, meal: meal.slice(), adj: Object.assign({}, adj), keep: Object.assign({}, keep), day: planKey(),
            kcal: Math.round(C.sumItems(rows.map(C.logItem)).kcal), names: rows.map(r => r.food.name.split(",")[0]) }].concat(mealHist).slice(0, 40);
          patch.mealHist = mealHist;
        }
      }
    }
    if (Object.keys(patch).length) { Store.set(patch); if (patch.mealHist) renderHist(); }
  }
  function renderHist() {
    const box = $("#mealHist"); if (!box) return;
    const now = Date.now(), list = mealHist.filter(h => now - h.at < HIST_KEEP).sort((a, b) => b.at - a.at);
    const when = t => { const d = new Date(t), k = dayKey(d); return (k === dayKey(new Date()) ? "Today" : k === shift(dayKey(new Date()), -1) ? "Yesterday" : niceDate(k, { weekday: "short", month: "short", day: "numeric" })) + " " + clock(pad(d.getHours()) + ":" + pad(d.getMinutes())); };
    const hp = pickList(list, histSel, h => when(h.at) + " · " + h.names.slice(0, 3).join(", ") + (h.names.length > 3 ? "…" : ""), "hist");
    box.innerHTML = list.length ? "<h3>Meal history <small>last 2 days</small></h3>" + hp.html + hp.shown.map(h => '<div class="fav"><div><b>' + esc(when(h.at)) + "</b><small>" + esc(h.names.join(", ")) + " · " + fmt(h.kcal) + ' cal</small></div><button type="button" class="ghost" data-huse="' + esc(h.id) + '">Use again</button><button type="button" class="solid" data-hate="' + esc(h.id) + '">I ate this</button><button type="button" class="x" data-hdel="' + esc(h.id) + '" aria-label="Remove from history">×</button></div>').join("") +
      '<p class="hint" id="histMsg" role="status">A meal that stays on Build a meal for an hour is saved here. Each one is cleared after 2 days.</p>' : '<h3>Meal history <small>last 2 days</small></h3><p class="hint">Empty for now. A meal that stays on the plate for an hour, without changes, is saved here automatically. Each one is cleared after 2 days.</p>';
  }
  $("#mealHist").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    const id = b.dataset.huse || b.dataset.hate || b.dataset.hdel, h = mealHist.find(x => x.id === id); if (!h) return;
    if (b.dataset.hdel) { mealHist = mealHist.filter(x => x.id !== id); Store.set({ mealHist }); renderHist(); return; }
    if (b.dataset.huse) {
      isSample = false; meal = h.meal.filter(x => byId[x]); adj = Object.assign({}, h.adj || {}); keep = Object.assign({}, h.keep || {}); loggedId = null;
      $("#ateMsg").textContent = "Put back the meal from " + clock(pad(new Date(h.at).getHours()) + ":" + pad(new Date(h.at).getMinutes())) + ".";
      Store.set({ meal, adj, keep, loggedId }); renderChips(); renderMeal(); window.scrollTo(0, 0); return;
    }
    const rows = computeMeal(h.meal, h.adj, h.keep).rows.filter(r => r.d); if (!rows.length) return;
    const d = new Date(h.at), date = h.day && h.day <= dayKey(new Date()) ? h.day : dayKey(d);
    log = log.concat({ id: "m" + Date.now().toString(36), date, time: pad(d.getHours()) + ":" + pad(d.getMinutes()), items: rows.map(C.logItem) });
    saveLog(); logDay = date; renderLog(); renderMeal();
    $("#histMsg").innerHTML = "Logged for " + esc(dayName(date)) + " at " + esc(clock(pad(d.getHours()) + ":" + pad(d.getMinutes()))) + '. <a href="#log">See the totals</a>. You can change the time on My log.';
  });
  setInterval(histTick, 60e3);
  ["#favs", "#mealHist"].forEach(s => $(s).addEventListener("change", e => {
    const p = e.target.dataset && e.target.dataset.pick; if (!p) return;
    if (p === "fav") { favSel = e.target.value; renderFavs(); } else { histSel = e.target.value; renderHist(); }
    const sel = $(s + " select[data-pick]"); if (sel) sel.focus();
  }));
  document.addEventListener("visibilitychange", () => { if (!document.hidden) histTick(); });
  function renderAll() { renderChips(); renderMeal(); renderPlan(); renderHave(); renderFacts(); renderRecipes(); renderLog(); renderSnacks(); renderWeight(); renderBg(); renderMeds(); renderReport(); renderFavs(); renderHist(); showEditBar(); showSync(); showFolder(); renderShop(); }
  fillForm(); renderAll(); route(); showStatus(); histTick(); showEditBar(); planDayTick();
  if (loggedId && log.some(m => m.id === loggedId)) $("#ateMsg").textContent = "This meal is already in your log.";
}
