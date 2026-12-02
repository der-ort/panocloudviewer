// Where the runtime-loaded engines come from: jsDelivr by default (as up to
// 0.3), or the host's own copies under one base path.
import { afterEach, describe, expect, it, vi } from "vitest";
import { assetUrl, setAssetBase } from "../src/assets";

afterEach(() => setAssetBase(null));

describe("assetUrl", () => {
  it("defaults to the CDN URLs the package always used", () => {
    expect(assetUrl("pannellumJs")).toBe("https://cdn.jsdelivr.net/npm/pannellum@2.5.6/build/pannellum.js");
    expect(assetUrl("pannellumCss")).toBe("https://cdn.jsdelivr.net/npm/pannellum@2.5.6/build/pannellum.css");
    expect(assetUrl("psvEsm")).toBe("https://cdn.jsdelivr.net/npm/@photo-sphere-viewer/core@5/+esm");
    expect(assetUrl("psvCss")).toBe("https://cdn.jsdelivr.net/npm/@photo-sphere-viewer/core@5/index.css");
    expect(assetUrl("mp4Muxer")).toBe("https://cdn.jsdelivr.net/npm/mp4-muxer@5/+esm");
  });

  it("serves every one from the host's base, in the platform's vendor layout", () => {
    setAssetBase("/vendor/");
    expect(assetUrl("pannellumJs")).toBe("/vendor/pannellum/pannellum.js");
    expect(assetUrl("pannellumCss")).toBe("/vendor/pannellum/pannellum.css");
    expect(assetUrl("psvEsm")).toBe("/vendor/psv/core.mjs");
    expect(assetUrl("psvCss")).toBe("/vendor/psv/core.css");
    expect(assetUrl("mp4Muxer")).toBe("/vendor/mp4-muxer.mjs");
  });
});

describe("setAssetBase(\"\")", () => {
  it("warns once and keeps the CDN", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    setAssetBase("");
    setAssetBase("");
    expect(assetUrl("mp4Muxer")).toBe("https://cdn.jsdelivr.net/npm/mp4-muxer@5/+esm");
    expect(warn).toHaveBeenCalledOnce();
  });
});
