# Halal Meal Planner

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
a build report. The app then shows provenance (source district and price date) on both the
shopping list and in Settings. If a district has no prices, the planner falls back to the
best-covered district in the same state and says so explicitly.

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
3. Weekly budget: `7 × TDEE × 0.80`.
4. Cheat day (Sunday by default, movable): one relaxed day capped at `TDEE` kcal. It has
   no recipes; you log a rough estimate with quick buckets or a number, and going over the
   limit is reported, never blocked.
5. Six planned days share the remainder: `(weeklyBudget − TDEE) / 6`, rounded to whole
   kcal. If this is below `max(BMR, 1200 kcal women / 1500 kcal men)`, a safety warning is
   shown instead of silently applying an unsafe deficit.
6. Weekly roll-up: `sum(six planned days) + logged cheat kcal` versus the weekly budget,
   with a Met / Over / Under indicator and a 1% tolerance.

**Worked example:** with `TDEE = 2000` kcal, the weekly budget is `7 × 2000 × 0.8 =
11200` kcal. The cheat day gets `2000` kcal, leaving `11200 − 2000 = 9200` kcal for six
days, i.e. `9200 / 6 = 1533` kcal per planned day (rounded). Logging 2000 kcal on the
cheat day therefore meets the weekly budget exactly.

Users at or below the BMI 22 reference weight get a maintenance plan at TDEE with a clear
notice; the deficit mode is intended for users above that target. Target weight is
`22 × height²`, and `weeksToGoal` is `(weight − targetWeight) / 0.45`, shown as an
estimate, not medical advice. The app is for adults aged 18–59.

## How the shopping list is built

Ingredient grams are summed over the six planned days (cooked rice is converted to raw
grams first), then each ingredient is assigned the smallest purchasable pack that covers
the need, combining packs with minimum surplus when necessary. Every ingredient that has
a usable pack price must be covered before stores are compared. A second store is used
only when it lowers the total by at least 5%. The result is grouped by store with address,
premise type, price date, pack sizes, quantities, unit prices, line totals, a per-store
subtotal, a grand total, and any ingredients that could not be priced in the district.
Copy-to-clipboard and print buttons are provided.

## Offline / PWA notes

- `npm run build` emits `dist/` with `index.html`, `manifest.webmanifest`, icons
  (`favicon.svg`, `icon-192.png`, `icon-512.png`) and a generated service worker (`sw.js`).
- The service worker uses `registerType: 'autoUpdate'` (`skipWaiting` + `clientsClaim`): a
  newly deployed build takes over as soon as it activates, so an open tab can switch to the
  new version without waiting for a manual reload. The manifest declares the app name, short
  name, `/` start URL, standalone display and green theme colour.
- The shell and bundled price snapshot are cached, so after the first install the app
  works with no network. Profile, budget, week plan, basket, cheat-day selection and
  cheat log are stored in `localStorage` under the versioned key `meal-planner` and are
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
