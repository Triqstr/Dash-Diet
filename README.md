# My Diet Helper

Copyright © 2026 Ward's Computing.

A DASH diet portion helper (formerly "DASH Diet Portion Helper"), with optional kidney disease, diabetes and lymphedema settings.

A small web app: enter your body stats once, pick the foods you have for a meal,
and it tells you how much of each to eat. Meat is shown by size (deck of cards,
palm), vegetables and starches in cups and fractions of cups. It also suggests
recipe ideas from the kidney/diabetes-friendly grocery list.

Rules come from the NHLBI DASH guide, tightened by the BC Renal
"Diabetes Kidney-Friendly Grocery List" where it is stricter.

Not medical advice. Check numbers with your doctor or renal dietitian.

## Download
**[Download My-Diet-Helper.zip](https://github.com/Triqstr/Dash-Diet/raw/master/downloads/My-Diet-Helper.zip)**
(one file, works offline in any web browser, no install).
Unzip it, then double-click `My-Diet-Helper.html`. Full steps are in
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
`python3 tools/build_standalone.py` builds `dist/My-Diet-Helper.html`
(one file, works offline) and `dist/My-Diet-Helper.zip` with
`HOW-TO-OPEN.txt`. Settings save in that browser on that PC.
For a release, copy `dist/My-Diet-Helper.zip` to `downloads/` and commit
it, so the README download link serves the current version.

## Tests
`node tests/reload-warnings.test.js "$PWD/index.html"` (needs Playwright) checks that
the same meal shows the same warnings after a reload and after "I ate this".

## License

Copyright © 2026 Ward's Computing. My Diet Helper is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License, version 3 (see [LICENSE](LICENSE)).
