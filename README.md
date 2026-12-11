# DASH Diet Portion Helper

A small web app: enter your body stats once, pick the foods you have for a meal,
and it tells you how much of each to eat. Meat is shown by size (deck of cards,
palm), vegetables and starches in cups and fractions of cups. It also suggests
recipe ideas from the kidney/diabetes-friendly grocery list.

Rules come from the NHLBI DASH guide, tightened by the BC Renal
"Diabetes Kidney-Friendly Grocery List" where it is stricter.

Not medical advice. Check numbers with your doctor or renal dietitian.

## Git workflow
- `master`: released versions only.
- `develop`: integration branch.
- `feature/<name>`: one branch per change, merged into `develop`, then
  `develop` merged into `master` for a release.

## Run it on your own PC (no Claude needed)
`python3 tools/build_standalone.py` builds `dist/DASH-portion-helper.html`
(one file, works offline) and `dist/DASH-portion-helper.zip` with
`HOW-TO-OPEN.txt`. Settings save in that browser on that PC.
