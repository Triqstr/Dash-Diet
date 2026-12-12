# DASH Diet Portion Helper

A small web app: enter your body stats once, pick the foods you have for a meal,
and it tells you how much of each to eat. Meat is shown by size (deck of cards,
palm), vegetables and starches in cups and fractions of cups. It also suggests
recipe ideas from the kidney/diabetes-friendly grocery list.

Rules come from the NHLBI DASH guide, tightened by the BC Renal
"Diabetes Kidney-Friendly Grocery List" where it is stricter.

Not medical advice. Check numbers with your doctor or renal dietitian.

## Download
**[Download DASH-portion-helper.zip](https://github.com/Triqstr/Dash-Diet/raw/master/downloads/DASH-portion-helper.zip)**
(one file, works offline in any web browser, no install).
Unzip it, then double-click `DASH-portion-helper.html`. Full steps are in
`HOW-TO-OPEN.txt` inside the zip. On first open, enter your own stats under
"My plan": the starting numbers are only examples.

Or use the online copy at **https://triqstr.github.io/Dash-Diet/**. It works on a
phone too (Add to Home screen). Its Progress tab can sync your data between devices
through a private app folder in your own Google Drive. That sync is set up for this
site only; the downloaded copy shares data with a backup file and the Merge button.

## Git workflow
- `master`: released versions only.
- `develop`: integration branch.
- `feature/<name>`: one branch per change, merged into `develop`, then
  `develop` merged into `master` for a release.

## Run it on your own PC (no Claude needed)
`python3 tools/build_standalone.py` builds `dist/DASH-portion-helper.html`
(one file, works offline) and `dist/DASH-portion-helper.zip` with
`HOW-TO-OPEN.txt`. Settings save in that browser on that PC.
For a release, copy `dist/DASH-portion-helper.zip` to `downloads/` and commit
it, so the README download link serves the current version.

## Tests
`node tests/reload-warnings.test.js "$PWD/index.html"` (needs Playwright) checks that
the same meal shows the same warnings after a reload and after "I ate this".
