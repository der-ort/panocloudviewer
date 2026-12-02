// The storey cut and its validation, matching the platform's storeys.ts and
// storey-bar.tsx (they are what this replaces).
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { ClipManager } from "../src/core/clip-manager";
import type { SceneManager } from "../src/core/scene-manager";
import { CUT_BELOW, DEFAULT_OFFSET_ABOVE, STOREY_CUT_NAME, cutRange, cutToStorey, validateStoreys } from "../src/storeys";

describe("cutRange", () => {
  it("reaches CUT_BELOW under the floor and offsetAbove over it", () => {
    expect(CUT_BELOW).toBe(0.3);
    expect(DEFAULT_OFFSET_ABOVE).toBe(1);
    expect(cutRange(10, 1.5)).toEqual([9.7, 11.5]);
  });

  it("never reaches below the floor from above", () => {
    expect(cutRange(10, -2)).toEqual([9.7, 10]);
  });
});

describe("cutToStorey", () => {
  const world = new THREE.Box3(new THREE.Vector3(0, 0, -5), new THREE.Vector3(20, 30, 40));
  const make = () => new ClipManager({ scene: new THREE.Scene(), pointClouds: [] } as unknown as SceneManager);

  it("adds one named box over the whole plan, padded 1 m, cut to the storey", () => {
    const clip = make();
    cutToStorey(clip, world, 3, 2);
    const boxes = clip.getBoxes();
    expect(boxes).toHaveLength(1);
    expect(boxes[0].name).toBe(STOREY_CUT_NAME);
    expect(boxes[0].box.min.toArray()).toEqual([-1, -1, 2.7]);
    expect(boxes[0].box.max.toArray()).toEqual([21, 31, 5]);
    expect(boxes[0].mode).toBe("outside");
    expect(clip.isEnabled()).toBe(true);
  });

  it("replaces only its own box, and null takes it away", () => {
    const clip = make();
    clip.addBox(new THREE.Box3(new THREE.Vector3(1, 1, 1), new THREE.Vector3(2, 2, 2)), "mine");
    cutToStorey(clip, world, 0, 1);
    cutToStorey(clip, world, 3, 1);
    expect(clip.getBoxes().map((b) => b.name)).toEqual(["mine", STOREY_CUT_NAME]);
    cutToStorey(clip, world, null, 1);
    expect(clip.getBoxes().map((b) => b.name)).toEqual(["mine"]);
  });

  it("re-enables clipping a person switched off", () => {
    const clip = make();
    clip.setEnabled(false);
    cutToStorey(clip, world, 0, 1);
    expect(clip.isEnabled()).toBe(true);
  });
});

describe("validateStoreys", () => {
  const ok = { storeys: [{ index: 0, elevation: 0 }, { index: 1, elevation: 3.2, name: "OG" }] };

  it("accepts storeys rising in height, with offsetAbove defaulting to 1", () => {
    expect(validateStoreys(ok)).toEqual({ ok: true, value: { ...ok, offsetAbove: 1 } });
  });

  it("trims names", () => {
    const r = validateStoreys({ storeys: [{ index: 0, elevation: 0, name: "  EG " }] });
    expect(r.ok && r.value.storeys[0].name).toBe("EG");
  });

  it.each([
    ["no storeys", { storeys: [] }],
    ["61 storeys", { storeys: Array.from({ length: 61 }, (_, i) => ({ index: i, elevation: i })) }],
    ["a fractional index", { storeys: [{ index: 0.5, elevation: 0 }] }],
    ["an index under -20", { storeys: [{ index: -21, elevation: 0 }] }],
    ["an index over 200", { storeys: [{ index: 201, elevation: 0 }] }],
    ["an infinite elevation", { storeys: [{ index: 0, elevation: Infinity }] }],
    ["an empty name", { storeys: [{ index: 0, elevation: 0, name: "  " }] }],
    ["an 81-character name", { storeys: [{ index: 0, elevation: 0, name: "x".repeat(81) }] }],
    ["an index used twice", { storeys: [{ index: 0, elevation: 0 }, { index: 0, elevation: 3 }] }],
    ["a storey lower than the one before", { storeys: [{ index: 0, elevation: 3 }, { index: 1, elevation: 0 }] }],
    ["offsetAbove over 10", { ...ok, offsetAbove: 11 }],
    ["a negative offsetAbove", { ...ok, offsetAbove: -1 }],
    ["offsetAbove: null", { ...ok, offsetAbove: null }],
    ["not an object", "storeys"],
  ])("rejects %s", (_, value) => {
    const r = validateStoreys(value);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.issues.length).toBeGreaterThan(0);
  });
});
