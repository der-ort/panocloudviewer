# Changelog

Releases of `@der-ort/pano-cloud-viewer` and `@der-ort/pano-cloud-viewer-core` (versioned together). Before 0.4.0 the commit log was the only record.

## 0.5.1

Icon-only buttons say what they do to a keyboard, not only to a mouse (#22, the SMAAG platform's decision 152).

### Changed

- Every icon-only button in the layouts (both toolbars, the tool rail, the view-mode corner, the storey rail including "whole building", the sidebar's tabs and icon buttons, the clip toolbar, the close buttons of the overlays, the sidebar handles) shows its name in a tooltip on mouse hover and on keyboard focus (Tab or an arrow key), not on a touch tap and not on a focus a script moved (a dialog's autofocus, focus coming back after a menu closes). The tooltip text is the button's `aria-label`; no `aria-describedby` repeats it, and the native `title` is gone (a keyboard never sees it, and it drew a second bubble).
- The first Esc on an open tooltip closes only the tooltip; the second does what Esc did before (leaving fullscreen, closing a dialog).
- Tooltips portal into the `.pcv` root, so they follow the theme and show in fullscreen.
- Toolbar icon buttons are at least 32 × 32 px (the main toolbar's were about 26 × 22, the tool rail's small ones 28); the icons keep their size. The view-mode corner and the storey rail stay at 44 px.
- The toolbar's navigation and projection buttons have a name (`aria-label`) and `aria-pressed`; the sidebar rows' delete buttons show when focused by keyboard, not only on hover.

### New

- `IconButton` (`label`: its name and tooltip) and `Tip` (a tooltip around any one trigger) from the package root, for a host's own icon buttons inside the viewer. `TooltipProvider` now marks its subtree so `Tip`s share one delay; `PanoCloudViewer` has one at the root.

## 0.5.0

The picking magnifier shows where you are and exactly which point a click places.

### Migration

- **`ViewerLocale` has new required keys**: `viewport.loupeHeight`, `viewport.loupeDistance`, `viewport.loupeHeightDiff`, `viewport.loupeNoPoint`, `viewport.loupePlane`, `viewport.loupePrecise`, `viewport.loupePreciseHint`. A host with its own locale object adds them, or builds it with `createLocale(en, { … })`.
- **The loupe is bigger and magnifies less**: 240 px at about ×3 (was 180 px at ×8). It now shows the whole 63 px pick window plus a margin, so the snapped point is always inside it.

### Changed

- The loupe marks the snapped point (the one a click commits) with a ring in the measurement colour and a line from the cursor; an orange X when there is no scan point and a click places a point on the target plane, a red X when a click places nothing. The pick window is drawn as a square.
- Points in the loupe are scaled by √zoom instead of ×zoom: surfaces and edges read as such instead of a few large blobs.
- The loupe and its readout stay left of an open sidebar (`insetRect(cx, cy, W, H, rightInset)`).
- No camera clone per frame; the loupe pass restores the renderer, point sizes and hidden objects even when a render throws.
- A measuring click that comes before the throttled snap has run (a move and a click in the same frame, a camera still settling) picks at the click instead of committing the previous preview.

### New

- **Precision mode**: hold **Alt** while measuring and the pick takes the point under the cursor (5 px window) instead of the nearest one within 63 px. The loupe shows the smaller window and ring.
- **Arrow keys** move the measuring cursor by one pixel; **Enter** places the point there (the same path as a click, precision honoured). Mouse moves under 2 px keep a nudge (a hand resting on the mouse); a larger move takes over. The nudged cursor is re-measured against the canvas size on every key, so a resize in between does not shift it.
- Alt, the arrows and Enter act only while the cursor is over the canvas and leave keys alone that a focused control already handled; precision mode ends when the window loses focus.
- A readout just outside the loupe (under it, above it near the bottom edge, so it never covers the pick window): the height of the point a click places, the distance from the last placed point (for the height tool the height difference), and the state (precise / no point / plane, with the key hints).
- A double-click with Alt held aims at the point under the cursor too.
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
