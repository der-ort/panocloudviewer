// `de` is built as overrides on `en` (createLocale), so a key German forgets
// silently shows English. These tests catch that, and the decimal point.
import { describe, expect, it } from "vitest";
import { en } from "../src/i18n/en";
import { de } from "../src/i18n/de";

/** Every leaf of a locale as "path" → text; functions are called with 2.5. */
function leaves(obj: unknown, path = ""): Record<string, string> {
  if (typeof obj === "function") return { [path]: String((obj as (n: number) => unknown)(2.5)) };
  if (typeof obj !== "object" || obj === null) return { [path]: String(obj) };
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(obj)) Object.assign(out, leaves(v, path ? `${path}.${k}` : k));
  return out;
}

/** Words that are the same in both languages. */
const SAME = new Set([
  "toolbar.viewLeftLabel", "toolbar.viewRightLabel", "toolbar.budget", "toolbar.colorRgb",
  "toolbar.navOrbit", "toolbar.camOrthographic",
  "exportPanel.format", "exportPanel.bgTransparent",
  "measurementsPanel.csv",
  "viewport.statusFps",
  "scenesPanel.animation", "scenesPanel.easeLinear", "scenesPanel.video",
  "displaySettings.preset_standard",
  "about.productName", "about.engineLabel", "about.uiLabel",
  "palettes.navigation",
  "toolRail.measureGroup", "toolRail.sectionGroup",
  "renderingSettings.gamma", "renderingSettings.elevMin", "renderingSettings.elevMax",
  "uiModes.lite",
]);

describe("locales", () => {
  const e = leaves(en);
  const d = leaves(de);

  it("walks the whole locale", () => {
    expect(Object.keys(e).length).toBeGreaterThanOrEqual(200);
    expect(Object.keys(d)).toEqual(Object.keys(e));
  });

  it("allows only words that exist and still match in both languages", () => {
    const stale = [...SAME].filter((k) => !(k in e) || !(k in d) || e[k] !== d[k]);
    expect(stale).toEqual([]);
  });

  it("German translates every key English has", () => {
    const untranslated = Object.keys(e).filter((k) => d[k] === e[k] && !SAME.has(k));
    expect(untranslated).toEqual([]);
  });

  it("German writes a decimal comma, English a decimal point", () => {
    const fractional = [
      de.toolbar.pointBudgetTitle, de.toolbar.pointSizeTitle,
      de.viewport.statusPts, de.viewport.statusBudget, de.scenesPanel.seconds,
    ];
    for (const f of fractional) expect(f(2.5)).toContain("2,5");
    expect(de.viewport.statusPts(1.5)).toBe("1,5 Mio. Pkt.");
    expect(en.viewport.statusPts(1.5)).toBe("1.5M pts");
    expect(de.scenesPanel.percent(42)).toMatch(/^42\s%$/);
    expect(en.scenesPanel.percent(42)).toBe("42%");
    expect(de.toolbar.millionUnit).toBe("Mio.");
  });

  it("each locale names the language its numbers are written in", () => {
    expect(de.numberLocale).toBe("de-DE");
    expect(en.numberLocale).toBe("en-US");
  });
});
