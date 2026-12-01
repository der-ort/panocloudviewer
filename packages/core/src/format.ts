import type { Measurement } from "./types";

/**
 * The language numbers are written in when a caller names none: German, the
 * product's default (1.234,56). Pass a BCP 47 tag ("en-US") for another.
 */
export const DEFAULT_NUMBER_LOCALE = "de-DE";

// Intl.NumberFormat is costly to construct; labels and lists format often.
const formatters = new Map<string, Intl.NumberFormat>();

/** A number with exactly `digits` decimals, written the way `lang` writes it. */
export function formatNumber(value: number, digits = 2, lang = DEFAULT_NUMBER_LOCALE): string {
  const key = `${lang}|${digits}`;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat(lang, { minimumFractionDigits: digits, maximumFractionDigits: digits });
    formatters.set(key, f);
  }
  return f.format(value);
}

/**
 * Read a number typed the way `lang` writes it ("1.234,5" in German,
 * "1,234.5" in English). NaN for anything else: trailing text ("12abc"), or a
 * group separator out of place — "1.5" in German is not 1,5 and not 15.
 */
export function parseNumber(text: string, lang = DEFAULT_NUMBER_LOCALE): number {
  const parts = new Intl.NumberFormat(lang).formatToParts(11111.1);
  const group = parts.find((p) => p.type === "group")?.value ?? "";
  const decimal = parts.find((p) => p.type === "decimal")?.value ?? ".";
  const s = text.trim().replace(/^−/, "-"); // Intl writes a true minus in some locales
  const [int, frac, extra] = s.split(decimal);
  if (extra !== undefined) return NaN;
  const groups = group ? int.split(group) : [int];
  const sign = /^[+-]/.test(groups[0]) ? groups[0][0] : "";
  groups[0] = groups[0].slice(sign.length);
  const groupsOk = groups.length === 1
    ? /^\d*$/.test(groups[0])
    : /^\d{1,3}$/.test(groups[0]) && groups.slice(1).every((g) => /^\d{3}$/.test(g));
  if (!groupsOk || (frac !== undefined && !/^\d*$/.test(frac))) return NaN;
  const digits = groups.join("") + (frac ? `.${frac}` : "");
  return /\d/.test(digits) ? Number(sign + digits) : NaN;
}

/** Format a length in meters — always metric, 2 decimals. */
export function formatLength(meters: number, lang = DEFAULT_NUMBER_LOCALE): string {
  return `${formatNumber(meters, 2, lang)} m`;
}

/** Format area in square meters — always metric, 2 decimals. */
export function formatArea(m2: number, lang = DEFAULT_NUMBER_LOCALE): string {
  return `${formatNumber(m2, 2, lang)} m²`;
}

/** Format volume in cubic meters — always metric, 2 decimals. */
export function formatVolume(m3: number, lang = DEFAULT_NUMBER_LOCALE): string {
  return `${formatNumber(m3, 2, lang)} m³`;
}

/** Format angle in degrees */
export function formatAngle(radians: number, lang = DEFAULT_NUMBER_LOCALE): string {
  return `${formatNumber((radians * 180) / Math.PI, 1, lang)}°`;
}

/**
 * Format a 3D coordinate for display. Semicolons between the axes: in German
 * the comma is the decimal separator.
 */
export function formatCoord(x: number, y: number, z: number, decimals = 2, lang = DEFAULT_NUMBER_LOCALE): string {
  const f = (v: number) => formatNumber(v, decimals, lang);
  return `X: ${f(x)}; Y: ${f(y)}; Z: ${f(z)}`;
}

/** Unit string for a measurement type */
function measurementUnit(type: string): string {
  switch (type) {
    case "distance": case "height": return "m";
    case "area": return "m²";
    case "volume": return "m³";
    case "angle": return "°";
    default: return "";
  }
}

/** Raw display value for CSV (no unit suffix) */
function rawValue(m: Measurement): string {
  if (m.value === undefined) return "";
  switch (m.type) {
    case "distance": case "height": return m.value.toFixed(4);
    case "area": return m.value.toFixed(4);
    case "volume": return m.value.toFixed(4);
    case "angle": return ((m.value * 180) / Math.PI).toFixed(2);
    case "point": return "";
    default: return m.value.toFixed(4);
  }
}

/** Escape a CSV field (quote if it contains commas, quotes, or newlines) */
function csvField(val: string): string {
  if (val.includes(",") || val.includes('"') || val.includes("\n")) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
}

/** Export measurements as a CSV string */
export function exportMeasurementsCSV(measurements: Measurement[]): string {
  const maxPoints = measurements.reduce((max, m) => Math.max(max, m.points.length), 0);

  // Header
  const header = ["#", "Type", "Label", "Value", "Unit"];
  for (let i = 1; i <= maxPoints; i++) {
    header.push(`Point ${i} X`, `Point ${i} Y`, `Point ${i} Z`);
  }

  const rows = [header.join(",")];

  measurements.forEach((m, idx) => {
    const fields: string[] = [
      String(idx + 1),
      csvField(m.type),
      csvField(m.label),
      rawValue(m),
      measurementUnit(m.type),
    ];
    for (let i = 0; i < maxPoints; i++) {
      const p = m.points[i];
      if (p) {
        fields.push(p.x.toFixed(4), p.y.toFixed(4), p.z.toFixed(4));
      } else {
        fields.push("", "", "");
      }
    }
    rows.push(fields.join(","));
  });

  return rows.join("\n");
}
