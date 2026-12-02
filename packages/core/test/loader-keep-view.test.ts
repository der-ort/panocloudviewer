// The real PointCloudLoader.load with potree-core stubbed: the view a host set
// while the scan loaded survives the load's fit (`keptView`), and an explicit
// keepView does the same when the camera already sits there (a retry).
import * as THREE from "three";
import { describe, expect, it, vi } from "vitest";
import { PointCloudLoader } from "../src/core/point-cloud-loader";
import type { SceneManager } from "../src/core/scene-manager";

vi.mock("potree-core", () => ({
  PointColorType: { RGB: 0, HEIGHT: 1 },
  Potree: class {
    pointBudget = 0;
    async loadPointCloud() {
      const pc = new THREE.Object3D() as THREE.Object3D & Record<string, unknown>;
      pc.material = {};
      pc.pcoGeometry = {
        boundingBox: new THREE.Box3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(10, 10, 10)),
        offset: new THREE.Vector3(),
      };
      return pc;
    }
  },
}));

function setup() {
  const sm = {
    scene: new THREE.Scene(),
    camera: new THREE.PerspectiveCamera(),
    controls: { target: new THREE.Vector3() },
    pointClouds: [],
    potree: null,
    fitToBox: vi.fn(),
  };
  const adapter = { resolveUrl: (u: string) => u, fetchJson: async () => ({ points: 1000, attributes: [] }) };
  return { sm, loader: new PointCloudLoader(sm as unknown as SceneManager, adapter as never) };
}

describe("PointCloudLoader.load keeps a view", () => {
  it("fits the scan when nothing moved the camera", async () => {
    const { sm, loader } = setup();
    await loader.load();
    expect(loader.keptView).toBe(false);
    expect(sm.fitToBox).toHaveBeenCalledOnce();
  });

  it("keeps a camera moved while the scan loaded", async () => {
    const { sm, loader } = setup();
    const loading = loader.load();
    sm.camera.position.set(10, 20, 30);
    await loading;
    expect(loader.keptView).toBe(true);
    expect(sm.fitToBox).not.toHaveBeenCalled();
  });

  it("keeps the view when asked, though the camera did not move", async () => {
    const { sm, loader } = setup();
    sm.camera.position.set(10, 20, 30);
    await loader.load("metadata.json", undefined, { keepView: true });
    expect(loader.keptView).toBe(true);
    expect(sm.fitToBox).not.toHaveBeenCalled();
    expect(sm.camera.position.toArray()).toEqual([10, 20, 30]);
  });
});
