# Long Game

A private, local goal and net-worth tracker for the long haul: set a target and a deadline, log where you stand, and see whether your pace will get you there.

## Features

- **Goals in three types:** Learn, Apply and Side Quests, each with progress, due dates and notes.
- **Net-worth snapshots** logged over time toward your target.
- **Pace math:** the yearly growth you need, whether you are ahead or behind, and a log-scale trajectory chart.
- **Review:** what is overdue, stalled, almost done or recently finished.
- **13 switchable themes**, picked from the dropdown in the corner:
  - Originals: Voyage, Quests, Heist
  - Anime: Training Arc, Mecha Launch, Grand Voyage, Way of the Blade, Hidden Village, Storm Avenger
  - Games: Arcade Fighter
  - Mythology: Yggdrasil, Olympus
  - Lifestyle: Botanical Garden

## Privacy

Everything stays on your machine. Data lives in a SQLite file in `data/` (gitignored). The app talks only to its own local server and sends nothing anywhere else.

## Requirements

Node 22.13 or newer (it uses the built-in `node:sqlite`).

## Setup

```sh
git clone https://github.com/navster95/long-game.git
cd long-game
npm install
cp .env.example .env.local   # then edit it
npm run dev
```

Open http://localhost:5173.

## Configuration

Set these in `.env.local` and restart the dev server. Invalid values fall back to the default with a console warning.

| Variable | Default | Meaning |
| --- | --- | --- |
| `VITE_MISSION_NAME` | `Long Game` | App and mission title |
| `VITE_MISSION_TARGET` | `1000000` | Net-worth target (positive number) |
| `VITE_MISSION_DEADLINE` | Dec 31, ten years from now | Deadline, `YYYY-MM-DD` |
| `VITE_MISSION_CURRENCY` | `USD` | ISO 4217 currency code |

Milestones and chart scales are derived from the target, so any goal size works.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm start` | Production build, then serve it with `vite preview` |
| `npm run build` | Production build into `dist/` |
| `npm test` | Run the unit tests (`node --test`) |

## Backups

Copy the database file in `data/` (set `MISSION_DB=/path/to/file.db` to put it elsewhere). The default filename is `mission2041.db`, kept so existing data keeps working.

## Project structure

```
api.js              SQLite-backed API, mounted inside Vite
src/mission.js      Mission config (env), countdown and pace math, money formatting
src/derive.js       Derived numbers: milestones, timeline, pace, categories
src/data.js         useMission(): the single data source for every theme
src/App.jsx         Theme registry and switcher
src/skins/<name>/   One folder per theme
```

## Adding a theme

1. Create `src/skins/<name>/` with a component (`Name.jsx`), its CSS and, if you want, pure helpers with tests.
2. The component receives one prop, `m`, which is the result of `useMission()` (goals, snapshots, progress, pace, milestones, timeline and actions). Read from it; do not refetch or recompute.
3. Use `MISSION` and `money()` from `src/mission.js` for the name, target, year and currency, and `m.milestones[i].amount` for milestone amounts, so the theme follows the configured mission.
4. Scope all CSS under a root class (for example `.skin-<name> { ... }`) so themes never leak into each other.
5. Register it in `src/App.jsx`: import it, add it to `SKINS`, and add its key to a group in `GROUPS`.

## License

MIT
