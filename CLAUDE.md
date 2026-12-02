# PanoCloudViewer

Embeddable React component library for viewing Potree 2.0 point clouds and 360° panoramic images.
Package names: `@der-ort/pano-cloud-viewer` (React UI) · `@der-ort/pano-cloud-viewer-core` (headless engine)

---

## Two-Package Architecture

The library is split into two packages:

| Package | Role |
|---|---|
| `@der-ort/pano-cloud-viewer-core` | Headless engine: Three.js manager classes, data adapters, shared types, format helpers. Zero React / UI dependencies. Lives in `packages/core/`. |
| `@der-ort/pano-cloud-viewer` | React UI: providers, hooks, shadcn-style components, layouts, themes, i18n. Depends on core. Lives in `packages/viewer/`. |

`packages/viewer` bundles core into its `dist` at build time (`tsup noExternal` + `dts.resolve`), so the prebuilt artifact is self-contained — consumers never resolve core separately. The package is consumed as a git dependency:
```json
"@der-ort/pano-cloud-viewer": "github:der-ort/panocloudviewer&path:packages/viewer"
```

---

## Monorepo Structure

```
packages/core/          → Headless engine (no React, no UI)
  src/
    core/               → Manager classes (SceneManager, PointCloudLoader, etc.)
    data/               → FileSourceAdapter and implementations
    format.ts           → Format helper functions
    types.ts            → All exported TypeScript types
    index.ts            → Core public exports

packages/viewer/        → React UI library
  src/
    components/         → React UI components
      toolbar/          → MainToolbar, ViewControls, DisplayControls, MeasureTools, SectionTools, ExportTools, ToolRail
      sidebar/          → Sidebar, LayersPanel, PanoPanel, ScenePanel, MeasurementsPanel, ClassificationPanel, ScenesPanel
      overlays/         → PanoViewer (+ pano-engines/), AboutDialog, RenderingSettings, DisplaySettingsDialog
      pano-cloud-viewer.tsx  → Root drop-in component
      viewport.tsx           → Three.js wiring component
      workspace-layout.tsx   → Default shell layout (toolbar + viewport + sidebar)
    hooks/              → Action hooks: useNavigationActions, useMeasurementActions, useClipActions, etc.
    layouts/            → MinimalLayout, WorkstationLayout, FloatingPalette, CollapsibleSidebar
    providers/          → React context providers
    i18n/               → ViewerLocale, en, de, LocaleProvider
    themes/             → CSS custom property themes (base.css, smart-agile.css)
    lib/                → Utilities (cn)
    index.ts            → Public exports (re-exports everything from core + viewer UI)

apps/web/               → Next.js demo / documentation site
apps/electron/          → Electron desktop wrapper
docs/                   → Documentation (Markdown + VitePress)
```

---

## Commands

```sh
pnpm install                                          # Install all dependencies
pnpm build                                            # Build everything
pnpm dev                                              # Run Next.js dev server (apps/web)
pnpm --filter @der-ort/pano-cloud-viewer build        # Build viewer library only
pnpm build:web                                        # Build Next.js static export → apps/web/out/
pnpm lint                                             # TypeScript check across all packages
pnpm --filter @der-ort/pano-cloud-viewer-core test     # Headless vitest for the core managers (CI also diffs a fresh dist build)
pnpm --filter @der-ort/pano-cloud-viewer test          # Locale completeness (German translates every key) and number format
```

---

## Architecture: Three-Layer Model

```
┌─────────────────────────────────────────────────────┐
│  LAYER 1 — React / Provider  (packages/viewer)      │
│  ViewerProvider · DataProvider · ThemeProvider      │
│  LocaleProvider                                     │
│  Holds UI state; stores manager refs after init     │
├─────────────────────────────────────────────────────┤
│  LAYER 2 — Manager Classes  (packages/core)         │
│  SceneManager · PointCloudLoader · CameraAnimator   │
│  MarkerManager · MeasurementManager · ClipManager   │
│  ExportManager · PresentationManager                │
│  AxisGizmo · MagnifierRenderer                      │
│  Instantiated inside Viewport; passed up via setters│
├─────────────────────────────────────────────────────┤
│  LAYER 3 — Renderer / WebGL                         │
│  THREE.WebGLRenderer · potree-core · OrbitControls  │
│  TransformControls                                  │
└─────────────────────────────────────────────────────┘
```

**Layer 1 (Provider/React)**: Holds all UI state with `useState`. Providers expose their values through React context. Manager instances (layer 2) are stored *in React state as refs* after Viewport initialises them — this lets toolbar and sidebar components call manager methods without prop-drilling.

**Layer 2 (Managers)**: Plain TypeScript classes in `packages/core` that own Three.js objects and implement all 3D logic. They know nothing about React. They call back into React state via callback props (e.g. `onChange`, `onFpsUpdate`) rather than importing context directly.

**Layer 3 (Three.js / WebGL)**: The raw rendering stack — `THREE.WebGLRenderer`, `potree-core`'s octree streaming, and the Three.js controls.

---

## Manager Classes

All manager classes live in `packages/core/src/core/` and are exported from both `@der-ort/pano-cloud-viewer-core` and (via re-export) `@der-ort/pano-cloud-viewer`.

### `SceneManager` (`packages/core/src/core/scene-manager.ts`)
Central Three.js scene, camera, renderer, and animation loop.

- **Constructor**: `{ canvas, onFpsUpdate?, onPointsUpdate? }` — creates Scene, PerspectiveCamera, WebGLRenderer, OrbitControls, lights, ResizeObserver.
- **`start()`**: Starts `requestAnimationFrame` loop. Each frame: explicit clear → updates active controls → calls `potree.updatePointClouds()` → fires pre-render frame callbacks → renders → resets scissor/viewport → fires post-render callbacks → counts FPS.
- **`setNavigationMode(mode)`**: Switches between `"orbit"`, `"free"`, `"pan"` by reconfiguring the single `OrbitControls` (mouse-button map + `maxPolarAngle`). Orbit = CAD turntable; Free = Blender-ish (rotate on left+middle); Pan = map/top-down (left-drag pans, `maxPolarAngle=π/2.05`). `zoomToCursor=true` and damping throughout.
- **`setProjection(mode)`**: Switches between `"perspective"` and `"orthographic"`. Orthographic uses a synced ortho camera derived from the perspective camera's FOV each frame.
- **`addPostRenderCallback(cb)` / `removePostRenderCallback(cb)`**: Register callbacks that run after the main render (used by `AxisGizmo` and `MagnifierRenderer` for their corner overlay passes).
- **`addFrameCallback(cb)` / `removeFrameCallback(cb)`**: Register arbitrary callbacks run every frame before render.
- **`getActiveCamera()`**: The camera the scene is actually rendered with — the synced ortho camera in orthographic mode, else the perspective camera. **Picking/raycasting/magnifier MUST use this** (not `camera`) so screen rays and the GPU pick match the displayed projection (perspective rays diverge, ortho rays are parallel). In the ortho render pass, `sizeAttenuation:false` sprites (measurement labels/dots, marker labels) are temporarily scaled by the camera distance and restored — three skips its perspective `-mvPosition.z` screen-size multiply under an ortho camera, so without this they collapse to ~invisible.
- **`fitToBox(box)`**: Positions camera to frame a bounding box.
- **`raycast(nx, ny, objects)`**: Screen-space raycast returning `THREE.Intersection[]`.
- **`dispose()`**: Cancels animation, disconnects ResizeObserver, disposes renderer, forces the context loss (unless already lost) after removing its own context-loss listeners, so a deliberate release is never reported as a loss.
- **WebGL context loss**: listens for `webglcontextlost` (with `preventDefault()`, which is what lets the browser fire `webglcontextrestored`) and `webglcontextrestored`; reports them through the `onContextLost` / `onContextRestored` constructor options and the `contextLost` getter. The frame loop does nothing while the context is lost. **`restoreContext(timeoutMs = 5000): Promise<boolean>`** asks for the context back (`WEBGL_lose_context.restoreContext()`, fetched while the context was alive — `getExtension` returns null once lost) and resolves `true` when restored, `false` on timeout. Only a context lost through `loseContext()` can be asked back; after a real GPU loss the browser restores it on its own or not at all.
- **Key fields**: `scene`, `camera`, `renderer`, `controls`, `potree` (set after lazy import), `pointClouds[]`, `flySpeed`.
- **Provider state written**: FPS via `onFpsUpdate` callback → `setFps` (published to the fps subscription store, NOT React state — see `useFps()`).

### `PointCloudLoader` (`core/point-cloud-loader.ts`)
Loads Potree 2.0 point clouds via `potree-core`.

