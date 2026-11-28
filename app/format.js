// Number formatting, ranks and change math for The World Ledger.
// Every figure on the site goes through here; a null is always "—".

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const SUFFIXES = [
  [1e12, 'tn'], [1e9, 'bn'], [1e6, 'm'], [1e3, 'k'],
];

export function fmtCompact(v, decimals = 1) {
  if (v === null || v === undefined || Number.isNaN(v)) return '—';
  const abs = Math.abs(v);
  for (const [cut, suf] of SUFFIXES) {
    if (abs >= cut) {
      const n = v / cut;
      const text = n >= 100 ? (Math.round(n * 10) / 10).toFixed(1).replace(/\.0$/, '') : n.toFixed(decimals).replace(/\.0$/, '');
      return `${text}${suf}`;
    }
  }
  return v % 1 === 0 ? String(v) : v.toFixed(decimals);
}

export function fmtFull(v, decimals = 0) {
  if (v === null || v === undefined || Number.isNaN(v)) return '—';
  return Number(v).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function fmtMoney(v) {
  if (v === null || v === undefined) return '—';
  if (Math.abs(v) >= 1e12) return `$${fmtCompact(v)}`;
  if (Math.abs(v) >= 1e9) return `$${fmtCompact(v)}`;
  return `$${fmtFull(v)}`;
}

export function fmtPct(v, decimals = 1) {
  if (v === null || v === undefined) return '—';
  return `${Number(v).toFixed(decimals)}%`;
}

export function fmtYears(v) {
  if (v === null || v === undefined) return '—';
  return `${Number(v).toFixed(1)} yrs`;
}

/** Format a value for an indicator key. */
export function fmtValue(key, v) {
  switch (key) {
    case 'pop': return fmtFull(v);
    case 'gdp': return fmtMoney(v);
    case 'gdppc': return fmtMoney(v);
    case 'life': return fmtYears(v);
    case 'urban': case 'unemp': return fmtPct(v);
    case 'mort': return v === null || v === undefined ? '—' : `${Number(v).toFixed(1)}`;
    default: return fmtFull(v);
  }
}

/** Percent change between two values; null when either is missing. */
export function pctChange(from, to) {
  if (from === null || from === undefined || to === null || to === undefined || from === 0) return null;
  return ((to - from) / Math.abs(from)) * 100;
}

export function fmtDelta(pct, decimals = 0) {
  if (pct === null || pct === undefined) return '—';
  const sign = pct > 0 ? '+' : '';
  return `${sign}${pct.toFixed(decimals)}%`;
}

/** Ordinal rank text: 1 -> "1st". */
export function rankText(n) {
  if (n === null || n === undefined) return '—';
  const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
