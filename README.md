<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.svg">
  <img src="assets/logo.svg" alt="Long Game" width="420">
</picture>

### Play the long game with your goals and your money.

*Compound interest is patient. Now your dashboard can be too.*

[![License: MIT](https://img.shields.io/badge/license-MIT-FFB627?style=for-the-badge)](LICENSE) [![Node](https://img.shields.io/badge/node-%E2%89%A522.13-3B2FA0?style=for-the-badge&logo=nodedotjs&logoColor=white)](#-quick-start) [![Data](https://img.shields.io/badge/data-100%25%20local-2E9E6B?style=for-the-badge)](#-privacy-your-data-stays-home) [![Themes](https://img.shields.io/badge/themes-13-FF5E5B?style=for-the-badge)](#-pick-your-vibe)

<br>

<img src="docs/screenshots/hero.jpg" alt="Four Long Game themes: Olympus, Heist, Hidden Village and Arcade Fighter" width="860">

</div>

## 🧭 What is this?

**Long Game** is a goals and net-worth tracker for people who think in decades, not days. Pick a target and a deadline, log where you stand every so often, and it tells you the thing spreadsheets are too polite to say: *are you ahead of pace, or behind?*

Why "long game"? Because wealth and skills both compound slowly, then suddenly. The hard part is staying interested for ten years. So this app comes dressed as a pirate voyage, a bank heist, a mecha launch, a mountain climb, a garden... whatever keeps you coming back to log the next number.

It runs on your own machine, stores everything in one SQLite file, and has no accounts, no cloud and no ads.

## 🎨 Pick your vibe

One app, **13 skins**. They all show the same data (your goals, your snapshots, your pace) through very different eyes. Switch any time from the dropdown in the corner; your choice is remembered.

> Some themes hide secrets. Try clicking things. Then try clicking them three times.

### Originals

| Preview | Vibe |
|:--:|:--|
| <img src="docs/screenshots/voyage.jpg" width="300" alt="Voyage"> | **Voyage**<br>The calm one. A starlit log-scale chart with your path to the finish line. Looks great on a second monitor. |
| <img src="docs/screenshots/quest.jpg" width="300" alt="Quests"> | **Quests**<br>Your finances as a retro RPG: attributes, XP, badges and a final boss named after your target. |
| <img src="docs/screenshots/heist.jpg" width="300" alt="Heist"> | **Heist**<br>Blueprints, a bank vault door and a countdown clock. Every milestone is a tumbler to crack. |

### Anime-inspired

| Preview | Vibe |
|:--:|:--|
| <img src="docs/screenshots/shonen.jpg" width="300" alt="Training Arc"> | **Training Arc**<br>Manga panels, speed lines and power stages. Your net worth is the protagonist and it has a headband. |
| <img src="docs/screenshots/mecha.jpg" width="300" alt="Mecha Launch"> | **Mecha Launch**<br>A hangar, a giant robot and a launch window. Sync rate climbs as the savings do. |
| <img src="docs/screenshots/seafarer.jpg" width="300" alt="Grand Voyage"> | **Grand Voyage**<br>Island-hop across a treasure map, one milestone flag at a time. Mind the compass. |
| <img src="docs/screenshots/blade.jpg" width="300" alt="Way of the Blade"> | **Way of the Blade**<br>Ink-wash mountains and a quiet red path. Serious about money, gentle about everything else. |
| <img src="docs/screenshots/shinobi.jpg" width="300" alt="Hidden Village"> | **Hidden Village**<br>Rooftop-hop under a full moon, lighting a lantern at every milestone. |
| <img src="docs/screenshots/storm.jpg" width="300" alt="Storm Avenger"> | **Storm Avenger**<br>Rain, lightning and a lone figure on a cliff. Dramatic? Yes. Motivating? Also yes. |

### Games

| Preview | Vibe |
|:--:|:--|
| <img src="docs/screenshots/fighter.jpg" width="300" alt="Arcade Fighter"> | **Arcade Fighter**<br>You versus the Titan. Pixel art, health bars, combos and a final round that ends on your deadline. |

### Mythology

| Preview | Vibe |
|:--:|:--|
| <img src="docs/screenshots/norse.jpg" width="300" alt="Yggdrasil"> | **Yggdrasil**<br>Climb the world tree through its realms while the Norns weave your timeline. |
| <img src="docs/screenshots/olympus.jpg" width="300" alt="Olympus"> | **Olympus**<br>Ascend the mountain, temple by temple, with the Oracle giving you a verdict on your pace. |

### Lifestyle

| Preview | Vibe |
|:--:|:--|
| <img src="docs/screenshots/garden.jpg" width="300" alt="Botanical Garden"> | **Botanical Garden**<br>A heirloom border where each goal is a flower and your wealth is the slow, satisfying bloom. |

## ✨ Features

- **Goals in three flavors.** *Learn* (books, courses, exams), *Apply* (things you actually ship or set up) and *Side Quests* (life outside the spreadsheet). Each has progress, a due date and notes.
- **Net-worth snapshots.** Log a number whenever you feel like it. The history builds a trajectory toward your target.
- **Pace math that does not flatter you.** The yearly growth you need to hit the target, a steady-compounding pace line, and a plain verdict: ahead or behind, and by how much.
- **A review page.** What is overdue, what has stalled, what is almost done, and what you recently finished (give yourself a nod).
- **Celebrations.** Finish a goal and every theme throws a little party in its own style.
- **Considerate by default.** Themes respect your light/dark preference and `prefers-reduced-motion`.
- **Any goal size, any currency.** Milestones and chart scales derive from your target.

## 🔒 Privacy: your data stays home

Your numbers are nobody's business, so Long Game keeps them that way.

- Everything lives in a SQLite file inside `data/`, which is gitignored.
- The app talks only to its own local server.
- No telemetry, no accounts, no cloud, no tracking pixels.

## 🚀 Quick start

You need **Node 22.13 or newer** (it uses the built-in `node:sqlite`, so there is no database to install).

```sh
git clone https://github.com/navster95/long-game.git
cd long-game
npm install
cp .env.example .env.local   # then edit it: name, target, deadline, currency
npm run dev
```

Open <http://localhost:5173> and log your first snapshot.

## ⚙️ Configuration

On first run the app asks for your mission: a name, a target, a deadline and a currency. Change it anytime with the ⚙️ button next to the theme picker. It is stored in the same local database as your goals and snapshots.

The `.env.local` values below are optional. They only pre-fill the setup form (restart the dev server after editing, since Vite reads env at startup). Invalid values fall back to the default with a console warning.

| Variable | Default | Meaning |
| --- | --- | --- |
| `VITE_MISSION_NAME` | `Long Game` | App and mission title |
| `VITE_MISSION_TARGET` | `1000000` | Net-worth target (positive number) |
| `VITE_MISSION_DEADLINE` | Dec 31, ten years from now | Deadline, `YYYY-MM-DD` |
| `VITE_MISSION_CURRENCY` | `USD` | ISO 4217 currency code (`EUR`, `GBP`, `INR`, ...) |

INR uses Indian numbering (₹1,00,00,000, ₹2.5L, ₹1.3Cr). Negative amounts (debt) always display in parentheses, like `(₹2.5L)` or `($1,234)`.

Milestones and chart scales are derived from the target, so a goal of 50 thousand works as well as 5 million.

<details>
<summary><b>🛠️ Scripts</b></summary>

<br>

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm start` | Production build, then serve it with `vite preview` |
| `npm run build` | Production build into `dist/` |
| `npm test` | Run the unit tests (`node --test`) |

</details>

<details>
<summary><b>💾 Backups</b></summary>

<br>

Copy the database file in `data/`. That is the whole backup. To keep it somewhere else, set `MISSION_DB=/path/to/file.db` when you start the server.

The default filename is `mission2041.db`, kept so existing data keeps working.

</details>

<details>
<summary><b>🗺️ Project structure</b></summary>

<br>

```
api.js              SQLite-backed API, mounted inside Vite
src/mission.js      Mission config, setup validation, countdown and pace math, money formatting
src/derive.js       Derived numbers: milestones, timeline, pace, categories
src/data.js         useMission(): the single data source for every theme
src/App.jsx         Theme registry and switcher
src/skins/<name>/   One folder per theme
assets/             Logo files
docs/screenshots/   Images used by this README
```

</details>

<details>
<summary><b>🎭 Add your own theme</b></summary>

<br>

1. Create `src/skins/<name>/` with a component (`Name.jsx`), its CSS and, if you want, pure helpers with tests.
2. The component receives one prop, `m`, which is the result of `useMission()` (goals, snapshots, progress, pace, milestones, timeline and actions). Read from it; do not refetch or recompute.
3. Use `MISSION` and `money()` from `src/mission.js` for the name, target, year and currency, and `m.milestones[i].amount` for milestone amounts, so the theme follows the configured mission.
4. Scope all CSS under a root class (for example `.skin-<name> { ... }`) so themes never leak into each other.
5. Register it in `src/App.jsx`: import it, add it to `SKINS`, and add its key to a group in `GROUPS`.

</details>

## 📜 License

[MIT](LICENSE). Go play the long game.

<sub>The anime-inspired themes are original designs inspired by the genre and its spirit; they are not affiliated with any series.</sub>
