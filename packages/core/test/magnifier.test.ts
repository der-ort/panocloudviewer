// The picking loupe's geometry: where the inset goes, what it crops, where the
// snapped point lands in it, and the pick window it is derived from. Pure
// functions — the GL pass itself needs a WebGL context and is checked by eye.
import { describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import {
  insetRect, magnifierCrop, MagnifierRenderer, MAGNIFIER_CROP, MAGNIFIER_SIZE, MAGNIFIER_ZOOM,
  PICK_WINDOW, PRECISE_PICK_WINDOW, pickWindowSize, projectToInset,
} from "../src/core/magnifier";
import { SceneManager } from "../src/core/scene-manager";

describe("pick window", () => {
  it("is generous for snapping and a few pixels in precision mode", () => {
    expect(pickWindowSize(false)).toBe(PICK_WINDOW);
    expect(PICK_WINDOW).toBe(63);
    expect(pickWindowSize(true)).toBe(PRECISE_PICK_WINDOW);
    expect(PRECISE_PICK_WINDOW).toBeLessThanOrEqual(7);
  });

  it("reaches potree's pick at that size", () => {
    const pick = vi.fn(() => null);
    const sm = Object.assign(Object.create(SceneManager.prototype), {
      _projection: "perspective",
      camera: new THREE.PerspectiveCamera(60, 1, 0.1, 1000),
      renderer: { getPixelRatio: () => 1, domElement: { clientWidth: 800, clientHeight: 600 } },
      pointClouds: [{ pick }],
    }) as SceneManager;
    sm.pickPoint(0, 0);
    sm.pickPoint(0, 0, PRECISE_PICK_WINDOW);
    const sizes = pick.mock.calls.map((c) => (c as unknown[])[3] as { pickWindowSize: number });
    // potree-core reads `floor(size · pr)` pixels; the +.5 keeps float error off the odd size.
    expect(sizes.map((o) => Math.floor(o.pickWindowSize))).toEqual([PICK_WINDOW, PRECISE_PICK_WINDOW]);
  });
});

describe("magnifier crop", () => {
  it("shows the whole pick window plus a margin, so the snap is never outside the loupe", () => {
    expect(magnifierCrop(PICK_WINDOW)).toBeGreaterThan(PICK_WINDOW + 10);
    expect(MAGNIFIER_CROP).toBe(magnifierCrop(PICK_WINDOW));
    expect(MAGNIFIER_ZOOM).toBeCloseTo(MAGNIFIER_SIZE / MAGNIFIER_CROP);
  });

  it("magnifies 3–4×, not 8×", () => {
    expect(MAGNIFIER_ZOOM).toBeGreaterThanOrEqual(3);
    expect(MAGNIFIER_ZOOM).toBeLessThanOrEqual(4);
  });
});

describe("insetRect", () => {
  const S = MAGNIFIER_SIZE;
  it("sits up-right of the cursor", () => {
    expect(insetRect(400, 500, 1200, 800)).toEqual({ left: 424, top: 500 - 24 - S });
  });
  it("flips left at the right edge and down at the top edge", () => {
    expect(insetRect(1100, 100, 1200, 800)).toEqual({ left: 1100 - 24 - S, top: 124 });
  });
  it("keeps the whole inset left of UI covering the right edge (an open sidebar)", () => {
    // Canvas 1400 wide, sidebar over its last 344 px: the free area ends at 1056.
    for (const cx of [700, 800, 960, 1000, 1040, 1055]) {
      const r = insetRect(cx, 500, 1400, 860, 344);
      expect(r.left + S, `cursor at ${cx}`).toBeLessThanOrEqual(1056);
      expect(r.left).toBeGreaterThanOrEqual(0);
    }
    expect(insetRect(960, 500, 1400, 860, 344)).toEqual({ left: 960 - 24 - S, top: 500 - 24 - S });
    expect(insetRect(500, 500, 1400, 860, 344)).toEqual({ left: 524, top: 500 - 24 - S });
  });
  it("stays on a canvas smaller than the flip room", () => {
    const r = insetRect(150, 150, 300, 300);
    expect(r.left).toBeGreaterThanOrEqual(0);
    expect(r.top).toBeGreaterThanOrEqual(0);
    expect(r.left + S).toBeLessThanOrEqual(300);
    expect(r.top + S).toBeLessThanOrEqual(300);
  });
});

describe("projectToInset", () => {
  const W = 800, H = 600;
  const S = MAGNIFIER_SIZE, C = MAGNIFIER_CROP;
  /** A camera at the origin looking down -Z. */
  const persp = () => {
    const c = new THREE.PerspectiveCamera(60, W / H, 0.1, 1000);
    c.updateMatrixWorld();
    return c;
  };
  const ortho = () => {
    const c = new THREE.OrthographicCamera(-40, 40, 30, -30, 0.1, 1000);
    c.updateMatrixWorld();
    return c;
  };
  /** The world point drawn at canvas pixel (sx, sy) at depth 10. */
  const at = (cam: THREE.Camera, sx: number, sy: number) =>
    new THREE.Vector3((sx / W) * 2 - 1, 1 - (sy / H) * 2, 0.5).unproject(cam)
      .sub(cam.position).normalize().multiplyScalar(10).add(cam.position);
  const atOrtho = (cam: THREE.OrthographicCamera, sx: number, sy: number) =>
    new THREE.Vector3((sx / W) * 2 - 1, 1 - (sy / H) * 2, 0.5).unproject(cam);

  for (const [name, cam, point] of [
    ["perspective", persp(), at],
    ["orthographic", ortho(), atOrtho],
  ] as const) {
    it(`${name}: the point under the cursor is the inset's centre`, () => {
      const p = projectToInset((point as typeof at)(cam, 300, 200), cam, W, H, 300, 200)!;
      expect(p.x).toBeCloseTo(S / 2, 3);
      expect(p.y).toBeCloseTo(S / 2, 3);
    });
    it(`${name}: a snap 30 px right and 20 px below lands zoom × that from the centre`, () => {
      const p = projectToInset((point as typeof at)(cam, 330, 220), cam, W, H, 300, 200)!;
      expect(p.x).toBeCloseTo(S / 2 + 30 * (S / C), 3);
      expect(p.y).toBeCloseTo(S / 2 + 20 * (S / C), 3);
    });
  }

  it("a snap at the pick window's corner is still inside the inset", () => {
    const cam = persp();
    const h = (PICK_WINDOW - 1) / 2;
    const p = projectToInset(at(cam, 300 + h, 200 - h), cam, W, H, 300, 200)!;
    expect(p.x).toBeGreaterThan(0);
    expect(p.x).toBeLessThan(S);
    expect(p.y).toBeGreaterThan(0);
  });

  it("a point behind the camera has no place in the inset", () => {
    expect(projectToInset(new THREE.Vector3(0, 0, 5), persp(), W, H, 400, 300)).toBeNull();
  });
});

describe("MagnifierRenderer.render", () => {
  /** A scene manager whose renderer records state and whose scene render can throw. */
  function setup(throwOn: "scene" | "frame" | null) {
    const state = { viewport: "main", scissor: "main", scissorTest: false, autoClear: true };
    const cameras: THREE.Camera[] = [];
    const material = { size: 2, minSize: 1, maxSize: 50 };
    const active = new THREE.PerspectiveCamera(60, 2, 0.1, 100);
    active.add(new THREE.Object3D()); // a child must not be cloned into the zoom camera each frame
    const scene = new THREE.Scene();
    const renderer = {
      domElement: { clientWidth: 800, clientHeight: 400 },
      get autoClear() { return state.autoClear; },
      set autoClear(v: boolean) { state.autoClear = v; },
      getViewport: (v: THREE.Vector4) => v.set(0, 0, 800, 400),
      getScissor: (v: THREE.Vector4) => v.set(0, 0, 800, 400),
      getScissorTest: () => state.scissorTest,
      setScissorTest: (on: boolean) => { state.scissorTest = on; },
      setViewport: (v: THREE.Vector4 | number) => { state.viewport = typeof v === "number" ? "inset" : "main"; },
      setScissor: (v: THREE.Vector4 | number) => { state.scissor = typeof v === "number" ? "inset" : "main"; },
      clearDepth: () => {},
      render: (s: THREE.Scene, cam: THREE.Camera) => {
        cameras.push(cam);
        if ((s === scene && throwOn === "scene") || (s !== scene && throwOn === "frame")) throw new Error("GL");
      },
    };
    const sm = { renderer, scene, pointClouds: [{ material }], getActiveCamera: () => active } as unknown as SceneManager;
    const mag = new MagnifierRenderer(sm);
    const hidden = new THREE.Object3D();
    mag.hideDuringRender(() => hidden);
    mag.setEnabled(true);
    mag.update(400, 200);
    return { mag, state, material, hidden, cameras };
  }

  for (const where of ["scene", "frame"] as const) {
    it(`restores the renderer, point sizes and hidden objects when the ${where} pass throws`, () => {
      const { mag, state, material, hidden } = setup(where);
      for (let i = 0; i < 3; i++) expect(() => mag.render()).toThrow("GL");
      expect(material).toEqual({ size: 2, minSize: 1, maxSize: 50 });
      expect(hidden.visible).toBe(true);
      expect(state).toEqual({ viewport: "main", scissor: "main", scissorTest: false, autoClear: true });
    });
  }

  it("copies the active camera without its children, every frame", () => {
    const { mag, cameras } = setup(null);
    mag.render();
    mag.render();
    expect(cameras[2].children).toHaveLength(0);
  });
});
