// @vitest-environment happy-dom
// The loupe's readout: what the next click places, its height and its
// distance from the last placed point, in the viewer's language.
import { describe, expect, it } from "vitest";
import { MAGNIFIER_SIZE } from "@der-ort/pano-cloud-viewer-core";
import { MagnifierReadout, READOUT_ROOM, readoutBelow, readoutText, type LoupeReadout } from "../src/components/magnifier-readout";
import { en } from "../src/i18n/en";
import { de } from "../src/i18n/de";
import { render } from "./render";

const base: LoupeReadout = { left: 100, top: 50, below: true, kind: "point", z: 12.345, distance: null, vertical: false, precise: false };

describe("readoutText", () => {
  it("gives the height of a snapped point, in the locale's numbers", () => {
    expect(readoutText(base, de.viewport, "de-DE")).toEqual({ height: "12,35 m", distance: null, distanceLabel: de.viewport.loupeDistance, status: de.viewport.loupePreciseHint });
    expect(readoutText(base, en.viewport, "en-US").height).toBe("12.35 m");
  });

  it("adds the distance from the last placed point while measuring", () => {
    expect(readoutText({ ...base, distance: 1234.5 }, de.viewport, "de-DE").distance).toBe("1.234,50 m");
  });

  it("calls a height measurement's distance the height difference", () => {
    expect(readoutText({ ...base, distance: 2, vertical: true }, de.viewport, "de-DE").distanceLabel).toBe(de.viewport.loupeHeightDiff);
  });

  it("tells how to nudge and place with the keyboard", () => {
    expect(de.viewport.loupePreciseHint).toMatch(/Pfeiltasten.*Enter/);
    expect(en.viewport.loupePreciseHint).toMatch(/Arrow.*Enter/);
  });

  it("says when precision mode is on", () => {
    expect(readoutText({ ...base, precise: true }, en.viewport, "en-US").status).toBe(en.viewport.loupePrecise);
  });

  it("says a click places nothing, or only a point on the plane", () => {
    expect(readoutText({ ...base, kind: "none", z: null }, en.viewport, "en-US")).toMatchObject({ height: null, distance: null, status: en.viewport.loupeNoPoint });
    expect(readoutText({ ...base, kind: "plane" }, en.viewport, "en-US").status).toBe(en.viewport.loupePlane);
  });
});

describe("readoutBelow", () => {
  it("goes under the inset, above it when the canvas ends below", () => {
    expect(readoutBelow(50, 800)).toBe(true);
    expect(readoutBelow(800 - MAGNIFIER_SIZE - 10, 800)).toBe(false);
    expect(readoutBelow(800 - MAGNIFIER_SIZE - READOUT_ROOM, 800)).toBe(true);
  });
});

describe("MagnifierReadout", () => {
  it("sits just outside the inset, never over the pick window", async () => {
    const below = await render(<MagnifierReadout readout={base} t={en.viewport} lang="en-US" />);
    const b = below.querySelector<HTMLElement>("[data-pcv-loupe-readout]")!;
    expect(b.style.top).toBe(`${50 + MAGNIFIER_SIZE + 2}px`);
    const above = await render(<MagnifierReadout readout={{ ...base, below: false }} t={en.viewport} lang="en-US" />);
    const a = above.querySelector<HTMLElement>("[data-pcv-loupe-readout]")!;
    expect(a.style.top).toBe("48px");
    expect(a.style.transform).toBe("translateY(-100%)");
  });

  it("shows height, distance and precision", async () => {
    const el = await render(
      <MagnifierReadout readout={{ ...base, distance: 2, precise: true }} t={en.viewport} lang="en-US" />,
    );
    const box = el.querySelector<HTMLElement>("[data-pcv-loupe-readout]")!;
    expect(box.style.left).toBe("100px");
    expect(box.style.width).toBe(`${MAGNIFIER_SIZE}px`);
    expect(box.textContent).toContain("12.35 m");
    expect(box.textContent).toContain("2.00 m");
    expect(box.textContent).toContain(en.viewport.loupePrecise);
  });

  it("shows the no-point state", async () => {
    const el = await render(<MagnifierReadout readout={{ ...base, kind: "none", z: null }} t={de.viewport} lang="de-DE" />);
    expect(el.textContent).toContain(de.viewport.loupeNoPoint);
    expect(el.textContent).not.toContain(" m");
  });

  it("renders nothing without a readout", async () => {
    const el = await render(<MagnifierReadout readout={null} t={en.viewport} lang="en-US" />);
    expect(el.querySelector("[data-pcv-loupe-readout]")).toBeNull();
  });
});
