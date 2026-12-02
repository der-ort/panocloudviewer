// applyScene is the inverse of captureScene: the panel's restore and a host's
// own scene list go through the same function.
import * as THREE from "three";
import { describe, expect, it, vi } from "vitest";
import { ClipManager, captureScene, type SceneManager } from "@der-ort/pano-cloud-viewer-core";
import { applyScene } from "../src";

function viewer() {
  const sm = {
    scene: new THREE.Scene(),
    pointClouds: [],
    camera: new THREE.PerspectiveCamera(),
    controls: { target: new THREE.Vector3(), update: vi.fn() },
  } as unknown as SceneManager;
  return {
    sceneManager: sm,
    cameraAnimator: null,
    clipManager: new ClipManager(sm),
    loader: { setColorMode: vi.fn(async () => {}), setPointSize: vi.fn(), setPointBudget: vi.fn() },
    setColorMode: vi.fn(),
    setPointSize: vi.fn(),
    setPointBudget: vi.fn(),
  };
}

const scene = {
  name: "Erdgeschoss",
  camera: { position: [10, 20, 30], target: [1, 2, 3], up: [0, 0, 1] },
  clipBoxes: [
    { name: "a", min: [0, 0, 0], max: [5, 5, 3], mode: "outside", visible: true },
    { name: "b", min: [1, 1, 1], max: [2, 2, 2], mode: "outside", visible: false },
  ],
  colorMode: "intensity",
  pointSize: 2,
  pointBudget: 3_000_000,
} as const;

describe("applyScene", () => {
  it("restores camera, sections and display state, and captureScene reads them back", async () => {
    const v = viewer();
    v.clipManager.addBox(new THREE.Box3(new THREE.Vector3(-9, -9, -9), new THREE.Vector3(9, 9, 9)), "old");
    await applyScene(v as never, structuredClone(scene) as never);

    const sm = v.sceneManager;
    const back = captureScene(scene.name, sm.camera.position, sm.controls.target, v.clipManager.getBoxes(), "intensity", 2, 3_000_000, sm.camera.up);
    expect(back).toEqual(scene);
    expect(v.loader.setColorMode).toHaveBeenCalledWith("intensity");
    expect(v.setColorMode).toHaveBeenCalledWith("intensity");
    expect(v.loader.setPointSize).toHaveBeenCalledWith(2);
    expect(v.setPointSize).toHaveBeenCalledWith(2);
    expect(v.loader.setPointBudget).toHaveBeenCalledWith(3_000_000);
    expect(v.setPointBudget).toHaveBeenCalledWith(3_000_000);
  });

  it("does nothing before the viewport is up", async () => {
    const v = { ...viewer(), sceneManager: null };
    await applyScene(v as never, structuredClone(scene) as never);
    expect(v.setColorMode).not.toHaveBeenCalled();
  });
});
