// @vitest-environment happy-dom
// The drop-in component's defaults and the layouts' chrome, mounted in happy-dom.
import { describe, expect, it, vi } from "vitest";
import { PanoCloudViewer } from "../src/components/pano-cloud-viewer";
import { act } from "react";
import { WorkspaceLayout } from "../src/components/workspace-layout";
import { MinimalLayout } from "../src/layouts";
import { en } from "../src/i18n/en";
import { setAssetBase } from "@der-ort/pano-cloud-viewer-core";
import { initPannellum } from "../src/components/overlays/pano-engines/pannellum";
import { click, render, SOURCE, unmount, WITH_PANORAMA } from "./render";
import { ViewLayout } from "../src/layouts";
import { useData } from "../src/providers/data-provider";

/** Lets the data fetch and effects finish. */
async function settle() {
  for (let i = 0; i < 5; i++) await act(async () => new Promise((r) => setTimeout(r, 0)));
}

// The layouts mount the Viewport: give it a core without WebGL.
vi.mock("@der-ort/pano-cloud-viewer-core", async (importOriginal) => (await import("./fake-core")).fakeCore(importOriginal));

const root = (el: HTMLElement) => el.querySelector<HTMLElement>(".pcv")!;

describe("uiScale", () => {
  it("is 1 by default, also on a high-DPI screen", async () => {
    vi.stubGlobal("devicePixelRatio", 2);
    const el = await render(<PanoCloudViewer source={SOURCE}>{() => null}</PanoCloudViewer>);
    expect(root(el).style.getPropertyValue("--pcv-scale")).toBe("1");
  });

  it("takes the prop", async () => {
    const el = await render(<PanoCloudViewer source={SOURCE} uiScale={1.25}>{() => null}</PanoCloudViewer>);
    expect(root(el).style.getPropertyValue("--pcv-scale")).toBe("1.25");
  });
});

describe("theme", () => {
  it("the host's theme prop beats a stale in-viewer choice on mount", async () => {
    localStorage.setItem("pcv-theme", "light");
    const el = await render(<PanoCloudViewer source={SOURCE} theme="dark">{() => null}</PanoCloudViewer>);
    expect(root(el).dataset.theme).toBe("dark");
  });

  it("without a theme prop, the person's last choice stays", async () => {
    localStorage.setItem("pcv-theme", "light");
    const el = await render(<PanoCloudViewer source={SOURCE}>{() => null}</PanoCloudViewer>);
    expect(root(el).dataset.theme).toBe("light");
  });

  it("with neither, dark", async () => {
    const el = await render(<PanoCloudViewer source={SOURCE}>{() => null}</PanoCloudViewer>);
    expect(root(el).dataset.theme).toBe("dark");
  });
});

