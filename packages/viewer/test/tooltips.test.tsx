// @vitest-environment happy-dom
// Icon-only buttons name themselves in a tooltip on keyboard focus and mouse
// hover, never on touch or a focus a script moved (#22, smaug decision 152).
import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PanoCloudViewer } from "../src/components/pano-cloud-viewer";
import { MinimalLayout, ViewLayout, WorkstationLayout } from "../src/layouts";
import { en } from "../src/i18n/en";
import { loads } from "./fake-core";
import { click, render, SOURCE, WITH_PANORAMA } from "./render";

vi.mock("@der-ort/pano-cloud-viewer-core", async (importOriginal) => (await import("./fake-core")).fakeCore(importOriginal));

async function settle() {
  for (let i = 0; i < 5; i++) await act(async () => new Promise((r) => setTimeout(r, 0)));
}

const storeys = { storeys: [{ index: 0, elevation: 0 }, { index: 1, elevation: 3, name: "OG" }], offsetAbove: 2 };

/** Mounts, lets the lazy Viewport start the load, and finishes it (the storey rail waits for it). */
async function mount(ui: React.ReactElement) {
  const el = await render(ui, { files: WITH_PANORAMA });
  for (let i = 0; i < 200 && loads.length === 0; i++) await settle();
  await act(async () => loads[0]?.resolve());
  await settle();
  return el;
}

afterEach(() => {
  loads.length = 0;
  Object.defineProperty(document, "fullscreenElement", { value: null, configurable: true });
});

const pcv = (el: HTMLElement) => el.querySelector<HTMLElement>(".pcv")!;
const tip = (el: HTMLElement) => pcv(el).querySelector('[role="tooltip"]')?.textContent ?? null;
const byLabel = (el: HTMLElement, label: string) => el.querySelector<HTMLElement>(`button[aria-label="${label}"]`)!;

/** What a sighted person reads on the button: no letters means the icon (or a storey number) has to say it. */
function iconOnly(b: HTMLElement): boolean {
  const copy = b.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('[class~="hidden"]').forEach((n) => n.remove()); // text shown only on wide screens
  return !/\p{L}/u.test(copy.textContent ?? "");
}

async function tab(b: HTMLElement) {
  await act(async () => {
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
    b.focus();
  });
}
async function blur(b: HTMLElement) {
  await act(async () => b.blur());
}

/** Tab-focuses every icon-only button; returns how many and the ones that fail. */
async function scan(el: HTMLElement, seen: Set<string>) {
  const misses: string[] = [];
  for (const b of [...el.querySelectorAll<HTMLElement>("button")].filter(iconOnly)) {
    const name = b.getAttribute("aria-label");
    seen.add(name ?? b.outerHTML.slice(0, 80));
    await tab(b);
    const shown = tip(el);
    const problem = !name ? "no aria-label"
      : b.hasAttribute("title") ? "a native title as well"
      : shown !== name ? `tooltip ${JSON.stringify(shown)}`
      : b.hasAttribute("aria-describedby") ? "aria-describedby repeats the name"
      : null;
    if (problem) misses.push(`${name ?? b.outerHTML.slice(0, 80)}: ${problem}`);
    await blur(b);
  }
  return misses;
}

