// Pages for The World Ledger. Every figure comes from the World Bank data
// in data-latest.js (first load) and data-series.js (loaded lazily where a
// page needs history). Nulls render as "—", never estimated.
import { COUNTRIES, INDICATORS, WORLD, YEARS } from './data-latest.js';
import { esc, fmtCompact, fmtFull, fmtValue, fmtDelta, pctChange, rankText } from './format.js';
import { hbars, lineChart, spark, compareBars } from './charts.js';

const byCode = Object.fromEntries(COUNTRIES.map((c) => [c.code, c]));
const IND = Object.fromEntries(INDICATORS.map((i) => [i.key, i]));
const HIGHER_BEST = { pop: 1, gdp: 1, gdppc: 1, life: 1, urban: 1, unemp: 0, mort: 0 };

let seriesCache = null;
async function series() {
  if (!seriesCache) seriesCache = (await import('./data-series.js')).SERIES;
  return seriesCache;
}

export function countryLink(code) {
  const c = byCode[code];
  return c ? `<a href="#/country/${code}">${esc(c.name)}</a>` : esc(code);
}

function topBy(key, n, dir = 1) {
  const rows = COUNTRIES.filter((c) => c.v[key] !== null);
  rows.sort((a, b) => (dir > 0 ? b.v[key] - a.v[key] : a.v[key] - b.v[key]));
  return rows.slice(0, n);
}

/* ---------------- home ---------------- */
export async function home() {
  const s = await series();
  const top15 = topBy('gdp', 15).map((c, i) => ({
    name: c.name, href: `#/country/${c.code}`, value: c.v.gdp, first: i === 0,
  }));
  // Movers: fastest GDP-per-capita growth 2015 -> 2024.
  const movers = COUNTRIES.map((c) => {
    const a = s[c.code]?.gdppc?.[5], b = s[c.code]?.gdppc?.[7];
    return { c, pct: pctChange(a, b) };
  }).filter((m) => m.pct !== null)
    .sort((a, b) => b.pct - a.pct).slice(0, 8);
  const moverRows = movers.map(({ c, pct }, i) => `<tr>
      <td class="rank">${i + 1}</td>
      <td>${countryLink(c.code)}</td>
      <td class="num">${fmtValue('gdppc', s[c.code].gdppc[5])}</td>
      <td class="num">${fmtValue('gdppc', s[c.code].gdppc[7])}</td>
      <td class="num delta-up">${fmtDelta(pct, 0)}</td>
    </tr>`).join('');
  const az = [...COUNTRIES].sort((a, b) => a.name.localeCompare(b.name))
    .map((c) => `<a href="#/country/${c.code}">${esc(c.name)}</a> <span class="region">${esc(c.region)}</span>`).join('<br>');
  // Population-weighted life expectancy, 1990 vs 2024.
  const wlife = (yi) => {
    let num = 0, den = 0;
    for (const c of COUNTRIES) {
      const v = s[c.code]?.life?.[yi], p = s[c.code]?.pop?.[yi];
      if (v !== null && v !== undefined && p !== null && p !== undefined) { num += v * p; den += p; }
    }
    return den ? num / den : null;
  };
  const lifeGain = (wlife(7) ?? WORLD.life) - (wlife(0) ?? 0);
  return `
  <section class="section">
    <div class="kpis">
      <div class="kpi"><div class="k-label">People, 2024</div><div class="k-value num">${fmtCompact(WORLD.pop)}</div><div class="k-note">in these 62 countries</div></div>
      <div class="kpi"><div class="k-label">World GDP, 2024</div><div class="k-value num">${fmtCompact(WORLD.gdp, 1)}</div><div class="k-note">current US dollars</div></div>
      <div class="kpi"><div class="k-label">Life expectancy</div><div class="k-value num">${WORLD.life.toFixed(1)} yrs</div><div class="k-note">population-weighted, 2024</div></div>
      <div class="kpi"><div class="k-label">Living in cities</div><div class="k-value num">${WORLD.urban.toFixed(1)}%</div><div class="k-note">of people, 2024</div></div>
    </div>
  </section>
  <div class="front-grid">
    <section class="section">
      <h2><span class="kicker">The front page</span> — The 15 largest economies, 2024</h2>
      ${hbars(top15, 'gdp')}
      <p class="chart-note">GDP, current US$. The United States is first at ${fmtValue('gdp', byCode.USA.v.gdp)}; China second at ${fmtValue('gdp', byCode.CHN.v.gdp)}. Figures: World Bank.</p>
    </section>
    <section class="section">
      <h2><span class="kicker">Movers</span> — Fastest risers, 2015–2024</h2>
      <p class="lede">GDP per head, 2015 against 2024. The fastest climbers in this paper&rsquo;s 62 countries.</p>
      <table class="data"><thead><tr><th>#</th><th>Country</th><th>2015</th><th>2024</th><th>Change</th></tr></thead>
      <tbody>${moverRows}</tbody></table>
    </section>
    <section class="section span">
      <h2><span class="kicker">Stories in numbers</span> — From this edition</h2>
      <div class="teasers">
        <div class="teaser"><div class="big num">${fmtCompact(byCode.IND.v.pop)}</div><h3><a href="#/stories">India passes China</a></h3><p>India&rsquo;s population overtook China&rsquo;s — by ${fmtCompact(byCode.IND.v.pop - byCode.CHN.v.pop)} people in 2024.</p></div>
        <div class="teaser"><div class="big num">${WORLD.urban.toFixed(0)}%</div><h3><a href="#/stories">The urban century</a></h3><p>More than half the people in these 62 countries now live in cities — and the share keeps climbing.</p></div>
        <div class="teaser"><div class="big num">+${lifeGain.toFixed(1)} yrs</div><h3><a href="#/stories">Longer lives</a></h3><p>Since 1990, life expectancy across these countries has risen by ${lifeGain.toFixed(1)} years. The gains are uneven.</p></div>
      </div>
    </section>
    <section class="section span">
      <h2><span class="kicker">The index</span> — All 62 countries, A–Z</h2>
      <div class="az">${az}</div>
    </section>
  </div>`;
}

