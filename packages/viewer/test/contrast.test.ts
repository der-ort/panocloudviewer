// WCAG AA for the smart+agile theme, measured on the stylesheet itself (the
// platform's contrast test, platform/test/contrast.test.ts, does the same on
// its copy). A copied token table drifts; a parsed one cannot.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const CSS = readFileSync(fileURLToPath(new URL("../src/themes/smart-agile.css", import.meta.url)), "utf8");

const LIGHT = ".pcv";
const DARK = '.pcv.dark,\n.pcv[data-theme="dark"]';

function tokens(selector: string): Map<string, string> {
  const start = CSS.indexOf(`${selector} {`);
  if (start === -1) throw new Error(`scope not found: ${selector}`);
  const body = CSS.slice(CSS.indexOf("{", start) + 1, CSS.indexOf("\n}", start));
  const out = new Map<string, string>();
  for (const m of body.matchAll(/--([a-z0-9-]+):\s*([^;]+);/gi)) out.set(m[1], m[2].trim());
  return out;
}

/** `H S% L%` → relative luminance. */
function luminance(value: string): number {
  const m = /^(-?[\d.]+)\s+([\d.]+)%\s+([\d.]+)%$/.exec(value);
  if (!m) throw new Error(`not an HSL triplet: "${value}"`);
  const [h, s, l] = [Number(m[1]) / 360, Number(m[2]) / 100, Number(m[3]) / 100];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const ch = (t: number) => {
    const x = t < 0 ? t + 1 : t > 1 ? t - 1 : t;
    if (x < 1 / 6) return p + (q - p) * 6 * x;
    if (x < 1 / 2) return q;
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
    return p;
  };
  const rgb = s === 0 ? [l, l, l] : [ch(h + 1 / 3), ch(h), ch(h - 1 / 3)];
  const lin = rgb.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

function ratio(a: string, b: string): number {
  const [la, lb] = [luminance(a), luminance(b)];
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const TEXT: [string, string][] = [
  ["foreground", "background"], ["card-foreground", "card"], ["popover-foreground", "popover"],
  ["primary-foreground", "primary"], ["secondary-foreground", "secondary"], ["accent-foreground", "accent"],
  ["destructive-foreground", "destructive"], ["destructive", "background"], ["destructive", "card"],
  ["muted-foreground", "background"], ["muted-foreground", "card"], ["muted-foreground", "muted"],
  ["primary-strong", "background"], ["primary-strong", "card"], ["brand-foreground", "brand"],
  ["foreground", "toolbar-bg"], ["muted-foreground", "toolbar-bg"],
  ["foreground", "sidebar-bg"], ["muted-foreground", "sidebar-bg"],
  ["foreground", "statusbar-bg"], ["muted-foreground", "statusbar-bg"],
];
/** Non-text UI: control borders and focus rings, 3:1 (WCAG 1.4.11). */
const CONTROL: [string, string][] = [
  ["input", "background"], ["input", "card"], ["input", "toolbar-bg"], ["input", "sidebar-bg"],
  ["ring", "background"], ["ring", "card"],
];

for (const selector of [LIGHT, DARK]) {
  describe(`smart-agile ${selector.split(",")[0]}`, () => {
    const t = tokens(selector);
    const checks = [...TEXT.map(([fg, bg]) => ({ fg, bg, min: 4.5 })), ...CONTROL.map(([fg, bg]) => ({ fg, bg, min: 3 }))];

    it("declares every token the checks read", () => {
      expect([...new Set(checks.flatMap((c) => [c.fg, c.bg]).filter((k) => !t.has(k)))]).toEqual([]);
    });

    for (const { fg, bg, min } of checks) {
      it(`--${fg} on --${bg} ≥ ${min}:1`, () => {
        expect(Number(ratio(t.get(fg)!, t.get(bg)!).toFixed(2))).toBeGreaterThanOrEqual(min);
      });
    }
  });
}

describe("smart-agile fonts", () => {
  it("prefer the host's loaded font variables", () => {
    expect(tokens(LIGHT).get("font-sans")).toMatch(/^var\(--font-cabinet-grotesk, "Cabinet Grotesk"/);
    expect(tokens(LIGHT).get("font-mono")).toMatch(/^var\(--font-azeret-mono, "Azeret Mono"/);
  });
});
