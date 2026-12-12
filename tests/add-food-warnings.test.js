global.window = {}; require(__dirname + '/../js/foods.js'); window.Calc = require(__dirname + '/../js/calc.js');
const C = window.Calc, F = window.FOODS, G = window.GROUPS, by = Object.fromEntries(F.map(f => [f.id, f]));
const prof = C.normalize({ sex: 'male', age: 50, heightFt: 5, heightIn: 8, weightLb: 250, goalLb: 180, meals: 3, carbCap: 60, meatOz: 6, kidney: true });
const gi = id => G.findIndex(g => g.id === by[id].group) * 1000 + F.indexOf(by[id]);
const run = ids => { const r = C.adjustMeal(prof, C.planMeal(prof, ids.slice().sort((a, b) => gi(a) - gi(b)).map(i => by[i])), {}); return { ph: Math.round(r.tot.ph), warn: r.warn.filter(w => /hosph/.test(w)), rows: r.rows.map(x => x.food.id + ':' + (x.d ? x.d.big : 'none')) }; };
const pool = ['eggs', 'egg_whites', 'ww_bread', 'multigrain_bread', 'oatmeal', 'milk', 'yogurt', 'greek_yogurt', 'cheese', 'raisins', 'apple', 'applesauce', 'blueberries', 'strawberries', 'coffee', 'tea', 'margarine', 'jam', 'bagel', 'peach', 'turkey', 'grapes'].filter(i => by[i]);
let found = 0;
for (let n = 2; n <= 5 && found < 6; n++) {
  const combo = (start, k, acc) => { if (found >= 6) return; if (k === 0) { const a = run(acc), b = run(acc.concat('peanut_butter')); if (a.warn.length && !b.warn.length) { found++; console.log(acc.join(','), '\n  without', a.ph, a.warn[0], '\n  with', b.ph, b.rows.join(' ')); } return; }
    for (let i = start; i < pool.length; i++) combo(i + 1, k - 1, acc.concat(pool[i])); };
  combo(0, n, []);
}
console.log('found', found);
// with the person's own amounts on one or two foods
const run2 = (ids, adj) => { const r = C.adjustMeal(prof, C.planMeal(prof, ids.slice().sort((a, b) => gi(a) - gi(b)).map(i => by[i]), adj), adj); return { ph: Math.round(r.tot.ph), warn: r.warn.filter(w => /hosph/.test(w)), rows: r.rows.map(x => x.food.id + ':' + (x.d ? x.d.big : 'none')) }; };
let f2 = 0;
const breakfasts = [['eggs','ww_bread','milk','coffee'],['oatmeal','milk','raisins','coffee'],['eggs','oatmeal','milk','applesauce'],['eggs','ww_bread','margarine','coffee','apple'],['greek_yogurt','blueberries','oatmeal'],['eggs','multigrain_bread','milk','raisins']];
for (const ids of breakfasts) for (const a of ids) for (const amt of [2,3,4,1,1.5]) {
  const adj = { [a]: amt }; const x = run2(ids, adj), y = run2(ids.concat('peanut_butter'), adj);
  if (x.warn.length && !y.warn.length && f2 < 5) { f2++; console.log(ids.join(','), JSON.stringify(adj), '\n  without', x.ph, x.rows.join(' '), '\n  with', y.ph, y.rows.join(' ')); }
}
console.log('found adj', f2);
// broad check: adding any food must never clear a warning that was showing
let bad = 0, checked = 0;
const allIds = F.map(f => f.id);
for (const ids of breakfasts) for (const a of ids) for (const amt of [1,2,3,4]) for (const add of allIds) {
  if (ids.includes(add)) continue; const adj = { [a]: amt };
  const x = run2(ids, adj), y = run2(ids.concat(add), adj); checked++;
  const xr = C.adjustMeal(prof, C.planMeal(prof, ids.map(i=>by[i]), adj), adj).warn, yr = C.adjustMeal(prof, C.planMeal(prof, ids.concat(add).map(i=>by[i]), adj), adj).warn;
  const lost = xr.filter(w => !yr.some(v => v.split(' ')[0] === w.split(' ')[0]));
  if (lost.length && bad < 5) { bad++; console.log('LOST', ids, adj, '+', add, lost); }
}
console.log('checked', checked, 'lost', bad);
const s = run2(['eggs','ww_bread','milk','coffee'], { ww_bread: 1.5 }); console.log(s.ph, s.rows.join(' '));
const n = C.adjustMeal(prof, C.planMeal(prof, ['eggs','ww_bread','milk','coffee'].map(i=>by[i]), { ww_bread: 1.5 }), { ww_bread: 1.5 }); console.log(n.notes, n.warn);
const z1 = run2(['eggs','ww_bread','milk','coffee'], { ww_bread: 3 }), z2 = run2(['eggs','ww_bread','milk','coffee','game'], { ww_bread: 3 });
console.log('Z1', z1.ph, z1.rows.join(' ')); console.log('Z2', z2.ph, z2.rows.join(' '));
for (const ids of [['greek_yogurt','blueberries','oatmeal'],['greek_yogurt','blueberries','oatmeal','chicken']]) { const r = C.adjustMeal(prof, C.planMeal(prof, ids.map(i=>by[i]), {blueberries:3}), {blueberries:3}); console.log('Y', Math.round(r.tot.carb), r.rows.map(x=>x.food.id+':'+(x.d?x.d.big:'none')+':'+Math.round(x.carb)).join(' ')); }
if (bad) process.exitCode = 1;
