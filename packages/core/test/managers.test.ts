// Headless tests for the manager logic that needs no WebGL context: three's
// math and scene graph run in Node, the renderer is never constructed.
import { afterEach, describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import { PointCloudLoader } from "../src/core/point-cloud-loader";
import { ClipManager } from "../src/core/clip-manager";
import { SceneManager } from "../src/core/scene-manager";

describe("PointCloudLoader.calcOptimalBudget", () => {
  it("never asks for less than 500K, even for a tiny cloud", () => {
    expect(PointCloudLoader.calcOptimalBudget(100_000)).toBe(500_000);
  });

  it("takes 30% of a small cloud", () => {
    expect(PointCloudLoader.calcOptimalBudget(4_000_000)).toBe(1_200_000);
  });

  it("takes 15% of a mid-size cloud", () => {
    expect(PointCloudLoader.calcOptimalBudget(20_000_000)).toBe(3_000_000);
  });

  it("caps a large cloud at MAX_AUTO_BUDGET", () => {
    expect(PointCloudLoader.calcOptimalBudget(870_000_000)).toBe(PointCloudLoader.MAX_AUTO_BUDGET);
  });
});

/** A loader whose loaded clouds are the given point sets, without potree. */
function loaderWith(...pointSets: THREE.Vector3[][]): PointCloudLoader {
  const sm = { scene: new THREE.Scene(), pointClouds: [] } as unknown as SceneManager;
  const loader = new PointCloudLoader(sm, {} as never);
  const clouds = pointSets.map((pts) => ({
    visibleNodes: [{ sceneNode: new THREE.Points(new THREE.BufferGeometry().setFromPoints(pts)) }],
  }));
  (loader as unknown as { currentClouds: unknown[] }).currentClouds = clouds;
  return loader;
}

/** n points spread evenly over [0, 10) on every axis. */
const grid = (n: number) =>
  Array.from({ length: n }, (_, i) => new THREE.Vector3((i * 10) / n, ((i * 7) % n) * 10 / n, ((i * 3) % n) * 10 / n));

describe("PointCloudLoader.computeCoreBox", () => {
  it("says nothing with fewer than 1000 points", () => {
    expect(loaderWith(grid(999)).computeCoreBox()).toBeNull();
  });

  it("cuts stray outliers off the building", () => {
    const strays = Array.from({ length: 10 }, () => new THREE.Vector3(500, 500, 500));
    const box = loaderWith(grid(2000), strays).computeCoreBox()!;
    expect(box.min.x).toBeGreaterThanOrEqual(0);
    expect(box.max.x).toBeLessThan(10);
    expect(box.max.z).toBeLessThan(10);
  });

  it("is never larger than the scan's world box", () => {
    const loader = loaderWith(grid(2000));
    loader.worldBox = new THREE.Box3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(5, 5, 5));
    const box = loader.computeCoreBox()!;
    expect(loader.worldBox.containsBox(box)).toBe(true);
  });

  it("frames the core box once set, the world box before", () => {
    const loader = loaderWith();
    loader.worldBox = new THREE.Box3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(9, 9, 9));
    expect(loader.frameBox).toBe(loader.worldBox);
    const core = new THREE.Box3(new THREE.Vector3(1, 1, 1), new THREE.Vector3(2, 2, 2));
    loader.setCoreBox(core);
    expect(loader.frameBox.equals(core)).toBe(true);
  });
});

describe("ClipManager", () => {
  const make = () => {
    const sm = { scene: new THREE.Scene(), pointClouds: [] } as unknown as SceneManager;
    return { sm, clip: new ClipManager(sm) };
  };
  const unit = () => new THREE.Box3(new THREE.Vector3(-1, -1, -1), new THREE.Vector3(1, 1, 1));

  it("keeps the inside of the box by default, everything when disabled", () => {
    const { clip } = make();
    clip.addBox(unit());
    expect(clip.isPointVisible(new THREE.Vector3(0, 0, 0))).toBe(true);
    expect(clip.isPointVisible(new THREE.Vector3(3, 0, 0))).toBe(false);
    clip.setEnabled(false);
    expect(clip.isPointVisible(new THREE.Vector3(3, 0, 0))).toBe(true);
  });

  it("tests a rotated box in its own frame", () => {
    const { clip } = make();
    const entry = clip.addBox(new THREE.Box3(new THREE.Vector3(-2, -0.5, -1), new THREE.Vector3(2, 0.5, 1)));
    entry.quaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2);
    expect(clip.isPointVisible(new THREE.Vector3(0, 1.5, 0))).toBe(true);
    expect(clip.isPointVisible(new THREE.Vector3(1.5, 0, 0))).toBe(false);
  });

  it("dispose() leaves nothing of its boxes in the scene", () => {
    const { sm, clip } = make();
    clip.addBox(unit());
    clip.addBox(unit());
    expect(sm.scene.children.length).toBeGreaterThan(0);
    clip.dispose();
    expect(sm.scene.children).toEqual([]);
    expect(clip.getBoxes()).toEqual([]);
  });
});

describe("SceneManager.dispose", () => {
  afterEach(() => vi.unstubAllGlobals());

  /** A SceneManager with stubbed GL objects, recording the order of calls. */
  function stubbed(contextLost: boolean) {
    const calls: string[] = [];
    vi.stubGlobal("window", { removeEventListener: () => {} });
    vi.stubGlobal("cancelAnimationFrame", () => calls.push("cancelAnimationFrame"));
    const canvas = {
      removeEventListener: (type: string) => calls.push(`remove:${type}`),
      remove: () => calls.push("canvas.remove"),
    };
    const sm = Object.assign(Object.create(SceneManager.prototype), {
      animationId: 7,
      _contextLost: contextLost,
      resizeObserver: { disconnect: () => calls.push("resizeObserver.disconnect") },
      controls: { dispose: () => calls.push("controls.dispose") },
      renderer: {
        domElement: canvas,
        dispose: () => calls.push("renderer.dispose"),
        forceContextLoss: () => calls.push("forceContextLoss"),
      },
    }) as SceneManager;
    return { sm, calls };
  }

  it("releases the context only after it stopped listening for its loss", () => {
    const { sm, calls } = stubbed(false);
    sm.dispose();
    expect(calls).toContain("cancelAnimationFrame");
    expect(calls).toContain("resizeObserver.disconnect");
    expect(calls).toContain("renderer.dispose");
    expect(calls.indexOf("remove:webglcontextlost")).toBeGreaterThanOrEqual(0);
    expect(calls.indexOf("remove:webglcontextlost")).toBeLessThan(calls.indexOf("forceContextLoss"));
    expect(calls.at(-1)).toBe("canvas.remove");
  });

  it("does not force the loss of a context that is already lost", () => {
    const { sm, calls } = stubbed(true);
    sm.dispose();
    expect(calls).not.toContain("forceContextLoss");
    expect(calls).toContain("renderer.dispose");
  });
});
