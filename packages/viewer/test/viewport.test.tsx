// @vitest-environment happy-dom
// The Viewport's own behaviour, on the WebGL-free core of fake-core.ts.
import { act } from "react";
import * as THREE from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CameraAnimator } from "@der-ort/pano-cloud-viewer-core";
import { PanoCloudViewer } from "../src/components/pano-cloud-viewer";
import { WorkspaceLayout } from "../src/components/workspace-layout";
import { MinimalLayout } from "../src/layouts";
import { en } from "../src/i18n/en";
import { click, rerender, unmount } from "./render";
import { applyScene } from "../src/lib/apply-scene";
import { useViewer } from "../src/providers/viewer-provider";
import { FakeMagnifier, FakeSceneManager, loads } from "./fake-core";
import { render, SOURCE } from "./render";

vi.mock("@der-ort/pano-cloud-viewer-core", async (importOriginal) => (await import("./fake-core")).fakeCore(importOriginal));

/** Lets pending promises, timers of 0 and effects run. */
async function settle() {
  for (let i = 0; i < 5; i++) await act(async () => new Promise((r) => setTimeout(r, 0)));
}

/** Mounts the viewer around its viewport and waits for the lazy Viewport to start the load. */
async function mount(ui: React.ReactElement) {
  const el = await render(ui);
  for (let i = 0; i < 200 && loads.length === 0; i++) await settle();
  expect(loads.length, "the Viewport never started a load").toBe(1);
  await settle();
  return el;
}

let viewer: ReturnType<typeof useViewer>;
function Grab() {
  viewer = useViewer();
  return null;
}

afterEach(() => {
  loads.length = 0;
  vi.restoreAllMocks();
});

describe("initialView", () => {
  const view = { position: [10, 20, 30] as [number, number, number], target: [1, 2, 3] as [number, number, number] };

  it("opens there, and the auto-frame does not fly away from it", async () => {
    const flyTo = vi.spyOn(CameraAnimator.prototype, "flyTo");
    await mount(<PanoCloudViewer source={SOURCE} initialView={view}>{(vp) => <>{vp}<Grab /></>}</PanoCloudViewer>);
    await act(async () => loads[0].resolve());
    await settle();
    const sm = viewer.sceneManager!;
    expect(sm.camera.position.toArray()).toEqual([10, 20, 30]);
    expect(sm.controls.target.toArray()).toEqual([1, 2, 3]);
    expect(sm.camera.up.toArray()).toEqual([0, 0, 1]);
    expect(flyTo).not.toHaveBeenCalled();
  });

  it("takes an up vector", async () => {
    await mount(<PanoCloudViewer source={SOURCE} initialView={{ ...view, up: [1, 0, 0] }}>{(vp) => <>{vp}<Grab /></>}</PanoCloudViewer>);
    expect(viewer.sceneManager!.camera.up.toArray()).toEqual([1, 0, 0]);
  });

  it("without one, the load frames the building as before", async () => {
    const flyTo = vi.spyOn(CameraAnimator.prototype, "flyTo");
    await mount(<PanoCloudViewer source={SOURCE}>{(vp) => <>{vp}<Grab /></>}</PanoCloudViewer>);
    await act(async () => loads[0].resolve());
    await settle();
    expect(flyTo).toHaveBeenCalledOnce();
  });
});

