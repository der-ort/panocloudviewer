# Changelog

Releases of `@der-ort/pano-cloud-viewer` and `@der-ort/pano-cloud-viewer-core` (versioned together). Before 0.4.0 the commit log was the only record.

## 0.4.0

The SMAAG platform's viewer behaviour becomes the package's defaults.

### Migration: what changes for a host that passes nothing new

- **`uiScale` defaults to `1`.** It used to follow `devicePixelRatio` (1.15 at DPR ≥ 1.5, 1.25 at DPR ≥ 2). Pass that number yourself to keep the old size; `uiScale={1}` can go.
- **The host's `theme` prop wins on mount.** It used to lose to the in-viewer toggle's stored choice (`localStorage["pcv-theme"]`). Without the prop, the stored choice still applies, else dark.
- **A fullscreen button** appears in WorkspaceLayout's toolbar, MinimalLayout's bar and ViewLayout. It fullscreens the `.pcv` root (`fullscreenTarget="document"` for the page). A host with its own button passes `showFullscreen={false}`.
- **The panorama-engine and mp4-muxer CDN URLs are no longer template literals in the dist.** A host that rewrote them in `node_modules` at install (the platform's `pano-engines.mjs`, the data-prep app's `viewer-vendor.mjs`) finds nothing to rewrite: switch to `assetBase="/vendor"` (same file layout) and drop the rewrite in the same change.
- **`ViewerLocale` has new required keys**: `storeys.group`, `storeys.jump`, `storeys.whole`, `viewport.loadErrorTitle`, `viewport.loadErrorBody`, `viewport.loadErrorRetry`, `viewport.fullscreen`, `viewport.exitFullscreen`, `uiModes.view`. A host with its own locale object adds them, or builds it with `createLocale(en, { … })`.
- **smart-agile.css** carries the platform's WCAG AA tokens: `--input` and `--muted-foreground` darker in light, purple `250 100% 60%`, `--destructive` / `--destructive-foreground` and `--primary-strong` new, fonts from `--font-cabinet-grotesk` / `--font-azeret-mono` when the host publishes them.
- **12px floor**: the six `text-[11px]` labels are `text-xs` (#19).
- **A failed load** shows a localised error with a retry instead of an empty canvas.
- **Measurement changes** reach the panels through `MeasurementManager.addChangeListener`; a host that assigns `onChange` no longer silences them (and no longer needs to chain onto it).

### New, all optional

- Props: `initialView`, `storeys`, `storeyActions`, `panoramas`, `fullscreenTarget`, `showFullscreen`, `onFullscreenChange`, `onLoadError`, `onMeasurementChange`, `assetBase`; `uiMode="view"`.
- Components and hooks: `ViewLayout`, `StoreyRail`, `useFullscreen` (`FullscreenState`, `FullscreenTarget`), `applyScene` (`SceneTarget`, `SceneState`).
- Core: `cutToStorey`, `cutRange`, `validateStoreys`, `CUT_BELOW`, `DEFAULT_OFFSET_ABOVE`, `STOREY_CUT_NAME`; `setAssetBase`, `assetUrl`, `ASSET_PATHS`; `MeasurementManager.addChangeListener`; `PointCloudLoader.load(path, budget, { keepView })`; `ViewerView`; `UiMode` gains `"view"`; `DataProvider` takes `enablePanoramas`.
