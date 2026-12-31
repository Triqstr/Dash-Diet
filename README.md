# Ward's Diet Helper

> **Alpha.** Only the person who makes this app has used it so far, so expect bugs and
> frequent changes. Save a backup often (**Settings → Save a backup file**), and
> double-check food numbers and portions against the label or with your doctor or
> dietitian. No doctor or dietitian has checked them yet.

Copyright © 2026 Ward's Computing · [CC BY-ND 4.0](LICENSE) · [☕ Donate on Ko-fi](https://ko-fi.com/futureflow)

> **Free to use and share. Please don't change it.** You're welcome to use this app
> and pass it on to others, unchanged and with credit to Ward's Computing. Changed
> versions may not be shared. See [License](#license).

A free web app for the **DASH diet** that tells you **how much of each food to eat**,
in plain kitchen measures: meat by size (a deck of cards, your palm), vegetables and
starches in cups, fruit by the piece. It can also follow **kidney disease**,
**diabetes** and **lymphedema** limits, so it only tracks what applies to you.

> Not medical advice. Check your numbers with your doctor or dietitian.

## Use it

**Online (phone or computer):** open **https://triqstr.github.io/Dash-Diet/**.
When a new version is out, an orange **Tap to update** bar appears at the bottom,
and **Check for update** at the bottom of every page checks any time.

### Install on Android

1. Open **https://triqstr.github.io/Dash-Diet/** in **Chrome**.
2. Tap the menu (⋮), then **Add to Home screen**, then **Install**.
3. The app gets a home-screen icon and opens full screen like any other app.

### Install on a computer (Windows, Mac or Linux)

1. Open **https://triqstr.github.io/Dash-Diet/** in **Chrome**, **Edge** or **Brave**.
2. Click the install icon at the right end of the address bar, or use the menu:
   Chrome: **Cast, save and share → Install page as app**; Edge: **Apps → Install this
   site as an app**; Brave: **Install Ward's Diet Helper**.
3. It gets its own window and a launcher icon (on Linux, in your applications menu).
   Updates arrive by themselves.

**Offline on a PC:** **[Download Wards-Diet-Helper.zip](https://github.com/Triqstr/Dash-Diet/raw/master/downloads/Wards-Diet-Helper.zip)**,
unzip it and double-click `Wards-Diet-Helper.html`. Steps are in `HOW-TO-OPEN.txt` inside the zip.
The offline copy keeps its data on that computer only.

On first open, go to **My plan** and enter your own age, height, weight, goal and
health conditions. The starting numbers are only examples.

## What it does

- **Build a meal:** pick the foods you have and it works out each portion, the
  calories, carbs, protein, sodium, potassium and phosphorus. Change any amount with
  − and +, switch how it's measured (cups, spoons, ounces, grams), and plan for
  today or another day.
- **Limits that matter to you:** per-meal and daily limits for sodium, carbs, meat,
  potassium, phosphorus, protein and fluids. Foods with a per-meal limit stop at it.
  A **preferred food** label marks foods that suit the conditions you tick
  (kidney disease, diabetes, lymphedema, or plain DASH).
- **My log:** save what you ate and see daily and weekly totals, snacks, drinks,
  water goal and alcohol.
- **Progress:** weight tracker with a chart, blood sugar readings (with diabetes),
  and a printable report for your doctor.
- **Settings:** sync between your devices (Syncthing folder or Google Drive), and
  backup, restore and merge.
- **Grocery list:** tick what you have, search with forgiving spelling, and add your
  own foods from the nutrition label.
- **Shopping list:** amounts, prices, aisles and notes for each item. The total of
  what you've ticked off stays at the top, and prices, aisles and notes are remembered.
- **Food facts, Recipe ideas, Help** and a **Features** tab listing what each
  version added.
- **Sync:** keep your PC and phone in step through a **Syncthing** folder
  (recommended), or through a private folder in your own Google Drive.

Rules come from the NHLBI DASH eating plan, made stricter where the BC Renal
Diabetes Kidney-Friendly Grocery List is stricter, plus common lymphedema guidance.

## Sync your PC and phone with Syncthing

1. In [Syncthing](https://syncthing.net/), share a folder between your PC and phone
   (on Android, a Syncthing app such as Syncthing-Fork), for example `Documents/WardsDietHelper`.
2. On the PC, open the app in **Chrome**, **Edge** or **Brave**, go to
   **Settings**, tap **Choose sync folder**, pick that folder and allow editing.
   The app writes `my-diet-helper-sync.json` there.
3. Once Syncthing has copied it to the phone, open the app in **Chrome** on the phone and
   do the same (if it only lets you pick a file, pick `my-diet-helper-sync.json`).
4. From then on each device merges the file by itself. The 📁 button at the top shows the
   last sync; tap it to sync right away. Syncthing "sync-conflict" copies are merged in and removed.

**Brave:** folder access is off by default. Type `brave://flags` in the address bar,
search for **File System Access API**, set it to **Enabled** and press **Relaunch**.

**Firefox** can't open folders for web pages. Use **Save a backup file** into your
Syncthing folder and **Merge** it on the other device, or use Chrome.

Prefer Google? **Settings → Or sync through Google Drive** works too.

## Project status

**Alpha** means the main features are there and I use the app every day, but nobody else
has tried it yet. Expect mistakes I haven't found.

A version number starting with 0 means the app isn't finished. Screens, features and
the way data is saved can still change from one version to the next.

Goals before version 1.0:

- Other people have used it on their own phones and computers, and the problems they
  found are fixed.
- A dietitian has checked the food numbers and portions.
- The app warns you if it can't save your data. Right now it doesn't.
- Each update is tested with data saved by older versions, so nothing you entered is lost.

**Back up your data:** go to **Settings**, tap **Save a backup file**, and keep the file
somewhere other than this device. Do it every week or two, and before you clear your
browser's data. To bring it back, choose the file under **Restore from a backup**. Meals
and other entries in **My log**, and ticked medicine doses, are removed after about
90 days, so print or copy the doctor report if you want a longer record.

**Report bugs:** open an issue at
[github.com/Triqstr/Dash-Diet/issues](https://github.com/Triqstr/Dash-Diet/issues).
Issues are public, so leave out your health details and don't attach your backup file.

## How this was made

I'm not a programmer by background. The code was written with the help of an AI
assistant (Claude, by Anthropic). I direct the design and test the app. Bug reports and
code reviews are welcome.

## Support

If the app helps you, you can buy me a coffee: **https://ko-fi.com/futureflow**

## License

Copyright © 2026 Ward's Computing.

Version 0.47 and later is licensed under
[Creative Commons Attribution-NoDerivatives 4.0 International (CC BY-ND 4.0)](https://creativecommons.org/licenses/by-nd/4.0/):
you may use, copy and share the app unchanged, with credit to Ward's Computing,
but you may not share changed versions. Full text in [LICENSE](LICENSE).
Versions 0.46 and earlier were released under the GNU General Public License v3
and stay under that license.

## Privacy

Your data stays on your device, and, if you sign in with Google, in a private app folder
in your own Google Drive. See the [privacy policy](https://triqstr.github.io/Dash-Diet/privacy.html)
and [terms of use](https://triqstr.github.io/Dash-Diet/terms.html).

## For developers

- Plain HTML, CSS and JavaScript, no build step: `index.html`, `css/app.css`,
  `js/foods.js` (food list), `js/calc.js` (portion math), `js/store.js` (saving),
  `js/sync.js` (Google Drive), `js/foldersync.js` (Syncthing folder), `js/app.js` (screens).
- Branches: `master` holds released versions, `develop` is the integration branch,
  and each change gets a `feature/<name>` branch merged into `develop`.
- Release: `python3 tools/set_version.py X.YY`, then `python3 tools/build_standalone.py`,
  copy `dist/Wards-Diet-Helper.zip` to `downloads/`, merge to `master` and tag.
- Tests: Playwright scripts in `tests/`, for example
  `node tests/reload-warnings.test.js "$PWD/index.html"` or
  `node tests/limit-warnings.test.js "$PWD/index.html"`.
