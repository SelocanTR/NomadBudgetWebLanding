// The cost-of-living section's data, pulled out of the app's repo and baked for the web.
//
//   node scripts/build-cost.mjs            (APP defaults to ../NomadBudget)
//
// Like build-assets.mjs, everything written here is committed: GitHub Actions only has
// this repo. Re-run it when the app's price levels (scripts/build-price-levels.mjs there),
// covers or flags change.
//
//   src/data/cost.json          per country: names, currency, overall + six group price levels,
//                               how far the numbers can be trusted, a starting budget
//   public/countries/<cc>.webp  the app's country covers, 480×360 (the strip's size)
//   public/flags/<cc>.svg       the app's flags
//
// What is deliberately left out:
//   - rent. The app's rent-levels.json is not open data outside Ireland and France, so it
//     does not go on a public page. The group rows here never carried rent anyway.
//   - proxy countries (tier E / confidence 'proxy'): a neighbour's numbers times a
//     constant. The app shows them with a caveat; a public ranking would present a guess
//     as a measurement.

import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const APP = path.resolve(process.env.APP ?? '../NomadBudget');
const OUT = path.resolve('public');
const DATA = path.resolve('src/data');
const app = (...p) => path.join(APP, ...p);
const FORCE = process.argv.includes('--force');

/** The six groups the app's index-only comparison shows (priceLevels.ts INDEX_GROUPS), in its order. */
const GROUPS = ['food', 'restaurants_hotels', 'transport_services', 'recreation', 'health', 'communication'];

/** priceLevels.ts groupStrength: the tier is the instrument, confidence caps it. */
function strength(row) {
  let s = { A: 5, B: 4, C: 3, D: 2 }[row.tier] ?? 1;
  if (row.confidence === 'proxy') s = Math.min(s, 1);
  else if (row.confidence === 'low') s = Math.min(s, 2);
  else if (row.confidence === 'medium') s = Math.min(s, 4);
  return Math.max(1, Math.min(5, s));
}

/** Two significant figures: a starting budget, not a measurement. */
const nice = (n) => {
  const p = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1);
  return Math.round(n / p) * p;
};

const prices = JSON.parse(fs.readFileSync(app('src/data/price-levels.json'), 'utf8'));
const flags = JSON.parse(fs.readFileSync(app('src/data/flags.json'), 'utf8'));
const coverUrls = Object.fromEntries(
  [...fs.readFileSync(app('src/data/covers.ts'), 'utf8').matchAll(/"([a-z]{2})": "([^"]+)"/g)].map((m) => [m[1], m[2]]),
);
// The app's own country list: the ~100 countries a wallet can be opened in, each with its
// currency and the Turkish name the app shows. Only these can be "where I live".
const appCountries = Object.fromEntries(
  [...fs.readFileSync(app('src/lib/countries.ts'), 'utf8').matchAll(
    /code: '([A-Z]{2})'.*?nameTr: '([^']+)'.*?currency: '([A-Z]{3})'/g,
  )].map((m) => [m[1], { nameTr: m[2], currency: m[3] }]),
);

// Today's rates, only to pick a starting budget in the visitor's own currency.
const fx = await (await fetch('https://open.er-api.com/v6/latest/USD')).json();
if (fx.result !== 'success') throw new Error('open.er-api.com: ' + JSON.stringify(fx).slice(0, 200));

const en = new Intl.DisplayNames(['en'], { type: 'region' });
const tr = new Intl.DisplayNames(['tr'], { type: 'region' });

const countries = {};
for (const [code, row] of Object.entries(prices.countries).sort(([a], [b]) => a.localeCompare(b))) {
  if (row.tier === 'E' || row.confidence === 'proxy') continue;
  if (!(row.pli.overall > 0) || GROUPS.some((g) => !(row.pli[g] > 0))) continue;
  if (!flags[code] || !coverUrls[code.toLowerCase()]) continue;
  const home = appCountries[code];
  const rate = home && fx.rates[home.currency];
  countries[code] = {
    n: { en: en.of(code), tr: home?.nameTr ?? tr.of(code) },
    l: row.pli.overall,
    g: GROUPS.map((g) => row.pli[g]),
    s: strength(row),
    y: row.asOf,
    // Where someone can live: their currency, and a starting monthly budget in it — the
    // same $1,800 at world-average prices (PLI 100), at this country's price level.
    // `x` (units per US dollar) only carries an amount across when the two ends swap.
    ...(rate ? { c: home.currency, b: nice(1800 * (row.pli.overall / 100) * rate), x: +rate.toPrecision(5) } : {}),
  };
}

const out = {
  generated: new Date().toISOString().slice(0, 10),
  prices: prices.meta.generated,
  asOf: Math.max(...Object.values(countries).map((c) => c.y)),
  groups: GROUPS,
  countries,
};
fs.writeFileSync(`${DATA}/cost.json`, JSON.stringify(out) + '\n');

// --- covers and flags ---------------------------------------------------------------------
fs.mkdirSync(`${OUT}/countries`, { recursive: true });
fs.mkdirSync(`${OUT}/flags`, { recursive: true });
let baked = 0;
for (const code of Object.keys(countries)) {
  const cc = code.toLowerCase();
  fs.writeFileSync(`${OUT}/flags/${cc}.svg`, flags[code]);
  const dest = `${OUT}/countries/${cc}.webp`;
  if (!FORCE && fs.existsSync(dest)) continue;
  const cached = app('scripts/.cache/covers-out', `${cc}.webp`);
  const input = fs.existsSync(cached) ? cached : Buffer.from(await (await fetch(coverUrls[cc])).arrayBuffer());
  await sharp(input).resize(480, 360).webp({ quality: 74 }).toFile(dest);
  baked++;
}

const homes = Object.values(countries).filter((c) => c.c).length;
console.log(`cost.json: ${Object.keys(countries).length} countries (${homes} with a currency), ${baked} covers baked`);
