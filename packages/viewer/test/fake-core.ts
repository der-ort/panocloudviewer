// A core without WebGL for mounting the Viewport in happy-dom: the scene
// manager and loader are stand-ins with a real three camera and controls
// target; every other manager is the real one. The test drives the load:
// `loads[i].resolve()` / `.reject(err)`.
import * as THREE from "three";
import { vi } from "vitest";

/** Any member the test does not define is a no-op function. */
function lenient<T extends object>(obj: T): T {
  return new Proxy(obj, {
    get: (o, k) => (k in o ? (o as Record<PropertyKey, unknown>)[k] : k === "then" ? undefined : () => {}),
  });
}

export class FakeSceneManager {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera();
  controls = lenient({ target: new THREE.Vector3(), enabled: true, update: vi.fn() });
  renderer = lenient({ domElement: document.createElement("canvas") });
  pointClouds: unknown[] = [];
  potree: unknown = null;
  constructor() {
    return lenient(this);
  }
  fitParams() {
    return { position: new THREE.Vector3(50, 50, 50), target: new THREE.Vector3() };
  }
}

export interface PendingLoad {
  resolve: () => void;
  reject: (e: unknown) => void;
}
export const loads: PendingLoad[] = [];

export class FakeLoader {
  keptView = false;
  appliedBudget = 1_000_000;
  coreBox = new THREE.Box3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(10, 10, 10));
  worldBox = new THREE.Box3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(10, 10, 10));
  loadedPointCount = 1_000_000;
  constructor(private sm: FakeSceneManager) {
    return lenient(this);
  }
  /** Like the real one: a camera moved between the call and the end is kept. */
  load(): Promise<void> {
    const { camera, controls } = this.sm;
    const before = { position: camera.position.clone(), target: controls.target.clone() };
    return new Promise((resolve, reject) => {
      loads.push({
        resolve: () => {
          this.keptView = camera.position.distanceTo(before.position) > 1e-3 || controls.target.distanceTo(before.target) > 1e-3;
          resolve();
        },
        reject,
      });
    });
  }
  get frameBox() {
    return this.coreBox;
  }
}

class Inert {
  constructor() {
    return lenient(this);
  }
}

export async function fakeCore(importOriginal: () => Promise<Record<string, unknown>>) {
  return {
    ...(await importOriginal()),
    SceneManager: FakeSceneManager,
    PointCloudLoader: FakeLoader,
    AxisGizmo: Inert,
    MagnifierRenderer: Inert,
  };
}
