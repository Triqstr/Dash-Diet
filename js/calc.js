// Calorie and portion math. No DOM here, so it can be tested with node.
(function (root) {
  "use strict";

  const ACTIVITY = {
    sedentary: { f: 1.2, label: "Mostly sitting" },
    light: { f: 1.375, label: "Light: walks a few days a week" },
    moderate: { f: 1.55, label: "Moderate: exercise most days" },
    active: { f: 1.725, label: "Very active" },
  };

  const DEFAULT_PROFILE = {
    sex: "male", age: 45, heightFt: 5, heightIn: 8, weightLb: 200, goalLb: 170,
    activity: "sedentary", pace: 1, meals: 3, kidney: true, diabetes: false, carbLimit: true, carbCap: 60, sodiumCap: 2300, potCap: 2000, phCap: 1000, proG: 0, meatOz: 6,
    sweetWeek: 5, nutsWeek: 5, fatTsp: 3, fatG: 60, satG: 15, dairyDay: 2, juiceCup: 0.5, coffeeCup: 2, fluidCup: 0, fluidMin: 8, alcDay: 1, bgHighFast: 130, bgHighAfter: 180, bgLow: 70,
  };

  // DASH servings per day by calorie level (NHLBI tables; middle of each range).
  // meat is ounces per day, nuts and sweets are servings per WEEK.
  // dairy is in grocery-list servings (1/2 cup milk or yogurt, 1 oz cheese),
  // which are half of a DASH serving (1 cup milk, 1.5 oz cheese).
  const TIERS = [
    { kcal: 1200, grain: 4.5, veg: 3.5, fruit: 3.5, dairy: 5, meat: 3, nuts: 3, fat: 1, sweet: 3 },
    { kcal: 1400, grain: 5.5, veg: 3.5, fruit: 4, dairy: 5, meat: 3.5, nuts: 3, fat: 1, sweet: 3 },
    { kcal: 1600, grain: 6, veg: 3.5, fruit: 4, dairy: 5, meat: 4.5, nuts: 3, fat: 2, sweet: 0 },
    { kcal: 1800, grain: 6, veg: 3.5, fruit: 4.5, dairy: 5, meat: 6, nuts: 4, fat: 2.5, sweet: 5 },
    { kcal: 2000, grain: 7, veg: 4.5, fruit: 4.5, dairy: 5, meat: 6, nuts: 4.5, fat: 2.5, sweet: 5 },
    { kcal: 2600, grain: 10.5, veg: 5.5, fruit: 5.5, dairy: 6, meat: 6, nuts: 7, fat: 3, sweet: 14 },
    { kcal: 3100, grain: 12.5, veg: 6, fruit: 6, dairy: 7, meat: 7.5, nuts: 7, fat: 4, sweet: 14 },
  ];
  const KEYS = ["grain", "veg", "fruit", "dairy", "meat", "nuts", "fat", "sweet"];

  function num(v, d) { const n = parseFloat(v); return isFinite(n) ? n : d; }

  function normalize(p) {
    const q = Object.assign({}, DEFAULT_PROFILE, p || {});
    q.age = Math.min(100, Math.max(18, num(q.age, 45)));
    q.heightFt = Math.min(8, Math.max(3, num(q.heightFt, 5)));
    q.heightIn = Math.min(11.9, Math.max(0, num(q.heightIn, 8)));
    q.weightLb = Math.min(900, Math.max(80, num(q.weightLb, 200)));
    q.goalLb = Math.min(q.weightLb, Math.max(80, num(q.goalLb, q.weightLb)));
    q.startLb = num(q.startLb, 0); q.startLb = q.startLb >= 80 && q.startLb <= 900 ? q.startLb : 0; // 0 = use the first weigh-in
    q.pace = Math.min(2, Math.max(0, num(q.pace, 1)));
    q.meals = Math.min(4, Math.max(1, Math.round(num(q.meals, 3))));
    q.carbCap = Math.min(150, Math.max(30, num(q.carbCap, 60)));
    q.sodiumCap = Math.min(3000, Math.max(1000, num(q.sodiumCap, 2300)));
    q.potCap = Math.min(6000, Math.max(500, num(q.potCap, 2000)));
    q.phCap = Math.min(3000, Math.max(300, num(q.phCap, 1000)));
    q.proG = Math.min(300, Math.max(0, num(q.proG, 0))); // 0 = no protein limit
    [["sweetWeek", 5, 0, 30], ["nutsWeek", 5, 0, 30], ["fatTsp", 3, 0, 20], ["fatG", 60, 10, 200], ["satG", 15, 5, 60],
     ["dairyDay", 2, 0, 8], ["juiceCup", 0.5, 0, 4], ["coffeeCup", 2, 0, 10], ["fluidCup", 0, 0, 20], ["fluidMin", 8, 0, 20], ["alcDay", 1, 0, 6], ["bgHighFast", 130, 80, 250], ["bgHighAfter", 180, 100, 300], ["bgLow", 70, 50, 100]].forEach(([k, d, lo, hi]) => { q[k] = Math.min(hi, Math.max(lo, num(q[k], d))); });
    q.meatOz = Math.min(12, Math.max(0, num(q.meatOz, 6)));
    if (!ACTIVITY[q.activity]) q.activity = "sedentary";
    q.sex = q.sex === "female" ? "female" : "male";
    q.kidney = q.kidney !== false;
    q.diabetes = q.diabetes === true;
    q.lymph = q.lymph === true;
    if (q.lymph) q.sodiumCap = Math.min(q.sodiumCap, 2300); // lymphedema: salt makes the body hold water
    q.carbLimit = q.carbLimit !== false;
    return q;
  }

  // Mifflin-St Jeor resting calories, then activity, then a deficit for the
  // chosen pace (3,500 kcal per pound, so 500 kcal/day per lb/week).
  function calories(p) {
    p = normalize(p);
    const kg = p.weightLb * 0.453592;
    const cm = (p.heightFt * 12 + p.heightIn) * 2.54;
    const bmr = 10 * kg + 6.25 * cm - 5 * p.age + (p.sex === "male" ? 5 : -161);
    const tdee = bmr * ACTIVITY[p.activity].f;
    const floor = p.sex === "male" ? 1500 : 1200;
    const raw = tdee - p.pace * 500;
    const target = Math.round(Math.max(floor, raw) / 50) * 50;
    const realPace = Math.max(0, (tdee - target) / 500);
    const toLose = Math.max(0, p.weightLb - p.goalLb);
    const m = cm / 100;
    return {
      bmr: Math.round(bmr), tdee: Math.round(tdee), target, floor, floorHit: raw < floor,
      pace: realPace, toLose, weeks: realPace > 0 ? Math.ceil(toLose / realPace) : null,
      bmi: kg / (m * m), goalBmi: (p.goalLb * 0.453592) / (m * m),
    };
  }

  // meatOz: the person's own daily meat limit (DASH: 6 oz or less; a doctor's number wins)
  function dailyServings(kcal, kidney, meatOz) {
    let lo = TIERS[0], hi = TIERS[TIERS.length - 1];
    if (kcal <= lo.kcal) hi = lo;
    else if (kcal >= hi.kcal) lo = hi;
    else for (let i = 0; i < TIERS.length - 1; i++) {
      if (kcal >= TIERS[i].kcal && kcal <= TIERS[i + 1].kcal) { lo = TIERS[i]; hi = TIERS[i + 1]; break; }
    }
    const t = hi.kcal === lo.kcal ? 0 : (kcal - lo.kcal) / (hi.kcal - lo.kcal);
    const s = {};
    KEYS.forEach(k => { s[k] = Math.round((lo[k] + (hi[k] - lo[k]) * t) * 2) / 2; });
    s.meat = meatOz != null ? meatOz : Math.min(s.meat, 6);
    if (kidney) s.dairy = Math.min(s.dairy, 2); // grocery list: 1 to 2 servings a day
    return s;
  }

  function perMeal(p) {
    p = normalize(p);
    const c = calories(p);
    const day = dailyServings(c.target, p.kidney, p.meatOz);
    const m = {};
    KEYS.forEach(k => {
      const weekly = k === "nuts" || k === "sweet";
      m[k] = weekly ? day[k] / 7 / p.meals : day[k] / p.meals;
    });
    return { cal: c, day, meal: m, kcal: c.target / p.meals, carbCap: p.diabetes || p.carbLimit ? p.carbCap : null, sodium: p.sodiumCap / p.meals, potassium: p.kidney ? p.potCap / p.meals : null, phosphorus: p.kidney ? p.phCap / p.meals : null, protein: p.kidney && p.proG ? p.proG / p.meals : null };
  }

  // ---- rounding and wording -------------------------------------------------
  const FR = [[0, ""], [0.25, "¼"], [0.333, "⅓"], [0.5, "½"], [0.667, "⅔"], [0.75, "¾"], [1, ""]];
  function frac(x) {
    if (x <= 0) return "0";
    let w = Math.floor(x), r = x - w, best = FR[0], bd = 9;
    FR.forEach(f => { const d = Math.abs(r - f[0]); if (d < bd) { bd = d; best = f; } });
    if (best[0] === 1) { w += 1; best = FR[0]; }
    if (w === 0 && !best[1]) return "¼";
    return (w ? String(w) : "") + best[1];
  }
  function roundCup(x) { // nearest quarter or third, at least a quarter
    if (x <= 0) return 0;
    const opts = [];
    for (let i = 1; i <= 40; i++) { opts.push(i / 4); if (i % 4 !== 0 && i <= 12) opts.push(i / 3); }
    let b = 0.25, bd = 9;
    opts.forEach(o => { const d = Math.abs(o - x); if (d < bd) { bd = d; b = o; } });
    return b;
  }
  const half = x => Math.round(x * 2) / 2;
  function plural(n, one, many) { return n === 1 ? one : many; }
  // counted foods you add: "1 can", "2 cans", "1½ medium"
  const SIZES = ["small", "medium", "large"];
  function eachWord(food, a) {
    const w = food.word || "serving";
    if (SIZES.includes(w) || a <= 1 || /s$/.test(w)) return w;
    if (/[^aeiou]y$/.test(w)) return w.slice(0, -1) + "ies"; // patty, patties
    return /(ch|sh|x)$/.test(w) ? w + "es" : w + "s";
  }
  function cups(x) { return frac(x) + " " + (x > 1 ? "cups" : "cup"); }
  function cupCue(x) {
    if (x >= 1.75) return "about " + frac(x) + " fists";
    if (x >= 0.9) return "about the size of your fist";
    if (x >= 0.45) return "about half a fist, a cupped palm";
    return "about the size of an egg";
  }

  // amount in the food's own unit -> rounded amount and words
  function describe(food, amount) {
    const u = food.unit;
    let a, big, small = "";
    if (u === "oz") {
      a = Math.max(0.5, food.group === "meat" ? Math.floor(amount * 2 + 1e-6) / 2 : half(amount)); // round meat down so a meal never goes over the limit
      const oz = a + " oz cooked";
      if (food.measure === "checkbook") { big = frac(a / 3) + " checkbook" + (a / 3 > 1.1 ? "s" : "") ; small = "a fillet the size of a checkbook is 3 oz · " + oz; }
      else if (food.measure === "patty") { big = "a patty " + (a >= 2.5 ? "the size of your palm" : "half your palm") + (a > 3.5 ? ", a bit thicker" : ""); small = "¾ inch thick, about " + oz + " (" + (Math.round(a * 1.33 * 2) / 2) + " oz raw)"; }
      else if (food.measure === "shrimp") { const n = Math.round(a * 2.5); big = n + " large shrimp"; small = oz; }
      else if (food.measure === "can") { const c = roundCup(a / 6); big = cups(c) + " flaked"; small = oz + ", drained"; }
      else if (food.measure === "oz") { big = frac(a) + " oz"; small = "weigh it, or use the package"; }
      else if (food.measure === "dice") { big = Math.round(a * 4) + " stacked dice"; small = a + " oz, about the size of your thumb" + (a > 1 ? " each" : ""); }
      else { const d = a / 3; big = d > 0.9 && d < 1.1 ? "1 deck of cards" : frac(d) + " deck" + (d > 1.1 ? "s" : "") + " of cards"; small = "palm-size, no fingers, as thick as a deck · " + oz; }
    } else if (u === "egg") {
      a = Math.max(1, Math.floor(amount + 1e-6));
      if (food.measure === "whites") { const n = Math.max(1, Math.floor(amount * 2 + 1e-6)); a = n / 2; big = n + " egg " + plural(n, "white", "whites"); small = "2 whites count as 1 oz"; }
      else { big = a + " " + plural(a, "egg", "eggs"); small = "1 egg counts as 1 oz"; }
    } else if (u === "cup") {
      a = roundCup(amount); big = cups(a); small = cupCue(a);
    } else if (u === "slice") {
      a = Math.max(0.5, half(amount)); big = frac(a) + " " + plural(a, "slice", "slices"); small = "regular sandwich slice";
    } else if (u === "piece") {
      if (food.measure === "bagel") { a = Math.max(0.25, Math.round(amount * 4) / 4); big = frac(a) + " of a bagel"; small = "a whole bagel is about 4 servings"; }
      else { a = Math.max(0.5, half(amount)); const word = food.measure === "pcs" ? plural(a, "piece", "pieces") : food.measure === "tortilla" ? plural(a, "tortilla", "tortillas") : food.measure === "roll" ? plural(a, "roll", "rolls") : (food.measure === "small" ? "small " : "medium ") + food.name.split(/[ ,]/)[0].toLowerCase(); big = frac(a) + " " + word; small = food.measure === "small" || food.measure === "medium" ? "about the size of a tennis ball" : ""; }
    } else if (u === "item") {
      a = Math.max(1, Math.round(amount)); big = a + " " + food.name.toLowerCase(); small = "count them out";
    } else if (u === "tsp") {
      a = Math.max(0.5, half(amount)); big = frac(a) + " tsp"; small = "1 tsp is about the tip of your thumb";
    } else if (u === "tbsp") {
      a = Math.max(0.5, half(amount)); big = frac(a) + " tbsp"; small = "1 tbsp is about your whole thumb";
    } else if (u === "each") {
      a = food.group === "meat" ? Math.max(0.5, Math.floor(amount * 2 + 1e-6) / 2) : Math.max(0.25, Math.round(amount * 4) / 4); // meat rounds down, like oz above
      big = frac(a) + " " + eachWord(food, a); small = SIZES.includes(food.word) ? "whole, " + food.word + " size" : "";
    } else if (u === "g") {
      a = Math.max(5, Math.round(amount / 5) * 5); big = a + " g"; small = "weigh it on a kitchen scale";
    } else { a = amount; big = String(amount); }
    return { amount: a, big, small };
  }

  // most servings of a food in one meal (Infinity = no limit)
  // Preferred food for the ticked condition(s): returns the tooltip text, or "" when not preferred.
  // Kidney disease ticked: its list wins, minus foods another ticked condition rules out.
  // Otherwise the food must suit every ticked condition; with none ticked, plain DASH.
  const PREF_WHY = { kidney: "lower in potassium and phosphorus", diabetes: "fits a diabetes plate (fiber, lean protein, little sugar)", lymph: "fresh and low in salt for lymphedema", dash: "a food DASH asks you to eat more of" };
  function prefFor(p, food) {
    const pr = food && food.pref; if (!pr || typeof pr !== "object") return "";
    const on = ["kidney", "diabetes", "lymph"].filter(c => p && p[c]);
    if (!on.length) return pr.dash ? "Preferred: " + PREF_WHY.dash : "";
    if (on.includes("kidney")) {
      if (!pr.kidney || on.some(c => pr["no_" + c])) return "";
      return "Preferred: " + on.map(c => pr[c] || c === "kidney" ? PREF_WHY[c] : "").filter(Boolean).join("; ");
    }
    return on.every(c => pr[c]) ? "Preferred: " + on.map(c => PREF_WHY[c]).join("; ") : "";
  }
  // Rinse reminder for canned foods when salt is limited (kidney, lymphedema, or sodium 2,300 mg a day or less).
  // Returns "always", "if" (only if bought canned) or "".
  function rinseOf(p, food) {
    if (!p || !food || !(p.kidney || p.lymph || p.sodiumCap <= 2300)) return "";
    if (food.rinse) return food.rinse === "no" ? "" : food.rinse; // "no": canned purée, nothing to rinse
    const g = food.group; if (g === "fruit" || g === "sweet" || g === "drink") return "";
    return /\bcann?ed\b|\bcans? of\b/i.test(String(food.name || "")) ? "always" : "";
  }
  function capOf(p, food) { return (normalize(p).kidney || food.mine) && food.maxMeal ? food.maxMeal : Infinity; }
  // ---- other ways to show an amount (Build a meal "Show as") ---------------
  // weight in grams of one serving (food.qty of food.unit), if known
  function gramsPer(food) {
    if (food.gw) return food.gw;
    if (food.unit === "oz") return 28.35 * food.qty;
    if (food.unit === "g") return food.qty;
    return 0;
  }
  const VOL = { cup: 48, tbsp: 3, tsp: 1 }; // in teaspoons
  function nativeLabel(food) {
    const u = food.unit, m = food.measure;
    if (u === "oz") return { deck: "deck of cards", checkbook: "checkbook", patty: "patty", shrimp: "count", can: "cups, flaked", dice: "dice" }[m] || "ounces";
    if (u === "egg") return m === "whites" ? "egg whites" : "eggs";
    if (u === "piece") return { bagel: "part of a bagel", pcs: "pieces", tortilla: "tortillas", roll: "rolls" }[m] || "whole fruit";
    if (u === "each") return eachWord(food, 2);
    return { cup: "cups", slice: "slices", item: "count", tsp: "teaspoons", tbsp: "tablespoons", g: "grams" }[u] || u;
  }
  // the choices for one food: [{id, label}], first is the usual way
  function measures(food) {
    const out = [{ id: "native", label: nativeLabel(food) }];
    const u = food.unit;
    const vols = { cup: ["tbsp"], tbsp: ["cup", "tsp"], tsp: ["tbsp"] }[u] || [];
    vols.forEach(v => { out.push({ id: v, label: { cup: "cups", tbsp: "tablespoons", tsp: "teaspoons" }[v] }); });
    if (VOL[u] && food.fl) out.push({ id: "floz", label: "fluid ounces" });
    if (food.cupEq && !VOL[u]) out.push({ id: "cupeq", label: "cups, cut up" });
    if (gramsPer(food)) {
      if (!(u === "oz" && (food.measure === "oz" || !food.measure))) out.push({ id: "oz", label: "ounces, by weight" });
      if (u !== "g") out.push({ id: "g", label: "grams, by weight" });
    }
    return out;
  }
  // amount: the food's own (already rounded) amount. Returns { big, small } in the chosen way.
  function showAs(food, amount, mode) {
    const d = describe(food, amount);
    if (!mode || mode === "native" || !measures(food).some(m => m.id === mode)) return d;
    const same = "same as " + d.big;
    const serv = amount / food.qty;
    if (mode === "g" || mode === "oz") {
      const g = serv * gramsPer(food), cooked = food.unit === "oz" && food.group === "meat" && food.measure !== "can" ? " cooked" : "";
      if (mode === "g") { const r = g < 20 ? Math.round(g) : Math.round(g / 5) * 5; return { amount: d.amount, big: Math.max(1, r) + " g" + cooked, small: "on a kitchen scale · " + same }; }
      const oz = g / 28.35; return { amount: d.amount, big: (oz < 0.2 ? "less than ¼" : frac(Math.round(oz * 4) / 4)) + " oz" + cooked, small: "on a kitchen scale · " + same };
    }
    if (mode === "cupeq") { const c = roundCup(serv * food.cupEq); return { amount: d.amount, big: cups(c), small: "sliced or cut up · " + same }; }
    const tsp = amount * VOL[food.unit];
    if (mode === "floz") { const f = Math.max(0.5, half(tsp / 6)); return { amount: d.amount, big: frac(f) + " fl oz", small: same }; }
    if (mode === "cup") return { amount: d.amount, big: tsp / 48 < 0.2 ? "less than ¼ cup" : cups(roundCup(tsp / 48)), small: same };
    const n = Math.max(0.5, half(tsp / VOL[mode]));
    return { amount: d.amount, big: frac(n) + " " + (mode === "tbsp" ? "tbsp" : "tsp"), small: same };
  }

  const CARB_GROUPS = ["grain", "starch", "fruit", "nuts"];
  // nutrients for a number of servings (k = potassium mg; unknown counts as 0)
  function nut(food, serv) { return { kcal: serv * food.kcal, carb: serv * food.carb, na: serv * food.na, k: serv * (+food.k || 0), ph: serv * (+food.ph || 0), pro: serv * (+food.pro || 0) }; }

  // selected: array of food objects. Returns the portions for one meal.
  // fixedAmt: the person's own amounts {foodId: amount}; those foods are kept as set,
  // and the other foods are planned (and trimmed) around them.
  function planMeal(p, selected, fixedAmt) {
    fixedAmt = fixedAmt || {};
    p = normalize(p);
    const pm = perMeal(p);
    const budget = Object.assign({}, pm.meal);
    const notes = [];
    const rows = selected.map(f => (f.id in fixedAmt ? { food: f, serv: Math.max(0, +fixedAmt[f.id] || 0) / f.qty, skip: "", fixed: true } : { food: f, serv: 0, skip: "" }));

    // starchy veg share the grain budget
    const bucket = g => (g === "starch" ? "grain" : g);
    const groups = {};
    rows.forEach(r => {
      if (p.kidney && r.food.kidney === "avoid") { r.skip = r.food.note || "Not on the kidney-friendly list."; return; }
      (groups[bucket(r.food.group)] = groups[bucket(r.food.group)] || []).push(r);
    });

    Object.keys(groups).forEach(g => {
      let left = budget[g] != null ? budget[g] : groups[g].length; // meat budget is oz; drinks: one serving each
      groups[g].filter(r => r.fixed).forEach(r => { left -= r.serv; }); // your own amounts use up the group first
      let open = groups[g].filter(r => !r.fixed);
      // split evenly, honouring per-meal caps; spill extra to the rest
      for (let pass = 0; pass < 4 && open.length && left > 0.01; pass++) {
        const share = left / open.length;
        const next = [];
        open.forEach(r => {
          const cap = (p.kidney || r.food.mine) && r.food.maxMeal ? r.food.maxMeal : Infinity;
          const give = Math.min(cap - r.serv, share);
          r.serv += give; left -= give;
          if (r.serv < cap - 1e-9) next.push(r);
        });
        open = next;
      }
    });

    // carb ceiling per meal (diabetes): trim sweets, then grains/fruit/beans
    const carbOf = r => r.serv * r.food.carb;
    if (pm.carbCap) {
      let total = rows.reduce((s, r) => s + carbOf(r), 0);
      if (total > pm.carbCap) {
        rows.filter(r => r.food.group === "sweet" && !r.fixed).forEach(r => { total -= carbOf(r); r.serv = 0; r.skip = "Left out to stay under " + pm.carbCap + " g carbs."; });
      }
      if (total > pm.carbCap) {
        const flex = rows.filter(r => CARB_GROUPS.includes(r.food.group) && r.serv > 0 && !r.fixed);
        const fixed = total - flex.reduce((s, r) => s + carbOf(r), 0);
        const room = Math.max(0, pm.carbCap - fixed);
        const have = flex.reduce((s, r) => s + carbOf(r), 0);
        const f = have > 0 ? room / have : 1;
        flex.forEach(r => { r.serv *= f; });
        if (flex.length) notes.push("Cut grains and fruit to " + Math.round(f * 100) + "% so this meal stays under " + pm.carbCap + " g of carbs.");
      }
    }

    // round to real-world amounts, then add up what was actually served
    const out = rows.map(r => {
      if (r.fixed) {
        if (r.serv <= 0) return { food: r.food, serv: 0, skip: "", d: null, kcal: 0, carb: 0, na: 0, k: 0, ph: 0, pro: 0, fixed: true };
        const d = describe(r.food, r.serv * r.food.qty), serv = d.amount / r.food.qty;
        return { food: r.food, serv, skip: "", d, ...nut(r.food, serv), fixed: true };
      }
      if (r.serv <= 0.01) return { food: r.food, serv: 0, skip: r.skip || "No room left in this group for this meal.", d: null, kcal: 0, carb: 0, na: 0, k: 0, ph: 0, pro: 0 };
      const d = describe(r.food, r.serv * r.food.qty);
      const serv = d.amount / r.food.qty;
      return { food: r.food, serv, skip: "", d, ...nut(r.food, serv) };
    });
    // rounding up can push carbs over the cap: step the biggest grain/fruit down until it fits
    for (let guard = 0; pm.carbCap && guard < 20; guard++) {
      const carbs = out.reduce((s, r) => s + r.carb, 0);
      if (carbs <= pm.carbCap + 0.5) break;
      const can = out.filter(r => r.d && !r.fixed && r.carb > 0), main = can.filter(r => CARB_GROUPS.includes(r.food.group));
      const big = (main.length ? main : can).sort((x, y) => y.carb - x.carb)[0]; // grains and fruit first, then anything with carbs
      if (!big) break;
      const amt = big.d.amount - step(big.food);
      if (amt <= 0) { Object.assign(big, { d: null, serv: 0, skip: "Left out to stay under " + pm.carbCap + " g carbs.", kcal: 0, carb: 0, na: 0, k: 0, ph: 0, pro: 0 }); continue; }
      const d = describe(big.food, amt), serv = d.amount / big.food.qty;
      if (d.amount >= big.d.amount) break;
      Object.assign(big, { d, serv, ...nut(big.food, serv) });
    }
    // keep the suggestion under the potassium and phosphorus shares: step the highest food (not meat) down
    [["na", pm.sodium, "sodium"], ["k", pm.potassium, "potassium"], ["ph", pm.phosphorus, "phosphorus"], ["pro", pm.protein, "protein", true]].filter(x => x[1]).forEach(([key, cap, word, meatToo]) => {
      let trimmed = false;
      for (let guard = 0; guard < 30; guard++) {
        if (out.reduce((s, r) => s + r[key], 0) <= cap + 1) break;
        const can = out.filter(r => r.d && !r.fixed && r[key] > 0);
        // other foods first; meat only when nothing else is left to trim
        const big = (meatToo ? can : (can.some(r => r.food.group !== "meat") ? can.filter(r => r.food.group !== "meat") : can)).sort((x, y) => y[key] - x[key])[0];
        if (!big) break;
        const amt = big.d.amount - step(big.food);
        if (amt <= 0) { Object.assign(big, { d: null, serv: 0, skip: "Left out to stay under your " + word + " limit.", kcal: 0, carb: 0, na: 0, k: 0, ph: 0, pro: 0 }); trimmed = true; continue; }
        const d = describe(big.food, amt), serv = d.amount / big.food.qty;
        if (d.amount >= big.d.amount) break;
        Object.assign(big, { d, serv }, nut(big.food, serv)); trimmed = true;
      }
      if (trimmed) notes.push("Trimmed some foods so this meal stays under " + Math.round(cap) + (key === "pro" ? " g of " : " mg of ") + word + ".");
    });
    const tot = out.reduce((s, r) => ({ kcal: s.kcal + r.kcal, carb: s.carb + r.carb, na: s.na + r.na, k: s.k + r.k, ph: s.ph + r.ph, pro: s.pro + r.pro }), { kcal: 0, carb: 0, na: 0, k: 0, ph: 0, pro: 0 });

    const room = [];
    [["veg", "vegetable"], ["fruit", "fruit"], ["dairy", "dairy"], ["meat", "protein"], ["grain", "grain"]].forEach(([g, w]) => {
      if (!groups[g] && budget[g] >= 0.5) room.push(g === "meat" ? frac(budget.meat / 3) + " deck of cards of " + w : frac(budget[g]) + " " + w + " serving" + (budget[g] > 1 ? "s" : ""));
    });
    if (tot.na > pm.sodium) notes.push("Sodium is about " + Math.round(tot.na) + " mg, over your " + Math.round(pm.sodium) + " mg share for this meal. Salty items: cheese, bread, dressing, canned foods.");
    return { rows: out, tot, pm, room, notes };
  }

  // What the DASH servings add up to with this person's limits, using the
  // average food in each group. The calorie target is a ceiling; this is what
  // the serving, dairy, meat and carb limits really allow. Eating anywhere
  // between the safety floor and the ceiling still loses weight.
  function estimate(p, foods) {
    p = normalize(p);
    const pm = perMeal(p), c = pm.cal;
    const avg = {};
    ["meat", "veg", "grain", "fruit", "dairy", "fat", "nuts", "sweet"].forEach(g => {
      const l = foods.filter(f => f.group === g && !(p.kidney && f.kidney === "avoid"));
      avg[g] = { k: l.reduce((s, f) => s + f.kcal, 0) / l.length, c: l.reduce((s, f) => s + f.carb, 0) / l.length };
    });
    let kcal = 0, carb = 0;
    Object.keys(avg).forEach(g => { const n = pm.day[g] / (g === "nuts" || g === "sweet" ? 7 : 1); kcal += n * avg[g].k; carb += n * avg[g].c; });
    if (pm.carbCap && carb > pm.carbCap * p.meals) kcal -= (carb - pm.carbCap * p.meals) * 5; // trimmed grains and fruit
    const day = Math.min(c.target, Math.round(kcal / 50) * 50);
    const low = Math.min(c.floor, c.target);
    return { day, meal: day / p.meals, ceiling: c.target, ceilingMeal: c.target / p.meals, floor: low, floorMeal: low / p.meals,
      underFloor: day < low, pace: Math.max(0, (c.tdee - Math.max(day, low)) / 500) };
  }

  // how much one tap of - or + changes a food, in the food's own unit
  function step(food) {
    switch (food.unit) {
      case "cup": return 0.25;
      case "egg": return food.measure === "whites" ? 0.5 : 1;
      case "item": return food.qty >= 10 ? 5 : 1;
      case "each": return food.group === "meat" ? 0.5 : 0.25;
      case "piece": return food.measure === "bagel" ? 0.25 : 0.5;
      default: return 0.5;
    }
  }

  // Apply the person's own amounts (adj: {foodId: amount in the food's unit})
  // on top of a planMeal result. Limits become warnings instead of cuts.
  function adjustMeal(p, res, adj) {
    p = normalize(p); adj = adj || {};
    const pm = res.pm, warn = [];
    const rows = res.rows.map(r => {
      if (!(r.food.id in adj)) return r;
      const amt = Math.max(0, +adj[r.food.id] || 0);
      if (amt <= 0) return { food: r.food, serv: 0, skip: "Set to none. Tap + to add some.", d: null, kcal: 0, carb: 0, na: 0, k: 0, ph: 0, pro: 0, adjusted: true };
      const d = describe(r.food, amt), serv = d.amount / r.food.qty;
      return { food: r.food, serv, skip: "", d, ...nut(r.food, serv), adjusted: true };
    });
    const tot = rows.reduce((s, r) => ({ kcal: s.kcal + r.kcal, carb: s.carb + r.carb, na: s.na + r.na, k: s.k + r.k, ph: s.ph + r.ph, pro: s.pro + r.pro }), { kcal: 0, carb: 0, na: 0, k: 0, ph: 0, pro: 0 });
    const meatOz = rows.filter(r => r.food.group === "meat").reduce((s, r) => s + r.serv, 0);
    if (meatOz > pm.meal.meat + 0.01) warn.push("Meat is " + Math.round(meatOz * 10) / 10 + " oz, over your " + (Math.round(pm.meal.meat * 10) / 10) + " oz for this meal (" + p.meatOz + " oz a day).");
    if (pm.carbCap && tot.carb > pm.carbCap + 0.5) warn.push("Carbs are " + Math.round(tot.carb) + " g, over your " + pm.carbCap + " g limit for a meal.");
    rows.forEach(r => { if ((p.kidney || r.food.mine) && r.food.maxMeal && r.serv > r.food.maxMeal + 0.01) warn.push(r.food.name + ": " + (r.food.mine ? "your limit is " : "keep to ") + frac(r.food.maxMeal * r.food.qty) + " " + (r.food.unit === "each" ? eachWord(r.food, r.food.maxMeal * r.food.qty) : r.food.unit) + " a meal" + (r.food.id === "tomato" || r.food.id === "raisins" || r.food.id === "potato" ? " (potassium)" : "") + "."); });
    if (pm.protein && tot.pro > pm.protein + 0.5) warn.push("Protein is about " + Math.round(tot.pro) + " g, over your " + Math.round(pm.protein) + " g for this meal (" + p.proG + " g a day).");
    if (pm.phosphorus && tot.ph > pm.phosphorus + 1) warn.push("Phosphorus is about " + Math.round(tot.ph) + " mg, over your " + Math.round(pm.phosphorus) + " mg for this meal (" + p.phCap + " mg a day).");
    if (pm.potassium && tot.k > pm.potassium + 1) warn.push("Potassium is about " + Math.round(tot.k) + " mg, over your " + Math.round(pm.potassium) + " mg for this meal (" + p.potCap + " mg a day).");
    if (tot.na > pm.sodium) warn.push("Sodium is about " + Math.round(tot.na) + " mg, over your " + Math.round(pm.sodium) + " mg for this meal.");
    return { rows, tot, pm, warn, room: res.room, notes: res.notes };
  }

  // ---- food log ----
  // A logged item keeps its own numbers, so history stays the same if foods change.
  function logItem(r) {
    const f = r.food, s = r.serv;
    return { id: f.id, name: f.name, group: f.group, big: r.d ? r.d.big : "", serv: s, amount: s * f.qty, unit: f.unit,
      kcal: s * f.kcal, carb: s * f.carb, na: s * f.na, k: s * (+f.k || 0), ph: s * (+f.ph || 0), pro: s * (+f.pro || 0), fat: s * (+f.fat || 0), sat: s * (+f.sat || 0), fl: s * (+f.fl || 0) };
  }
  function sumItems(items) {
    const t = { kcal: 0, carb: 0, na: 0, k: 0, ph: 0, pro: 0, fat: 0, sat: 0, fl: 0, water: 0, alc: 0, meat: 0, dairy: 0, fats: 0, nuts: 0, sweet: 0, juice: 0, coffee: 0, meals: 0 };
    items.forEach(i => {
      ["kcal", "carb", "na", "k", "ph", "pro", "fat", "sat", "fl"].forEach(x => { t[x] += +i[x] || 0; });
      if (i.group === "meat") t.meat += i.serv;
      if (i.group === "dairy") t.dairy += i.serv;
      if (i.group === "fat") t.fats += i.serv;
      if (i.group === "nuts") t.nuts += i.serv;
      if (i.group === "sweet") t.sweet += i.serv;
      if (i.id === "apple_juice") t.juice += i.amount;
      if (i.id === "coffee") t.coffee += i.amount;
      t.alc += +i.alc || 0;
      if (i.id !== "coffee" && i.id !== "tea" && !i.alc) t.water += +i.fl || 0; // water and drinks without caffeine or alcohol
    });
    return t;
  }
  // [label, value, limit, unit] rows for one day; over = value > limit
  function dayChecks(p, t) {
    p = normalize(p);
    return [
      ["Sodium", t.na, p.sodiumCap, "mg"]].concat(p.kidney ? [["Potassium", t.k, p.potCap, "mg"], ["Phosphorus", t.ph, p.phCap, "mg"]] : []).concat([["Meat, fish, eggs", t.meat, p.meatOz, "oz"],
      ["Dairy servings", t.dairy, p.dairyDay, ""], ["Fats and oils", t.fats, p.fatTsp, "tsp"], ["Total fat", t.fat, p.fatG, "g"],
      ["Saturated fat", t.sat, p.satG, "g"], ["Juice", t.juice, p.juiceCup, "cup"], ["Coffee", t.coffee, p.coffeeCup, "cups"],
    ]).map(([label, v, lim, unit]) => ({ label, v, lim, unit, over: v > lim + 1e-6 }))
      .concat(!p.kidney ? [] : p.proG ? [{ label: "Protein", v: t.pro, lim: p.proG, unit: "g", over: t.pro > p.proG + 1e-6 }] : [{ label: "Protein", v: t.pro, lim: 0, unit: "g", over: false, nolimit: true }])
      .concat(!p.lymph ? [] : [{ label: "Alcohol", v: t.alc, lim: p.alcDay, unit: "drinks", over: t.alc > p.alcDay + 1e-6 }])
      .concat(!p.lymph || !p.fluidMin ? [] : [{ label: "Water and drinks without caffeine (goal)", v: t.water, lim: p.kidney && p.fluidCup ? Math.min(p.fluidMin, p.fluidCup) : p.fluidMin, unit: "cups", over: false, goal: true }])
      .concat(!p.kidney ? [] : p.fluidCup ? [{ label: "Fluids", v: t.fl, lim: p.fluidCup, unit: "cups", over: t.fl > p.fluidCup + 1e-6 }] : [{ label: "Fluids", v: t.fl, lim: 0, unit: "cups", over: false, nolimit: true }]);
  }
  function weekChecks(p, t) {
    p = normalize(p);
    return [["Sweets", t.sweet, p.sweetWeek, "servings"], ["Nuts, seeds, beans", t.nuts, p.nutsWeek, "servings"]]
      .map(([label, v, lim, unit]) => ({ label, v, lim, unit, over: v > lim + 1e-6 }));
  }

  const api = { logItem, sumItems, dayChecks, weekChecks, estimate, step, adjustMeal, ACTIVITY, DEFAULT_PROFILE, TIERS, normalize, calories, dailyServings, perMeal, planMeal, describe, frac, roundCup, eachWord, measures, showAs, gramsPer, capOf, prefFor, rinseOf };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Calc = api;
})(typeof window !== "undefined" ? window : globalThis);
