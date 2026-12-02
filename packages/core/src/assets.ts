/**
 * The code the viewer loads at runtime, in the browser, instead of bundling:
 * the two panorama engines and the MP4 muxer. By default from jsDelivr; a host
 * that serves its own copies (no third-party requests, a strict CSP, an
 * offline app) points every one at them with {@link setAssetBase} — or the
 * `assetBase` prop of `<PanoCloudViewer>`.
 */
const PANNELLUM = "https://cdn.jsdelivr.net/npm/pannellum@2.5.6/build";
const PSV = "https://cdn.jsdelivr.net/npm/@photo-sphere-viewer/core@5";

const CDN = {
  pannellumJs: `${PANNELLUM}/pannellum.js`,
  pannellumCss: `${PANNELLUM}/pannellum.css`,
  /** jsDelivr's `+esm` build inlines PSV's own three, so it never meets the viewer's. */
  psvEsm: `${PSV}/+esm`,
  psvCss: `${PSV}/index.css`,
  mp4Muxer: "https://cdn.jsdelivr.net/npm/mp4-muxer@5/+esm",
};

export type AssetName = keyof typeof CDN;

/**
 * The files under an asset base. `psv/core.mjs` must be a browser-ready ESM
 * bundle with three inlined (what jsDelivr's `+esm` serves), not the npm
 * package's entry, whose bare `three` import a browser cannot resolve.
 */
export const ASSET_PATHS: Record<AssetName, string> = {
  pannellumJs: "pannellum/pannellum.js",
  pannellumCss: "pannellum/pannellum.css",
  psvEsm: "psv/core.mjs",
  psvCss: "psv/core.css",
  mp4Muxer: "mp4-muxer.mjs",
};

let base: string | null = null;
let warnedEmpty = false;

/**
 * Load the engines from `base` in the {@link ASSET_PATHS} layout: an absolute
 * URL (`"https://assets.example.org/pcv"`) or a root-relative path
 * (`"/vendor"`). `null` goes back to the CDN; `""` too, with a warning (it is
 * almost always a missing environment variable). Set it before the first
 * panorama opens or video records: a module that has loaded stays loaded.
 */
export function setAssetBase(next: string | null | undefined): void {
  if (next === "" && !warnedEmpty) {
    warnedEmpty = true;
    console.warn("[pano-cloud-viewer] assetBase is empty: loading the panorama engines from the CDN");
  }
  base = next ? next.replace(/\/+$/, "") : null;
}

/** Where `name` loads from now. */
export function assetUrl(name: AssetName): string {
  return base === null ? CDN[name] : `${base}/${ASSET_PATHS[name]}`;
}