describe("fullscreen", () => {
  const button = (el: HTMLElement, label: string) => el.querySelector<HTMLElement>(`button[aria-label="${label}"]`);

  for (const [name, layout] of [
    ["WorkspaceLayout", () => <WorkspaceLayout />],
    ["MinimalLayout", (vp: React.ReactNode) => <MinimalLayout viewport={vp} />],
  ] as const) {
    it(`${name}: a labelled toggle fullscreens the viewer root, Esc ends it`, async () => {
      const request = vi.fn(async function (this: Element) {
        Object.defineProperty(document, "fullscreenElement", { value: this, configurable: true });
      });
      HTMLElement.prototype.requestFullscreen = request;
      const changes: boolean[] = [];
      const el = await render(
        <PanoCloudViewer source={SOURCE} locale={en} onFullscreenChange={(f) => changes.push(f)}>{(vp) => layout(vp)}</PanoCloudViewer>,
      );
      const on = button(el, "Fullscreen")!;
      expect(on.hasAttribute("title"), "named by its tooltip, not a native title").toBe(false);
      await click(on);
      expect(request.mock.contexts[0]).toBe(root(el));
      expect(root(el).dataset.pcvFullscreen).toBe("true");
      expect(button(el, "Exit fullscreen")).not.toBeNull();

      // Esc: the browser leaves fullscreen on its own.
      Object.defineProperty(document, "fullscreenElement", { value: null, configurable: true });
      await act(async () => document.dispatchEvent(new Event("fullscreenchange")));
      expect(root(el).dataset.pcvFullscreen).toBeUndefined();
      expect(changes).toEqual([true, false]);
    });
  }

  it('fullscreenTarget="document" fullscreens the page', async () => {
    const request = vi.fn(async () => {});
    HTMLElement.prototype.requestFullscreen = request;
    const el = await render(<PanoCloudViewer source={SOURCE} locale={en} fullscreenTarget="document">{(vp) => <MinimalLayout viewport={vp} />}</PanoCloudViewer>);
    await click(button(el, "Fullscreen"));
    expect(request.mock.contexts[0]).toBe(document.documentElement);
  });

  it("German labels", async () => {
    const el = await render(<PanoCloudViewer source={SOURCE}>{(vp) => <MinimalLayout viewport={vp} />}</PanoCloudViewer>);
    expect(button(el, "Vollbild")).not.toBeNull();
  });

  it("every toggle shows keyboard focus", async () => {
    for (const ui of [
      <PanoCloudViewer key="w" source={SOURCE} locale={en} />,
      <PanoCloudViewer key="m" source={SOURCE} locale={en}>{(vp) => <MinimalLayout viewport={vp} />}</PanoCloudViewer>,
      <PanoCloudViewer key="v" source={SOURCE} locale={en} uiMode="view" />,
    ]) {
      const el = await render(ui, { files: WITH_PANORAMA });
      await settle();
      const unfocusable = [...el.querySelectorAll<HTMLElement>(`button[aria-label="Fullscreen"], [data-pcv-view-corner] button`)]
        .filter((b) => !b.className.includes("focus-visible:ring-2"))
        .map((b) => b.getAttribute("aria-label"));
      expect(unfocusable).toEqual([]);
      expect(el.querySelector('button[aria-label="Fullscreen"]')).not.toBeNull();
    }
  });

  it("showFullscreen={false} draws no toggle in any layout", async () => {
    for (const ui of [
      <PanoCloudViewer key="w" source={SOURCE} locale={en} showFullscreen={false} />,
      <PanoCloudViewer key="m" source={SOURCE} locale={en} showFullscreen={false}>{(vp) => <MinimalLayout viewport={vp} />}</PanoCloudViewer>,
      <PanoCloudViewer key="v" source={SOURCE} locale={en} showFullscreen={false} uiMode="view" />,
    ]) {
      const el = await render(ui);
      expect(button(el, "Fullscreen")).toBeNull();
    }
  });

  it("where the browser has no fullscreen, the root fills the window and Esc ends that", async () => {
    HTMLElement.prototype.requestFullscreen = undefined as never;
    const el = await render(<PanoCloudViewer source={SOURCE} locale={en}>{(vp) => <MinimalLayout viewport={vp} />}</PanoCloudViewer>);
    await click(button(el, "Fullscreen"));
    expect(root(el).dataset.pcvFullscreen).toBe("true");
    await act(async () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
    expect(root(el).dataset.pcvFullscreen).toBeUndefined();
  });

  it('with target "document", unmounting leaves fullscreen', async () => {
    HTMLElement.prototype.requestFullscreen = vi.fn(async function (this: Element) {
      Object.defineProperty(document, "fullscreenElement", { value: this, configurable: true });
    });
    const exit = vi.fn(async () => {
      Object.defineProperty(document, "fullscreenElement", { value: null, configurable: true });
    });
    document.exitFullscreen = exit;
    const el = await render(<PanoCloudViewer source={SOURCE} locale={en} fullscreenTarget="document">{(vp) => <MinimalLayout viewport={vp} />}</PanoCloudViewer>);
    await click(button(el, "Fullscreen"));
    await unmount();
    expect(exit).toHaveBeenCalledOnce();
  });
});

describe('uiMode "view"', () => {
  const button = (el: HTMLElement, label: string) => el.querySelector<HTMLElement>(`button[aria-label="${label}"]`);

  it("is the viewport with markers, display settings and fullscreen at the top end, and no tools", async () => {
    const el = await render(<PanoCloudViewer source={SOURCE} locale={en} uiMode="view" />, { files: WITH_PANORAMA });
    await settle();
    const labels = [...el.querySelectorAll("button")].map((b) => b.getAttribute("aria-label"));
    expect(labels).toEqual([en.toolbar.togglePanoramas, en.toolbar.settings, en.viewport.fullscreen]);

    const markers = button(el, en.toolbar.togglePanoramas)!;
    expect(markers.getAttribute("aria-pressed")).toBe("true");
    await click(markers);
    expect(markers.getAttribute("aria-pressed")).toBe("false");

    expect(el.textContent).not.toContain(en.renderingSettings.display);
    await click(button(el, en.toolbar.settings));
    expect(el.textContent).toContain(en.renderingSettings.display);
  });

  it("no panorama toggle on a scan without panoramas", async () => {
    const el = await render(<PanoCloudViewer source={SOURCE} locale={en} uiMode="view" />);
    await settle();
    expect(button(el, en.toolbar.togglePanoramas)).toBeNull();
  });

  it("panoramas={false}: no toggle and no cameras, though the scan has them", async () => {
    let cameras = -1;
    function Count() {
      cameras = useData().cameras.length;
      return null;
    }
    const el = await render(
      <PanoCloudViewer source={SOURCE} locale={en} panoramas={false}>{(vp) => <><ViewLayout viewport={vp} /><Count /></>}</PanoCloudViewer>,
      { files: WITH_PANORAMA },
    );
    await settle();
    expect(button(el, en.toolbar.togglePanoramas)).toBeNull();
    expect(cameras).toBe(0);
  });

  it("children still win", async () => {
    const el = await render(<PanoCloudViewer source={SOURCE} uiMode="view">{() => <p>mine</p>}</PanoCloudViewer>);
    expect(el.querySelectorAll("button")).toHaveLength(0);
    expect(el.textContent).toBe("mine");
  });
});

describe("assetBase", () => {
  it("loads the panorama engine from the host's copy", async () => {
    await render(<PanoCloudViewer source={SOURCE} assetBase="/vendor">{() => null}</PanoCloudViewer>);
    void initPannellum(document.createElement("div"), { name: "p", index: 0, image: "p.jpg" }).catch(() => {});
    expect(document.querySelector<HTMLScriptElement>("#pannellum-js")!.getAttribute("src")).toBe("/vendor/pannellum/pannellum.js");
    expect(document.querySelector<HTMLLinkElement>("#pannellum-css")!.getAttribute("href")).toBe("/vendor/pannellum/pannellum.css");
    setAssetBase(null);
  });
});
