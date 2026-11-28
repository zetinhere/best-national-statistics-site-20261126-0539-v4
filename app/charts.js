// Hand-drawn SVG charts for The World Ledger. No libraries, no network:
// every chart is computed from the site's own data and rendered as SVG.
import { esc, fmtCompact, fmtValue } from './format.js';

const INK = '#191919';
const RED = '#a31621';
const GRID = '#d8d1bf';

/** Horizontal ranked bars. items: [{name, href, value, sub, first}]. */
export function hbars(items, key, maxLabel = 0) {
  const max = Math.max(...items.map((i) => i.value ?? 0), 1);
  const rows = items.map((it, idx) => {
    const pct = it.value === null ? 0 : (it.value / max) * 100;
    const name = it.href
      ? `<a href="${esc(it.href)}">${esc(it.name)}</a>`
      : esc(it.name);
    return `<li class="${idx === 0 ? 'first' : ''}">
      <span class="b-name">${name}</span>
      <span class="b-track"><span class="b-fill" style="display:block;width:${pct.toFixed(1)}%"></span></span>
      <span class="b-val num">${fmtValue(key, it.value)}${it.sub ? ` <span class="b-sub">${esc(it.sub)}</span>` : ''}</span>
    </li>`;
  }).join('');
  return `<ul class="bars">${rows}</ul>`;
}

/** Line chart over the 8 time points. values: array of numbers/nulls. */
export function lineChart(values, years, { width = 760, height = 260, color = RED, yLabel = '' } = {}) {
  const padL = 56, padR = 14, padT = 14, padB = 28;
  const w = width - padL - padR, h = height - padT - padB;
  const pts = values.map((v, i) => (v === null ? null : [padL + (i / (values.length - 1)) * w, v]));
  const nums = values.filter((v) => v !== null);
  if (nums.length === 0) return '<p class="muted">No data for this series.</p>';
  let min = Math.min(...nums), max = Math.max(...nums);
  if (min === max) { min -= 1; max += 1; }
  const span = max - min;
  const y = (v) => padT + h - ((v - min) / span) * h;
  const x = (i) => padL + (i / (values.length - 1)) * w;
  const line = pts.filter((p) => p !== null)
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${x(pts.indexOf(p)).toFixed(1)},${y(p[1]).toFixed(1)}`).join(' ');
  const dots = pts.map((p, i) => p === null ? '' :
    `<circle cx="${x(i).toFixed(1)}" cy="${y(p[1]).toFixed(1)}" r="3.5" fill="${color}"><title>${years[i]}: ${fmtCompact(p[1])}</title></circle>`).join('');
  const gridLines = [0, 0.5, 1].map((f) => {
    const gy = padT + h * f;
    const gv = max - span * f;
    return `<line x1="${padL}" y1="${gy}" x2="${padL + w}" y2="${gy}" stroke="${GRID}" stroke-width="1"/>
      <text x="${padL - 6}" y="${gy + 4}" text-anchor="end" font-size="11" fill="#6f6a60">${fmtCompact(gv)}</text>`;
  }).join('');
  const xLabels = years.map((yr, i) =>
    `<text x="${x(i).toFixed(1)}" y="${height - 6}" text-anchor="middle" font-size="11" fill="#6f6a60">${yr}</text>`).join('');
  const first = nums[0], last = nums[nums.length - 1];
  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Line chart, ${esc(yLabel)}">
    ${gridLines}
    <path d="${line}" fill="none" stroke="${color}" stroke-width="2.5"/>
    ${dots}${xLabels}
    <text x="${padL}" y="12" font-size="11" fill="#6f6a60">${esc(yLabel)} — ${fmtCompact(first)} in ${years[0]} → ${fmtCompact(last)} in ${years[years.length - 1]}</text>
  </svg>`;
}

/** Tiny sparkline from a series of numbers/nulls. */
export function spark(values, { width = 120, height = 32, color = INK } = {}) {
  const nums = values.filter((v) => v !== null);
  if (nums.length < 2) return '<span class="muted">—</span>';
  const min = Math.min(...nums), max = Math.max(...nums);
  const span = max - min || 1;
  const pts = values.map((v, i) => {
    if (v === null) return null;
    return `${((i / (values.length - 1)) * width).toFixed(1)},${(height - 3 - ((v - min) / span) * (height - 6)).toFixed(1)}`;
  }).filter(Boolean).join(' ');
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="1.5"/></svg>`;
}

/** Grouped comparison bars: one row per indicator, one bar per country. */
export function compareBars(indicator, entries) {
  // entries: [{name, value}] — values already normalised per indicator.
  const max = Math.max(...entries.map((e) => e.value ?? 0), 1);
  const rows = entries.map((e) => {
    const pct = e.value === null ? 0 : (e.value / max) * 100;
    return `<div style="display:grid;grid-template-columns:110px 1fr 84px;gap:8px;align-items:center;margin-bottom:6px">
      <span style="text-align:right;font-weight:700;font-size:.9em">${esc(e.name)}</span>
      <span style="background:#e7e1d2;height:16px;display:block"><span style="display:block;height:100%;width:${pct.toFixed(1)}%;background:${e.lead ? RED : INK}"></span></span>
      <span class="num" style="font-weight:700;font-size:.9em">${fmtValue(indicator, e.value)}</span>
    </div>`;
  }).join('');
  return rows;
}
