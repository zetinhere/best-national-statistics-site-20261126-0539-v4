// Fetch World Bank WDI data for The World Ledger (v4).
// 62 countries x 7 indicators, 1990-2024. Writes app/data-latest.js (first
// load: latest values + ranks, small) and app/data-series.js (8 time points,
// loaded lazily by the country pages). Run: node tools/fetch-data.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, '..', 'app');
mkdirSync(appDir, { recursive: true });

const COUNTRIES = [
  // code, name, region
  ['USA', 'United States', 'Americas'], ['CAN', 'Canada', 'Americas'],
  ['MEX', 'Mexico', 'Americas'], ['BRA', 'Brazil', 'Americas'],
  ['ARG', 'Argentina', 'Americas'], ['COL', 'Colombia', 'Americas'],
  ['PER', 'Peru', 'Americas'], ['CHL', 'Chile', 'Americas'],
  ['VEN', 'Venezuela', 'Americas'], ['ECU', 'Ecuador', 'Americas'],
  ['GTM', 'Guatemala', 'Americas'], ['DOM', 'Dominican Republic', 'Americas'],
  ['DEU', 'Germany', 'Europe'], ['GBR', 'United Kingdom', 'Europe'],
  ['FRA', 'France', 'Europe'], ['ITA', 'Italy', 'Europe'],
  ['ESP', 'Spain', 'Europe'], ['POL', 'Poland', 'Europe'],
  ['NLD', 'Netherlands', 'Europe'], ['CHE', 'Switzerland', 'Europe'],
  ['SWE', 'Sweden', 'Europe'], ['NOR', 'Norway', 'Europe'],
  ['UKR', 'Ukraine', 'Europe'], ['ROU', 'Romania', 'Europe'],
  ['PRT', 'Portugal', 'Europe'], ['GRC', 'Greece', 'Europe'],
  ['NGA', 'Nigeria', 'Africa'], ['ETH', 'Ethiopia', 'Africa'],
  ['EGY', 'Egypt', 'Africa'], ['ZAF', 'South Africa', 'Africa'],
  ['KEN', 'Kenya', 'Africa'], ['TZA', 'Tanzania', 'Africa'],
  ['DZA', 'Algeria', 'Africa'], ['MAR', 'Morocco', 'Africa'],
  ['GHA', 'Ghana', 'Africa'], ['AGO', 'Angola', 'Africa'],
  ['CIV', 'Ivory Coast', 'Africa'], ['CMR', 'Cameroon', 'Africa'],
  ['SDN', 'Sudan', 'Africa'], ['SEN', 'Senegal', 'Africa'],
  ['SAU', 'Saudi Arabia', 'Middle East'], ['TUR', 'Turkey', 'Middle East'],
  ['IRN', 'Iran', 'Middle East'], ['IRQ', 'Iraq', 'Middle East'],
  ['ISR', 'Israel', 'Middle East'], ['ARE', 'United Arab Emirates', 'Middle East'],
  ['CHN', 'China', 'Asia'], ['IND', 'India', 'Asia'],
  ['IDN', 'Indonesia', 'Asia'], ['PAK', 'Pakistan', 'Asia'],
  ['BGD', 'Bangladesh', 'Asia'], ['JPN', 'Japan', 'Asia'],
  ['PHL', 'Philippines', 'Asia'], ['VNM', 'Vietnam', 'Asia'],
  ['THA', 'Thailand', 'Asia'], ['MMR', 'Myanmar', 'Asia'],
  ['KOR', 'South Korea', 'Asia'], ['MYS', 'Malaysia', 'Asia'],
  ['KAZ', 'Kazakhstan', 'Asia'], ['UZB', 'Uzbekistan', 'Asia'],
  ['AUS', 'Australia', 'Oceania'], ['NZL', 'New Zealand', 'Oceania'],
];

const INDICATORS = [
  ['pop', 'SP.POP.TOTL', 'Population', 'people', 0],
  ['gdp', 'NY.GDP.MKTP.CD', 'GDP', 'US$', 0],
  ['gdppc', 'NY.GDP.PCAP.CD', 'GDP per capita', 'US$', 0],
  ['life', 'SP.DYN.LE00.IN', 'Life expectancy', 'years', 1],
  ['urban', 'SP.URB.TOTL.IN.ZS', 'Urban population', '%', 1],
  ['unemp', 'SL.UEM.TOTL.ZS', 'Unemployment', '%', 1],
  ['mort', 'SH.DYN.MORT', 'Under-5 mortality', 'per 1,000', 1],
];

const YEARS = [1990, 1995, 2000, 2005, 2010, 2015, 2020, 2024];
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchIndicator(code) {
  const codes = COUNTRIES.map((c) => c[0]).join(';');
  const url = `https://api.worldbank.org/v2/country/${codes}/indicator/${code}?format=json&date=1990:2024&per_page=20000`;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (!Array.isArray(json) || !Array.isArray(json[1])) throw new Error('unexpected shape');
      return json[1];
    } catch (err) {
      console.log(`  ${code} attempt ${attempt} failed: ${err.message}`);
      if (attempt === 4) throw err;
      await sleep(5000 * attempt);
    }
  }
}

