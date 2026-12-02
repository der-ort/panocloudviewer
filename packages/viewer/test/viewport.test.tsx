// @vitest-environment happy-dom
// The Viewport's own behaviour, on the WebGL-free core of fake-core.ts.
import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CameraAnimator } from "@der-ort/pano-cloud-viewer-core";
import { PanoCloudViewer } from "../src/components/pano-cloud-viewer";
import { useViewer } from "../src/providers/viewer-provider";
import { loads } from "./fake-core";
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