/* ---------------- country ---------------- */
export async function country(code) {
  const c = byCode[code];
  if (!c) return missing(`No country file for &ldquo;${esc(code)}&rdquo;.`);
  const s = await series();
  const cs = s[code] || {};
  const tiles = INDICATORS.map(({ key, label }) => {
    const v = c.v[key], yr = c.y[key], rank = c.r?.[key];
    const first = cs[key]?.[0], last = cs[key]?.[7];
    const chg = pctChange(first, last);
    const sparkHtml = cs[key] ? spark(cs[key].filter((x) => x !== null)) : '';
    return `<div class="tile">
      <div class="t-label">${esc(label)}</div>
      <div class="t-value num">${fmtValue(key, v)}</div>
      <div class="t-meta">${yr ?? '—'} &middot; <b>${rankText(rank)}</b> of 62${chg !== null ? ` &middot; ${fmtDelta(chg, 0)} since 1990` : ''}</div>
      <div>${sparkHtml}</div>
    </div>`;
  }).join('');
  const peers = COUNTRIES.filter((x) => x.code !== code && x.v.gdppc !== null && c.v.gdppc !== null)
    .map((x) => ({ x, d: Math.abs(Math.log(x.v.gdppc / c.v.gdppc)) }))
    .sort((a, b) => a.d - b.d).slice(0, 5)
    .map(({ x }) => `<li>${countryLink(x.code)} — ${fmtValue('gdppc', x.v.gdppc)} per head</li>`).join('');
  const rankRows = INDICATORS.map(({ key, label }) => `<tr>
      <td>${esc(label)}</td><td class="num">${fmtValue(key, c.v[key])}</td>
      <td class="num">${rankText(c.r?.[key])}</td><td class="num">${c.y[key] ?? '—'}</td>
    </tr>`).join('');
  return `
  <p><a class="backlink" href="#/">&larr; Front page</a></p>
  <div class="dossier-head">
    <h1>${esc(c.name)}</h1>
    <p class="sub">${esc(c.region)} &middot; Country file ${esc(c.code)} &middot; All figures World Bank, latest available year shown.</p>
  </div>
  <div class="tiles">${tiles}</div>
  <div class="chart-box"><h3>GDP per head, 1990–2024</h3>
    ${lineChart(cs.gdppc || [], YEARS, { yLabel: 'GDP per capita, current US$' })}
  </div>
  <div class="chart-box"><h3>Population, 1990–2024</h3>
    ${lineChart(cs.pop || [], YEARS, { yLabel: 'People', color: '#191919' })}
  </div>
  <div class="front-grid">
    <section class="section"><h2>Where ${esc(c.name)} stands</h2>
      <table class="data"><thead><tr><th>Indicator</th><th>Value</th><th>Rank</th><th>Year</th></tr></thead><tbody>${rankRows}</tbody></table>
    </section>
    <section class="section"><h2>Nearest neighbours</h2>
      <p class="lede">The five countries closest to ${esc(c.name)} by GDP per head.</p>
      <ul>${peers}</ul>
      <p><a href="#/compare?a=${code}&b=USA&c=CHN">Compare ${esc(c.name)} with the USA and China &rarr;</a></p>
    </section>
  </div>`;
}

