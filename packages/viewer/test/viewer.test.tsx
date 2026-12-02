// @vitest-environment happy-dom
// The drop-in component's defaults, mounted in happy-dom. The render prop
// leaves the viewport out, so no WebGL is needed.
import { describe, expect, it, vi } from "vitest";
import { PanoCloudViewer } from "../src/components/pano-cloud-viewer";
import { render, SOURCE } from "./render";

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
