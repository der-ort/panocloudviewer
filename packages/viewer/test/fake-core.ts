// A core without WebGL for mounting the Viewport in happy-dom: the scene
// manager and loader are stand-ins with a real three camera and controls
// target; every other manager is the real one. The test drives the load:
// `loads[i].resolve()` / `.reject(err)`.
import * as THREE from "three";
import { vi } from "vitest";

/**
 * `obj`, plus the named no-op methods. Anything else the Viewport reaches for
 * throws, so a new call into the core is a test failure, not a silent no-op.
 */
function fake<T extends object>(name: string, obj: T, noops: string[] = []): T {
  return new Proxy(obj, {
    get: (o, k) => {
      if (k in o) return (o as Record<PropertyKey, unknown>)[k];
      if (typeof k === "string" && noops.includes(k)) return () => {};
      if (typeof k === "symbol" || k === "then" || k === "toJSON" || k === "$$typeof") return undefined;
      throw new Error(`fake-core: ${name}.${String(k)} is not faked`);
    },
  });
}

const SM_NOOPS = [
  "start", "dispose", "addPostRenderCallback", "removePostRenderCallback", "addFrameCallback", "removeFrameCallback",
  "setNavigationMode", "setProjection",
];
const LOADER_NOOPS = ["clear", "setPointSize", "setPointBudget", "setColorMode"];

export class FakeSceneManager {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera();
  controls = fake("controls", { target: new THREE.Vector3(), enabled: true, update: vi.fn() }, ["addEventListener", "removeEventListener"]);
  renderer = fake("renderer", { domElement: document.createElement("canvas") });
  pointClouds: unknown[] = [];
  potree: unknown = null;
  /** The constructor options: `options.onContextLost()` plays a lost GPU. */
  constructor(public options: { onContextLost?: () => void }) {
    return fake("SceneManager", this, SM_NOOPS);
  }
  async restoreContext() {
    return true;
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
    return fake("PointCloudLoader", this, LOADER_NOOPS);
  }
  /** Like the real one (core test/loader-keep-view.test.ts): a camera moved between the call and the end, or keepView, is kept. */
  load(_path?: string, _budget?: number, options?: { keepView?: boolean }): Promise<void> {
    const { camera, controls } = this.sm;
    const before = { position: camera.position.clone(), target: controls.target.clone() };
    return new Promise((resolve, reject) => {
      loads.push({
        resolve: () => {
          this.keptView = !!options?.keepView || camera.position.distanceTo(before.position) > 1e-3 || controls.target.distanceTo(before.target) > 1e-3;
          resolve();
        },
        reject,
      });
    });
  }
  /** No cloud object: the settings panel reads its material. */
  getPointCloud() {
    return null;
  }
  get frameBox() {
    return this.coreBox;
  }
}

class FakeAxisGizmo {
  rightOffset = 0;
  onAxisSelect: unknown = null;
  constructor() {
    return fake("AxisGizmo", this, ["render", "dispose", "handleClick"]);
  }
}

/** The pins draw on a 2D canvas, which happy-dom does not have. */
class FakeMarkerManager {
  constructor() {
    return fake("MarkerManager", this, [
      "build", "setVisible", "applyClipFilter", "setHovered", "setSelected", "applyDisplaySettings", "dispose",
    ]);
  }
  pick() {
    return -1;
  }
}

/** Always on, so the Viewport's snap → loupe wiring runs; spy on setSnap to see what it is fed. */
export class FakeMagnifier {
  rightInset = 0;
  constructor() {
    return fake("MagnifierRenderer", this, ["render", "dispose", "hideDuringRender", "clearCursor", "update", "setEnabled"]);
  }
  isEnabled() {
    return true;
  }
  setSnap(..._args: unknown[]) {}
}

export async function fakeCore(importOriginal: () => Promise<Record<string, unknown>>) {
  return {
    ...(await importOriginal()),
    SceneManager: FakeSceneManager,
    PointCloudLoader: FakeLoader,
    AxisGizmo: FakeAxisGizmo,
    MarkerManager: FakeMarkerManager,
    MagnifierRenderer: FakeMagnifier,
  };
}