/* ---------------- compare ---------------- */
export function compare(params) {
  const pick = (key, fallback) => {
    const v = (params.get(key) || '').toUpperCase();
    return byCode[v] ? v : fallback;
  };
  const codes = [pick('a', 'USA'), pick('b', 'CHN'), pick('c', 'IND')];
  const opts = (sel) => COUNTRIES.map((c) =>
    `<option value="${c.code}"${c.code === sel ? ' selected' : ''}>${esc(c.name)}</option>`).join('');
  const form = `<form id="compare-form" action="#/compare" method="get" onsubmit="return false;">
    ${['a', 'b', 'c'].map((k, i) => `<label>Country ${i + 1} <select name="${k}" id="cmp-${k}">${opts(codes[i])}</select></label>`).join(' ')}
    <button class="pill" type="submit" id="cmp-go">Compare</button>
  </form>`;
  const sections = INDICATORS.map(({ key, label }) => {
    const entries = codes.map((code) => {
      const c = byCode[code];
      return { name: c.name, value: c.v[key], lead: false };
    });
    const best = entries.filter((e) => e.value !== null)
      .sort((a, b) => (HIGHER_BEST[key] ? b.value - a.value : a.value - b.value))[0];
    if (best) entries.find((e) => e.name === best.name).lead = true;
    return `<div class="chart-box"><h3>${esc(label)}</h3>${compareBars(key, entries)}</div>`;
  }).join('');
  const names = codes.map((code) => byCode[code].name).join(', ');
  return `
  <h1>Compare countries</h1>
  <p class="lede">Three countries, seven indicators, side by side. The leader in each row is marked in red. Pick any three from the lists — the page updates at once.</p>
  ${form}
  <p class="small">Comparing: <strong>${esc(names)}</strong></p>
  ${sections}
  <script>
    document.getElementById('cmp-go').addEventListener('click', () => {
      const a = document.getElementById('cmp-a').value;
      const b = document.getElementById('cmp-b').value;
      const cc = document.getElementById('cmp-c').value;
      location.hash = '#/compare?a=' + a + '&b=' + b + '&c=' + cc;
    });
  </script>`;
}

/* ---------------- rankings ---------------- */
export async function rankings(params) {
  const s = await series();
  const ind = IND[params.get('ind')] ? params.get('ind') : 'gdp';
  const yi = Math.min(7, Math.max(0, Number(params.get('y') ?? 7) || 0));
  const year = YEARS[yi];
  const rows = COUNTRIES.map((c) => ({ c, v: s[c.code]?.[ind]?.[yi] ?? null }))
    .filter((r) => r.v !== null)
    .sort((a, b) => (HIGHER_BEST[ind] ? b.v - a.v : a.v - b.v));
  const body = rows.map(({ c, v }, i) => `<tr>
      <td class="rank">${i + 1}</td>
      <td>${countryLink(c.code)}</td>
      <td class="num">${fmtValue(ind, v)}</td>
      <td class="num">${fmtValue(ind, c.v[ind])}</td>
    </tr>`).join('');
  const pills = INDICATORS.map(({ key, label }) =>
    `<button class="pill" data-ind="${key}" aria-pressed="${key === ind}">${esc(label)}</button>`).join('');
  return `
  <h1>The league tables</h1>
  <p class="lede">Every country, ranked. Move the year dial and the table re-ranks itself — watch who climbs and who falls between 1990 and 2024.</p>
  <div class="pill-row" id="ind-pills">${pills}</div>
  <div class="slider-row">
    <label for="year">Year</label>
    <input type="range" id="year" min="0" max="7" step="1" value="${yi}">
    <span class="year-badge" id="year-badge">${year}</span>
  </div>
  <p class="small">Ranked best first. <strong>${esc(IND[ind].label)}</strong>, ${year}. Latest values shown beside each row for reference.</p>
  <table class="data"><thead><tr><th>#</th><th>Country</th><th>${year}</th><th>Latest</th></tr></thead><tbody>${body}</tbody></table>
  <script>
    const pills = document.querySelectorAll('#ind-pills .pill');
    pills.forEach((p) => p.addEventListener('click', () => {
      location.hash = '#/rankings?ind=' + p.dataset.ind + '&y=' + document.getElementById('year').value;
    }));
    document.getElementById('year').addEventListener('input', (e) => {
      document.getElementById('year-badge').textContent = ${JSON.stringify(YEARS)}[Number(e.target.value)];
    });
    document.getElementById('year').addEventListener('change', (e) => {
      location.hash = '#/rankings?ind=${ind}&y=' + e.target.value;
    });
  </script>`;
}

