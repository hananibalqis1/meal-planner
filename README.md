# Healthy Meal Planner

**Live demo:** https://meal-planner-6rv.pages.dev/ — open it on your phone and install it as an app; after the first visit it works fully offline.

An offline-first, installable PWA for Malaysian adults that turns body stats into a safe
weekly calorie budget, seven days of halal meals, and a priced, store-grouped grocery list.
There is no backend, no account and no runtime price API: prices come from a bundled
snapshot of public data.gov.my datasets.

## Setup

Requires Node 24+ and npm.

```bash
npm ci          # or npm install on a fresh checkout
npm run dev     # local development server
npm test        # Vitest unit + component tests
npm run build   # type-check and build dist/
npm run preview # serve the built PWA (use this for install/offline checks)
```

The generated price snapshot at `src/data/generated/prices.json` is committed, so a fresh
checkout works without downloading any data.

## Refreshing price data

`npm run refresh-data` runs `scripts/refresh-data.mjs`, which joins three bulk CSV files
from [data.gov.my PriceCatcher](https://data.gov.my/data-catalogue/pricecatcher):

- <https://storage.data.gov.my/pricecatcher/lookup_item.csv>
- <https://storage.data.gov.my/pricecatcher/lookup_premise.csv>
- <https://storage.data.gov.my/pricecatcher/pricecatcher_YYYY-MM.csv>

The raw monthly file is roughly 40 MB, so the script does not fetch it for you. Download
the three CSVs into a directory (for example `data/pricecatcher/`) and run:

```bash
npm run refresh-data -- --input-dir data/pricecatcher --output src/data/generated/prices.json --window-days 30
```

The pipeline keeps grocery premises only, filters haram and prepared-food item names,
takes the median price of the most recent 30 days per `(premise, item)` pair, records the
`asOf` date actually used, and writes a compact state → district → premise JSON file plus
a build report. Shopping shows the price date and store for each quoted purchase. Meal selection is independent of district price coverage.

### Data attribution

Price data © Jabatan Perangkaan Malaysia (Department of Statistics Malaysia), sourced
from data.gov.my PriceCatcher, licensed
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The exact attribution string
is stored in `prices.json` → `meta.license` and shown in the UI:

> CC BY 4.0 — data.gov.my PriceCatcher (Jabatan Perangkaan Malaysia)

Product names, pack units (`1kg`, `500 g`, `30 biji`, …) and prices are displayed verbatim
from the source data; the planner never invents a price. Nutrition values come from
Malaysian food composition / standard reference values and are documented in
`src/data/nutrition.ts`.

## How the budget and cheat day work

1. BMR (Mifflin–St Jeor): `10 × weight + 6.25 × height − 5 × age + (male ? 5 : −161)`.
2. TDEE: `BMR × activity factor` (1.2, 1.375, 1.55, 1.725 or 1.9).
3. Weekly budget: `7 × rounded TDEE`. The cheat day targets `1.5 × TDEE`. At a TDEE of 2,000 kcal, that is 14,000 kcal per week, with 3,000 kcal for cheat day and 11,000 kcal across the other six days.
4. The planner rotates recipes and searches a bounded set of portion sizes, computes calories from the rounded ingredient grams, and carries regular-day calorie differences forward. It aims for 1% tolerance on the week, cheat day and remaining six days. The displayed totals are actual sums. Warnings identify missed targets or individual regular days below the existing calorie floor.
5. Supper requires both `slots: supper` and `tags: light` in the bundled recipe data; there is no main-course fallback. No recipe schema change is required.

A health profile (ages 18–59) is enough to start. **Generate a new week** asks before replacing the saved meals. Older weeks retain their original budget and editable manual cheat log until explicitly replaced. An exact solver could improve difficult profiles for which the bounded search reports a miss.

## How the shopping list is built

Open **Build shopping list** from the week, or the cart after choosing an area. Ingredients are aggregated from the actual meals and converted to purchase grams. The existing aliases in `src/data/item-aliases.ts` map ingredients to PriceCatcher item codes; the existing pack parser converts the listed units. Unmapped ingredients or unusable prices are not guessed.

For each selected store and ingredient, find the least expensive pack combination covering the required quantity. Compare complete single-store baskets against buying each ingredient at its cheapest selected store. Incomplete subtotals disclose missing ingredients and cannot win a full-basket comparison. Optional area estimates are separate from quoted prices and savings. Store choices affect shopping only.

## Offline / PWA notes

- `npm run build` emits `dist/` with `index.html`, `manifest.webmanifest`, icons
  (`favicon.svg`, `icon-192.png`, `icon-512.png`) and a generated service worker (`sw.js`).
- The service worker uses `registerType: 'autoUpdate'` (`skipWaiting` + `clientsClaim`): a
  newly deployed build takes over as soon as it activates, so an open tab can switch to the
  new version without waiting for a manual reload. The manifest declares the app name, short
  name, `/` start URL, standalone display and green theme colour.
- The shell and bundled price snapshot are cached, so after the first install the app
  works with no network. Health profile, week plan, shopping preferences and any legacy flexible-day log are stored in `localStorage` under the versioned key `meal-planner` and are
  restored on reload.
- Prices are a build-time snapshot, not live. Use `npm run refresh-data` and rebuild to
  update them; a stale snapshot is preferable to a network-dependent app.

Manual offline check (cannot be automated by the test suite): run `npm run preview`, open
the app in a browser, install it as a PWA, switch the browser offline, reload, complete
onboarding, and generate a plan plus basket. The app should load and show prices while
offline.

## Testing

`npm test` covers the data pipeline, nutrition, budget math, planner rules, basket
aggregation, persisted state, and the onboarding, week-plan and shopping-list UI.
`npm run build` type-checks with `tsc -b` before Vite builds the PWA.
