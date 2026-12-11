// The cost-of-living section's arithmetic: the app's index-only comparison
// (priceLevels.ts compareIndex) and cost bands (theme/costScale.ts), small enough to run in
// the page and in the build alike, so the first paint and every later one say the same thing.
//
// Everything is a ratio of published price levels (World Bank ICP 2021 rolled forward,
// World = 100). A budget times a ratio is "the same average basket, priced there", in the
// visitor's own currency — no exchange rate is involved, the levels already carry it.

import data from '../data/cost.json';

export type Country = {
  n: { en: string; tr: string };
  /** Overall price level. */
  l: number;
  /** The six groups' levels, in `GROUPS` order. */
  g: number[];
  /** 1-5, how much the numbers are worth (the app's DataStrength). */
  s: number;
  y: number;
  /** Only where someone can live in the app: their currency and a starting budget in it. */
  c?: string;
  b?: number;
  /** Units of `c` per US dollar on the day the data was built. */
  x?: number;
};

export const COST = data as { generated: string; asOf: number; groups: string[]; countries: Record<string, Country> };
export const COUNTRIES = COST.countries;
export const GROUPS = COST.groups;

/** The app's PRICE_GROUP_EMOJI, in `GROUPS` order. */
export const GROUP_EMOJI = ['🛒', '🍽️', '🚌', '🎬', '🩺', '📶'];

/** Where nomads tend to look first: the rail's default order. */
export const FAVOURITES = ['PT', 'TH', 'ES', 'MX', 'VN', 'GE', 'ID', 'CO', 'GR', 'MY', 'TR', 'HR', 'JP', 'BR', 'HU', 'BG'];

/** Places that can be home: those with a currency to budget in. */
export const HOMES = Object.keys(COUNTRIES).filter((c) => COUNTRIES[c].c);

/** Units of each currency to the dollar, from the countries that use it (`x`). */
export const RATES: Record<string, number> = {};
for (const k of HOMES) { const { c, x } = COUNTRIES[k]; if (c && x && !(c in RATES)) RATES[c] = x; }
/** The currencies offered beside the home's own for writing the budget in. */
export const MONEY_CHOICES = ['USD', 'EUR', 'GBP'];

export const ratio = (home: string, target: string) => COUNTRIES[target].l / COUNTRIES[home].l;
export const groupRatios = (home: string, target: string) =>
  COUNTRIES[target].g.map((v, i) => v / COUNTRIES[home].g[i]);
/** A comparison is only as good as its weaker side. */
export const pairStrength = (home: string, target: string) => Math.min(COUNTRIES[home].s, COUNTRIES[target].s);

/** costScale.ts BAND_MAX: the middle band is wide on purpose — 12% is inside the noise. */
/** The pill's colour: by the sign of the figure it shows (rounded as `delta` rounds it). */
export const tone = (r: number) => {
  const p = Math.round((r - 1) * 100);
  return p > 0 ? 'dear' : p < 0 ? 'cheap' : 'same';
};

export function band(r: number): 0 | 1 | 2 | 3 | 4 {
  const max = [0.5, 0.8, 1.25, 2];
  for (let i = 0; i < max.length; i++) if (r < max[i]) return i as 0 | 1 | 2 | 3;
  return 4;
}

/** The group the two countries differ on most, as an index into `GROUPS`. */
export function widestGroup(home: string, target: string) {
  const rs = groupRatios(home, target);
  let best = 0;
  rs.forEach((r, i) => { if (Math.abs(Math.log(r)) > Math.abs(Math.log(rs[best]))) best = i; });
  return { index: best, ratio: rs[best] };
}

/** Two significant figures: these are estimates, and should not read as receipts. */
export function round2(n: number) {
  if (n < 100) return Math.round(n);
  const p = 10 ** (Math.floor(Math.log10(n)) - 1);
  return Math.round(n / p) * p;
}

export const money = (n: number, currency: string, locale: string) =>
  new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 0, minimumFractionDigits: 0 }).format(n);

/** "+90%" / "−54%", as the app's DeltaBadge writes it; Turkish puts the sign before "%". */
export function delta(r: number, lang: 'en' | 'tr') {
  const p = Math.round((r - 1) * 100);
  const sign = p > 0 ? '+' : p < 0 ? '−' : '±';
  return lang === 'tr' ? `${sign}%${Math.abs(p)}` : `${sign}${Math.abs(p)}%`;
}

export type Sort = 'fav' | 'cheap' | 'dear';

/** The rail: eight places to compare with, never home itself. */
export function railFor(home: string, sort: Sort, size = 8) {
  const others = Object.keys(COUNTRIES).filter((c) => c !== home);
  if (sort === 'fav') {
    return FAVOURITES.filter((c) => c !== home && COUNTRIES[c]).slice(0, size);
  }
  // A ranking only between countries whose numbers can carry it (strength 3+).
  const solid = others.filter((c) => COUNTRIES[c].s >= 3);
  solid.sort((a, b) => (sort === 'cheap' ? COUNTRIES[a].l - COUNTRIES[b].l : COUNTRIES[b].l - COUNTRIES[a].l));
  return solid.slice(0, size);
}
