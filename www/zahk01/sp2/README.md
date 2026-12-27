# Airportle

A daily guessing game for aviation fans, in the style of Wordle.

Every day the app picks one airport and shows its real departure board. You have **6 guesses** to work out which airport it is, using only the flight destinations. After each guess you see the distance, the direction and how close you are in %, and wrong guesses unlock hints. At the end, the answer is shown on a map and you can copy your result to share it.

## Features

- **Daily airport** – picked from the date, so every player gets the same one
- **Real departure board** – live data from AeroDataBox, with a loader and error state
- **Guess form** – autocomplete by airport name, city or IATA code; only known airports, no repeats, max. 6 guesses
- **Feedback for each guess** – distance in km, direction arrow and closeness in %
- **Hints** unlocked by wrong guesses:
  1. Airlines – after guess 1
  2. Local time & weather – after guess 2
  3. Country – after guess 3
- **End of game** – result, answer on a map with your guesses, copy result to the clipboard, countdown to the next airport
- **Archive** – calendar of past days; play any day you missed
- **Statistics** – played, win %, current and max streak, guess distribution
- **Saved in the browser** – game in progress, statistics and downloaded boards (localStorage)
- **Shareable URLs** – every day has its own URL, and browser back/forward work
- **Responsive** – works on mobile and desktop

## Tech stack

| | |
|---|---|
| Framework | [Vue 3](https://vuejs.org/) + TypeScript, [Vite](https://vite.dev/) |
| Routing | [Vue Router](https://router.vuejs.org/) |
| State | [Pinia](https://pinia.vuejs.org/) |
| Styling | [Tailwind CSS 4](https://tailwindcss.com/), [Poppins](https://fontsource.org/fonts/poppins) |
| Map | [Leaflet](https://leafletjs.com/) + OpenStreetMap tiles |
| Autocomplete | [Fuse.js](https://www.fusejs.io/) |
| CSV parsing | [Papa Parse](https://www.papaparse.com/) |
| Icons | [Font Awesome](https://fontawesome.com/) |

## Data sources

| Service | Used for | Key needed |
|---|---|---|
| [AeroDataBox](https://doc.aerodatabox.com/) (via RapidAPI) | Real departures for the board | Yes (free tier) |
| [Open-Meteo](https://open-meteo.com/en/docs) | Current weather and local time hint | No |
| [OurAirports](https://ourairports.com/data/) | Airport names, codes and coordinates | No |

All requests use `GET`.

## Getting started

Requires **Node.js 22.18+ or 24.12+**.

```sh
npm install
cp .env.example .env   # then add your RapidAPI key
npm run dev
```

The app runs at http://localhost:5173.

### API key

1. Create a free account on [RapidAPI](https://rapidapi.com/) and subscribe to the **AeroDataBox** API (free tier).
2. Copy `.env.example` to `.env`:

   ```sh
   cp .env.example .env
   ```

3. Put the key into `.env`:

   ```
   VITE_RAPIDAPI_KEY=your-key-here
   ```

`.env` is git-ignored, so the key is never committed. Without a key, the game still works, but the departure board shows an error.

> **Note:** `VITE_` variables are built into the browser code, so the key is visible to anyone using the app. That's fine for a free-tier key in a school project, but don't use a paid key this way.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server with hot reload |
| `npm run build` | Type-check and build for production into `dist/` |
| `npm run build:eso` | Same, but for https://eso.vse.cz/~zahk01/sp2/ |
| `npm run preview` | Serve the production build locally |
| `npm run type-check` | Check TypeScript types |
| `npm run lint` | Run oxlint and ESLint (with autofix) |
| `npm run format` | Format `src/` with Prettier |
| `npm run data:airports` | Download OurAirports data and rebuild `public/data/*.csv` |

## Deploy to eso.vse.cz

The app is hosted at **https://eso.vse.cz/~zahk01/sp2/**.

1. Build with the `/~zahk01/sp2/` base path:

   ```sh
   npm run build:eso
   ```

   The API key from `.env` is built into the files in `dist/`.

2. Upload the **contents** of `dist/` (including the hidden `.htaccess`) to `public_html/sp2` on the server:

   ```sh
   scp -r dist/. zahk01@eso.vse.cz:public_html/sp2/
   ```

   Use `dist/.`, not `dist/*`: the `*` pattern skips hidden files, so `.htaccess` would not be uploaded.

`public/.htaccess` sends every URL that isn't a real file to `index.html`, so links like `/~zahk01/sp2/day/2026-12-05` and page refreshes work with Vue Router. If you deploy to a different folder, change `RewriteBase` in `public/.htaccess` and the `--base` in the `build:eso` script.

## How it works

- **Daily airport** – the number of days since `START_DATE` is hashed and used as an index into `DAILY_POOL` (`src/data/dailyPool.ts`). The pool only contains large airports, because small ones often have no departures data.
- **Departure board** – AeroDataBox allows at most 12 hours per request, so the board (06:00–21:00 local time) is loaded with two requests and merged. Boards are cached in localStorage, so each day is downloaded only once per browser.
- **Distance and direction** – great-circle distance (haversine formula) and initial bearing between the guess and the answer. Closeness is `100 × (1 − distance / 20 015 km)`, where 20 015 km is the furthest two places on Earth can be apart.
- **Airport data** – `scripts/build-airports.mjs` keeps only medium and large airports with an IATA code and scheduled flights (~3 200 airports). The result is committed in `public/data/`, so you don't need to run the script unless you want fresh data.

### Routes

| URL | Page |
|---|---|
| `/` | Today's game |
| `/day/2026-12-05` | Game for a past day (between `START_DATE` and today) |
| `/archive` | Archive for the current month |
| `/archive/2026-11` | Archive for a given month |

## Configuration

Game settings are in `src/config.ts`:

| Setting | Default | Meaning |
|---|---|---|
| `MAX_GUESSES` | `6` | Guesses per game |
| `START_DATE` | `2026-12-01` | Date of game #1; the archive starts here |
| `BOARD_WINDOWS` | 06:00–13:59, 14:00–21:00 | Local time ranges loaded for the board |
| `BOARD_MAX_ROWS` | `15` | Rows shown on the board |
| `HINTS` | see above | Hint order and when each one unlocks |

The brand color is set in `src/assets/main.css` (`--color-primary`).

> **Important:** once the app is live, only **add** airports to the end of `DAILY_POOL`. Reordering or removing entries, or changing `START_DATE`, changes the answer for past days in the archive.

## Project structure

```
public/data/          Trimmed OurAirports CSVs (airports, countries)
scripts/              Script that builds the CSVs
src/
├── config.ts         Game settings
├── types/            Shared TypeScript types
├── data/             Daily airport pool
├── services/         API calls: AeroDataBox, Open-Meteo, airport CSVs
├── utils/            Dates, geo math, daily pick, share text, localStorage
├── stores/           Pinia stores: game, stats, airports, ui
├── router/           Routes
├── views/            Pages: game, archive, 404
└── components/
    ├── layout/       Header
    ├── board/        Departure board
    ├── game/         Guess form, guesses, hints, map, share
    ├── archive/      Archive calendar
    ├── modals/       How to play, statistics
    └── ui/           Buttons, panels, modal, loader, error message
```

## Data credits

- Flight data: [AeroDataBox](https://aerodatabox.com/)
- Weather data: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0)
- Airport data: [OurAirports](https://ourairports.com/) (public domain)
- Map tiles: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors
