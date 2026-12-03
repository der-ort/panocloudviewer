// The committed dist is what the platform installs, so the product's type
// scale and number rules are checked on it, not only on src. Run after the
// build (CI does); locally it reads whatever dist/ holds.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const dist = readFileSync(fileURLToPath(new URL("../dist/index.js", import.meta.url)), "utf8");

/** The CSV export writes machine numbers on purpose: rawValue + exportMeasurementsCSV. */
function withoutCsvExport(src: string): string {
  const start = src.indexOf("function rawValue(");
  const fn = src.indexOf("function exportMeasurementsCSV(");
  expect(start, "rawValue not found in dist").toBeGreaterThan(-1);
  expect(fn, "exportMeasurementsCSV not found in dist").toBeGreaterThan(start);
  const end = src.indexOf("\n}\n", fn);
  return src.slice(0, start) + src.slice(end);
}

describe("viewer dist", () => {
  it("is the real bundle", () => {
    expect(dist.length).toBeGreaterThan(200_000);
    expect(dist).toContain("function PanoCloudViewer(");
    expect(dist).toContain("text-xs");
  });

  it("declares no font size below 12px", () => {
    const small = [...dist.matchAll(/text-\[(\d+(?:\.\d+)?)(px|rem)\]/g)]
      .filter((m) => (m[2] === "rem" ? Number(m[1]) * 16 : Number(m[1])) < 12)
      .map((m) => m[0]);
    expect(small).toEqual([]);
  });

  it("does not use font-semibold", () => {
    expect(dist).not.toMatch(/(?<![`\w-])font-semibold(?![`\w-])/);
  });

  it("toolbar icon buttons are at least 32 px square", () => {
    // The functions that draw the toolbars' icon buttons; tooltips.test.tsx
    // renders the layouts, this holds the floor on what ships.
    for (const fn of ["ToolbarIconBtn", "RailBtn", "GlassButton", "CornerButton", "iconBtnClass"]) {
      const fnStart = dist.indexOf(`function ${fn}(`);
      const start = fnStart > -1 ? fnStart : dist.indexOf(`var ${fn} = `);
      expect(start, `${fn} not found in dist`).toBeGreaterThan(-1);
      const body = dist.slice(start, dist.indexOf(fnStart > -1 ? "\n}\n" : ";\n", start));
      // Tailwind's spacing step is 4 px: 8 = 32 px. The smallest size a branch picks counts.
      const sizes = (axis: "w" | "h") =>
        [...body.matchAll(new RegExp(String.raw`(?<![\w-])(?:min-)?(?:${axis}|size)-(\d+(?:\.5)?)(?![\w-])`, "g"))].map((m) => Number(m[1]));
      for (const axis of ["w", "h"] as const) {
        expect(sizes(axis).length, `${fn}: no ${axis} size`).toBeGreaterThan(0);
        expect(Math.min(...sizes(axis)), `${fn}: ${axis}`).toBeGreaterThanOrEqual(8);
      }
    }
  });

  it("formats display numbers with Intl, not toFixed", () => {
    expect(dist).toContain("toFixed("); // the CSV export, so the cut below is not vacuous
    const rest = withoutCsvExport(dist);
    const uses = [...rest.matchAll(/toFixed\(/g)].map((m) => rest.slice(m.index - 60, m.index + 12));
    expect(uses).toEqual([]);
  });
});