- **`load(metadataPath, pointBudget?, { keepView? })`**: `keepView` keeps the current camera even though it did not move (a host's opening view, set before the call). Lazy-imports `potree-core`, calls `potree.loadPointCloud()` with a `requestManager` built from the `FileSourceAdapter`. Detects RGB attribute in `metadata.json` and sets appropriate `PointColorType`. Sets `outputColorEncoding=1` (see Color Rendering section). Fits camera to world box — **unless the camera moved while the scan loaded** (pose compared with the one at the call, before the first await): a shared view link, a restored scene or the person set a view, and it wins. **`keptView`** says which happened (`true` = the fit was skipped); the Viewport then skips its auto-frame onto `coreBox` too. Point size and colour are reset to the defaults on every load, so a saved display state is applied after it resolves. **Budget**: when `pointBudget` is omitted, it is **derived from the cloud's total point count** via `calcOptimalBudget(metadata.points)`, capped at `MAX_AUTO_BUDGET` (6 M). The applied value is exposed as `loader.appliedBudget`; the Viewport syncs it back into React state (`setPointBudget`) after load so sliders/status show the real number. An explicit `config.pointBudget` passes through unchanged.
- **`setColorMode(mode)`**: Switches `PointColorType` on all loaded materials. Always re-applies `outputColorEncoding=1` after switching to preserve the gamma fix.
- **`setPointBudget(budget)`**: Sets `potree.pointBudget`.
- **`setPointSize(size)` / `setPointShape(shape)` / `setPointSizeType(type)`**: Direct material property setters.
- **`readMetadata(path)`**: Returns `PointCloudMetadata | null`.
- **`static calcOptimalBudget(totalPoints)`**: Heuristic budget (30% / 15% / 8% of total depending on size), floored at 500K, never above the cloud's own total, and **capped at `PointCloudLoader.MAX_AUTO_BUDGET` (6 M)** — 8% of an 870 M-point scan overran a laptop GPU. An explicit budget (the sliders) can go higher. The three budget sliders (Settings panel, toolbar, workstation palette) scale their `max` to `metadata.points` via the shared `budgetSliderRange()` helper in viewer `lib/utils`.
- **`worldBox`**: `THREE.Box3` of the loaded cloud in world space, available post-load.
- **`hasRgbData`**: `boolean` getter.
- **`ColorMode` export**: `"rgb" | "height" | "intensity" | "intensity_gradient" | "classification" | "return_number" | "source"`

### `CameraAnimator` (`core/camera-animator.ts`)
Smooth camera fly-to animations, no external tween library.

- **`flyTo({ position, target, up?, duration?, easing? })`**: Animates camera position + OrbitControls target (and lerps the camera **`up`** when given) over `duration` ms (default 800). `easing`: `"smooth"` (quartic ease-out, default) / `"linear"` / `"easeInOut"`. Cancels any in-progress animation. Returns `Promise<void>`. **Passing `up` is what stops scene restores from tilting** — the view-preset buttons change `camera.up` (e.g. top → `(0,1,0)`), so a saved scene must restore its own up or OrbitControls reconstructs orientation with the wrong up.
- **`flyToCamera(camPos, yawDeg, offset, duration)`**: Convenience method — positions camera `offset` units behind a panorama marker and looks at it.
- **`cancel()`**: Cancels in-progress animation.

### `ClipManager` (`core/clip-manager.ts`)
Manages multiple named axis-aligned clip boxes with TransformControls support.

- **`addBox(box, name?)`**: Adds a `ClipBoxEntry`, creates a `Box3Helper` outline in the scene (black while deselected), applies clipping to all point clouds. Returns the entry. A selected box shows **all handle sets simultaneously** with **no mode switching**: (1) **scaling** = 6 face-mounted **axis arrows** (`FaceHandleController`, shaft+cone per face, invisible grab-sphere hitbox, a fixed **52 px on screen** at any box size and distance — sized to the box diagonal they grew into blobs over a room-sized box, and a fixed world-size cap made them invisible on site-scale boxes); (2) **rotation** = 3 **quarter-circle arcs** (`RotationRingController`, custom — NOT the stock TransformControls rotate gizmo, whose invisible picker tori span nearly the full circle and constantly stole drags; here the hitbox is a fat torus over EXACTLY the visible quarter, arcs meet Blender-style at the +X/+Y/+Z corner, radius a fixed **130 px on screen**, clear of the move gizmo at the center — at 0.42 of the box they dwarfed a room-sized box). Both sets resize every frame through `screen-size.ts` (`fitEachFrame` + `worldPerPixel`, the TransformControls formula), so anything that sizes them to the box would undo the fix; (3) **translate** = a single compact `TransformControls` arrow gizmo at the center, **with its two-axis plane quads (`XY`/`YZ`/`XZ`) removed** — `_removePlaneHandles()` strips them from BOTH the gizmo and picker trees (hiding is futile: the gizmo's `updateMatrixWorld` forces `visible=true` on every handle each frame; removal is the only reliable way). Pointer priority in Viewport: face arrows → rotation arcs (skipped when `isGizmoDragging()`) → translate gizmo. Orientation is stored as a full `THREE.Quaternion` on the entry (`ClipBoxEntry.quaternion`). `setTransformMode`/`getTransformMode` are **deprecated no-ops** kept for API compatibility.
- **`makeViewportBox(worldBox?)` / `addDefaultBox(worldBox?, name?)`**: `makeViewportBox` builds the default section box **sized to fit the current viewport** — centered on the OrbitControls target and scaled from the camera distance + FOV (~45% of the smaller visible half-extent, with a flatter Z slab), then clamped to the cloud bounds. `addDefaultBox` = `addBox(makeViewportBox(...))`. **All "create section box" call sites use `addDefaultBox(loader.worldBox)`** (never `addBox(worldBox.clone())`, which spanned the entire cloud and routinely extended outside the view and dwarfed the resize handles). The freshly created box is therefore always fully visible and easy to grab.
- **`setEnabled(enabled)` / `isEnabled()`**: Global enable flag that turns ALL clipping on/off at once without deleting any boxes — the outlines stay visible so you can see and adjust the sections while clipping is disabled. When re-enabled, `applyAll()` re-applies the current boxes. **Clipping is independent of tool/box selection**: deselecting the section tool or the box does NOT stop the crop (only `setEnabled(false)`, `clear()`, or `removeBox` do), so you keep looking inside the cropped cloud.
- **`setOutlinesVisible(visible)` / `areOutlinesVisible()`**: Globally show/hide ALL box outlines, fills, handles and gizmos **without** affecting clipping — for clean screenshots of the cropped cloud with no interfering lines. Distinct from `setEnabled` (which toggles the actual clipping). Per-box `visible` still applies when outlines are on.
- **`selectBox(id)`**: Lazy-initialises the translate `TransformControls` (`tcMove`), the `FaceHandleController`, the `RotationRingController` and an invisible pivot mesh, then `_showSelectionHandles()` attaches all three handle sets together. The clip toolbar has no mode buttons — only "Reset rotation". Disables OrbitControls while dragging. Selecting a box brightens its outline (yellow); deselecting returns it to black. **three r170**: `TransformControls` extends `Controls`/`EventDispatcher` (not `Object3D`), so the gizmo is added to the scene via `tc.getHelper()` (the internal `_root` Object3D), never `scene.add(tc)`. The `_raiseGizmo()` helper (forces the gizmo to render over the dense cloud via `depthTest=false` + high `renderOrder`) traverses `tc.getHelper()`, not the controls object — the controls object has no `traverse`.
- **`resetRotation(id?)`**: Resets a box's orientation back to axis-aligned (identity quaternion); targets the selected box when `id` is omitted. Exposed in the clip toolbar as a "Reset rotation" button when a box is selected.
- **`removeBox(id)` / `setBoxMode(id, mode)` / `setBoxVisible(id, visible)` / `renameBox(id, name)`**: Mutate entries and call `applyAll()`. **Single global clip mode**: potree-core exposes only one global `clipMode`, so all sections share one mode (`"outside"` or `"inside"`) — the UI enforces this consistently, applying the chosen mode to every box rather than allowing per-box modes.
- **`setDraft(box)`**: Shows a live preview helper during drag (no clip applied).
- **`clear()`**: Removes all boxes and disables clipping.
- **`applyAll()`**: Pushes the boxes to every loaded cloud's material. Every mutation calls it; call it yourself after (re)loading a cloud, which arrives without them.
- **`dispose()`**: Disposes the translate gizmo, face-arrow and rotation-ring controllers, and scene objects.
- **`onChange?: (boxes: ClipBoxEntry[]) => void`**: Called on every mutation; Viewport wires this to `setClipBoxEntries`.
- **`onSelectChange?: (id: string | null) => void`**: Wired to `setSelectedClipBoxId`.
- **`ClipMode`**: `"outside"` (keep inside box) → `clipMode=1`; `"inside"` (remove inside box) → `clipMode=2`.

### `ExportManager` (`core/export-manager.ts`)
Renders views to image files. `view: "current"` snapshots the **live camera** (a "save current view" screenshot); `top/front/side/back` render an **orthographic** shot framed to the cloud bounds. Bounds come from `sceneManager.pointClouds` (potree octrees aren't `THREE.Mesh`, so the old `scene.traverse(Mesh)` found nothing → empty frustum → blank export). `potree.updatePointClouds(pointClouds, exportCamera, renderer)` is called before rendering so the right LOD nodes/point-sizes resolve for the export camera (potree LOD is camera-driven), then it renders to a `WebGLRenderTarget` and reads back pixels.

- **`recordAnimation({ sampleCamera, durationSec, fps?, width?, height?, … })`**: records a camera animation to an **MP4 Blob, rendered frame by frame** (default 1920×1080). For each frame it calls `sampleCamera(t)` (the caller positions the camera), renders to a render target, and encodes via **WebCodecs `VideoEncoder`** (H.264, ~12 Mbps) muxed with **mp4-muxer** (lazy-loaded from CDN via the `new Function`/`import(u)` indirection — not bundled). Deterministic (not real-time) so it never stutters regardless of per-frame cost. Requires WebCodecs (Chrome/Edge) — throws otherwise. The `ScenesPanel` "Video" button uses it with a keyframe sampler over the saved scenes.

- **`capture(options: ExportOptions)`**: Creates a temporary `OrthographicCamera` pointing in the requested direction, renders to a `WebGLRenderTarget` at `scale × viewport size`, reads back pixels, flips Y (WebGL is bottom-up), draws to a `<canvas>`, returns a data URL.
- **`static download(dataUrl, filename)`**: Triggers browser download.
- **View directions**: `top`, `front`, `side`, `back` (fixed directions), `custom` (uses top direction).

### `MarkerManager` (`core/marker-manager.ts`)
Renders panorama camera markers as constant on-screen-size pins.

- **`build(cameras, worldBox?)`**: Clears existing markers and builds **one `THREE.Points` geometry for all pins** — one vertex per camera, in camera index order, with a per-vertex RGBA `color` attribute (rgb = state colour, alpha = shown/hidden) and the shared round `CanvasTexture` as the point sprite. `PointsMaterial` with `sizeAttenuation:false` keeps a **constant screen size** (a fraction of the viewport height, `PIN_SCREEN_FRACTION × markerSphereScale`, set per render in `onBeforeRender`; ortho needs no compensation). The geometry is drawn twice — pins (`LessEqualDepth`) and faint ghosts (`GreaterDepth`, 20 %) — so occluded pins stay findable (b73be33). **Two draw calls for any number of panoramas**: one sprite + ghost + label per camera was 6,810 draw calls for the 3,402-panorama scan.
- **Labels**: Subtle, gated by `markerLabelMode: "hover" | "always" | "hidden"` on `DisplaySettings` (in `DISPLAY_PRESETS`; compact/standard → `"hover"`, prominent → `"always"`). A label sprite (own canvas texture, own draw call) **exists only while shown**: the hovered and the selected marker, and in `"always"` mode the `MAX_LABELS` (24) shown markers **nearest the camera**, recomputed when the camera moves. `markerSphereScale` / `markerSphereOpacity` / `markerLabelScale` still tune pin size / opacity / label size.
- **`pick(ndcX, ndcY, camera): number`**: The marker under a screen point — camera index, or -1. Screen-space (pins are a pixel size, so a world-space ray is the wrong test): nearest projected pin within its radius (min 8 px), ignoring depth so ghosted pins stay clickable. Pass `sceneManager.getActiveCamera()`. The Viewport uses it for click (open the panorama) and hover.
- **`getMeshes()`** *(deprecated)*: Returns the pins' `Points` object; a raycast hit carries the camera index as `intersection.index`, but three's Points threshold is in world units — use `pick()`.
- **`setHovered(idx)` / `setSelected(idx)`**: Recolors the pin's vertex (default=yellow, hover=white, selected=orange-red); also shows the label when `markerLabelMode` is `"hover"` or `"always"`. The Viewport calls `setHovered(pick(...))` on mouse move when no tool is active.
- **`setVisible(visible)`**: Shows/hides the entire group.
- **`applyClipFilter(predicate | null)`**: Hides markers whose camera position fails the predicate (typically `ClipManager.isPointVisible`), so panorama pins **out of the clip bounds are culled**. The Viewport re-applies this on every clip mutation; `build()` re-applies the stored filter. Pass `null` to show all.
- **`dispose()`**: Disposes textures and materials, removes group from scene.

### `MeasurementManager` (`core/measurement-manager.ts`)
Interactive 3D measurement tool with visual scene objects.

- **`start(type)`**: Creates a new `Measurement` object and sets it as `activeMeasurement`.
- **`addPoint(point)`**: Appends a point to the active measurement. Auto-finishes for `point` (1 pt), `distance`/`height` (2 pts), `angle` (3 pts). Rebuilds preview line while drawing.
- **`finish()`**: Computes value (distance, height, area from Newell's vector — on the floor plan for a floor or a slope up to ~45°, in its own plane for a wall, whose floor plan is a sliver — angle, volume via bounding box), builds permanent 3D objects (vertex dots + one line + label sprite, plus the hatch for an area), stores in map, fires `onChange`.
- **`cancel()`**: Drops the measurement being drawn. **Switching tools ends a half-drawn measurement** (Viewport, `activeTool` effect): kept via `finish()` when it is already whole (area ≥ 3 corners, profile ≥ 2 points — what a right-click keeps), dropped via `cancel()` otherwise. Without this the next tool's clicks went on adding points to it, since a click only `start`s when nothing is active.
- **Lines are stored relative to their first point** (`makeLine`: vertices minus the origin, origin as `position`), like Potree's edges. Scans sit at large coordinates (the hahnensteig scan at y ≈ −147 600 m), where float32 resolves ~1.5 cm: absolute vertices made lines jump up to 5 px between camera poses at 2.5 m while the dots (object positions) stayed put. Anything new drawn in world space must do the same.
- **Area hatch** (`makeHatch`): light fill (12 %) + 45° lines in the measurement colour, laid out in the polygon's best-fit plane (Newell normal; world X/Y on floors, horizontal/up on walls), triangulated there with `ShapeUtils` (non-convex outlines fill correctly) but drawn through the measured vertices, so a not-quite-flat outline still meets its fill. Spacing ≈ 1/20 of the polygon, rounded to a power of two and anchored at the first vertex, so the lines hold still while drawing. `renderOrder` fill 0.5 → hatch 0.75 → outline 1 (outline materials are `transparent` only to sort in the same pass). While an area is drawn, `updateSnap` shows the hatch with the cursor as the next vertex.
- **Rendering**: vertex markers are **constant screen-size dot sprites** (`sizeAttenuation:false`, white disc + dark ring tinted per measurement — not world-sized balls), and value labels are **constant screen-size cards** (dark card, **monospaced** white value text, measurement color as border — no accent bar; **canvas width fits the text** via `measureText` + padding, sprite width follows the canvas aspect so on-screen height stays constant). Labels anchor **on** the measured geometry: distance/height at the drawn segment's midpoint, angle at the apex, point/area/volume at the centroid/top with a screen-space lift via `sprite.center` so they don't cover their vertex dot. `measurementSphereRadius` and `measurementLabelScale` act as size multipliers. The shared dot texture must NOT be disposed per-measurement (`_disposeObjects` guards it). **Canvas gotchas**: `ctx.roundRect` accumulates into the current path — every rounded rect needs its own `ctx.beginPath()`; and resizing a canvas resets ALL context state (set the font again after sizing).
- **Volume flow**: the footprint's base plane comes from a real **cloud pick** at drag start (`pickVisiblePoint`; falls back to the target plane), the phase-1 preview is a **thin slab** on that plane (5% of the footprint diagonal, min 0.5 m — not a full-height tower), the height phase grows the box **from the base plane** (up or down with the mouse) at a **view-scaled sensitivity** (world-units-per-pixel from camera distance/FOV, like OrbitControls panning), and `setVolumeDraft` shows a **live `L × W × H m · V m³` label** during both phases.
- **`remove(id)` / `clearAll()`**: Disposes geometry/materials, removes from scene.
- **`updateSnap(worldPos, color?)` / `clearSnap()`**: Live cursor preview while measuring. The indicator is a **constant on-screen crosshair sprite** (`sizeAttenuation:false`, `depthTest:false`) — not a ball — for precise targeting, plus a dashed rubber-band line from the last placed point.
- **`onChange?: (measurements: Measurement[]) => void`**: one assignable listener, left to hosts. **`addChangeListener(fn)`** (returns the unsubscribe) is how the Viewport feeds `setMeasurementList` and `config.onMeasurementChange`, so a host assigning `onChange` silences neither; `dispose()` drops both before clearing.

*(The `MinimapRenderer` was removed — the top-down minimap feature and all its controls are gone. Removing it also freed a scarce WebGL context.)*


### `PresentationManager` (`core/presentation-manager.ts`)
Persists named viewer scenes (camera position + **up** + target + clip boxes + display settings) in `localStorage`. `ViewerScene.camera.up` is optional (older saved scenes lack it → restore defaults to `(0,0,1)`). The `ScenesPanel` also drives a **keyframe animation** that flies the camera through the saved scenes in order (configurable fly time / dwell time / easing / loop). The **"Video"** button renders one pass to a **1080p MP4 frame-by-frame** via `ExportManager.recordAnimation` (a deterministic timeline sampler sets the camera per frame) — not the old real-time `MediaRecorder` capture, which stuttered and was low-bitrate.

- **Constructor `(sourceKey)`**: Storage key is `pcv_scenes_${sourceKey}` — one list per project.
- **`addScene(scene)` / `removeScene(id)` / `renameScene(id, name)`**: Mutate and persist. Max 50 scenes.
- **`getScenes()`**: Returns a shallow copy of the scenes array.
- **`exportJSON()` / `importJSON(json)`**: Serialise / merge scenes for sharing.
- **`clear()`**: Wipes all scenes.
- **`onChange?: (scenes: ViewerScene[]) => void`**: Callback after every mutation.
- **`captureScene(...)` (standalone function)**: Helper to assemble a `ViewerScene` object from current state without saving it.
- **`applyScene(viewer, scene)`** (viewer package, `lib/apply-scene.ts`): the inverse — fly the camera (with `up`), replace the clip boxes, set colour mode / point size / budget on the loader AND the context setters. The ScenesPanel's restore is this function; a host's own scene list calls it with `useViewer()`.
- **Note**: `PresentationManager` is *not* wired into `ViewerProvider` by default — the `ScenesPanel` component creates it ad-hoc.

---

## Component Tree

```
PanoCloudViewer             ← root drop-in (sets up all providers)
  LocaleProvider
  ThemeProvider
  DataProvider              ← fetches cameras.json + metadata.json
  ViewerProvider            ← holds all viewer state + manager refs
    [children render prop?]
      WorkspaceLayout       ← DEFAULT: full shell (toolbar + viewport + sidebar)
      OR custom layout      ← via children=(viewport)=>JSX
        Viewport [lazy]     ← Three.js init, event handlers, minimap overlay
        (your UI components)
```

When the `children` render prop is **not** provided, `PanoCloudViewer` renders `WorkspaceLayout`:

```
WorkspaceLayout
  MainToolbar               ← top bar (logo, view controls, toggles, quick-settings gear)
  ToolRail                  ← BOTTOM horizontal icon bar (measure/section tools)
  Viewport [lazy]           ← Three.js init, event handlers
  PanoViewer                ← 360° panorama overlay (conditionally rendered; engine-pluggable)
  RenderingSettings         ← advanced rendering settings panel overlay
  Sidebar                   ← right collapsible sidebar (starts below the toolbar; chevron toggle on its side)
    LayersPanel · PanoPanel · ScenePanel (incl. clipping controls) · MeasurementsPanel · ScenesPanel
  bottom-left status        ← point count · budget · FPS
```

The default (professional) `WorkspaceLayout` sidebar **no longer overlaps the top toolbar** — it starts below it — and is collapsed/expanded with a **chevron toggle on its inner edge**. **The tool rail is a horizontal bar at the bottom-center**; the bottom-left shows point count / budget / FPS; the axis gizmo is bottom-right. **Clipping controls live in the sidebar's Scene tab** (`ScenePanel` renders `<ClipToolbar />` under a "Sections" heading — the floating clip toolbar was removed).

**Storey rail** (`components/storey-rail.tsx`, exported as `StoreyRail`): with `storeys` (prop / `ViewerConfig.storeys`), `WorkspaceLayout` and `MinimalLayout` show one round button per storey at the start edge, centred, once `loaded`. A storey calls core `cutToStorey(clipManager, loader.worldBox, elevation, offsetAbove)` (`core/src/storeys.ts`, with `cutRange`, `CUT_BELOW`, `DEFAULT_OFFSET_ABOVE`, `validateStoreys` — the platform's rules): it removes only the box named `STOREY_CUT_NAME` (`"storey-cut"`), adds a box over the world box padded 1 m in x/y and `cutRange` in z, `setModeAll("outside")` and `setEnabled(true)`. The camera does not move. A storey shows pressed only while the named box exists (the rail reads `clipManager.getBoxes()` on every `clipBoxEntries` change), so `applyScene`'s `clipManager.clear()` releases it; `storeys` is compared by value (`JSON.stringify`), in `PanoCloudViewer`'s config and in the rail, so an inline literal does not re-cut. `setModeAll` is deliberate: `ClipManager.applyAll` takes the mode of the first visible box for all (potree has one `clipMode`), so a per-box mode does not exist — a person's "keep outside" box flips to "keep inside" when a storey is cut.

**Fullscreen** (`components/fullscreen.tsx`): `PcvRoot` owns the state (`useFullscreenState`) and publishes it through `useFullscreen()`; `MainToolbar` (end section) and `MinimalToolbar` draw the toggle (`viewport.fullscreen` / `viewport.exitFullscreen` as label and tooltip). It fullscreens the `.pcv` root by default — not the document, because the viewer's dialogs portal into the root (`usePcvRoot`) — or `document.documentElement` with `fullscreenTarget="document"`, and adds `fixed inset-0 z-50` to the root while on (the fallback where the API is missing or refused). A `fullscreenchange` with no element (Esc) turns it off, and so does Esc itself while only filling the window (a keydown listener, since no browser fullscreen hears it); with `"document"` the unmount leaves fullscreen. `showFullscreen={false}` hides the layouts' toggle (`FullscreenState.show`); `onFullscreenChange` hears every change.

**Panoramas off**: `panoramas={false}` (→ `ViewerConfig.enablePanoramas`, `DataProvider enablePanoramas`) skips `cameras.json`; every panorama toggle (ViewLayout, LayersPanel, sidebar tab, MinimalSettingsPopover, workstation palette) is drawn only when `cameras.length > 0`, so none appears. **`storeyActions`** (a ReactNode, through `StoreyActionsProvider`) ends the storey rail and shows it even without storeys.

**`uiMode: "view"`** renders `ViewLayout` (`layouts/view/`) when no `children` are given: the viewport, a top-end cluster of 44 px buttons (panorama markers, Settings panel, fullscreen) and the storey rail; no measure, clip or export. MinimalLayout is not that — it carries distance/height/area tools.

Alternative packaged layouts (use via the render prop):
- `MinimalLayout` — viewport + minimal floating toolbar (with the same simple quick-settings)
- `ViewLayout` — viewport + markers / settings / fullscreen, no tools (the `"view"` mode)
- `WorkstationLayout` — viewport + collapsible side-panel with floating palettes + status bar

**`Viewport`** is lazy-imported using `React.lazy()`:
```ts
const Viewport = lazy(() => import("./viewport").then(m => ({ default: m.Viewport })));
```
This prevents potree-core and Three.js from loading on the server.

**All components** use `"use client"` — Three.js is browser-only.

### Viewport responsibilities
1. Creates all manager instances (SceneManager, PointCloudLoader, etc.) in a one-time `useEffect`.
2. Wires manager callbacks to provider state setters (`onChange → setMeasurementList`, etc.).
3. Passes manager instances up to `ViewerProvider` via `setSceneManager`, `setLoader`, etc.
4. Handles pointer events: axis-gizmo clicks, marker picking and hover (`markerManager.pick`), measurement clicks, section-box drag, right-click to finish.
5. Syncs provider state changes back to managers via secondary `useEffect`s (navigation mode, marker visibility, etc.).
6. Renders the tool hint bar.
7. **Shows a failed load.** The initial `load()` runs in a `load` closure kept in `retryLoadRef`; a rejection sets `loadError`, calls `config.onLoadError` (`PanoCloudViewer`'s `onLoadError`, behind a stable wrapper) and shows an overlay (`[data-pcv-load-error]`, `role="alert"`, `viewport.loadErrorTitle/Body/Retry`) whose button runs the closure again — `initialView` included.
8. **Recovers from a lost WebGL context.** On `onContextLost` it drops the cloud (`loader.clear()`, `sm.potree = null` — its GPU buffers went with the context, and a context the browser restores by itself would otherwise re-upload every node at once) and shows an overlay (`[data-pcv-context-lost]`, `role="alert"`, strings `viewport.contextLostTitle/Body/Reload`). Its one button, "Lower detail and reload", halves the point budget (floor 500 K), calls `sm.restoreContext()`, reloads the scan and puts back the camera (position, target, up), the clip boxes (`clipManager.applyAll()`), colour mode and point size. Same managers throughout, so measurements, markers and whatever a host hung on them survive. The overlay stays until clicked even if the browser restored the context itself — the same budget would likely lose it again; if the context does not come back, the overlay stays and its text says to reload the page.

---

## Provider Pattern

### `ViewerProvider` + `useViewer()`
Core state store. Exposes:
- Manager refs: `sceneManager`, `loader`, `measurementManager`, `markerManager`, `cameraAnimator`, `exporter`, `clipManager` (all `null` until Viewport initialises)
- Setter methods for each manager (called by Viewport)
- **`loaded: boolean`**: the scan has loaded — framed (unless a view was set while it loaded), the budget and point-size defaults applied, clip boxes added meanwhile pushed to the cloud (`clipManager.applyAll()`). **An opening view the host knows up front goes in `initialView`** (prop / `ViewerConfig.initialView`: the Viewport sets the camera before each `load()` — the retry too — and passes `{ keepView: true }`, so the load keeps it and the auto-frame skips). **Restore a shared view or a saved scene once this is true**, or the load's defaults overwrite it; cancel `cameraAnimator` before setting the camera directly. Set by the Viewport after the initial `load()`, back to `false` when it unmounts. A camera set *before* `loaded` survives as well (`loader.keptView`), display state does not.
- UI state: `activeTool`, `pointBudget`, `pointSize`, `measurementList`, `showMarkers`, `showMeasurements`, `showMagnifier`, `selectedCamera`, `clipBoxEntries`, `selectedClipBoxId`, `colorMode`, `navigationMode`, `projection`, `displaySettings`
- `config: ViewerConfig`

**FPS is NOT context state — read it with `useFps()`.** FPS updates once per second; if it were a `useViewer()` value it would re-render every consumer (the whole shell) every second. Instead the provider keeps it in a ref + listener set (`setFps` publishes; `subscribeFps`/`getFps` back a `useSyncExternalStore`), and `useFps()` re-renders only the calling component. The status pills use a tiny `<StatusFps>` leaf so the per-second tick repaints just that pill. (Same reasoning motivates coalescing `clipManager.onChange → setClipBoxEntries` to one rAF per frame in the Viewport, so a high-frequency-mouse clip-handle drag doesn't re-render every consumer multiple times per frame.)

**`uiScale?: number` prop (chrome-only scaling)**: `PanoCloudViewer` accepts an optional `uiScale` that scales only the UI **chrome** — toolbars, tool-rail, sidebar, floating palettes, dialogs — by setting a `--pcv-scale` CSS variable plus `zoom` on the chrome wrapper. **Default `1`** (since 0.4; it used to follow `devicePixelRatio` — 1.15 at DPR ≥ 1.5, 1.25 at DPR ≥ 2 — and every host passed `1` to stop that). The 3D viewport/canvas is deliberately left at full device resolution so point-cloud rendering stays crisp.

Managers are stored in React `useState` (not `useRef`) so that toolbar/sidebar components re-render when managers become available.

### `DataProvider` + `useData()`
Fetches `cameras.json` and `metadata.json` from the adapter on mount. Exposes: `cameras`, `metadata`, `loading`, `error`, `reload()`. Resolves image URLs via `adapter.resolveUrl()`.

### `ThemeProvider` + `useTheme()`
Dark/light/system theme. Persists to `localStorage` (`pcv-theme` key). Applies `dark`/`light` class and `data-theme` attribute to `document.documentElement`. Exposes: `theme`, `resolvedTheme`, `setTheme()`, `toggleTheme()`. **The `theme` prop is controllable and wins on mount**: `PanoCloudViewer` passes it as `ThemeProvider`'s `theme`, which seeds the state over the stored `pcv-theme` (a stale in-viewer toggle used to override the host on mount) and is synced into state when it *changes*; the in-viewer toggle still works between prop changes. Without the prop, the stored choice, else `defaultTheme`, as before. **smart-agile.css is WCAG AA**: `packages/viewer/test/contrast.test.ts` parses it and checks every text pair at 4.5:1 and control borders / focus rings at 3:1 — change a token and that test says whether it still reads. It also declares `--destructive`, `--primary-strong` (brand colour as text) and reads the fonts from `--font-cabinet-grotesk` / `--font-azeret-mono` when a host publishes them.

### `LocaleProvider` + `useLocale()`
Provides the active `ViewerLocale` dictionary to all components. Accepts an optional `locale` prop; falls back to **`de`** (German is the product default; the host passes `en` or its own). Wrap at the root (already done by `PanoCloudViewer`). Components call `useLocale().toolbar.about` etc. for all UI strings.

---

## Action Hooks (`packages/viewer/src/hooks/`)

High-level hooks for custom UIs. Each encapsulates a logical group of actions, all stable callbacks. Must be used inside `<ViewerProvider>`.

| Hook | Purpose |
|---|---|
| `useNavigationActions()` | `fitToView`, `flyToView(preset)`, `navigationMode`, `setNavigationMode`, `projection`, `setProjection` |
| `useMeasurementActions()` | `startTool(type)`, `cancelTool`, `measurements`, `clearAll`, `remove(id)`, `rename(id,name)`, `exportCSV` |
| `useClipActions()` | `addBox`, `clearAll`, `setModeAll`, `selectBox(id)`, `setEnabled`, `setOutlinesVisible`, `resetRotation`, `boxes`, `clipMode`, `hasClipBox` (`setTransformMode` is a deprecated no-op) |
| `useDisplayActions()` | `colorMode`, `setColorMode`, `pointBudget`, `setPointBudget`, `pointSize`, `setPointSize`, `setQualityPreset` |
| `useExportActions()` | `capture(options)`, `download(dataUrl, filename)` |
| `useVisibilityActions()` | `showMarkers`, `toggleMarkers` |
| `useDisplaySettings()` | `settings`, `presets`, `applyPreset(preset)`, `updateSetting(key, value)` |

---

## Source Adapter Pattern

`FileSourceAdapter` interface (`data/file-source-adapter.ts`):
```ts
interface FileSourceAdapter {
  resolveUrl(relativePath: string): string;
  fetchJson<T>(relativePath: string): Promise<T>;
  fetchBinary(relativePath: string): Promise<ArrayBuffer>;
  fetchWithHeaders?(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
  listDirectories?(path: string): Promise<string[]>;
}
```

**`S3SourceAdapter`**: Uses `fetch()` with optional auth headers. Merges headers on `fetchWithHeaders`. Used for `s3` and `local` source types.

**`ElectronSourceAdapter`**: Uses `window.electronFS` IPC bridge (exposed by preload script). Falls back gracefully if bridge unavailable. Resolves URLs as `file:///absolute/path`.

**`createAdapter(source)`**: Factory function — switch on `source.type` → returns appropriate adapter. `local` type is treated as `S3SourceAdapter` (served by dev server).

To add a new adapter: implement `FileSourceAdapter`, add a new source type to `PointCloudSource` in `packages/core/src/types.ts`, and add a case in `packages/core/src/data/file-source-adapter.ts`.

---

## Key Design Decisions

### `renderer.outputColorSpace = THREE.LinearSRGBColorSpace`
potree-core's vertex shaders output sRGB-encoded color values directly (they do the conversion themselves). Using `THREE.SRGBColorSpace` would instruct Three.js to apply gamma encoding a second time during framebuffer write, causing the point cloud to appear washed-out/white. `LinearSRGBColorSpace` tells Three.js to write the values as-is, preserving the already-correct sRGB output from potree-core's shaders.

### `mat.outputColorEncoding = 1` (ColorEncoding.SRGB) after loading
potree-core's default material settings are `inputColorEncoding=SRGB, outputColorEncoding=LINEAR`. This triggers a `fromLinear(vColor)` call in the vertex shader which interprets the sRGB data as if it were linear and re-encodes it — causing extreme brightness on RGB point clouds. Setting `outputColorEncoding=1` (SRGB) disables this conversion path so sRGB data passes through untouched. This fix must be re-applied after every `setColorMode()` call as potree-core may reset the material.

### Lazy-import of potree-core
potree-core is a heavy, WebGL-only bundle. Importing it at module load time would break SSR (Next.js server renders) and slow initial bundle load. It is always imported inside `async` functions: `const { Potree, PointColorType } = await import("potree-core")`.

### Clipping already concentrates the point budget (potree-core node culling)
potree-core's visibility traversal calls `shouldClip(node)` and **skips octree nodes whose bounding box lies entirely outside the clip box** — but only when the material's `clipMode === CLIP_OUTSIDE` (=1), i.e. our **"outside" / "Keep inside box"** mode (the default). Those nodes are never loaded/rendered and **don't consume the point budget**, so the budget is automatically reallocated to subdivide the cropped region (higher density inside the crop). This is built into potree-core — `ClipManager.applyAll()` just needs to set `clipMode=1` and call `setClipBoxes(...)`, which it does. The "inside" / "Keep outside box" mode (clipMode=2) can't node-cull (most of the cloud is kept) — that's inherent. Points in nodes that *partially* intersect the box are still shader-clipped per-point.

### Measuring snaps to VISIBLE points only
`SceneManager.pickPoint` uses potree-core's GPU pick, which returns the front-most *rendered* point under the cursor (so hidden/behind points aren't picked). Three things it must keep doing: **pass `pixelPosition`** (potree-core otherwise projects `camera.position + ray.direction`, the screen centre for the ortho camera — every ortho pick landed mid-screen); **keep the 63 px window inside the canvas** (potree-core clamps only its corner, moving it off the cursor, and three's `readRenderTargetPixels` reads nothing from a window that overhangs — no snap within ~31 px of the top/right edge); **draw the pick pass with `minSize` 6 px and paraboloid points** (`onBeforePickRender`): at the drawn 2 px the cursor pixel fell between a facade's points into the room behind — half the picks on a wall landed 0.1–14 m inside the house. The cost is ~1–2 px between cursor and snapped point. On top of that, the Viewport's `pickVisiblePoint` rejects any pick that fails `ClipManager.isPointVisible(p)` and falls back to a ground-plane projection — so a section box never lets you measure to clipped-away geometry. `isPointVisible` does a point-in-(rotated)-box test against the entry's center/size/quaternion and honours the global enable flag + clip mode.

### Measurement snap is throttled (no magnifier loupe), clicks are WYSIWYG
While a point-snapping measurement tool is active, the Viewport shows a 3D crosshair at the snapped point **and keeps the OS crosshair cursor visible** — hiding the cursor (`cursor: none`, tried once) left users feeling they'd lost pointer control whenever the pick lagged or missed. The OS cursor shows where the mouse IS; the snap crosshair shows where the pick will LAND. The snap uses potree's **GPU pick** (`SceneManager.pickPoint`, `pickWindowSize: 63` — generous so thin structures are easy to hit), which stalls the pipeline — so it's **throttled to one pick per animation frame** (`requestAnimationFrame`, storing the latest cursor NDC) instead of picking on every `mousemove`; per-event picking made dense clouds unusable. **Clicks commit the last previewed point** (`lastSnapRef`) rather than re-picking, so the placed point is exactly what the crosshair showed; the ref is cleared on tool switch and mouse-leave so a stale preview can't be committed. For that to be the point under the cursor, the snap **re-picks when the camera moves** under a still mouse (OrbitControls `change` → `resnap()`; a click after a wheel zoom committed a point 170 px away), a pick that finds nothing hides the crosshair, and **a click that ends a drag (> 5 px) places nothing** — orbiting with a measuring tool active used to add a point. *(A cursor-following 2D-loupe magnifier was tried and removed — it showed no points and was slow; that's why the renderer no longer needs `preserveDrawingBuffer`.)*

### Measurement tools auto-open the measurements panel
Activating any `measure-*` tool switches the sidebar to the **Measurements** tab (effect in `Sidebar`) and opens the sidebar on desktop (effect in `WorkspaceLayout`, skipped on mobile where the overlay sidebar would cover the viewport).

### RGB / intensity adjustments need BOTH the property and the uniform
potree-core's `getDefines()` reads the material **property** (`mat.rgbGamma`/`rgbBrightness`/`rgbContrast`, and the intensity equivalents) to decide whether to compile the adjustment into the shader (`use_rgb_gamma_contrast_brightness`); the shader then reads the matching **uniform** (`mat.uniforms.rgbGamma.value`). So the Settings panel sets **both**, and flips `mat.needsUpdate` only when the group crosses default↔active (to add/remove the define without rebuilding the program every tick). Writing just the uniform (or just the property) leaves the slider inert.

### Layers panel — single place to toggle overlays
View-layer visibility (panoramas, measurements) is consolidated into the sidebar's **"Layers"** tab (`components/sidebar/layers-panel.tsx`, the first tab). **Classification** is folded into this panel as a collapsible section (its standalone tab was removed). Provider state: `showMarkers` (panoramas), `showMeasurements` (wired to `MeasurementManager.setVisible`). The **minimal** layout (no sidebar) keeps its layer toggles in `MinimalSettingsPopover`.

### Unified Settings panel (top-left)
`overlays/rendering-settings.tsx` is the **single Settings panel** (top-left, draggable), opened by the one toolbar button (`SlidersHorizontal`). It merges what used to be three places — the quick-settings popover (deleted), the rendering modal, and the toolbar theme/clouds buttons (removed): **Display** (color mode, point size → `loader.setPointSize`, budget → `loader.setPointBudget`, quality preset), **RGB / Intensity / Elevation / opacity**, **Measurements & markers** (label size, dot size, pin size/opacity, pin-label mode — live writes to `viewer.displaySettings`, which the Viewport syncs to the managers on every change), and **Theme**. **Slider wiring gotcha**: potree-core's shader reads `material.uniforms.<name>.value` — writing `mat.rgbGamma = v` is a **no-op**. The panel writes `mat.uniforms.rgbGamma.value` (and uses the `elevationRange`/`opacity` setters); the old code wrote stray props, which is why those sliders did nothing. Point **budget** also has no post-load auto-sync, so the slider must call `loader.setPointBudget` explicitly (it does).

Every slider in the panel has an **editable value box** beside it (`ValueBox`, keeps local text state while focused so mid-edit input isn't clobbered, commits clamped to `[min,max]`); `scale`/`unit` let a box show a friendlier number (budget in millions "M", elevation "m", multipliers "×"). Default **point size is 1.0** (smaller → crisper; was 1.5) both in the loader material and the provider state.

**DisplaySettings presets are honest about "custom"**: any manual slider tweak sets `displaySettings.preset = "custom"` (type widened to `DisplayPreset | "custom"`), so no preset card claims to be active while values have diverged — re-clicking a stale-highlighted preset used to silently reset all custom values. `measurementLineWidth` is deprecated (WebGL ignores `LineBasicMaterial.linewidth`; its slider was removed). `DisplaySettingsDialog` still exists for custom UIs, but the default layout reaches these controls through the unified Settings panel.

### Georeference detection
`PointCloudLoader` reads `metadata.json`'s `projection` and exposes `projection`, `isGeoreferenced`, `getGeoInfo()`; the **About dialog** shows the georeference status + CRS. Note that **most exports are NOT georeferenced** — E57/LAS commonly drop the CRS (empty E57 `coordinateMetadata` / zero LAS VLRs), so `projection` comes out `""`. *(A map-basemap feature that drew Carto/OSM tiles under georeferenced clouds was prototyped and then pulled before shipping — see git history `474b95b`/`638bc2e` if it's revisited; the loader's georeference detection is what remains.)*

### Version / build identity (`src/version.ts`)
The viewer bakes its **version + build identity** into the bundle so a consuming app can confirm a viewer update actually shipped. `tsup.config.ts` injects two `define`s at build time — `__PCV_VERSION__` (the package version) and `__PCV_BUILD__` (`<short-git-sha> · <UTC build time>`) — which `src/version.ts` reads into the exported `PCV_VERSION`, `PCV_BUILD`, and `PCV_VERSION_STRING`. These are shown in the UI (the pro **QuickSettingsPopover** footer, the **MinimalSettingsPopover** footer, and the **AboutDialog**) and are exported from the public API so the host app can read them programmatically. Because updates ship via the **git dependency** (the package version rarely changes between commits), the **build SHA + time is the real "did it ship" signal** — bump `version` in both `package.json`s for a meaningful semver marker on releases.

### Metric measurement formatting
`format.ts` reports lengths/areas/volumes in **plain metric with 2 decimals**, written with `Intl.NumberFormat` (cached per language and digit count) in the language passed as the last argument, **`de-DE` by default** — `formatLength` → `"1,23 m"` (`"1.23 m"` in `en-US`), `formatArea` → `"… m²"`, `formatVolume` → `"… m³"` (no cm/km adaptive switching). `formatCoord` separates the axes with `;` (`X: 1,23; Y: 4,56; Z: 7,89`). `parseNumber(text, lang)` reads typed numbers back (NaN for trailing text or a misplaced group separator). Measurement labels (3D sprites, via `MeasurementManager.setNumberLocale`) and the measurements panel both go through these, so units stay consistent. The CSV export keeps machine-readable decimal points.

### Pluggable panorama engine (`panoEngine`)
The 360° overlay (`PanoViewer`) is engine-pluggable via the `panoEngine` prop / config field (`"photo-sphere-viewer"` default | `"pannellum"` fallback), also switchable at runtime through `useViewer().setPanoEngine` (the overlay header shows an A/B toggle only when the host passes `showPanoEngineSwitch` — default off, it is a developer tool). Engine adapters live in `packages/viewer/src/components/overlays/pano-engines/` — each exports a `PanoEngineInit` (`(container, camera) => Promise<{ destroy() }>`). `getPanoEngine(engine)` maps the config value to its adapter. Both engines load **lazily from CDN** (nothing ships in the SSR/initial bundle). **Every runtime URL goes through core `assetUrl(name)`** (`core/src/assets.ts`: Pannellum JS/CSS, PSV ESM/CSS, mp4-muxer): jsDelivr by default, or `${base}/${ASSET_PATHS[name]}` after `setAssetBase(base)` / the `assetBase` prop — so a host serves its own copies without rewriting the dist. Never hard-code a CDN URL elsewhere.

- **Photo Sphere Viewer (PSV)** — default engine. Loaded from jsDelivr's `+esm` endpoint, with on-screen zoom/move/fullscreen controls (`navbar`) + mousewheel zoom. PSV requires `three@^0.184` while this project pins `three@0.170`, so PSV runs with its **own isolated Three.js** (the `+esm` endpoint resolves PSV's `three` to a separate CDN copy — no importmap needed). This is safe because the panorama overlay is a fully separate scene sharing no Three.js objects with the potree viewport. The CDN ESM module is loaded via a `new Function("u","return import(u)")` indirection so esbuild/webpack/Next never try to statically resolve the absolute `https://` URL.
- **Pannellum** — optional fallback. UMD global injected via `<script>`/`<link>` (jsDelivr). The loader caches a single load promise that resolves only once `window.pannellum` is actually defined — never on mere `<script>`-tag presence — to avoid a race (StrictMode double-invoke / engine switch) where the global is still `undefined`.

### `"use client"` on all components
Three.js uses `window`, `document`, `requestAnimationFrame`, `WebGLRenderingContext` — none of which exist in Node.js. All viewer components carry the `"use client"` directive to prevent Next.js from attempting server-side rendering of any part of the tree.

### Single OrbitControls for all navigation modes
`SceneManager` keeps **one** `OrbitControls` instance for orbit/free/pan. `setNavigationMode` only swaps `controls.mouseButtons` and `maxPolarAngle`; the frame loop always calls `this.controls.update()`. This is deliberate: clipping, `CameraAnimator.flyTo`, and the ortho-camera sync all read `controls.target`, so introducing a second controller (e.g. TrackballControls/MapControls with its own target) would desync them. Keep navigation on the single instance.

### Managers stored in React state (not refs)
Manager instances are stored via `useState` in `ViewerProvider`. If they were stored in `useRef`, toolbar and sidebar components would not re-render when managers become available after Viewport initialises, and conditional renders like `loader && <SomePanel />` would never show. State storage triggers the necessary re-render cascade.

### `TransformControls` in three r170 extends `Controls`, not `Object3D`
As of three r170, `TransformControls` no longer **is** an `Object3D` — it extends `Controls` / `EventDispatcher`. Its visual gizmo lives in an internal `_root` Object3D obtained via `tc.getHelper()`. The clip-box transform handles must therefore be added to the scene with `scene.add(tc.getHelper())` — `scene.add(tc)` would add nothing visible. Likewise the `_raiseGizmo()` helper (which sets `depthTest=false` + a high `renderOrder` so the gizmo draws over the dense point cloud) must call `tc.getHelper().traverse(...)`; the controls object itself has no `traverse` method and would throw.

### Marker pins are constant on-screen size, and one draw call
Panorama markers are one `THREE.Points` with `sizeAttenuation:false`, so they keep a fixed pixel size regardless of zoom (map-pin behaviour) rather than scaling with distance like world-sized meshes, and cost two draw calls (pins + ghosts) however many there are. Labels are subtle, gated by `DisplaySettings.markerLabelMode` (`"hover" | "always" | "hidden"`), and created only while shown — at most the 24 nearest the camera in `"always"` mode — so dense camera sets don't drown the view in text or draw calls. Pins are **not** culled by distance: the ghost pass exists so the next room's panorama stays findable, and with instancing their number no longer costs frame time.

### `uiScale` scales chrome only, not the canvas
The `uiScale` prop scales the UI chrome (toolbars, tool-rail, sidebar, floating palettes, dialogs) via a `--pcv-scale` CSS variable plus `zoom`, while the 3D viewport/canvas stays at full device resolution. This keeps point-cloud rendering crisp on high-DPI / large displays while letting the surrounding controls be enlarged or shrunk independently.

### Mobile / touch responsiveness
`WorkspaceLayout` is responsive at the Tailwind `md` (768px) breakpoint via the `useIsMobile()` hook. On phones/small tablets the **sidebar becomes a full-bleed overlay** (`w-full max-w-sm`) that starts **closed** (so the viewport is usable) with a tap-to-close backdrop; on `md+` it sits beside the viewport as before. The bottom-left status is `hidden md:block`, the top toolbar and bottom tool rail cap to `max-w-[calc(100vw-1.5rem)]` and scroll, and the Settings panel is `w-[calc(100vw-1.5rem)] max-w-xs md:w-72`. **3D touch nav already works** — `SceneManager` sets `renderer.domElement.style.touchAction = "none"` and OrbitControls has touch enabled by default (one-finger rotate, two-finger pinch-zoom/pan); taps place measurement/clip points via synthesized mouse events.

**Safe areas & dynamic viewport (mobile chrome overlap):** all floating chrome anchored to a viewport edge embeds `env(safe-area-inset-*)` in its offset so it never hides behind the **notch / OS status bar / home-indicator / browser address & nav bars** — the top toolbar (`top-[calc(0.75rem+env(safe-area-inset-top))]`), the bottom tool rail, the right sidebar (mobile `top`/`bottom`/`right` insets), the bottom-left status, and the Settings panel (also `max-h:[calc(100dvh-…)]`). `env()` resolves to `0` on desktop and whenever the host omits `viewport-fit=cover`, so these are safe to apply universally. **The host must opt in for them to take effect on mobile**: set `viewport-fit=cover` (Next.js: `export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" }`) **and size the viewer's container with `100dvh`, not `100vh`** (`100vh` is the *tallest* mobile viewport, so bottom UI slides under the address bar). Both demo apps (`apps/web`, `apps/example`) do this.

---

## Navigation Modes

All three modes use the same `OrbitControls` instance (`zoomToCursor=true`, damping, positive/natural `rotateSpeed`); `setNavigationMode` only changes `mouseButtons` + `maxPolarAngle`.

| Mode | Config | Behaviour |
|---|---|---|
| `orbit` (default) | `maxPolarAngle=π`, buttons `{LEFT:ROTATE, MIDDLE:DOLLY, RIGHT:PAN}` | CAD turntable; rotate around target; full sphere; zoom-to-cursor |
| `free` | `maxPolarAngle=π`, buttons `{LEFT:ROTATE, MIDDLE:ROTATE, RIGHT:PAN}` | Blender-ish; rotate on left+middle drag; free angle |
| `pan` | `maxPolarAngle=π/2.05`, buttons `{LEFT:PAN, MIDDLE:DOLLY, RIGHT:ROTATE}` | Map / top-down; left-drag pans; horizon-locked |

Switch via `setNavigationMode(mode)` in `ViewerProvider` — Viewport syncs to `SceneManager` via `useEffect`.

**Keyboard fly (all modes)**: `W`/`A`/`S`/`D` fly forward/left/back/right along the view, `Q`/`E` move up/down (world Z). Held-key state is tracked in `SceneManager` (global `keydown`/`keyup`, ignored while a form field is focused) and applied each frame in the loop before `controls.update()` — it moves the camera AND `controls.target` by the same vector so the orbit pivot travels with the camera. Speed = `flySpeed` (0.9) × camera→target distance per second, so it scales with zoom.

**View presets keep Z-up**: `useNavigationActions.flyToView` is the ONLY preset implementation (the toolbar's `ViewControls` consumes it — a duplicate was removed). `camera.up` stays `(0,0,1)` at all times; `top`/`bottom` aim slightly **off the ±Z pole** (`(0, -0.035, ±1)`, matching the polar clamps) instead of flipping up to `(0,1,0)` — the old flip made OrbitControls orbit around Y afterwards (the "axis shift"). Presets fly via `CameraAnimator.flyTo` with an explicit `up: (0,0,1)`, which also heals any stale up-vector. Presets no longer force orthographic projection.

### Picking magnifier (`core/magnifier.ts`)
`MagnifierRenderer` — NavVis-style zoom inset while measuring: a **post-render scissor pass** rendering the MAIN scene through a reused copy of the **active** camera (perspective or synced ortho) with a `setViewOffset` crop around the cursor, into a `MAGNIFIER_SIZE` (240 px) square up-right of the cursor (`insetRect`: flipped near edges, kept left of an open sidebar via `rightInset` = the axis gizmo's `rightOffset`). **The crop is derived from the pick window** (`MAGNIFIER_CROP = magnifierCrop(PICK_WINDOW)` = 1.25 × 63 = 79 px → `MAGNIFIER_ZOOM` ≈ 3): every point the snap can reach is inside the loupe, with context around it. (It used to be 180 px at ×8 — a 22 px crop of a 63 px pick, so the snapped point was often outside the loupe.) **No readbacks / no `preserveDrawingBuffer`** (a readback loupe failed before). Deliberately does NOT call `potree.updatePointClouds` with the zoom camera (would thrash LOD streaming) — it magnifies whatever LOD the main camera loaded. Potree sizes points in pixels for the main camera, so the pass **multiplies `size`/`minSize`/`maxSize` by √ZOOM** (`POINT_SCALE`) and restores them after (plain uniforms, no shader rebuild): ×ZOOM made a few big blobs, ×1 sparse specks. A second tiny pass in inset pixels draws the frame, the **pick window** (square, shrinks in precision mode), a faint cursor cross, and **the snapped point** (`setSnap(point, kind, precise, color)` — the Viewport passes exactly `lastSnapRef`, the point a click commits) as a ring in the measurement colour with a lead line from the cursor; `kind` `"plane"` (no scan point, a click places a point on the target plane) draws an orange X, `"none"` a red X. Ring/dot materials are `transparent` with `renderOrder` 1 so they sort after the (transparent) dark halo. **Precision mode**: holding **Alt** while measuring picks with `PRECISE_PICK_WINDOW` (5 px) instead of 63 (`SceneManager.pickPoint(nx, ny, windowPx)`), so the point under the cursor wins; Alt because Shift/Ctrl change OrbitControls drags to pans and Shift speeds the fly keys (`preventDefault` stops the browser menu / Alt+arrow navigation). **Arrow keys** nudge the measuring cursor by one pixel (moves < 2 px keep the nudge), **Enter** places the point via `commitPoint` — the click's path: it flushes a pending throttled pick (`useSnapThrottle.flushSnap`) so a click in the same frame as a move commits the point under it, not the previous preview. Keys act only with the cursor over the canvas and skip `defaultPrevented` events (focused Radix controls); window blur ends precision mode. The **readout** (`components/magnifier-readout.tsx`) is DOM text just outside the inset (under it, above it near the bottom edge — `readoutBelow`), never over the pick window: height (`formatLength`, number locale), distance from the last placed point (`|Δz|` for the height tool), and the state with key hints (`viewport.loupe*` locale keys). `render()` restores renderer state, point sizes and hidden objects in a `finally`; the zoom cameras copy the active one with `copy(cam, false)` (a recursive copy appended child clones every frame). Toggled via `showMagnifier` in `ViewerProvider` (tool-rail ZoomIn button, **default off** — the product owner's call on 2026-10-21, reverting 33cbe87's on-by-default: the inset covers part of the view in every measuring session); active only while a `measure-*` tool is selected. **`hideDuringRender(provider)`**: objects hidden for the magnifier's scene pass only (restored right after) — the Viewport registers the MeasurementManager's snap crosshair (`snapIndicator`), whose low-res canvas texture looks pixelated when zoomed.

### Axis gizmo (`core/axis-gizmo.ts`)
`AxisGizmo` wraps three.js's native **`ViewHelper`** (`three/examples/jsm/helpers/ViewHelper.js`) for the world-orientation gizmo — the colored X/Y/Z balls + labels, **bottom-right** (ViewHelper's native corner). `render()` draws the helper's Object3D into a bottom-right viewport shifted left by `rightOffset` px. **The gizmo slides with the sidebar**: the Viewport's post-render callback measures the `[data-pcv-sidebar]` element's live rect each frame and sets `rightOffset = max(0, canvasRight − sidebarLeft + gap)` — so the gizmo tracks the open/close `translateX` transition and moves out from under the (full-height) sidebar, snapping back to the corner when closed (off-screen sidebar → clamped to 0). This self-handles zoom/breakpoint/closed with no layout knowledge, and null in layouts without a sidebar. **One deliberate deviation** because the scene is **Z-up with one OrbitControls**: `ViewHelper.handleClick()` animates the camera with hard-coded **Y-up** targets and never touches OrbitControls — which would reintroduce the axis-shift bug — so `AxisGizmo.handleClick()` does its own hit-test against the gizmo axes (bottom-right dim×dim square, shifted by `rightOffset`, raycast against a replica ortho camera whose `matrixWorld` is updated once) and invokes `onAxisSelect(dir)`, which the Viewport flies via `CameraAnimator` with `up=(0,0,1)` (top/bottom nudged off the ±Z pole like the view presets). Registered as a post-render callback; the Viewport calls `handleClick(clientX, clientY)` first in `handleClick` and consumes the click when an axis is hit. Replaced the old custom `AxisWidget` (flat XYZ arrows).

### Profile measurement (polyline length)
`profile` is a multi-point path-length tool (icon: Waypoints): click points along a path, **right-click to finish**. `MeasurementManager.compute()` returns `pathLength()` (sum of consecutive segment distances); the generic `buildObjects` path already draws the open polyline (only `area` closes the loop) + vertex dots + a `formatLength` label. The measurements panel formats it as a length.

`CameraProjection` (`"perspective" | "orthographic"`) is a separate axis — use `setProjection(mode)` on `SceneManager` or `ViewerProvider`. The orthographic view derives its frustum from the perspective camera's FOV and current orbit distance.

---

## i18n System

- **`ViewerLocale`** (`i18n/types.ts`): Full interface with sections `toolbar`, `exportPanel`, `toolRail`, `sidebar`, `scenePanel`, `panoPanel`, `classificationPanel`, `measurementsPanel`, `viewport`, `renderingSettings`, `scenesPanel`, `about`, `panoViewer`. Some values are functions: `statusPts: (millions: number) => string`.
- **Built-in locales**: `en` (`i18n/en.ts`), `de` (`i18n/de.ts`, the default). `de` is overrides on `en`, so a missing German key silently shows English — `packages/viewer/test/locale.test.ts` fails on it.
- **Numbers**: `ViewerLocale.numberLocale` (`"de-DE"` / `"en-US"`) is passed to `formatNumber` / `formatLength` … (core, `Intl.NumberFormat`, default `de-DE`); never `toFixed` for display. `MeasurementManager.numberLocale` drives the 3D labels. No user-visible string outside the locale, no text below 11 px (`text-xs` is the smallest step), no `font-semibold` (headings `font-bold`, emphasis `font-medium`).
- **`createLocale(base, overrides)`**: Deep-merges `DeepPartial<ViewerLocale>` into a base locale. Use for partial overrides without writing a full locale object.
- **`LocaleProvider`** (`i18n/locale-context.tsx`): Wraps the component tree. Accepts `locale?: ViewerLocale` prop.
- **`useLocale()`**: Returns the active `ViewerLocale`. Components access individual sections: `const t = useLocale().toolbar`.
- **Adding a locale**: Copy `en.ts`, translate all strings, export and pass to `<PanoCloudViewer locale={myLocale} />`.

---

## Conventions

- **TypeScript strict mode** throughout — no `any` except where potree-core's untyped API forces it (always `eslint-disable` commented).
- **UI primitives**: Radix UI (accessible, unstyled) for dialogs, dropdowns, sliders, tabs.
- **Styling**: Tailwind CSS + CSS custom properties. Colors always via `hsl(var(--brand))` pattern — never hardcoded hex in JSX.
- **Icons**: `lucide-react`.
- **Icon-only buttons** use `IconButton` (`ui/icon-button.tsx`, `label` = aria-label + tooltip) or wrap the button in `Tip` (`ui/tooltip.tsx`): a Radix tooltip that opens on mouse hover and on focus after a Tab/Arrow keydown, never on touch or a focus a script moved, portals into the `.pcv` root, and sets no `aria-describedby` when its text is the name. No native `title` on them (smaug decision 152). Toolbar icon buttons are at least 32 × 32 px (`min-w-8 min-h-8` or `w-8 h-8`+); the view corner and storey rail 44. `test/tooltips.test.tsx` Tab-focuses every icon-only button in the layouts, `dist.test.ts` holds the 32 px floor on the toolbars' button functions.
- **`cn()` utility** (`lib/utils.ts`): `clsx` + `tailwind-merge` for conditional class names.
- **Format utilities**: `formatNumber`, `formatLength`, `formatArea`, `formatVolume`, `formatAngle`, `formatCoord` in `lib/utils.ts` (each takes the locale's `numberLocale`).

---

## Theming

CSS custom properties defined in `packages/viewer/src/themes/`. Two files ship:
- `base.css` — neutral token definitions (shadcn/ui naming convention). Import this to style from scratch.
- `smart-agile.css` — smart+agile brand preset: yellow `#DCD546` on dark / purple `#9B94FF`-ish on light. Imports `base.css`.

```css
/* Usage pattern — all color references in components */
color: hsl(var(--brand));
background: hsl(var(--background));
border-color: hsl(var(--border));
```

Key variables: `--brand`, `--background`, `--foreground`, `--border`, `--muted`, `--card`, `--font-sans`, `--font-mono`, `--radius`.

Viewer-specific variables: `--toolbar-bg`, `--toolbar-border`, `--sidebar-bg`, `--sidebar-width`, `--statusbar-bg`, `--viewport-bg`.

To integrate with a host shadcn/ui app, map the host's tokens to PanoCloudViewer's variables in a bridge CSS file.

### Readability rule (foreground must follow background)
Any theme or brand preset that overrides `--background` (or the card / toolbar / sidebar background tokens `--card`, `--toolbar-bg`, `--sidebar-bg`, `--statusbar-bg`) **MUST also set the matching `--foreground` / `--card-foreground` / `--muted-foreground`** so text contrast is preserved. Overriding only the background — e.g. flipping to a dark surface while leaving the default dark text — produces unreadable, low-contrast UI. Always change foreground and background tokens together.

---

## Data Format

Potree 2.0 octree folder (output of PanoCloudConverter):
```
project/
├── metadata.json    # Octree metadata, bounds, point attributes (detects RGB attr)
├── hierarchy.bin    # Octree node hierarchy
├── octree.bin       # Binary point data
└── cameras.json     # [optional] Panorama camera positions and image URLs
```

---

## Common Pitfalls

- **Never import potree-core at the top level** — always `await import("potree-core")` inside async functions.
- **Don't add Photo Sphere Viewer (or its `three`) as a bundled dependency** — PSV needs `three@^0.184` which conflicts with the pinned `three@0.170`. Keep loading it from CDN via the `+esm` endpoint with the `new Function`/`import(u)` indirection (its isolated `three` is intentional). Bundling it would force a project-wide Three.js upgrade and risk double-loading three into the potree scene.
- **Never add `"use server"` or remove `"use client"`** from viewer components — Three.js is browser-only.
- **After any `setColorMode()`** — `outputColorEncoding=1` must be re-applied or RGB clouds will show incorrect brightness.
- **`renderer.outputColorSpace`** — must stay `THREE.LinearSRGBColorSpace`. Changing to `SRGBColorSpace` whitewashes the cloud.
- **`SceneManager.flySpeed`** is a legacy field retained for API compatibility — it no longer drives navigation (orbit/free/pan use a single OrbitControls). Don't rely on it.
- **`PresentationManager`** is not in `ViewerProvider` — it is instantiated directly by `ScenesPanel`. If you need it elsewhere, instantiate it yourself with the source key.
- **`ClipManager` has one global clip mode** — potree-core exposes a single global `clipMode`, so all sections share one mode (`"outside"` / `"inside"`); the UI enforces this consistently and applies the chosen mode to every box. Per-box modes are not supported.
- **`ClipManager.setEnabled(false)` disables clipping without deleting boxes** — the `Box3Helper`s stay visible so sections remain editable; don't call `clear()`/`removeBox()` just to temporarily turn clipping off. Re-enable with `setEnabled(true)`.
- **Navigation uses one OrbitControls** — don't add a second controller (Trackball/Map) per mode; `controls.target` is shared by clipping, camera-animator and ortho sync, so a separate target would desync them.
- **`TransformControls` (three r170) is not an `Object3D`** — add its gizmo with `scene.add(tc.getHelper())`, never `scene.add(tc)`, and traverse `tc.getHelper()` (not `tc`) when raising the gizmo's `renderOrder`/`depthTest`. `tc` has no `traverse`.
- **Marker pins** are one `THREE.Points` (`sizeAttenuation:false`, constant on-screen size) drawn twice, `LessEqualDepth` + faint `GreaterDepth`. Don't go back to an object per marker (thousands of draw calls), switch `sizeAttenuation` on (pins would scale with zoom), or drop the ghost pass (occluded pins would vanish). Pick with `markerManager.pick()`, not a raycast.
- **Marker labels** are gated by `DisplaySettings.markerLabelMode` — default `"hover"`. Don't hardcode always-on labels; respect the setting.
- **`uiScale` must not scale the canvas** — it scales chrome via `--pcv-scale` + `zoom` only. Applying `zoom`/scale to the viewport/canvas would degrade WebGL resolution and break pointer-to-NDC math.
- **`DataProvider`** resolves image URLs via `adapter.resolveUrl()` at fetch time. The `CameraData.image` field in context is always a full URL, not a relative path.
