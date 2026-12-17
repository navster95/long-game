<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.svg">
  <img src="assets/logo.svg" alt="Long Game" width="420">
</picture>

### Play the long game with your goals and your money.

*Compound interest is patient. Now your dashboard can be too.*

[![License: MIT](https://img.shields.io/badge/license-MIT-FFB627?style=for-the-badge)](LICENSE) [![Node](https://img.shields.io/badge/node-%E2%89%A522.13-3B2FA0?style=for-the-badge&logo=nodedotjs&logoColor=white)](#-quick-start) [![Data](https://img.shields.io/badge/data-100%25%20local-2E9E6B?style=for-the-badge)](#-your-data-stays-home) [![Themes](https://img.shields.io/badge/themes-18-FF5E5B?style=for-the-badge)](#-18-themes)

<br>

<img src="docs/screenshots/hero.jpg" alt="Four Long Game themes: Olympus, Heist, Hidden Village and Arcade Fighter" width="860">

</div>

## 🧭 What is this?

**Long Game** tracks your goals and your net worth for the long haul. Set a target and a deadline, log where you stand now and then, and it tells you whether you're ahead of pace or behind.

- **Goals** in three flavors: *Learn*, *Apply* and *Side Quests*.
- **Net-worth snapshots** with pace math that doesn't flatter you.
- **A review page** for what's overdue, stalled or almost done.
- **A reading list** you order by drag and drop, with labels for what each book is for.
- **Any target, any currency**, including INR with lakh/crore.

## 🎨 18 themes

Same data, very different vibes. Switch anytime from the dropdown in the corner.

<table>
<tr><td align="center"><img src="docs/screenshots/voyage.jpg" width="260" alt="Voyage"><br><b>Voyage</b></td><td align="center"><img src="docs/screenshots/quest.jpg" width="260" alt="Quests"><br><b>Quests</b></td><td align="center"><img src="docs/screenshots/heist.jpg" width="260" alt="Heist"><br><b>Heist</b></td></tr>
<tr><td align="center"><img src="docs/screenshots/shonen.jpg" width="260" alt="Training Arc"><br><b>Training Arc</b></td><td align="center"><img src="docs/screenshots/mecha.jpg" width="260" alt="Mecha Launch"><br><b>Mecha Launch</b></td><td align="center"><img src="docs/screenshots/seafarer.jpg" width="260" alt="Grand Voyage"><br><b>Grand Voyage</b></td></tr>
<tr><td align="center"><img src="docs/screenshots/blade.jpg" width="260" alt="Way of the Blade"><br><b>Way of the Blade</b></td><td align="center"><img src="docs/screenshots/shinobi.jpg" width="260" alt="Hidden Village"><br><b>Hidden Village</b></td><td align="center"><img src="docs/screenshots/storm.jpg" width="260" alt="Storm Avenger"><br><b>Storm Avenger</b></td></tr>
<tr><td align="center"><img src="docs/screenshots/fighter.jpg" width="260" alt="Arcade Fighter"><br><b>Arcade Fighter</b></td><td align="center"><img src="docs/screenshots/norse.jpg" width="260" alt="Yggdrasil"><br><b>Yggdrasil</b></td><td align="center"><img src="docs/screenshots/olympus.jpg" width="260" alt="Olympus"><br><b>Olympus</b></td></tr>
<tr><td align="center"><img src="docs/screenshots/garden.jpg" width="260" alt="Botanical Garden"><br><b>Botanical Garden</b></td><td align="center"><img src="docs/screenshots/haiku.jpg" width="260" alt="The Unfinished Cathedral"><br><b>The Unfinished Cathedral</b></td><td align="center"><img src="docs/screenshots/sonnet.jpg" width="260" alt="Deep Strata"><br><b>Deep Strata</b></td></tr>
<tr><td align="center"><img src="docs/screenshots/qwen.jpg" width="260" alt="Deep Time"><br><b>Deep Time</b></td><td align="center"><img src="docs/screenshots/fable.jpg" width="260" alt="The Long Note"><br><b>The Long Note</b></td><td align="center"><img src="docs/screenshots/fable2.jpg" width="260" alt="One Small Push"><br><b>One Small Push</b></td></tr>
</table>

> Some themes hide secrets. Try clicking things three times.

## 🔒 Your data stays home

Everything lives in one SQLite file, `data/long-game.db`, on your machine. There are no accounts, no cloud and no tracking. To back up, copy that file.

## 🚀 Quick start

You need **Node 22.13 or newer**.

```sh
git clone https://github.com/navster95/long-game.git
cd long-game
npm install
npm run dev
```

Open <http://localhost:5173>, name your mission, and you're playing. Change it later with the ⚙️ button.

## 🎭 Make your own theme

Add a folder in `src/skins/`, build a component that takes the `m` prop from `useMission()`, and register it in `src/App.jsx`. The existing themes are good examples.

## 📜 License

[MIT](LICENSE). Go play the long game.

<sub>The anime-inspired themes are original designs; they are not affiliated with any series.</sub>