describe("storeys", () => {
  const storeys = { storeys: [{ index: 0, elevation: 0 }, { index: 1, elevation: 3, name: "OG" }], offsetAbove: 2 };
  const q = (el: HTMLElement, label: string) => el.querySelector(`[aria-label="${label}"]`);
  const boxes = () => viewer.clipManager!.getBoxes().map((b) => [b.name, b.box.min.z, b.box.max.z]);

  for (const [name, layout] of [
    ["WorkspaceLayout", () => <WorkspaceLayout />],
    ["MinimalLayout", (vp: React.ReactNode) => <MinimalLayout viewport={vp} />],
  ] as const) {
    it(`${name}: a storey cuts with its own box, the whole building takes it away`, async () => {
      const el = await mount(
        <PanoCloudViewer source={SOURCE} locale={en} storeys={storeys}>{(vp) => <>{layout(vp)}<Grab /></>}</PanoCloudViewer>,
      );
      expect(q(el, "Storeys"), "no rail before the scan is in").toBeNull();
      await act(async () => loads[0].resolve());
      await settle();
      expect([...q(el, "Storeys")!.querySelectorAll("button")].map((b) => b.getAttribute("aria-label")))
        .toEqual(["Storey 1: OG", "Storey 0", "Whole building"]);

      viewer.clipManager!.addBox(new THREE.Box3(new THREE.Vector3(1, 1, 1), new THREE.Vector3(2, 2, 2)), "mine");
      await click(q(el, "Storey 1: OG"));
      expect(boxes()).toEqual([["mine", 1, 2], ["storey-cut", 2.7, 5]]);
      expect(q(el, "Storey 1: OG")!.getAttribute("aria-pressed")).toBe("true");
      viewer.cameraAnimator!.cancel(); // the auto-frame flight
      const cam = viewer.sceneManager!.camera.position.toArray();
      await click(q(el, "Storey 0"));
      expect(boxes()).toEqual([["mine", 1, 2], ["storey-cut", -0.3, 2]]);
      expect(viewer.sceneManager!.camera.position.toArray()).toEqual(cam);
      await click(q(el, "Whole building"));
      expect(boxes()).toEqual([["mine", 1, 2]]);
    });
  }

  it("ends with the host's own actions, and shows them without storeys too", async () => {
    const gear = <button type="button" aria-label="Edit storeys" />;
    const el = await mount(<PanoCloudViewer source={SOURCE} locale={en} storeys={storeys} storeyActions={gear}>{() => <WorkspaceLayout />}</PanoCloudViewer>);
    await act(async () => loads[0].resolve());
    await settle();
    const labels = [...q(el, "Storeys")!.querySelectorAll("button")].map((b) => b.getAttribute("aria-label"));
    expect(labels).toEqual(["Storey 1: OG", "Storey 0", "Whole building", "Edit storeys"]);

    await unmount();
    loads.length = 0;
    const bare = await mount(<PanoCloudViewer source={SOURCE} locale={en} storeyActions={gear}>{() => <WorkspaceLayout />}</PanoCloudViewer>);
    await act(async () => loads[0].resolve());
    await settle();
    expect([...q(bare, "Storeys")!.querySelectorAll("button")].map((b) => b.getAttribute("aria-label"))).toEqual(["Edit storeys"]);
  });

  it("lets go when something else takes the cut away (a scene restore)", async () => {
    const el = await mount(<PanoCloudViewer source={SOURCE} locale={en} storeys={storeys}>{() => <><WorkspaceLayout /><Grab /></>}</PanoCloudViewer>);
    await act(async () => loads[0].resolve());
    await settle();
    await click(q(el, "Storey 0"));
    await act(async () => applyScene(viewer, { camera: { position: [5, 5, 5], target: [0, 0, 0] }, clipBoxes: [], colorMode: "", pointSize: 0, pointBudget: 0 }));
    await act(async () => new Promise((r) => setTimeout(r, 50))); // the clip list reaches React once per frame
    expect(q(el, "Storey 0")!.getAttribute("aria-pressed")).toBe("false");
    expect(q(el, "Whole building")!.getAttribute("aria-pressed")).toBe("true");
  });

  it("a host re-rendering with an equal inline literal does not cut again", async () => {
    const ui = () => (
      <PanoCloudViewer source={SOURCE} locale={en} storeys={{ storeys: [{ index: 0, elevation: 0 }], offsetAbove: 2 }}>
        {() => <><WorkspaceLayout /><Grab /></>}
      </PanoCloudViewer>
    );
    const el = await mount(ui());
    await act(async () => loads[0].resolve());
    await settle();
    await click(q(el, "Storey 0"));
    const addBox = vi.spyOn(viewer.clipManager!, "addBox");
    await rerender(ui());
    await settle();
    expect(addBox).not.toHaveBeenCalled();
  });

  it("invalid storeys show no rail", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const bad = { storeys: [{ index: 0, elevation: 3 }, { index: 1, elevation: 0 }] };
    const el = await mount(<PanoCloudViewer source={SOURCE} locale={en} storeys={bad}>{() => <WorkspaceLayout />}</PanoCloudViewer>);
    await act(async () => loads[0].resolve());
    await settle();
    expect(q(el, "Storeys")).toBeNull();
    expect(warn).toHaveBeenCalled();
  });
});