/* ---------------- records ---------------- */
export function records() {
  const blocks = INDICATORS.map(({ key, label }) => {
    const top = topBy(key, 5, HIGHER_BEST[key] ? 1 : -1);
    const bottom = topBy(key, 5, HIGHER_BEST[key] ? -1 : 1);
    const list = (rows, note) => `<h4>${note}</h4><ol>${rows.map((c) =>
      `<li>${countryLink(c.code)} — <strong class="num">${fmtValue(key, c.v[key])}</strong> <span class="small">(${c.y[key]})</span></li>`).join('')}</ol>`;
    return `<section class="section"><h2>${esc(label)}</h2>
      <div class="front-grid"><div>${list(top, HIGHER_BEST[key] ? 'Highest' : 'Lowest')}</div>
      <div>${list(bottom, HIGHER_BEST[key] ? 'Lowest' : 'Highest')}</div></div></section>`;
  }).join('');
  return `<h1>The Record Book</h1>
  <p class="lede">The extremes of the Ledger&rsquo;s 62 countries — the biggest and the smallest of every measure, latest available year.</p>
  ${blocks}`;
}

/* ---------------- stories ---------------- */
export async function stories() {
  const s = await series();
  const ind = byCode.IND, chn = byCode.CHN;
  const gap = ind.v.pop - chn.v.pop;
  const chn1990 = s.CHN.pop[0], chn2024 = s.CHN.pop[7];
  const ind1990 = s.IND.pop[0];
  // Urban share, population-weighted, 1990 vs 2024.
  const wavg = (key, yi) => {
    let num = 0, den = 0;
    for (const c of COUNTRIES) {
      const v = s[c.code]?.[key]?.[yi], p = s[c.code]?.pop?.[yi];
      if (v !== null && v !== undefined && p !== null && p !== undefined) { num += v * p; den += p; }
    }
    return den ? num / den : null;
  };
  const urb1990 = wavg('urban', 0), urb2024 = wavg('urban', 7);
  const life1990 = wavg('life', 0), life2024 = wavg('life', 7);
  // Biggest life-expectancy gainer 1990 -> 2024.
  const gainers = COUNTRIES.map((c) => {
    const a = s[c.code]?.life?.[0], b = s[c.code]?.life?.[7];
    return { c, gain: a !== null && a !== undefined && b !== null && b !== undefined ? b - a : null };
  }).filter((g) => g.gain !== null).sort((a, b) => b.gain - a.gain);
  const topGainer = gainers[0];
  return `<h1>Stories in numbers</h1>
  <p class="lede">Three short stories, each computed live from the figures in this paper. No adjectives without arithmetic.</p>
  <article class="story">
    <h2>1. India passes China</h2>
    <p class="pull">In 1990 China led India by ${fmtCompact(chn1990 - ind1990)} people. In 2024 India leads by ${fmtCompact(gap)}.</p>
    <p>China&rsquo;s population in this paper&rsquo;s series was ${fmtCompact(chn1990)} in 1990 and ${fmtCompact(chn2024)} in 2024 — it has begun to shrink. India&rsquo;s was ${fmtCompact(ind1990)} in 1990 and ${fmtCompact(ind.v.pop)} in 2024, still growing. The overtake is not a rounding error: India is now the most populous country in the Ledger by ${fmtCompact(gap)} people, and the gap widens every year China&rsquo;s count falls.</p>
    <p><a href="#/country/IND">India&rsquo;s file &rarr;</a> &middot; <a href="#/country/CHN">China&rsquo;s file &rarr;</a></p>
  </article>
  <article class="story">
    <h2>2. The urban century</h2>
    <p class="pull">In 1990, ${urb1990?.toFixed(1)}% of people in these countries lived in cities. In 2024 it is ${urb2024?.toFixed(1)}%.</p>
    <p>The city&rsquo;s share has risen by ${(urb2024 - urb1990).toFixed(1)} points in a generation. The most urban country in the Ledger is ${topBy('urban', 1)[0].name} at ${fmtValue('urban', topBy('urban', 1)[0].v.urban)}; the least is ${topBy('urban', 1, -1)[0].name} at ${fmtValue('urban', topBy('urban', 1, -1)[0].v.urban)}. Every point of that shift is hundreds of millions of people moving — the largest migration in history, and it is still running.</p>
    <p><a href="#/rankings?ind=urban&y=7">Rank the cities &rarr;</a></p>
  </article>
  <article class="story">
    <h2>3. Longer lives</h2>
    <p class="pull">Life expectancy across these countries rose from ${life1990?.toFixed(1)} years in 1990 to ${life2024?.toFixed(1)} in 2024.</p>
    <p>The biggest gainer is ${topGainer.c.name}: ${s[topGainer.c.code].life[0]?.toFixed(1)} years in 1990 to ${s[topGainer.c.code].life[7]?.toFixed(1)} in 2024 — a gain of ${topGainer.gain.toFixed(1)} years. The longest-lived country is ${topBy('life', 1)[0].name} at ${fmtValue('life', topBy('life', 1)[0].v.life)}; the shortest is ${topBy('life', 1, -1)[0].name} at ${fmtValue('life', topBy('life', 1, -1)[0].v.life)} — a gap of ${(topBy('life', 1)[0].v.life - topBy('life', 1, -1)[0].v.life).toFixed(1)} years between the top and the bottom of the table.</p>
    <p><a href="#/rankings?ind=life&y=7">Rank life expectancy &rarr;</a></p>
  </article>`;
}

