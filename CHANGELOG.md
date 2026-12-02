# Changelog

Releases of `@der-ort/pano-cloud-viewer` and `@der-ort/pano-cloud-viewer-core` (versioned together). Before 0.4.0 the commit log was the only record.

## 0.5.0

The picking magnifier shows where you are and exactly which point a click places.

### Migration

- **`ViewerLocale` has new required keys**: `viewport.loupeHeight`, `viewport.loupeDistance`, `viewport.loupeNoPoint`, `viewport.loupePlane`, `viewport.loupePrecise`, `viewport.loupePreciseHint`. A host with its own locale object adds them, or builds it with `createLocale(en, { … })`.
- **The loupe is bigger and magnifies less**: 240 px at about ×3 (was 180 px at ×8). It now shows the whole 63 px pick window plus a margin, so the snapped point is always inside it.

### Changed

- The loupe marks the snapped point (the one a click commits) with a ring in the measurement colour and a line from the cursor; an orange X when there is no scan point and a click places a point on the target plane, a red X when a click places nothing. The pick window is drawn as a square.
- Points in the loupe are scaled by √zoom instead of ×zoom: surfaces and edges read as such instead of a few large blobs.
- The loupe and its readout stay left of an open sidebar (`insetRect(cx, cy, W, H, rightInset)`).
- No camera clone per frame.
- A measuring click that comes before the throttled snap has run (a move and a click in the same frame, a camera still settling) picks at the click instead of committing the previous preview.

### New

- **Precision mode**: hold **Alt** while measuring and the pick takes the point under the cursor (5 px window) instead of the nearest one within 63 px. The loupe shows the smaller window and ring.
- **Arrow keys** move the measuring cursor by one pixel.
- A readout on the loupe: the height of the point a click places, the distance from the last placed point, and the state (precise / no point / plane).
- Core: `PICK_WINDOW`, `PRECISE_PICK_WINDOW`, `pickWindowSize`, `MAGNIFIER_SIZE`, `MAGNIFIER_CROP`, `MAGNIFIER_ZOOM`, `magnifierCrop`, `insetRect`, `projectToInset`, `SnapKind`; `SceneManager.pickPoint(nx, ny, windowPx?)`; `MagnifierRenderer.setSnap()` and `rightInset`.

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