describe("a load that fails", () => {
  it("shows a localised error with a retry, and tells the host", async () => {
    const onLoadError = vi.fn();
    const el = await mount(<PanoCloudViewer source={SOURCE} locale={en} onLoadError={onLoadError}>{(vp) => <>{vp}<Grab /></>}</PanoCloudViewer>);
    const error = new Error("metadata.json: 404");
    await act(async () => loads[0].reject(error));
    await settle();

    const alert = el.querySelector('[role="alert"]')!;
    expect(alert.textContent).toContain(en.viewport.loadErrorTitle);
    expect(onLoadError).toHaveBeenCalledWith(error);
    expect(viewer.loaded).toBe(false);

    await click(alert.querySelector("button"));
    expect(loads).toHaveLength(2);
    await act(async () => loads[1].resolve());
    await settle();
    expect(el.querySelector('[role="alert"]')).toBeNull();
    expect(viewer.loaded).toBe(true);
  });

  it("the retry keeps the host's initialView", async () => {
    const flyTo = vi.spyOn(CameraAnimator.prototype, "flyTo");
    const view = { position: [10, 20, 30] as [number, number, number], target: [1, 2, 3] as [number, number, number] };
    const el = await mount(<PanoCloudViewer source={SOURCE} locale={en} initialView={view}>{(vp) => <>{vp}<Grab /></>}</PanoCloudViewer>);
    await act(async () => loads[0].reject(new Error("offline")));
    await settle();
    await click(el.querySelector('[role="alert"] button'));
    await act(async () => loads[1].resolve());
    await settle();
    expect(viewer.sceneManager!.camera.position.toArray()).toEqual([10, 20, 30]);
    expect(flyTo).not.toHaveBeenCalled();
  });

  it("a successful context-loss recovery clears the error and counts as loaded", async () => {
    const el = await mount(<PanoCloudViewer source={SOURCE} locale={en}>{(vp) => <>{vp}<Grab /></>}</PanoCloudViewer>);
    await act(async () => loads[0].reject(new Error("offline")));
    await settle();
    await act(async () => (viewer.sceneManager as unknown as FakeSceneManager).options.onContextLost!());
    await click([...el.querySelectorAll("button")].find((b) => b.textContent === en.viewport.contextLostReload)!);
    await act(async () => loads[1].resolve());
    await settle();
    expect(el.querySelector('[role="alert"]')).toBeNull();
    expect(viewer.loaded).toBe(true);
  });

  it("speaks German by default", async () => {
    const el = await mount(<PanoCloudViewer source={SOURCE}>{(vp) => vp}</PanoCloudViewer>);
    await act(async () => loads[0].reject(new Error("x")));
    await settle();
    expect(el.querySelector('[role="alert"]')!.textContent).toContain("Der Scan konnte nicht geladen werden");
  });
});

