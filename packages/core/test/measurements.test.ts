// Several parties hear measurement changes: the viewer's own panels, a host
// that saves them, and a host that still assigns `onChange` directly.
import * as THREE from "three";
import { describe, expect, it, vi } from "vitest";
import { MeasurementManager } from "../src/core/measurement-manager";
import type { Measurement } from "../src/types";

/** A manager holding one finished measurement, without drawing it (no canvas in Node). */
function withOne() {
  const mm = new MeasurementManager(new THREE.Scene());
  const m: Measurement = { id: "m1", type: "distance", label: "a", points: [], color: "#fff", visible: true, selected: false };
  (mm as unknown as { measurements: Map<string, unknown> }).measurements.set("m1", { data: m, objects: [] });
  return mm;
}

describe("MeasurementManager change listeners", () => {
  it("tells every listener and onChange", () => {
    const mm = withOne();
    const a = vi.fn();
    const b = vi.fn();
    const direct = vi.fn();
    mm.addChangeListener(a);
    mm.addChangeListener(b);
    mm.onChange = direct; // a host that assigns it, as before
    mm.rename("m1", "b");
    for (const f of [a, b, direct]) expect(f).toHaveBeenCalledWith([expect.objectContaining({ id: "m1", label: "b" })]);
  });

  it("an assigned onChange no longer silences the listeners", () => {
    const mm = withOne();
    const panel = vi.fn();
    mm.addChangeListener(panel);
    mm.onChange = () => {};
    mm.remove("m1");
    expect(panel).toHaveBeenCalledWith([]);
  });

  it("stops telling a listener that unsubscribed, and dispose tells none", () => {
    const mm = withOne();
    const a = vi.fn();
    const off = mm.addChangeListener(a);
    off();
    mm.rename("m1", "b");
    expect(a).not.toHaveBeenCalled();

    const b = vi.fn();
    mm.addChangeListener(b);
    mm.dispose();
    expect(b).not.toHaveBeenCalled();
  });
});