describe("icon-only buttons", () => {
  it("every one in the layouts shows its name on keyboard focus, inside the .pcv root", async () => {
    const seen = new Set<string>();
    const misses: string[] = [];

    // WorkspaceLayout, every sidebar tab, with a section box so the clip rows show.
    const ws = await mount(<PanoCloudViewer source={SOURCE} locale={en} storeys={storeys} />);
    misses.push(...await scan(ws, seen));
    for (const label of [en.sidebar.tabPanoramas, en.sidebar.tabScene, en.sidebar.tabMeasurements, en.sidebar.tabScenes]) {
      await click(byLabel(ws, label));
      if (label === en.sidebar.tabScene) await click(byLabel(ws, en.toolRail.drawClipBox));
      misses.push(...await scan(ws, seen));
    }
    await click(byLabel(ws, en.toolbar.settings));
    misses.push(...await scan(ws, seen));
    loads.length = 0;

    // MinimalLayout, with a measuring tool on (magnifier and cancel show then).
    const min = await mount(<PanoCloudViewer source={SOURCE} locale={en} storeys={storeys}>{(vp) => <MinimalLayout viewport={vp} />}</PanoCloudViewer>);
    await click(byLabel(min, en.toolRail.measureDistance));
    misses.push(...await scan(min, seen));
    loads.length = 0;

    // ViewLayout.
    const view = await mount(<PanoCloudViewer source={SOURCE} locale={en} storeys={storeys}>{(vp) => <ViewLayout viewport={vp} />}</PanoCloudViewer>);
    misses.push(...await scan(view, seen));
    loads.length = 0;

    // WorkstationLayout.
    const ws2 = await mount(<PanoCloudViewer source={SOURCE} locale={en}>{(vp) => <WorkstationLayout viewport={vp} />}</PanoCloudViewer>);
    misses.push(...await scan(ws2, seen));

    expect(misses).toEqual([]);
    // Integrity floor: the scan reached the buttons, not an empty page.
    expect(seen.size, [...seen].join(", ")).toBeGreaterThanOrEqual(45);
    for (const name of [en.viewport.fullscreen, en.storeys.whole, en.toolRail.measureDistance, en.toolbar.navOrbitTitle, en.sidebar.collapse]) {
      expect(seen, name).toContain(name);
    }
  });

  it("toolbar buttons are at least 32 px square (the sidebar's row buttons excepted)", async () => {
    // Tailwind's spacing step is 4 px: 8 = 32 px.
    const side = (cls: string, axis: "w" | "h") =>
      Math.max(0, ...[...cls.matchAll(new RegExp(`(?:^|\\s)(?:min-)?(?:${axis}|size)-(\\d+(?:\\.5)?)(?=\\s|$)`, "g"))].map((m) => Number(m[1])));
    const small: string[] = [];
    for (const ui of [
      <PanoCloudViewer key="w" source={SOURCE} locale={en} storeys={storeys} />,
      <PanoCloudViewer key="m" source={SOURCE} locale={en} storeys={storeys}>{(vp) => <MinimalLayout viewport={vp} />}</PanoCloudViewer>,
      <PanoCloudViewer key="v" source={SOURCE} locale={en} storeys={storeys}>{(vp) => <ViewLayout viewport={vp} />}</PanoCloudViewer>,
    ]) {
      const el = await mount(ui);
      loads.length = 0;
      for (const b of [...el.querySelectorAll<HTMLElement>("button")].filter(iconOnly)) {
        if (b.closest("[data-pcv-sidebar] .overflow-hidden")) continue; // the panels' list rows
        if (side(b.className, "w") < 8 || side(b.className, "h") < 8) small.push(b.getAttribute("aria-label") ?? b.outerHTML.slice(0, 80));
      }
    }
    expect(small).toEqual([]);
  });
});

describe("the fullscreen toggle's tooltip", () => {
  const fullscreen = async () => {
    const el = await mount(<PanoCloudViewer source={SOURCE} locale={en} />);
    return { el, button: byLabel(el, en.viewport.fullscreen) };
  };

  it("shows on Tab focus, in the .pcv root, and does not describe the button by its own name", async () => {
    const { el, button } = await fullscreen();
    expect(tip(el)).toBeNull();
    await tab(button);
    expect(tip(el)).toBe(en.viewport.fullscreen);
    expect(pcv(el).contains(pcv(el).querySelector('[role="tooltip"]'))).toBe(true);
    expect(button.hasAttribute("aria-describedby")).toBe(false);
    expect(button.hasAttribute("title")).toBe(false);
    await blur(button);
    expect(tip(el)).toBeNull();
  });

  it("not on a focus a script moved there (a dialog's autofocus, a closed menu)", async () => {
    const { el, button } = await fullscreen();
    await act(async () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "a", bubbles: true })));
    await act(async () => button.focus());
    expect(tip(el)).toBeNull();
  });

  it("not on a touch tap", async () => {
    const { el, button } = await fullscreen();
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true })); // armed, then the tap
      button.dispatchEvent(new PointerEvent("pointerdown", { pointerType: "touch", bubbles: true }));
      button.focus();
      button.dispatchEvent(new PointerEvent("pointermove", { pointerType: "touch", bubbles: true }));
      button.dispatchEvent(new PointerEvent("pointerup", { pointerType: "touch", bubbles: true }));
    });
    await act(async () => new Promise((r) => setTimeout(r, 900)));
    expect(tip(el)).toBeNull();
  });

  it("on a mouse hover", async () => {
    const { el, button } = await fullscreen();
    await act(async () => button.dispatchEvent(new PointerEvent("pointermove", { pointerType: "mouse", bubbles: true })));
    await act(async () => new Promise((r) => setTimeout(r, 900)));
    expect(tip(el)).toBe(en.viewport.fullscreen);
  });

  it("the first Esc closes only the tooltip, the second leaves fullscreen", async () => {
    HTMLElement.prototype.requestFullscreen = undefined as never; // fill the window: Esc is ours to handle
    const { el, button } = await fullscreen();
    await click(button);
    expect(pcv(el).dataset.pcvFullscreen).toBe("true");
    const exit = byLabel(el, en.viewport.exitFullscreen);
    await tab(exit);
    expect(tip(el)).toBe(en.viewport.exitFullscreen);
    const esc = () => act(async () => exit.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })));
    await esc();
    expect(tip(el)).toBeNull();
    expect(pcv(el).dataset.pcvFullscreen).toBe("true");
    await esc();
    expect(pcv(el).dataset.pcvFullscreen).toBeUndefined();
  });
});