describe("onMeasurementChange", () => {
  it("hears changes beside the panels, and a host's own onChange silences neither", async () => {
    const heard = vi.fn();
    await mount(<PanoCloudViewer source={SOURCE} onMeasurementChange={heard}>{(vp) => <>{vp}<Grab /></>}</PanoCloudViewer>);
    const mm = viewer.measurementManager!;
    mm.onChange = () => {}; // a host that assigns it, as before 0.4
    (mm as unknown as { measurements: Map<string, unknown> }).measurements.set("m1", {
      data: { id: "m1", type: "distance", label: "a", points: [], color: "#fff", visible: true, selected: false },
      objects: [],
    });
    await act(async () => mm.rename("m1", "Traufe"));
    expect(heard).toHaveBeenCalledWith([expect.objectContaining({ label: "Traufe" })]);
    expect(viewer.measurementList.map((m) => m.label)).toEqual(["Traufe"]);
  });
});

describe("measuring with the pointer and the keyboard", () => {
  // The snap crosshair and labels draw on a 2D canvas, which happy-dom does not have.
  const ctx2d = new Proxy({} as Record<PropertyKey, unknown>, {
    get: (o, k) => (k in o ? o[k] : () => ({ width: 10 })),
    set: (o, k, v) => ((o[k] = v), true),
  });
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx2d as never);
  });

  /**
   * A viewer measuring on a canvas of `size` px whose scan point at canvas
   * pixel (x, y) has coordinates (x, y, y / 10) — so a pick says where it was taken.
   */
  async function measuring(tool = "measure-distance") {
    const el = await mount(<PanoCloudViewer source={SOURCE} locale={en}>{(vp) => <>{vp}<Grab /></>}</PanoCloudViewer>);
    await act(async () => loads[0].resolve());
    await settle();
    const size = { width: 200, height: 100 };
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(() => ({ left: 0, top: 0, ...size }) as DOMRect);
    const pickPoint = vi.fn((nx: number, ny: number, _window?: number) => {
      const x = Math.round(((nx + 1) / 2) * size.width), y = Math.round(((1 - ny) / 2) * size.height);
      return new THREE.Vector3(x, y, y / 10);
    });
    Object.assign(viewer.sceneManager!, { pickPoint });
    await act(async () => viewer.setActiveTool(tool as never));
    const canvas = el.querySelector<HTMLElement>(".select-none")!;
    const fire = (type: string, x: number, y: number, init: MouseEventInit = {}) =>
      canvas.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: x, clientY: y, ...init }));
    const key = (k: string, type = "keydown", target: EventTarget = window) => {
      const e = new KeyboardEvent(type, { key: k, bubbles: true, cancelable: true });
      target.dispatchEvent(e);
      return e;
    };
    const placed = () => viewer.measurementManager!.activeMeasurement?.points.map((p) => [p.x, p.y]) ?? [];
    return { el, canvas, size, pickPoint, fire, key, placed };
  }

  it("a click right after a move places the point under the click, not the previous preview", async () => {
    const { fire, placed } = await measuring();
    await act(async () => fire("mousemove", 20, 20));
    await settle(); // the throttled snap previews (20, 20)
    await act(async () => {
      fire("mousemove", 150, 70); // and in the same tick, before the next frame:
      fire("click", 150, 70);
    });
    expect(placed()).toEqual([[150, 70]]);
  });

  it("a click with nothing moved since commits the preview without picking again", async () => {
    const { fire, pickPoint, placed } = await measuring();
    await act(async () => fire("mousemove", 40, 30));
    await settle();
    const picks = pickPoint.mock.calls.length;
    let picksAtCommit = -1;
    const add = viewer.measurementManager!.addPoint.bind(viewer.measurementManager!);
    vi.spyOn(viewer.measurementManager!, "addPoint").mockImplementation((p) => ((picksAtCommit = pickPoint.mock.calls.length), add(p)));
    await act(async () => fire("click", 40, 30));
    expect(picksAtCommit, "no second pick before committing").toBe(picks);
    expect(placed()).toEqual([[40, 30]]);
  });

  it("arrow keys nudge the cursor, small mouse jitter keeps the nudge, Enter places the nudged point", async () => {
    const { fire, key, placed } = await measuring("measure-profile");
    await act(async () => fire("mousemove", 40, 30));
    await settle();
    await act(async () => { key("ArrowRight"); key("ArrowRight"); key("ArrowRight"); key("ArrowUp"); });
    await settle();
    await act(async () => fire("mousemove", 41, 31)); // the hand on the mouse
    await settle();
    await act(async () => { key("Enter"); });
    expect(placed()).toEqual([[43, 29]]);
    await act(async () => fire("mousemove", 60, 30)); // a real move takes over
    await settle();
    await act(async () => { key("Enter"); });
    expect(placed()).toEqual([[43, 29], [60, 30]]);
  });

  it("a nudge after the canvas resized picks where the cursor is on the new canvas", async () => {
    const { fire, key, size, pickPoint } = await measuring();
    await act(async () => fire("mousemove", 40, 30));
    await settle();
    Object.assign(size, { width: 400, height: 200 });
    await act(async () => { key("ArrowRight"); });
    await settle();
    const [nx, ny] = pickPoint.mock.calls[pickPoint.mock.calls.length - 1];
    expect(((nx + 1) / 2) * 400).toBeCloseTo(41);
    expect(((1 - ny) / 2) * 200).toBeCloseTo(30);
  });

  it("leaves keys alone that a focused control already handled", async () => {
    const { el, fire, key, pickPoint } = await measuring();
    await act(async () => fire("mousemove", 40, 30));
    await settle();
    const control = document.createElement("button");
    control.addEventListener("keydown", (e) => e.preventDefault()); // a Radix tab / slider
    el.appendChild(control);
    const picks = pickPoint.mock.calls.length;
    await act(async () => { key("ArrowRight", "keydown", control); key("Alt", "keydown", control); });
    await settle();
    expect(pickPoint.mock.calls.length).toBe(picks);
  });

  it("Alt is precision mode only over the canvas, and ends when the window loses focus", async () => {
    const { fire, key, pickPoint } = await measuring();
    expect(key("Alt").defaultPrevented, "Alt off the canvas stays the browser's").toBe(false);
    key("Alt", "keyup");
    await act(async () => fire("mousemove", 40, 30));
    await settle();
    let e!: KeyboardEvent;
    await act(async () => { e = key("Alt"); });
    await settle();
    expect(e.defaultPrevented).toBe(true);
    expect(pickPoint.mock.calls[pickPoint.mock.calls.length - 1][2]).toBe(5);
    await act(async () => { window.dispatchEvent(new Event("blur")); });
    await settle();
    expect(pickPoint.mock.calls[pickPoint.mock.calls.length - 1][2]).toBe(63);
  });

  it("a double-click with Alt aims at the point under the cursor", async () => {
    const { fire, pickPoint } = await measuring();
    await act(async () => fire("dblclick", 40, 30, { altKey: true }));
    expect(pickPoint.mock.calls[pickPoint.mock.calls.length - 1][2]).toBe(5);
  });

  it("feeds the loupe the point a click places, and the readout shows it", async () => {
    const { el, fire, key } = await measuring("measure-height");
    const setSnap = vi.spyOn(FakeMagnifier.prototype, "setSnap");
    await act(async () => fire("mousemove", 40, 30));
    await settle();
    expect(setSnap).toHaveBeenLastCalledWith(new THREE.Vector3(40, 30, 3), "point", false, expect.any(String));
    await act(async () => { key("Enter"); });
    await act(async () => fire("mousemove", 90, 80));
    await settle();
    const readout = el.querySelector("[data-pcv-loupe-readout]")!;
    expect(readout.textContent).toContain(`${en.viewport.loupeHeight} 8.00 m`);
    expect(readout.textContent).toContain(`${en.viewport.loupeHeightDiff} 5.00 m`); // |Δz|, not the 3D distance
  });
});