function round(v, decimals) {
  if (v === null || v === undefined) return null;
  const p = 10 ** decimals;
  return Math.round(v * p) / p;
}

const raw = {}; // indicator key -> { countryCode -> { year -> value } }
for (const [key, wb] of INDICATORS) {
  console.log(`fetching ${key} (${wb}) ...`);
  const rows = await fetchIndicator(wb);
  const byCountry = {};
  for (const r of rows) {
    const cc = r.countryiso3code;
    const y = Number(r.date);
    if (!byCountry[cc]) byCountry[cc] = {};
    byCountry[cc][y] = r.value === null ? null : Number(r.value);
  }
  raw[key] = byCountry;
  console.log(`  ${key}: ${Object.keys(byCountry).length} countries`);
  await sleep(10000);
}

// Latest value per country per indicator (newest non-null year), plus rank.
const latest = {};
for (const [code, name, region] of COUNTRIES) {
  const entry = { code, name, region, v: {}, y: {} };
  for (const [key] of INDICATORS) {
    const series = raw[key][code] || {};
    let best = null;
    for (let y = 2024; y >= 1990; y--) {
      if (series[y] !== null && series[y] !== undefined) { best = [series[y], y]; break; }
    }
    entry.v[key] = best ? best[0] : null;
    entry.y[key] = best ? best[1] : null;
  }
  latest[code] = entry;
}

// Ranks: 1 = largest, except life (largest = best, rank 1 = longest) and
// mort/unemp (rank 1 = lowest, the best). Rank by value with a direction.
const HIGHER_BETTER = { pop: 'high', gdp: 'high', gdppc: 'high', life: 'high', urban: 'high', unemp: 'low', mort: 'low' };
for (const [key] of INDICATORS) {
  const vals = COUNTRIES.map(([code]) => [code, latest[code].v[key]])
    .filter(([, v]) => v !== null);
  vals.sort((a, b) => (HIGHER_BETTER[key] === 'high' ? b[1] - a[1] : a[1] - b[1]));
  vals.forEach(([code], i) => { latest[code].r = latest[code].r || {}; latest[code].r[key] = i + 1; });
}

// World aggregates from the 62 countries (sums for pop/gdp; pop-weighted
// means for the rates).
const world = {};
{
  let popSum = 0, gdpSum = 0;
  const wavg = (key) => {
    let num = 0, den = 0;
    for (const [code] of COUNTRIES) {
      const v = latest[code].v[key], p = latest[code].v.pop;
      if (v !== null && p !== null) { num += v * p; den += p; }
    }
    return den ? num / den : null;
  };
  for (const [code] of COUNTRIES) {
    if (latest[code].v.pop !== null) popSum += latest[code].v.pop;
    if (latest[code].v.gdp !== null) gdpSum += latest[code].v.gdp;
  }
  world.pop = popSum;
  world.gdp = gdpSum;
  world.gdppc = popSum ? gdpSum / popSum : null;
  world.life = wavg('life');
  world.urban = wavg('urban');
  world.unemp = wavg('unemp');
  world.mort = wavg('mort');
}

// Series at the 8 time points, rounded to keep the file small.
const series = {};
for (const [code] of COUNTRIES) {
  series[code] = {};
  for (const [key, , , , dec] of INDICATORS) {
    const s = raw[key][code] || {};
    series[code][key] = YEARS.map((y) => (s[y] === null || s[y] === undefined ? null : round(s[y], dec)));
  }
}

const fetchedAt = new Date().toISOString().slice(0, 10);
const header = `// World Bank World Development Indicators, fetched ${fetchedAt} from api.worldbank.org.\n// 62 countries, 7 indicators. Nulls are shown as "—" on the site, never estimated.\n`;
const latestJs = header + `export const YEARS = ${JSON.stringify(YEARS)};\n`
  + `export const INDICATORS = ${JSON.stringify(INDICATORS.map(([k, , label, unit]) => ({ key: k, label, unit })))};\n`
  + `export const WORLD = ${JSON.stringify(world)};\n`
  + `export const COUNTRIES = ${JSON.stringify(COUNTRIES.map(([code]) => latest[code]))};\n`;
const seriesJs = header + `export const SERIES = ${JSON.stringify(series)};\n`;
writeFileSync(join(appDir, 'data-latest.js'), latestJs);
writeFileSync(join(appDir, 'data-series.js'), seriesJs);
console.log(`wrote data-latest.js (${latestJs.length} bytes), data-series.js (${seriesJs.length} bytes)`);
let nulls = 0, cells = 0;
for (const [code] of COUNTRIES) for (const [key] of INDICATORS) for (const y of YEARS) {
  cells++;
  const s = raw[key][code] || {};
  if (s[y] === null || s[y] === undefined) nulls++;
}
console.log(`cells: ${cells}, nulls at the 8 time points: ${nulls}`);
console.log(`world pop ${Math.round(world.pop / 1e9 * 10) / 10}bn, gdp $${Math.round(world.gdp / 1e12 * 10) / 10}tn, life ${world.life?.toFixed(1)}`);