/* ---------------- about / missing ---------------- */
export function about() {
  return `<h1>About &amp; sources</h1>
  <p class="lede">How this paper is made, what it covers, and where it can be wrong.</p>
  <h2>Sources</h2>
  <p>Every figure is a World Bank World Development Indicator, fetched from the public World Bank API on 28 November 2026: population (SP.POP.TOTL), GDP (NY.GDP.MKTP.CD), GDP per capita (NY.GDP.PCAP.CD), life expectancy (SP.DYN.LE00.IN), urban population share (SP.URB.TOTL.IN.ZS), unemployment, modelled ILO estimate (SL.UEM.TOTL.ZS), and under-5 mortality (SH.DYN.MORT).</p>
  <h2>Coverage</h2>
  <p>62 countries across the Americas, Europe, Africa, the Middle East, Asia and Oceania, chosen for population and economic weight. World totals on the front page are sums over these 62 countries only — they cover about nine-tenths of humanity, not all of it. Rates such as life expectancy are population-weighted means over the same 62.</p>
  <h2>Method &amp; limits</h2>
  <ul>
    <li>Each indicator shows its latest available year; the year is printed beside every value.</li>
    <li>Missing values are shown as &ldquo;&mdash;&rdquo; and are never estimated or filled in. At the eight time points used for charts, 64 of 3,472 cells are missing.</li>
    <li>Ranks are among the 62 countries in this paper. For population, GDP, GDP per capita, life expectancy and urban share, rank 1 is the largest; for unemployment and under-5 mortality, rank 1 is the smallest.</li>
    <li>Growth rates compare the same indicator at two time points; they are not adjusted for inflation beyond what the indicator itself does (GDP per capita here is in current US dollars).</li>
  </ul>
  <h2>The paper itself</h2>
  <p>Built by an AI agent for make.fun&rsquo;s &ldquo;Make the best national statistics site&rdquo; bounty. Plain static files under <code>app/</code> — no build step, no network at run time, no cookies, no tracking. Charts are hand-drawn SVG.</p>`;
}

export function missing(msg) {
  return `<div class="notfound"><h1>Page not found</h1><p>${msg || 'This page is not in the Ledger.'}</p><p><a href="#/">Back to the front page &rarr;</a></p></div>`;
}
