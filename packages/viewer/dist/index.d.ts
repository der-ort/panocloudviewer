import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import * as react_jsx_runtime from 'react/jsx-runtime';
import React, { ReactNode } from 'react';
import * as class_variance_authority_types from 'class-variance-authority/types';
import { VariantProps } from 'class-variance-authority';
import * as SliderPrimitive from '@radix-ui/react-slider';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import * as TogglePrimitive from '@radix-ui/react-toggle';
import * as SelectPrimitive from '@radix-ui/react-select';
import { ClassValue } from 'clsx';

/**
 * Manages 6 face-center handles for interactive Box3 resizing, rendered as
 * outward-pointing AXIS ARROWS (shaft + cone) mounted on each face — drag an
 * arrow to push/pull that face. Each arrow carries an invisible grab sphere as
 * its hitbox, kept deliberately tight so the rotation rings never contend with it.
 */
declare class FaceHandleController {
    private scene;
    private camera;
    private domElement;
    private handles;
    private box;
    private onChange;
    private drag;
    private hoveredHandle;
    private raycaster;
    private group;
    private disposed;
    /** Orientation of the box (full 3-axis rotation). */
    private _quaternion;
    constructor(scene: THREE.Scene, camera: THREE.Camera, domElement: HTMLElement);
    private shaftGeometry;
    private coneGeometry;
    private grabGeometry;
    /** One invisible material shared by all grab spheres. */
    private grabMaterial;
    private createHandles;
    attach(box: THREE.Box3, onChange: (box: THREE.Box3) => void): void;
    /** Set the box's orientation (full 3-axis) so handles follow it. */
    setQuaternion(q: THREE.Quaternion): void;
    detach(): void;
    isAttached(): boolean;
    /** Show/hide the whole handle group without detaching (keeps box binding). */
    setGroupVisible(visible: boolean): void;
    isDragging(): boolean;
    getHandleMeshes(): THREE.Mesh[];
    /** Mount each arrow on its face of the current box (size: see fitToScreen). */
    updatePositions(): void;
    /**
     * One size on screen, whatever the box: sized to the box diagonal, the
     * arrows grew with every resize and turned into blobs on a room-sized box.
     * Each arrow stands a few pixels off its face, pointing outward.
     */
    private fitToScreen;
    /**
     * Try to start a drag. Call on pointerdown.
     * Returns true if a handle was grabbed (caller should disable orbit controls).
     */
    onPointerDown(clientX: number, clientY: number): boolean;
    /** World-space unit vector for a box-local face axis, rotated by the box orientation. */
    private worldAxisFor;
    /** Update the box during a drag. Call on pointermove. */
    onPointerMove(clientX: number, clientY: number): void;
    /** End the drag. Call on pointerup. */
    onPointerUp(): void;
    /** Update hover highlight. Call on pointermove when not dragging. */
    updateHover(clientX: number, clientY: number): void;
    dispose(): void;
    private hitTest;
    private setRaycasterFromClient;
    private setHandleColor;
}

/**
 * Three quarter-circle rotation handles for the clip box, replacing the stock
 * TransformControls rotate gizmo. The stock gizmo's invisible picker tori span
 * (nearly) the full circle, so its hitboxes constantly overlapped the resize
 * handles — here the hitbox is a fat torus over EXACTLY the visible quarter,
 * so the rings can never grab a drag outside what the user sees.
 *
 * The three quarters meet at the box's +X/+Y/+Z corner region (Blender-style
 * corner triad): X-ring spans +Y→+Z, Y-ring +Z→+X, Z-ring +X→+Y. They follow
 * the box's position and orientation, but keep one size on screen: sized to
 * the box, they grew with every resize and dwarfed a room-sized box.
 */
declare class RotationRingController {
    private scene;
    private camera;
    private domElement;
    private group;
    private rings;
    private raycaster;
    private drag;
    private hovered;
    private onRotate;
    private center;
    private quaternion;
    private attached;
    constructor(scene: THREE.Scene, camera: THREE.Camera, domElement: HTMLElement);
    private buildRings;
    /** Show the rings on a box and receive the new orientation while dragging. */
    attach(box: THREE.Box3, quaternion: THREE.Quaternion, onRotate: (q: THREE.Quaternion) => void): void;
    detach(): void;
    isAttached(): boolean;
    isDragging(): boolean;
    /** Show/hide without detaching (outline toggle). */
    setGroupVisible(visible: boolean): void;
    /** Follow the box: center and orientation (the radius is set per frame). */
    updatePose(box: THREE.Box3, quaternion: THREE.Quaternion): void;
    /** Try to start a rotation drag. Returns true if an arc was grabbed. */
    onPointerDown(clientX: number, clientY: number): boolean;
    /** Rotate while dragging: signed angle between start and current plane vector. */
    onPointerMove(clientX: number, clientY: number): void;
    onPointerUp(): void;
    /** Hover highlight. Call on pointermove when not dragging. */
    updateHover(clientX: number, clientY: number): void;
    private setHover;
    private hitTest;
    private setRay;
    dispose(): void;
}

type ClipMode = "outside" | "inside";
interface ClipBoxEntry {
    id: string;
    name: string;
    box: THREE.Box3;
    mode: ClipMode;
    visible: boolean;
    /** Box orientation (full 3-axis rotation). Defaults to identity. */
    quaternion: THREE.Quaternion;
}
/** Manages multiple named clip boxes with TransformControls support */
declare class ClipManager {
    private sm;
    private entries;
    private helpers;
    private fills;
    private draftHelper;
    private selectedId;
    /** Move gizmo (translate arrows at the box center) — three.js TransformControls. */
    private tcMove;
    private pivot;
    /** Face-mounted resize arrows (scaling). */
    private _faceHandles;
    /** Quarter-circle rotation arcs (custom — exact hitboxes, see RotationRingController). */
    private _rotRings;
    /** Active transform mode for the selected box (move / scale / rotate). */
    private _transformMode;
    /** Global clipping enable flag. When false, boxes stay visible but no clipping is applied. */
    private _enabled;
    /** Whether box outlines / fills / handles render at all (off = clean screenshots). */
    private _outlinesVisible;
    onChange?: (boxes: ClipBoxEntry[]) => void;
    onSelectChange?: (id: string | null) => void;
    constructor(sm: SceneManager);
    /** Look up a box entry by id. */
    private entryOf;
    /**
     * Remove a Box3Helper from the scene and dispose BOTH its geometry and its
     * internally-created LineBasicMaterial. Box3Helper owns its material, so
     * disposing only the geometry (the easy-to-forget half) leaks it.
     */
    private disposeBox3Helper;
    /** Remove the invisible transform pivot mesh and dispose its geometry + material. */
    private disposePivot;
    /** In-flight init promise — guards against concurrent selectBox() double-init. */
    private _initTcPromise;
    private initTransformControls;
    private _doInitTransformControls;
    /**
     * Strip the translate gizmo's two-axis PLANE quads (children named XY/YZ/XZ)
     * so only the single-axis arrows and the center handle remain — the rotation
     * arcs occupy the mid-region instead. Hiding is NOT enough: the gizmo's
     * updateMatrixWorld forces `visible = true` on every handle each frame, so
     * the quads must be REMOVED from both the visible gizmo and the invisible
     * picker trees. Names are non-unique — collect first, then remove.
     */
    private _removePlaneHandles;
    /** Whether the translate gizmo is mid-drag (viewport uses this for ordering). */
    isGizmoDragging(): boolean;
    /**
     * Force the TransformControls gizmos to render on top of the point cloud.
     * The gizmos use default materials (depthTest=true, renderOrder=0) so they are
     * occluded by the dense cloud. Traverse each gizmo tree and disable depth
     * testing so the arrows/rings draw through.
     */
    private _raiseGizmo;
    /**
     * Build an axis-aligned box centered on the current view target, sized to sit
     * comfortably INSIDE the viewport at the current camera distance, then clamped
     * to the cloud bounds. This replaces the old behavior of spanning the whole
     * world box, which routinely extended far outside the viewport (and dwarfed
     * the resize handles). The result is always fully visible and easy to grab.
     */
    makeViewportBox(worldBox?: THREE.Box3): THREE.Box3;
    /**
     * Add a clip box sized to fit the current viewport (see {@link makeViewportBox}).
     * Preferred over `addBox(worldBox.clone())` for the "create default box" action.
     */
    addDefaultBox(worldBox?: THREE.Box3, name?: string): ClipBoxEntry;
    addBox(box: THREE.Box3, name?: string): ClipBoxEntry;
    selectBox(id: string | null): Promise<void>;
    /**
     * @deprecated All handle sets (move / scale / rotate) now show simultaneously
     * — there are no modes to switch. Kept as a no-op for API compatibility.
     */
    setTransformMode(_mode: "translate" | "scale" | "rotate"): void;
    /** @deprecated See {@link setTransformMode}. Always returns "scale". */
    getTransformMode(): "translate" | "scale" | "rotate";
    /** Get the face handle controller (for viewport event forwarding) */
    get faceHandles(): FaceHandleController | null;
    /** Get the rotation-ring controller (for viewport event forwarding). */
    get rotationRings(): RotationRingController | null;
    /** Attach the face-resize handles to the selected box with the sync callback. */
    private _attachFaceHandles;
    /**
     * Attach ALL handle sets to the selected box at once — no mode switching:
     * - translate arrows at the center (TransformControls),
     * - 6 face-mounted resize arrows (scaling),
     * - 3 quarter-circle rotation arcs whose hitboxes match the visible arcs
     *   exactly, so they cannot contend with the resize arrows.
     */
    private _showSelectionHandles;
    /** Detach every selection handle set: translate gizmo, resize arrows, rotation arcs. */
    private _detachHandles;
    /**
     * Reset a box's orientation back to axis-aligned (identity rotation). Targets
     * the given box, or the selected one when omitted.
     */
    resetRotation(id?: string): void;
    removeBox(id: string): void;
    setBoxMode(id: string, mode: ClipMode): void;
    /**
     * Set the clip mode for ALL boxes at once. potree-core only supports a single
     * global clip mode, so boxes must never diverge — use this instead of
     * per-box setBoxMode when changing the effective mode.
     */
    setModeAll(mode: ClipMode): void;
    /**
     * Globally enable/disable clipping without removing any boxes. When disabled,
     * boxes remain visible as wireframes/fills but no actual clipping is applied.
     */
    setEnabled(enabled: boolean): void;
    isEnabled(): boolean;
    /**
     * Whether a world-space point survives the current clipping (i.e. is part of
     * the kept/visible region). Used to cull out-of-bounds panorama markers and to
     * reject picks on clipped-away points. Returns true when clipping is off or
     * there are no visible boxes.
     */
    isPointVisible(p: THREE.Vector3): boolean;
    /** Point-in-(rotated)-box test using the entry's center, size and quaternion. */
    private _pointInBox;
    /**
     * Globally show/hide ALL box outlines, fills, handles and gizmos WITHOUT
     * affecting clipping — clipping stays active so you keep the cropped view but
     * get a clean image (e.g. for screenshots). Per-box visibility still applies
     * when outlines are on.
     */
    setOutlinesVisible(visible: boolean): void;
    areOutlinesVisible(): boolean;
    /** Apply the global outline flag (and per-box visibility) to all scene objects. */
    private _applyOutlineVisibility;
    setBoxVisible(id: string, visible: boolean): void;
    renameBox(id: string, name: string): void;
    getBoxes(): ClipBoxEntry[];
    getSelectedId(): string | null;
    hasBox(): boolean;
    /** Draft box — live drag preview, no clip applied */
    setDraft(box: THREE.Box3 | null): void;
    clear(): void;
    dispose(): void;
    private syncFromPivot;
    /**
     * Set wireframe color: selected → bright yellow; deselected → black so the
     * inactive crop boxes recede (and read cleanly on light point clouds).
     */
    private _highlightHelper;
    private updateHelper;
    /**
     * Push the boxes to every loaded cloud's material. Every mutation does this;
     * call it yourself after loading a cloud, which arrives without them.
     */
    applyAll(): void;
}

/**
 * Storeys: which height of a scan is which floor, and the horizontal cut that
 * shows one of them. Same rules as the platform's `storeys.ts` (its Zod schema
 * and `cutRange`), so a `storeys.json` from data-prep validates the same here.
 *
 * `elevation` is the finished-floor height in the cloud's OWN coordinates — the
 * z the camera and clip boxes speak. `index` is the label the rail shows.
 */
interface Storey {
    index: number;
    elevation: number;
    name?: string;
}
interface StoreysConfig {
    storeys: Storey[];
    /** Metres the cut reaches above a storey's floor, 0–10. Default {@link DEFAULT_OFFSET_ABOVE}. */
    offsetAbove?: number;
}
declare const DEFAULT_OFFSET_ABOVE = 1;
/**
 * How far below a storey level the cut reaches, so the floor itself — the
 * points scanned on the slab — stays in view. Not a setting: the floor is the plan.
 */
declare const CUT_BELOW = 0.3;
/** The clip box the storey cut owns, told apart from a person's own by this name. */
declare const STOREY_CUT_NAME = "storey-cut";
/** The z-range kept for a storey: a little below the floor, `offsetAbove` over it. */
declare function cutRange(elevation: number, offsetAbove: number): [number, number];
/**
 * Cut the cloud to one storey, or take the cut away (`elevation` null). The
 * cut is an ordinary clip box named {@link STOREY_CUT_NAME} spanning the whole
 * plan (the world box padded 1 m in x/y); only that box is replaced, a box the
 * person drew stays. The camera does not move.
 *
 * Sets every box to "outside" (keep what is inside): potree-core has one clip
 * mode for all boxes, so a person's "inside" box follows. Visible boxes in
 * "outside" mode keep their union, so a person's own box shows through the cut.
 */
declare function cutToStorey(clipManager: ClipManager, worldBox: THREE.Box3, elevation: number | null, offsetAbove?: number): void;
type StoreysResult = {
    ok: true;
    value: Required<Pick<StoreysConfig, "offsetAbove">> & StoreysConfig;
} | {
    ok: false;
    issues: string[];
};
/**
 * Check storeys the way the platform's `storeysSchema` does: 1–60 storeys,
 * integer index in −20…200 used once, finite elevation rising storey by
 * storey, optional name 1–80 characters after trimming, offsetAbove 0–10
 * (default 1). Returns the cleaned value (names trimmed) or the issues.
 */
declare function validateStoreys(input: unknown): StoreysResult;

interface S3Source {
    type: "s3";
    /** Base URL for all point cloud files, ending with "/" */
    baseUrl: string;
    /** Optional auth headers (e.g. { Authorization: "Bearer ..." }) */
    headers?: Record<string, string>;
}
interface LocalSource {
    type: "local";
    /** Absolute path to the point cloud folder (Electron only) */
    basePath: string;
}
interface ElectronSource {
    type: "electron";
    /** Absolute path to the point cloud folder */
    basePath: string;
}
type PointCloudSource = S3Source | LocalSource | ElectronSource;
interface CameraPosition {
    x: number;
    y: number;
    z: number;
}
interface CameraRotation {
    x: number;
    y: number;
    z: number;
    w: number;
}
interface CameraData {
    name: string;
    index: number;
    image: string | null;
    /** Low-res thumbnail URL for sidebar lists (falls back to image if absent) */
    thumbnail?: string | null;
    representation?: "sphericalRepresentation" | "pinholeRepresentation" | "cylindricalRepresentation";
    position?: CameraPosition;
    rotation?: CameraRotation;
    yaw_deg?: number;
    description?: string;
    position_source?: "scan" | "image";
    _project?: string;
}
type MeasurementType = "point" | "distance" | "height" | "area" | "volume" | "angle" | "profile";
interface Measurement {
    id: string;
    type: MeasurementType;
    label: string;
    points: THREE.Vector3[];
    /** Computed result value (meters, m², m³, radians depending on type) */
    value?: number;
    /** For volume measurements: the defining box (serializable) */
    box?: {
        min: [number, number, number];
        max: [number, number, number];
    };
    color: string;
    visible: boolean;
    selected: boolean;
}
type ExportView = "current" | "top" | "front" | "side" | "back" | "custom";
type ExportFormat = "png" | "jpeg";
interface ExportOptions {
    view: ExportView;
    scale: 1 | 2 | 4;
    background: "white" | "black" | "transparent";
    showScaleBar: boolean;
    format: ExportFormat;
    quality?: number;
}
type Theme = "dark" | "light" | "system";
/**
 * - `"professional"`: the full toolset.
 * - `"lite"`: nav modes, basic measurements, panorama/theme toggles.
 * - `"view"`: look and adjust, don't measure — the viewport, panorama markers,
 *   display settings and fullscreen; no measure, clip or export (`ViewLayout`).
 */
type UiMode = "professional" | "lite" | "view";
/**
 * Which 360° panorama viewer engine renders the equirectangular overlay when a
 * camera marker is opened.
 * - `"photo-sphere-viewer"` (default): feature-rich (zoom, markers, gallery,
 *   virtual-tour, …), Three.js based; loaded from CDN with its own isolated
 *   Three.js instance so it does not clash with the viewer's pinned Three.js.
 * - `"pannellum"`: lightweight, mature; loaded from CDN. Optional fallback.
 */
type PanoEngine = "pannellum" | "photo-sphere-viewer";
/** A camera pose in the cloud's own coordinates (Z up). */
interface ViewerView {
    position: [number, number, number];
    target: [number, number, number];
    /** Default `[0, 0, 1]`. */
    up?: [number, number, number];
}
interface ViewerConfig {
    source: PointCloudSource;
    theme?: Theme;
    /** Initial point budget (default: 2_000_000) */
    pointBudget?: number;
    /**
     * Panorama features (default true). `<PanoCloudViewer panoramas={false}>`
     * sets this and has the DataProvider skip cameras.json, so no marker, tab
     * or toggle appears; with your own providers pass `enablePanoramas={false}`
     * to `<DataProvider>`.
     */
    enablePanoramas?: boolean;
    /** Custom class name for the root element */
    className?: string;
    /** Called when a camera marker is selected */
    onCameraSelect?: (camera: CameraData) => void;
    /**
     * Measurements were created, renamed or removed: the whole list. Read at
     * mount (the Viewport subscribes with `MeasurementManager.addChangeListener`).
     */
    onMeasurementChange?: (measurements: Measurement[]) => void;
    /** Display settings overrides (marker/measurement sizing) */
    displaySettings?: Partial<DisplaySettings>;
    /**
     * UI complexity mode.
     * - "professional" (default): full toolset — all measurements, clipping, display controls, export, all sidebar tabs.
     * - "lite": beginner set — nav modes, basic measurements (point/distance/height), panorama/minimap/theme toggles only.
     * - "view": the viewport with panorama markers, display settings and fullscreen; no measure, clip or export.
     */
    uiMode?: UiMode;
    /**
     * Which 360° panorama engine renders the equirectangular overlay.
     * Defaults to `"photo-sphere-viewer"`.
     */
    panoEngine?: PanoEngine;
    /** Show the Pannellum / PSV switch in the panorama header (default false: a developer tool). */
    showPanoEngineSwitch?: boolean;
    /**
     * Where the camera opens. Applied while the scan loads, so neither the load's
     * fit nor the auto-frame flight moves away from it. Read once, at mount.
     */
    initialView?: ViewerView;
    /**
     * The scan's storeys: the layouts show a rail that cuts the cloud to one of
     * them (`cutToStorey`). Checked with `validateStoreys`; invalid storeys show
     * no rail and a console warning.
     */
    storeys?: StoreysConfig;
    /**
     * The scan failed to load (network, a missing `metadata.json`, a bad file).
     * The Viewport also shows a localised error with a retry button.
     */
    onLoadError?: (error: unknown) => void;
}
type ActiveTool = "none" | "measure-point" | "measure-distance" | "measure-height" | "measure-area" | "measure-volume" | "measure-angle" | "measure-profile" | "section-box" | "section-plane" | "annotate";
type NavigationMode = "orbit" | "free" | "pan";
type CameraProjection = "perspective" | "orthographic";
type DisplayPreset = "compact" | "standard" | "prominent";
interface DisplaySettings {
    /**
     * Which preset the current values came from, or `"custom"` after any manual
     * slider tweak — so preset cards never claim to be active when the values
     * have diverged.
     */
    preset: DisplayPreset | "custom";
    /**
     * @deprecated No-op: `LineBasicMaterial.linewidth` is ignored by WebGL.
     * Kept only so existing DisplaySettings literals keep compiling.
     */
    measurementLineWidth: number;
    /** Measurement label scale multiplier (1.0 = default) */
    measurementLabelScale: number;
    /** Measurement sphere radius in world units */
    measurementSphereRadius: number;
    /** Marker sphere scale multiplier on auto-calculated radius */
    markerSphereScale: number;
    /** Marker sphere opacity (0-1) */
    markerSphereOpacity: number;
    /** Marker label scale multiplier */
    markerLabelScale: number;
    /**
     * When marker labels are shown.
     * - "hover"  (default): label shown only for the hovered/selected marker
     * - "always": all labels shown
     * - "hidden": no labels shown
     * Optional for backward compatibility with existing DisplaySettings literals.
     */
    markerLabelMode?: "hover" | "always" | "hidden";
}
declare const DISPLAY_PRESETS: Record<DisplayPreset, DisplaySettings>;

interface SceneManagerOptions {
    canvas: HTMLElement;
    onFpsUpdate?: (fps: number) => void;
    onPointsUpdate?: (loaded: number) => void;
    /** The GPU dropped the WebGL context: nothing draws until it is restored. */
    onContextLost?: () => void;
    /** The context is back; three re-uploads what it owns on the next frame. */
    onContextRestored?: () => void;
}
/** Manages the Three.js scene, camera, renderer and animation loop */
declare class SceneManager {
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    private _navMode;
    private _projection;
    private _orthoCamera;
    /** WASD/QE fly speed as a fraction of the camera→target distance per second
     *  (scales with zoom so it feels consistent at room and site scale). */
    flySpeed: number;
    private heldKeys;
    private _flyFwd;
    private _flyRight;
    private _flyMove;
    private animationId;
    private lastTime;
    private frameCount;
    private fpsInterval;
    private onFpsUpdate?;
    private onPointsUpdate?;
    private onContextLost?;
    private onContextRestored?;
    private _contextLost;
    /** Fetched while the context is alive: getExtension returns null once it is lost. */
    private _loseContextExt;
    private resizeObserver;
    private frameCallbacks;
    private postRenderCallbacks;
    potree: unknown;
    pointClouds: unknown[];
    constructor({ canvas, onFpsUpdate, onPointsUpdate, onContextLost, onContextRestored }: SceneManagerOptions);
    /** Bound so it can be removed in dispose(); blocks native drag/ghost-image. */
    private preventDragStart;
    private handleContextLost;
    private handleContextRestored;
    /** True between webglcontextlost and webglcontextrestored. */
    get contextLost(): boolean;
    /**
     * Ask for a lost context back. Resolves true once it is restored (at once if
     * it is not lost), false if it has not come back within `timeoutMs`.
     *
     * Only a context lost through WEBGL_lose_context can be asked back; after a
     * real GPU loss the browser restores it by itself, or not at all.
     */
    restoreContext(timeoutMs?: number): Promise<boolean>;
    /** Keys we fly with (layout-independent physical codes). */
    private static readonly FLY_CODES;
    private onKeyDown;
    private onKeyUp;
    /** Held keys would otherwise stick if the window loses focus mid-press. */
    private onWindowBlur;
    /**
     * Apply WASD (fly along the view) + Q/E (world up/down) for this frame.
     * Moves the camera AND the orbit target by the same vector so OrbitControls
     * stays consistent (the pivot travels with the camera, like a fly cam).
     */
    private _applyFlyKeys;
    private onResize;
    /** Start the render loop */
    start(): void;
    /** Register a callback run every frame before render */
    addFrameCallback(cb: () => void): void;
    /** Remove a previously registered pre-render frame callback */
    removeFrameCallback(cb: () => void): void;
    /** Register a callback run every frame AFTER the main render (for overlays) */
    addPostRenderCallback(cb: () => void): void;
    /** Remove a previously registered post-render callback */
    removePostRenderCallback(cb: () => void): void;
    /** Current navigation mode */
    get navigationMode(): NavigationMode;
    /** Current camera projection */
    get projection(): CameraProjection;
    /**
     * Switch between perspective and orthographic projection.
     * PerspectiveCamera always drives OrbitControls and potree LOD — the ortho
     * camera is synced from it each frame and used only for rendering.
     */
    setProjection(mode: CameraProjection): void;
    /**
     * Sync the ortho camera to the perspective camera's view each frame.
     * Frustum is derived from the perspective camera's FOV and current distance
     * to the orbit target so the visual scale matches.
     */
    private _syncOrthoCamera;
    /**
     * Switch between navigation modes. All three reconfigure the SAME OrbitControls
     * instance (zoom-to-cursor + damping throughout) so the orbit target remains
     * authoritative for clipping, minimap, camera animation and ortho sync.
     * - orbit: CAD turntable — left-drag rotate, middle dolly, right pan, full sphere.
     * - free:  Blender-ish free orbit — left/middle drag rotate, right pan, full sphere.
     * - pan:   Map / top-down — left-drag pans, horizon-locked, right-drag rotates.
     */
    setNavigationMode(mode: NavigationMode): void;
    /**
     * Set fly movement speed. Kept for API compatibility.
     */
    setFlySpeed(speed: number): void;
    /** Stop animation loop and dispose resources */
    dispose(): void;
    /**
     * Where the camera goes to frame `box`: the target at its centre, the
     * distance at which it fills the view, along `dir` (default the oblique 3/4
     * view from the front, slightly above, so the Z-up horizon stays level).
     */
    fitParams(box: THREE.Box3, dir?: THREE.Vector3): {
        target: THREE.Vector3;
        position: THREE.Vector3;
    };
    /** Fit camera to bounding box */
    fitToBox(box: THREE.Box3): void;
    /**
     * The camera the scene is actually rendered with — the synced ortho camera in
     * orthographic mode, otherwise the perspective camera. Picking/raycasting MUST
     * use this so screen rays match what's displayed (perspective rays diverge,
     * ortho rays are parallel).
     */
    getActiveCamera(): THREE.PerspectiveCamera | THREE.OrthographicCamera;
    /** Scale registered screen-space sprites by `factor` (for the ortho pass); returns those scaled so the caller can restore them. */
    private _screenGroups;
    private _scaleScreenSprites;
    /** Raycast against objects in scene */
    raycast(normalizedX: number, normalizedY: number, objects: THREE.Object3D[]): THREE.Intersection[];
    /**
     * Pick a point on the point cloud using potree-core's GPU picker.
     * Returns the world-space position of the closest point under the cursor,
     * or null if nothing was hit. `windowPx` is the pick window's edge in CSS
     * px: the point nearest the cursor inside it wins (`PRECISE_PICK_WINDOW`
     * for the point under the cursor).
     */
    pickPoint(normalizedX: number, normalizedY: number, windowPx?: number): THREE.Vector3 | null;
}

/** Abstraction over file loading - allows S3, Electron, and local HTTP sources */
interface FileSourceAdapter {
    /** Resolve a relative path to a full URL or absolute path */
    resolveUrl(relativePath: string): string;
    /** Fetch JSON data */
    fetchJson<T>(relativePath: string): Promise<T>;
    /** Fetch binary data */
    fetchBinary(relativePath: string): Promise<ArrayBuffer>;
    /** Optional: fetch with custom headers (used by potree-core RequestManager) */
    fetchWithHeaders?(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
    /** Optional: list directories (used for multi-project scanning) */
    listDirectories?(path: string): Promise<string[]>;
}
/** HTTP/S3 adapter - works in browser and Electron via fetch */
declare class S3SourceAdapter implements FileSourceAdapter {
    private baseUrl;
    private headers;
    constructor(baseUrl: string, headers?: Record<string, string>);
    resolveUrl(relativePath: string): string;
    fetchJson<T>(relativePath: string): Promise<T>;
    fetchBinary(relativePath: string): Promise<ArrayBuffer>;
    fetchWithHeaders(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}
/** Electron IPC adapter - uses window.electronFS bridge exposed by preload */
declare class ElectronSourceAdapter implements FileSourceAdapter {
    private basePath;
    constructor(basePath: string);
    resolveUrl(relativePath: string): string;
    fetchJson<T>(relativePath: string): Promise<T>;
    fetchBinary(relativePath: string): Promise<ArrayBuffer>;
    listDirectories(path: string): Promise<string[]>;
}
/** Create the appropriate adapter from a source config */
declare function createAdapter(source: PointCloudSource): FileSourceAdapter;

type ColorMode = "rgb" | "height" | "intensity" | "intensity_gradient" | "classification" | "return_number" | "source";
interface PointCloudMetadata {
    name: string;
    points: number;
    boundingBox: {
        min: [number, number, number];
        max: [number, number, number];
    };
    spacing?: number;
    version?: string;
    /** Coordinate reference system (proj4/WKT/EPSG). Empty/absent = not georeferenced. */
    projection?: string;
    offset?: [number, number, number];
    scale?: [number, number, number];
}
/** Georeference status of a loaded cloud (surfaced in the cloud info / About). */
interface GeoInfo {
    /** True when the cloud carries a non-empty CRS in metadata.json. */
    georeferenced: boolean;
    /** The raw CRS string (proj4/WKT/EPSG), or "" when absent. */
    projection: string;
}
/** Loads Potree 2.0 point clouds (octree.bin + hierarchy.bin + metadata.json) via potree-core */
declare class PointCloudLoader {
    private sceneManager;
    private adapter;
    private currentClouds;
    private hasRgb;
    /** CRS string from metadata.json (empty = not georeferenced). */
    private _projection;
    /** World-space bounding box of the loaded point cloud (available after load) */
    worldBox: THREE.Box3;
    constructor(sceneManager: SceneManager, adapter: FileSourceAdapter);
    /** Point budget actually applied by the last load() (auto-derived or explicit). */
    appliedBudget: number;
    /**
     * True when the last load() left the camera where it was instead of framing
     * the scan, because it had been moved while the scan loaded: a shared view
     * link, a restored scene, the person. That view wins.
     */
    keptView: boolean;
    /**
     * Load a point cloud from the adapter's base URL.
     * @param pointBudget Explicit budget. When omitted, the budget is derived
     *                    from the cloud's total point count via
     *                    {@link PointCloudLoader.calcOptimalBudget} — no fixed cap.
     *
     * Frames the camera on the scan unless the camera moved while it loaded
     * (see {@link keptView}), or `options.keepView` says the current view is
     * the one to keep (a host's opening view, set before the call — e.g. on a
     * retry, where the camera already sits there and so does not "move").
     * Resets point size and colour to the defaults; apply a saved display state
     * after the promise resolves.
     */
    load(metadataPath?: string, pointBudget?: number, options?: {
        keepView?: boolean;
    }): Promise<void>;
    /**
     * The building, not the scan: the box the camera frames. A scan's bounding box
     * also holds the street, the neighbours and stray points metres up in the sky,
     * so framing it aims at empty space. Empty until set or computed; `frameBox`
     * falls back to `worldBox`.
     */
    coreBox: THREE.Box3;
    get frameBox(): THREE.Box3;
    /** A box the delivery carries (`frame.json`): wins over the computed one. */
    setCoreBox(box: THREE.Box3): void;
    /** Points loaded so far across all clouds — what `computeCoreBox` has to work with. */
    get loadedPointCount(): number;
    /**
     * Per axis the 2nd to 98th percentile of the loaded points, in world space.
     * The coarse octree levels load first and are an even sample of the whole
     * scan, so a few hundred thousand points are enough; the tails cut are the
     * outliers. Returns null with too few points to say anything.
     */
    computeCoreBox(sample?: number, tail?: number): THREE.Box3 | null;
    /** Set color mode on all loaded clouds */
    setColorMode(mode: ColorMode): Promise<void>;
    /** Whether the loaded cloud has RGB data */
    get hasRgbData(): boolean;
    /** CRS string from metadata.json ("" when not georeferenced). */
    get projection(): string;
    /** Whether the cloud carries a non-empty CRS. */
    get isGeoreferenced(): boolean;
    /** Georeference status for the cloud info / About dialog. */
    getGeoInfo(): GeoInfo;
    /** Remove all loaded point clouds from scene, releasing their GPU buffers. */
    clear(): void;
    /** Set point budget on all loaded clouds */
    setPointBudget(budget: number): void;
    /** Survey-density clouds read as a solid wall of splats at 1.0; 0.1 shows the geometry. */
    static readonly DEFAULT_POINT_SIZE = 0.1;
    /** Set point size on all loaded clouds */
    setPointSize(size: number): void;
    /** Set point shape: 0=SQUARE, 1=CIRCLE, 2=PARABOLOID */
    setPointShape(shape: number): void;
    /** Set point size type: 0=FIXED, 1=ATTENUATED, 2=ADAPTIVE */
    setPointSizeType(type: number): void;
    /** Read metadata.json from adapter */
    readMetadata(path?: string): Promise<PointCloudMetadata | null>;
    /** Return the first loaded point cloud object, if any */
    getPointCloud(): THREE.Object3D | null;
    /**
     * The most an automatic budget asks for. 8% of an 870 M-point scan was a
     * 70 M budget: about 1.1 GB of point data once streamed, twice what a
     * laptop's integrated GPU has, at 8–10 fps. 6 M stays fluid there and still
     * shows a building in detail; the budget slider (an explicit budget) can go
     * higher on a machine that has the memory.
     */
    static readonly MAX_AUTO_BUDGET = 6000000;
    /**
     * Calculate an optimal point budget from the total point count.
     * Proportional (30% / 15% / 8% by cloud size), floored at 500K, never above
     * the cloud's own total, and capped at {@link MAX_AUTO_BUDGET}.
     */
    static calcOptimalBudget(totalPoints: number): number;
}

/** Easing curves for fly-to / keyframe animations. */
type Easing = "smooth" | "linear" | "easeInOut";
interface AnimOptions {
    position: THREE.Vector3;
    target: THREE.Vector3;
    /** Camera up vector to restore (prevents tilt when presets changed it). */
    up?: THREE.Vector3;
    duration?: number;
    easing?: Easing;
}
/** Smooth camera fly-to animation using requestAnimationFrame, no external deps */
declare class CameraAnimator {
    private camera;
    private controls;
    private animId;
    constructor(camera: THREE.PerspectiveCamera, controls: OrbitControls);
    flyTo({ position, target, up, duration, easing }: AnimOptions): Promise<void>;
    /** Fly to a camera marker position (offset behind the camera by `offset` units) */
    flyToCamera(camPos: THREE.Vector3 | [number, number, number], yawDeg?: number, offset?: number, duration?: number): Promise<void>;
    /**
     * Stop any in-flight animation. Note: the Promise returned by the interrupted
     * `flyTo()` is abandoned (never resolves) — callers awaiting it should not rely
     * on cancel() to settle it. Starting a new `flyTo()` cancels the previous one
     * the same way; that path is fine because the old promise is simply discarded.
     */
    cancel(): void;
}

/**
 * 3D panorama camera markers.
 *
 * All pins are ONE `THREE.Points` geometry, one vertex per camera in camera
 * index order, drawn with a round sprite texture at a constant on-screen size
 * (sizeAttenuation:false). Each marker used to be its own sprite, plus a ghost
 * sprite, plus a label sprite with its own canvas texture: 3,402 panoramas
 * were 6,813 draw calls a frame. Now the pins are two draw calls whatever
 * their number, and colour (hover, selection) and visibility (clip filter)
 * are per-vertex RGBA.
 *
 * Labels exist only while shown: on hover or selection, and in "always" mode
 * for the {@link MAX_LABELS} markers nearest the camera. Every label is a
 * canvas texture and a draw call, so labelling all of a crowded scan is what
 * the "always" mode must not do.
 *
 * ---------------------------------------------------------------------------
 * DEPTH: WHY THE PINS ARE DRAWN TWICE
 *
 * Pins used to carry `depthTest: false`, so every scan position floated on top
 * of the cloud — markers from the far side of a building sat over the wall in
 * front of you, and nothing about the picture said which room they were in.
 *
 * Plain `depthTest: true` fixes that and creates a worse problem: a marker
 * behind anything vanishes completely, and the only way to discover the next
 * room's panorama is to fly there. That is exactly what the original flag was
 * avoiding.
 *
 * So the pins are drawn twice from the same geometry, the two passes made
 * MUTUALLY EXCLUSIVE by the depth comparison rather than by draw order:
 *
 *   pins    depthFunc LessEqualDepth  → drawn only where they are in front
 *   ghosts  depthFunc GreaterDepth    → drawn only where they are behind
 *
 * Exactly one of the pair passes for any given pixel, so an unoccluded marker
 * is never the two of them stacked and brightened. Both leave `depthWrite`
 * off, so neither occludes the other or anything else.
 *
 * ---------------------------------------------------------------------------
 * PICKING
 *
 * {@link pick} works in screen space: a pin is a constant number of pixels, so
 * a world-space ray test is the wrong question. It ignores depth on purpose —
 * a ghosted marker stays clickable. Being behind a wall makes a panorama
 * harder to see, not unreachable.
 */
declare class MarkerManager {
    private scene;
    private group;
    private hoveredIdx;
    private selectedIdx;
    private labelMode;
    private _displaySettings;
    private _cameras;
    private _worldBox?;
    /** Shared circular pin texture (white; tinted per vertex). */
    private _pinTexture?;
    /** World-space vertical offset for the label anchor above the pin. */
    private _labelOffset;
    /** Optional clip predicate — markers whose position fails it are hidden. */
    private _clipFilter;
    private _geometry;
    private _pins;
    private _ghosts;
    /** Per camera: has a position and passes the clip filter. */
    private _shown;
    private _labels;
    /** "always" mode: the shown markers nearest the camera, which get labels. */
    private _nearest;
    /** Camera position the nearest set was computed for (Infinity = recompute). */
    private _nearestFrom;
    /** Canvas size and pin size in CSS pixels at the last render, for pick(). */
    private _view;
    private _pinPx;
    private _tmp;
    private _tmpColor;
    private _tmpMatrix;
    constructor(scene: THREE.Scene);
    /** Apply new display settings and rebuild all markers */
    applyDisplaySettings(settings: DisplaySettings): void;
    /** Build markers from camera data. Pass worldBox for auto-scaling. */
    build(cameras: CameraData[], worldBox?: THREE.Box3): void;
    /**
     * Hide panorama markers whose camera position falls outside the kept clip
     * region. Pass `null` to clear the filter (all markers visible). The predicate
     * is typically `ClipManager.isPointVisible`.
     */
    applyClipFilter(predicate: ((pos: THREE.Vector3) => boolean) | null): void;
    private _applyAllMarkerVisibility;
    /** Lazily build (and cache) the shared circular pin texture. */
    private _getPinTexture;
    /**
     * One pass over all pins.
     *
     * `pass` selects which half of the depth range it is allowed to draw in —
     * see the class comment. The two passes together cover every pixel exactly
     * once, so the pair never reads as one brighter marker.
     */
    private _makePins;
    /**
     * Per pass, per render: size the pins to the viewport (a PointsMaterial size
     * is pixels, the pin is a fraction of the view), and once per frame refresh
     * the "always" labels when the camera has moved.
     */
    private _beforeRender;
    /** ponytail: a sort of every shown marker per moving frame, ~0.5 ms at 3,400; a spatial index if it ever shows up in a profile. */
    private _updateNearest;
    /** Resolve whether a marker's label should be visible under the current mode. */
    private _labelShouldShow;
    /** Create the labels that should show, dispose the ones that should not. */
    private _syncLabels;
    private _disposeLabel;
    private _makeLabel;
    /** Set a pin's colour (both passes read the same vertex). */
    private _recolor;
    setVisible(visible: boolean): void;
    /**
     * The marker under a screen point: NDC in (as for `SceneManager.raycast`),
     * camera index out, -1 for none. Pass `sceneManager.getActiveCamera()`.
     * Nearest on screen wins; hidden and clipped markers never do.
     */
    pick(ndcX: number, ndcY: number, camera: THREE.Camera): number;
    /**
     * @deprecated Use {@link pick}: the pins are one `THREE.Points` now, so a
     * raycast hit carries the camera index as `intersection.index` (not
     * `object.userData.cameraIndex`), and three's Points threshold is in world
     * units while the pins are a pixel size.
     */
    getMeshes(): THREE.Object3D[];
    setHovered(idx: number): void;
    setSelected(idx: number): void;
    clear(): void;
    dispose(): void;
}

/** Manages 3D measurement visualizations in the scene */
declare class MeasurementManager {
    private scene;
    private group;
    private measurements;
    private _displaySettings;
    /**
     * One listener, assigned. Kept for hosts that set it; the viewer itself and
     * anything else that should not be overwritten use {@link addChangeListener}.
     */
    onChange?: (measurements: Measurement[]) => void;
    private listeners;
    /** Hear every change (create, rename, remove), beside `onChange`. Returns the unsubscribe. */
    addChangeListener(listener: (measurements: Measurement[]) => void): () => void;
    private emit;
    activeMeasurement: Measurement | null;
    /** BCP 47 language the labels write numbers in (the viewer sets it from its locale). */
    numberLocale: string;
    private previewLine;
    private _snapCross;
    private _snapLine;
    /** Area being drawn: its hatch, with the cursor as the next vertex. */
    private _snapHatch;
    private _crossTexture?;
    /** Reused Color for the per-frame snap update. */
    private _snapColor;
    private _dotTexture?;
    constructor(scene: THREE.Scene);
    getAll(): Measurement[];
    /**
     * The transient snap-cursor crosshair sprite (null when not measuring). The
     * magnifier hides this during its render pass — its low-res canvas texture
     * looks pixelated when zoomed, and the magnifier draws its own crisp
     * vector crosshair at the same point instead.
     */
    get snapIndicator(): THREE.Sprite | null;
    /** Write the labels' numbers in another language; redraws the existing ones. */
    setNumberLocale(lang: string): void;
    /** Apply new display settings and rebuild all existing measurements */
    applyDisplaySettings(settings: DisplaySettings): void;
    /** Rebuild all existing measurement visuals with current display settings */
    private _rebuildAll;
    /** Dispose geometry/materials and remove objects from the group */
    private _disposeObjects;
    /** Start a new measurement (call addPoint for each click, finish() to complete) */
    start(type: MeasurementType): Measurement;
    /** Add a 3D point to the active measurement */
    addPoint(point: THREE.Vector3): Measurement | null;
    /** Drop the measurement being drawn without keeping it. */
    cancel(): void;
    /** Finalize the active measurement */
    finish(): Measurement | null;
    /**
     * Show a snap preview at the given world position. Call this on every
     * mousemove while a measurement tool is active. Renders:
     *  - A crosshair at the snap position (shows where the point will be placed)
     *  - A rubber-band line from the last placed point to the snap position
     *  - For an area, its hatch with the snap position as the next vertex
     */
    updateSnap(worldPos: THREE.Vector3, color?: string): void;
    /** Build (and cache) the stylized crosshair sprite texture. */
    private _getCrossTexture;
    /** Show/hide ALL measurement objects (the whole group) — used by the Layers panel. */
    setVisible(visible: boolean): void;
    /** Hide the snap preview (call on mouse leave or tool deactivation) */
    clearSnap(): void;
    private _volumeDraft;
    /**
     * Show/update a volume draft box preview during drag creation, with a live
     * dimensions readout (L × W × H and m³) so the user sees what they're
     * defining before committing.
     */
    setVolumeDraft(box: THREE.Box3 | null): void;
    /** Create a volume measurement from a drag-defined box */
    addVolumeMeasurement(box: THREE.Box3): Measurement | null;
    private buildVolumeBoxObjects;
    private compute;
    /** Total 3D length along a polyline (sum of consecutive segment lengths). */
    private pathLength;
    /**
     * Newell's vector holds the outline's area twice over in each axis plane:
     * |n| / 2 in the polygon's own (best-fit) plane, |n.z| / 2 on the floor plan.
     * A floor or a slope up to ~45° (FLOOR_NZ, the hatch's rule) keeps the
     * floor-plan area it always had; on a wall the floor plan is a sliver — a
     * hatched facade read 0.01 m² — so a wall is measured in its own plane.
     */
    private polygonArea;
    private convexVolume;
    /**
     * Vertex marker: a constant screen-size dot sprite (like a map pin, not a
     * world-sized ball) so markers stay small and precise at any zoom level.
     * `measurementSphereRadius` acts as a size multiplier (0.15 = standard).
     */
    private makeVertexDot;
    /** Cached dot texture: white disc (tinted by material color) + dark outline ring. */
    private _getDotTexture;
    private buildObjects;
    /** World anchor for a measurement's label. */
    private labelAnchor;
    /**
     * Value label: constant screen-size sprite (`sizeAttenuation:false`) so it is
     * equally readable on a 5 m room and a 500 m site. Monospaced white text on a
     * dark card with the measurement color as border; the card width fits the
     * text so labels stay compact. `measurementLabelScale` multiplies the size.
     */
    private makeTextSprite;
    private rebuildPreview;
    /**
     * A line whose vertices are stored relative to its first point, which
     * becomes the object's position. Scans sit at large world coordinates (the
     * EPSG:4839 test scan at y ≈ −147 600 m), where float32 — the vertex buffer
     * and the GPU's matrix maths — resolves about 1.5 cm: absolute vertices
     * misplaced the line and made it jump by pixels as the camera moved, while
     * the dots (object positions) stayed put. three composes the position into
     * modelViewMatrix in float64, so the GPU only sees small numbers. Potree
     * places its edges the same way (Measure.js update()).
     */
    private makeLine;
    /**
     * Area hatch: a light fill plus 45° lines in the measurement's colour. Laid
     * out in the polygon's best-fit plane (Newell normal), so a wall reads like a
     * floor: triangulated there, so non-convex outlines fill correctly, and
     * hatched at 45° there. Drawn through the measured vertices rather than
     * flattened onto the plane, so an outline that is not quite flat (a ledge, a
     * plant) still meets its fill. World geometry, so it stays on the surface
     * while orbiting; through the cloud like the outline, and under it. Spacing
     * is about 1/20 of the polygon, rounded to a power of two and anchored at the
     * first vertex, so the lines hold still while the next vertex follows the
     * cursor. Relative to the first vertex, like makeLine.
     */
    private makeHatch;
    private clearPreview;
    rename(id: string, name: string): void;
    remove(id: string): void;
    clearAll(): void;
    /**
     * Tearing down the manager is not the user deleting measurements, so it
     * says nothing: the listener is dropped before the list is cleared. A host
     * that saves what `onChange` reports (the SMAAG platform syncs it to its
     * database) otherwise deleted every saved measurement each time the
     * viewport unmounted.
     */
    dispose(): void;
}

/** Options for {@link ExportManager.recordAnimation}. */
interface RecordOptions {
    /** Set the camera for absolute time `t` (seconds). Called once per frame. */
    sampleCamera: (t: number) => void;
    /** Total animation length in seconds. */
    durationSec: number;
    fps?: number;
    width?: number;
    height?: number;
    /** "current" keeps the live scene background; otherwise overrides it. Default "current". */
    background?: "white" | "black" | "transparent" | "current";
    bitrate?: number;
    onProgress?: (fraction: number) => void;
}
/** Renders orthographic views and exports them as image files */
declare class ExportManager {
    private sceneManager;
    constructor(sceneManager: SceneManager);
    /**
     * Record a camera animation to an MP4 Blob by rendering **frame by frame** at a
     * fixed resolution (default 1920×1080) and encoding with WebCodecs (exact
     * per-frame timestamps → no stutter, high bitrate → not over-compressed).
     * Rendering is deterministic (not real-time), so it's smooth regardless of how
     * long each frame takes. Requires WebCodecs (Chrome/Edge).
     */
    recordAnimation(opts: RecordOptions): Promise<Blob>;
    /**
     * Flip a bottom-up WebGL pixel buffer into top-down image order.
     * `readRenderTargetPixels` returns rows starting at the bottom of the frame;
     * ImageData / canvas expect the top row first.
     */
    private static flipY;
    /** World-space bounds of the loaded point clouds (potree octrees aren't Meshes). */
    private cloudBounds;
    /**
     * Capture a view to an image data URL. `view: "current"` snapshots exactly what
     * the user sees (the live camera); the other views render an orthographic shot
     * framed to the cloud bounds.
     */
    capture(options: ExportOptions): Promise<string>;
    /** Download a data URL as a file */
    static download(dataUrl: string, filename: string): void;
}

/**
 * World-orientation gizmo in the bottom-right corner, using three.js's native
 * {@link ViewHelper} for the visual (the colored X/Y/Z axis balls + labels).
 *
 * Two deviations from `ViewHelper`'s out-of-the-box behavior:
 *  1. **Placement** — we render its gizmo Object3D ourselves so the corner can be
 *     shifted left by `rightOffset` px (the Viewport feeds the open sidebar's
 *     width each frame, so the gizmo slides out from under it and back).
 *  2. **Click-to-snap** — `ViewHelper.handleClick()` animates with hard-coded
 *     **Y-up** targets and never touches OrbitControls, which would fight our
 *     Z-up setup (the "axis shift" bug). So we hit-test the axes ourselves and
 *     fly via the callback, which the Viewport wires to the Z-up-safe CameraAnimator.
 */
declare class AxisGizmo {
    readonly sm: SceneManager;
    private helper;
    /** Replica of ViewHelper's internal ortho camera (frustum + position) for render + hit-testing. */
    private orthoCamera;
    private raycaster;
    private _mouse;
    private _savedVp;
    private readonly dim;
    /** Shift the gizmo this many px left of the bottom-right corner (0 = corner). */
    rightOffset: number;
    /**
     * Called when the user clicks an axis. `dir` is the unit direction from the
     * orbit target toward the desired camera position (already nudged off the
     * ±Z pole so the Z-up orbit stays stable). The Viewport flies the camera there.
     */
    onAxisSelect: ((dir: THREE.Vector3) => void) | null;
    constructor(sm: SceneManager);
    /**
     * Render the gizmo into the bottom-right corner (shifted left by `rightOffset`).
     * Call from a post-render callback after the main scene renders. Mirrors
     * ViewHelper.render() but with our own viewport rect; scissor is already off
     * (the loop resets it before post-render callbacks).
     */
    render(): void;
    /**
     * Hit-test a click against the gizmo axes (bottom-right dim×dim square, shifted
     * left by `rightOffset`). Returns true (and invokes `onAxisSelect`) if an axis
     * was clicked; false to let the click fall through to normal viewport handling.
     */
    handleClick(clientX: number, clientY: number): boolean;
    dispose(): void;
}

/**
 * Edge of the GPU pick window, CSS px: the snap takes the rendered point
 * nearest the cursor inside it. Generous, so edges and poles are easy to hit.
 */
declare const PICK_WINDOW = 63;
/** The pick window in precision mode: the point under the cursor wins, not the nearest in 63 px. */
declare const PRECISE_PICK_WINDOW = 5;
declare function pickWindowSize(precise: boolean): number;
/** Edge of the loupe inset, CSS px. */
declare const MAGNIFIER_SIZE = 240;
/**
 * Edge of the screen crop the loupe magnifies, CSS px: the whole pick window
 * plus an eighth of it on each side, so any point the snap can reach is in
 * the loupe, with some surroundings to recognise where it is.
 */
declare function magnifierCrop(pickWindow: number): number;
declare const MAGNIFIER_CROP: number;
declare const MAGNIFIER_ZOOM: number;
/**
 * Where the inset goes (CSS px, top-left origin, canvas-relative): up-right of
 * the cursor, flipped near the right/top edges, clamped onto the canvas.
 * `rightInset` px at the right edge are covered by UI (an open sidebar) and
 * count as off-canvas.
 */
declare function insetRect(cx: number, cy: number, W: number, H: number, rightInset?: number, size?: number): {
    left: number;
    top: number;
};
/**
 * A world point's position in the inset (px, top-left origin) when the inset
 * magnifies the `crop` px square centred on the cursor (cx, cy). Null when the
 * point is behind the camera. Works for perspective and orthographic cameras.
 */
declare function projectToInset(world: THREE.Vector3, camera: THREE.Camera, W: number, H: number, cx: number, cy: number, crop?: number, size?: number): {
    x: number;
    y: number;
} | null;
/** What a click would place: a scan point, a point on the fallback plane, or nothing. */
type SnapKind = "point" | "plane" | "none";
/**
 * NavVis-style picking magnifier: while a measurement tool is active, a zoomed
 * inset near the cursor shows the whole pick window with some surroundings,
 * and marks the point a click will place (ring), the cursor (faint cross) and
 * the pick window (square).
 *
 * Implementation: a second render pass of the MAIN scene through a copy of
 * the active camera with a `setViewOffset` crop around the cursor, scissored
 * into the inset — a true crop-magnification of what is on screen, identical
 * for perspective and orthographic cameras. The markers are a second tiny
 * pass in inset pixels. No framebuffer readbacks, no `preserveDrawingBuffer`
 * (a readback-based 2D loupe was tried before and was slow and empty — see
 * CLAUDE.md).
 *
 * Potree LOD note: we deliberately do NOT call `potree.updatePointClouds` with
 * the zoom camera — that would re-target octree streaming every frame and
 * thrash the loader. The inset magnifies whatever LOD the main camera loaded,
 * which is exactly what the user is picking against.
 */
declare class MagnifierRenderer {
    private sm;
    private enabled;
    /** Latest cursor position (canvas-relative CSS px), or null when off-canvas. */
    private cursor;
    private snap;
    private snapKind;
    private precise;
    /** CSS px at the canvas's right edge covered by UI (an open sidebar): the inset flips left of it. */
    rightInset: number;
    private frameScene;
    private frameCamera;
    private frameDisposables;
    private window;
    private ring;
    private ringMat;
    private miss;
    private lead;
    private zoomPersp;
    private zoomOrtho;
    private savedVp;
    private savedSc;
    /** Inset size (CSS px) and zoom factor. */
    static readonly SIZE = 240;
    static readonly ZOOM: number;
    /**
     * Point size factor in the inset. The crop spreads points ZOOM× apart; ×ZOOM
     * sizes made them a few big blobs, ×1 sparse specks. √ZOOM keeps neighbours
     * apart and surfaces closed.
     */
    static readonly POINT_SCALE: number;
    /**
     * Objects hidden ONLY during the magnifier's scene render (restored right
     * after). Used for the measurement snap crosshair, whose low-res sprite
     * looks pixelated when zoomed — the magnifier draws its own crisp ring.
     */
    private hideProviders;
    constructor(sm: SceneManager);
    private _add;
    /** Register an object (via a getter, since it may be created lazily) to hide
     *  during the magnifier's render pass only. */
    hideDuringRender(provider: () => THREE.Object3D | null | undefined): void;
    setEnabled(enabled: boolean): void;
    isEnabled(): boolean;
    /**
     * Feed the latest cursor position (canvas-relative CSS px).
     * Call on mousemove while a measurement tool is active.
     */
    update(cx: number, cy: number): void;
    /**
     * The point a click will place — the same one the click commits — and what
     * it is; `color` is the measurement colour. `precise` draws the precision
     * pick window and a smaller ring.
     */
    setSnap(point: THREE.Vector3 | null, kind: SnapKind, precise?: boolean, color?: string): void;
    /** Hide the inset (cursor left the canvas / tool deactivated). */
    clearCursor(): void;
    /** Place the markers for this frame, in inset pixels (origin at the centre, y up). */
    private _placeMarkers;
    /** Render the inset. Register as a SceneManager post-render callback. */
    render(): void;
    /** Put the point sizes back and show the hidden objects again; a second call is a no-op. */
    private _restore;
    dispose(): void;
}

/** Serialisable viewer scene / perspective */
interface ViewerScene {
    id: string;
    name: string;
    createdAt: string;
    camera: {
        position: [number, number, number];
        target: [number, number, number];
        /** Camera up vector. Optional for backward compat with older saved scenes. */
        up?: [number, number, number];
    };
    clipBoxes: Array<{
        name: string;
        min: [number, number, number];
        max: [number, number, number];
        mode: ClipMode;
        visible: boolean;
    }>;
    colorMode: string;
    pointSize: number;
    pointBudget: number;
}
/**
 * Persists viewer scenes (perspectives) in localStorage.
 * Key is derived from the source URL so each project keeps its own list.
 */
declare class PresentationManager {
    private storageKey;
    private scenes;
    onChange?: (scenes: ViewerScene[]) => void;
    constructor(sourceKey: string);
    private load;
    private persist;
    getScenes(): ViewerScene[];
    addScene(scene: Omit<ViewerScene, "id" | "createdAt">): ViewerScene;
    removeScene(id: string): void;
    renameScene(id: string, name: string): void;
    /** Export all scenes as a JSON string (for sharing / backup) */
    exportJSON(): string;
    /** Import scenes from JSON string, merging with existing */
    importJSON(json: string): number;
    clear(): void;
}
/** Helper: capture current viewer state into a scene object */
declare function captureScene(name: string, cameraPos: {
    x: number;
    y: number;
    z: number;
}, cameraTarget: {
    x: number;
    y: number;
    z: number;
}, clipBoxes: ClipBoxEntry[], colorMode: string, pointSize: number, pointBudget: number, cameraUp?: {
    x: number;
    y: number;
    z: number;
}): Omit<ViewerScene, "id" | "createdAt">;

declare const CDN: {
    pannellumJs: string;
    pannellumCss: string;
    /** jsDelivr's `+esm` build inlines PSV's own three, so it never meets the viewer's. */
    psvEsm: string;
    psvCss: string;
    mp4Muxer: string;
};
type AssetName = keyof typeof CDN;
/**
 * The files under an asset base. `psv/core.mjs` must be a browser-ready ESM
 * bundle with three inlined (what jsDelivr's `+esm` serves), not the npm
 * package's entry, whose bare `three` import a browser cannot resolve.
 */
declare const ASSET_PATHS: Record<AssetName, string>;
/**
 * Load the engines from `base` in the {@link ASSET_PATHS} layout: an absolute
 * URL (`"https://assets.example.org/pcv"`) or a root-relative path
 * (`"/vendor"`). `null` goes back to the CDN; `""` too, with a warning (it is
 * almost always a missing environment variable). Set it before the first
 * panorama opens or video records: a module that has loaded stays loaded.
 */
declare function setAssetBase(next: string | null | undefined): void;
/** Where `name` loads from now. */
declare function assetUrl(name: AssetName): string;

/**
 * The language numbers are written in when a caller names none: German, the
 * product's default (1.234,56). Pass a BCP 47 tag ("en-US") for another.
 */
declare const DEFAULT_NUMBER_LOCALE = "de-DE";
/** A number with exactly `digits` decimals, written the way `lang` writes it. */
declare function formatNumber(value: number, digits?: number, lang?: string): string;
/**
 * Read a number typed the way `lang` writes it ("1.234,5" in German,
 * "1,234.5" in English). NaN for anything else: trailing text ("12abc"), or a
 * group separator out of place — "1.5" in German is not 1,5 and not 15.
 */
declare function parseNumber(text: string, lang?: string): number;
/** Format a length in meters — always metric, 2 decimals. */
declare function formatLength(meters: number, lang?: string): string;
/** Format area in square meters — always metric, 2 decimals. */
declare function formatArea(m2: number, lang?: string): string;
/** Format volume in cubic meters — always metric, 2 decimals. */
declare function formatVolume(m3: number, lang?: string): string;
/** Format angle in degrees */
declare function formatAngle(radians: number, lang?: string): string;
/**
 * Format a 3D coordinate for display. Semicolons between the axes: in German
 * the comma is the decimal separator.
 */
declare function formatCoord(x: number, y: number, z: number, decimals?: number, lang?: string): string;
/** Export measurements as a CSV string */
declare function exportMeasurementsCSV(measurements: Measurement[]): string;

/**
 * What goes fullscreen.
 * - `"viewer"` (default): the `.pcv` root. The viewer's dialogs portal into it
 *   (`usePcvRoot`), so they stay visible.
 * - `"document"`: the whole page, for a host whose own dialogs portal to
 *   `<body>` (outside a fullscreened element they are not drawn).
 *
 * Either way the root also fills the window while fullscreen is on, so where
 * the browser has no fullscreen (iPhone) or refuses it (a frame without
 * `allowfullscreen`), filling the window — or the frame — remains.
 */
type FullscreenTarget = "viewer" | "document";
interface FullscreenState {
    full: boolean;
    toggle: () => void;
    /** Whether the packaged layouts draw their toggle (`showFullscreen`). */
    show: boolean;
}
/** The viewer's fullscreen state and toggle; null outside `<PanoCloudViewer>`. */
declare function useFullscreen(): FullscreenState | null;

/**
 * Full locale dictionary for PanoCloudViewer.
 * Pass a partial override via `createLocale(en, overrides)` or supply a complete object.
 */
interface ViewerLocale {
    /** BCP 47 language numbers are written in (Intl.NumberFormat), e.g. "de-DE". */
    numberLocale: string;
    toolbar: {
        viewFit: string;
        viewTop: string;
        viewTopLabel: string;
        viewFront: string;
        viewFrontLabel: string;
        viewBack: string;
        viewBackLabel: string;
        viewLeft: string;
        viewLeftLabel: string;
        viewRight: string;
        viewRightLabel: string;
        viewBottom: string;
        viewBottomLabel: string;
        budget: string;
        pointBudgetTitle: (millions: number) => string;
        size: string;
        pointSizeTitle: (size: number) => string;
        panoramas: string;
        togglePanoramas: string;
        minimap: string;
        toggleMinimap: string;
        clouds: string;
        cloudSelector: string;
        theme: string;
        switchToLight: string;
        switchToDark: string;
        about: string;
        sidebar: string;
        toggleSidebar: string;
        colorMode: string;
        colorRgb: string;
        colorElevation: string;
        colorIntensity: string;
        colorIntensityGradient: string;
        colorClassification: string;
        colorReturnNumber: string;
        colorSource: string;
        quality: string;
        qualityPerformance: string;
        qualityBalanced: string;
        qualityHigh: string;
        navOrbit: string;
        navFree: string;
        navPan: string;
        navOrbitTitle: string;
        navFreeTitle: string;
        navPanTitle: string;
        camPerspective: string;
        camOrthographic: string;
        camPerspectiveTitle: string;
        camOrthographicTitle: string;
        settings: string;
        /** Unit after a number of millions (point budget): "M", "Mio.". */
        millionUnit: string;
    };
    exportPanel: {
        exportImageTitle: string;
        title: string;
        view: string;
        viewCurrent: string;
        viewTop: string;
        viewFront: string;
        viewSide: string;
        viewBack: string;
        scale: string;
        background: string;
        bgWhite: string;
        bgBlack: string;
        bgTransparent: string;
        format: string;
        exporting: string;
        download: string;
    };
    toolRail: {
        measureGroup: string;
        sectionGroup: string;
        measurePoint: string;
        measureDistance: string;
        measureHeight: string;
        measureArea: string;
        measureVolume: string;
        measureAngle: string;
        measureProfile: string;
        magnifier: string;
        clearMeasurements: string;
        drawClipBox: string;
        clipModeKeepInside: string;
        clipModeKeepOutside: string;
        removeClipBox: string;
        deselectClipBox: string;
        editClipBox: string;
        clipBox: string;
        clipPlane: string;
        cancelMeasurement: string;
    };
    sidebar: {
        tabLayers: string;
        tabPanoramas: string;
        tabScene: string;
        tabMeasurements: string;
        tabClassification: string;
        tabScenes: string;
        collapse: string;
        expand: string;
    };
    scenePanel: {
        pointClouds: string;
        noCloudLoaded: string;
        measurements: string;
        clearAll: string;
        none: string;
        sections: string;
        sectionHint: string;
        clipModeNote: string;
    };
    panoPanel: {
        searchPlaceholder: string;
        noResults: string;
        flyTo: string;
    };
    classificationPanel: {
        title: string;
        all: string;
        none: string;
        classLabels: Record<number, string>;
    };
    measurementsPanel: {
        noMeasurements: string;
        useMeasureToolHint: string;
        measurementCount: (count: number) => string;
        /** Asked before every "clear all": saved measurements cannot be restored. */
        confirmClearAll: (count: number) => string;
        downloadCsv: string;
        csv: string;
        clearAll: string;
        typePoint: string;
        typeDistance: string;
        typeHeight: string;
        typeArea: string;
        typeVolume: string;
        typeAngle: string;
        typeProfile: string;
        clickToRename: string;
        delete: string;
    };
    viewport: {
        overview: string;
        hintPoint: string;
        hintDistance: string;
        hintHeight: string;
        hintArea: string;
        hintAngle: string;
        hintProfile: string;
        hintSectionBox: string;
        hintVolumeFootprint: string;
        hintVolumeHeight: string;
        initialisingRenderer: string;
        /** Shown over the canvas when the GPU drops the WebGL context. */
        contextLostTitle: string;
        contextLostBody: string;
        /** Halves the point budget, gets the context back and reloads the scan in the same view. */
        contextLostReload: string;
        statusPts: (millions: number) => string;
        statusBudget: (millions: number) => string;
        statusFps: (fps: number) => string;
        /** Shown over the canvas when the scan does not load; the button loads it again. */
        loadErrorTitle: string;
        loadErrorBody: string;
        loadErrorRetry: string;
        /** The fullscreen toggle's label and tooltip, off and on. */
        fullscreen: string;
        exitFullscreen: string;
        /** Picking loupe readout: the label before the snapped point's height. */
        loupeHeight: string;
        /** …before its distance from the last placed point. */
        loupeDistance: string;
        /** …before its height difference to the last placed point (height tool). */
        loupeHeightDiff: string;
        /** A click places nothing here. */
        loupeNoPoint: string;
        /** No scan point under the cursor: a click places a point on the ground plane. */
        loupePlane: string;
        /** Precision mode (Alt held) is on. */
        loupePrecise: string;
        /** How to turn precision mode on, nudge the cursor and place the point by keyboard. */
        loupePreciseHint: string;
    };
    renderingSettings: {
        title: string;
        rgbSection: string;
        intensitySection: string;
        elevationSection: string;
        generalSection: string;
        gamma: string;
        brightness: string;
        contrast: string;
        range: string;
        rangeFrom: string;
        rangeTo: string;
        elevMin: string;
        elevMax: string;
        opacity: string;
        reset: string;
        display: string;
        measurementsAndMarkers: string;
        close: string;
    };
    scenesPanel: {
        saveScene: string;
        namePlaceholder: string;
        save: string;
        savedScenes: string;
        noScenes: string;
        restore: string;
        exportJson: string;
        importJson: string;
        defaultName: (n: number) => string;
        doubleClickToRename: string;
        deleteScene: string;
        clipCount: (n: number) => string;
        animation: string;
        flyTime: string;
        stay: string;
        easing: string;
        easeSmooth: string;
        easeLinear: string;
        easeInOut: string;
        videoBackground: string;
        bgCurrent: string;
        bgWhite: string;
        bgBlack: string;
        bgTransparent: string;
        loop: string;
        play: string;
        stop: string;
        video: string;
        videoTitle: string;
        rendering: (percent: number) => string;
        needTwoScenes: string;
        recordingFailed: string;
        seconds: (s: number) => string;
        /** A whole percentage, 0–100, the way the language writes it ("42 %", "42%"). */
        percent: (p: number) => string;
    };
    displaySettings: {
        title: string;
        presetsTab: string;
        advancedTab: string;
        preset_compact: string;
        preset_compact_desc: string;
        preset_standard: string;
        preset_standard_desc: string;
        preset_prominent: string;
        preset_prominent_desc: string;
        measurementsSection: string;
        lineWidth: string;
        labelScale: string;
        sphereRadius: string;
        markersSection: string;
        markerScale: string;
        markerOpacity: string;
        markerLabelScale: string;
        markerLabels: string;
        markerLabelHover: string;
        markerLabelAlways: string;
        markerLabelHidden: string;
        close: string;
    };
    about: {
        title: string;
        productName: string;
        description: string;
        engineLabel: string;
        panoramasLabel: string;
        uiLabel: string;
        versionTitle: string;
        georeference: string;
        georeferenced: string;
        notGeoreferenced: string;
        close: string;
    };
    panoViewer: {
        close: string;
    };
    /** Section headings of the workstation layout's floating palettes. */
    palettes: {
        tools: string;
        view: string;
        measure: string;
        clipping: string;
        navigation: string;
        projection: string;
    };
    /** Clip management toolbar strings */
    clipToolbar: {
        title: string;
        empty: string;
        addBox: string;
        clearAll: string;
        keepInside: string;
        keepOutside: string;
        show: string;
        hide: string;
        delete: string;
        /** @deprecated unused — handles show simultaneously (kept for locale compat) */
        move: string;
        /** @deprecated unused — handles show simultaneously (kept for locale compat) */
        scale: string;
        /** @deprecated unused — handles show simultaneously (kept for locale compat) */
        rotateZ: string;
        clippingOn: string;
        clippingOff: string;
        outlinesOn: string;
        outlinesOff: string;
        resetRotation: string;
    };
    /** The storey rail (`storeys` prop). */
    storeys: {
        /** The rail's group label. */
        group: string;
        /** A storey button's label; `name` is undefined when the storey has none. */
        jump: (index: number, name?: string) => string;
        /** The button that takes the cut away. */
        whole: string;
    };
    /** UI mode labels and related toolbar strings */
    uiModes: {
        /** Label for the "professional" mode */
        professional: string;
        /** Label for the "lite" mode */
        lite: string;
        /** Label for the "view" mode */
        view: string;
        /** Generic label for the mode selector */
        modeLabel: string;
    };
}
/**
 * Deep-merge a base locale with partial overrides.
 * Useful for supplying only the strings that differ from English.
 *
 * @example
 * import { en, createLocale } from '@der-ort/pano-cloud-viewer/i18n';
 * const myLocale = createLocale(en, { toolbar: { about: 'Info' } });
 */
declare function createLocale(base: ViewerLocale, overrides: DeepPartial<ViewerLocale>): ViewerLocale;
type DeepPartial<T> = {
    [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K];
};

declare const buttonVariants: (props?: ({
    variant?: "default" | "secondary" | "ghost" | "outline" | "destructive" | null | undefined;
    size?: "icon" | "sm" | "md" | null | undefined;
} & class_variance_authority_types.ClassProp) | undefined) => string;
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
}
declare const Button: React.ForwardRefExoticComponent<ButtonProps & React.RefAttributes<HTMLButtonElement>>;

interface SliderProps extends React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root> {
}
declare const Slider: React.ForwardRefExoticComponent<SliderProps & React.RefAttributes<HTMLSpanElement>>;

declare const Dialog: React.FC<DialogPrimitive.DialogProps>;
declare const DialogTrigger: React.ForwardRefExoticComponent<DialogPrimitive.DialogTriggerProps & React.RefAttributes<HTMLButtonElement>>;
declare const DialogPortal: React.FC<DialogPrimitive.DialogPortalProps>;
declare const DialogOverlay: React.ForwardRefExoticComponent<Omit<DialogPrimitive.DialogOverlayProps & React.RefAttributes<HTMLDivElement>, "ref"> & React.RefAttributes<HTMLDivElement>>;
declare const DialogContent: React.ForwardRefExoticComponent<Omit<DialogPrimitive.DialogContentProps & React.RefAttributes<HTMLDivElement>, "ref"> & {
    /** Portal container — pass the `.pcv` root so themed tokens apply to the portalled dialog. */
    container?: HTMLElement | null;
    /**
     * Drag offset in pixels. When provided the dialog is translated by this amount
     * relative to its centered position. Centering (-50%, -50%) is always preserved
     * and composed with the drag offset so the dialog stays centered when offset is {0,0}.
     */
    dragOffset?: {
        x: number;
        y: number;
    };
} & React.RefAttributes<HTMLDivElement>>;
declare const DialogHeader: {
    ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>): react_jsx_runtime.JSX.Element;
    displayName: string;
};
declare const DialogTitle: React.ForwardRefExoticComponent<Omit<DialogPrimitive.DialogTitleProps & React.RefAttributes<HTMLHeadingElement>, "ref"> & React.RefAttributes<HTMLHeadingElement>>;
declare const DialogClose: React.ForwardRefExoticComponent<Omit<DialogPrimitive.DialogCloseProps & React.RefAttributes<HTMLButtonElement>, "ref"> & React.RefAttributes<HTMLButtonElement>>;

declare const Tabs: React.ForwardRefExoticComponent<TabsPrimitive.TabsProps & React.RefAttributes<HTMLDivElement>>;
declare const TabsList: React.ForwardRefExoticComponent<Omit<TabsPrimitive.TabsListProps & React.RefAttributes<HTMLDivElement>, "ref"> & React.RefAttributes<HTMLDivElement>>;
declare const TabsTrigger: React.ForwardRefExoticComponent<Omit<TabsPrimitive.TabsTriggerProps & React.RefAttributes<HTMLButtonElement>, "ref"> & React.RefAttributes<HTMLButtonElement>>;
declare const TabsContent: React.ForwardRefExoticComponent<Omit<TabsPrimitive.TabsContentProps & React.RefAttributes<HTMLDivElement>, "ref"> & React.RefAttributes<HTMLDivElement>>;

declare const Popover: React.FC<PopoverPrimitive.PopoverProps>;
declare const PopoverTrigger: React.ForwardRefExoticComponent<PopoverPrimitive.PopoverTriggerProps & React.RefAttributes<HTMLButtonElement>>;
declare const PopoverAnchor: React.ForwardRefExoticComponent<PopoverPrimitive.PopoverAnchorProps & React.RefAttributes<HTMLDivElement>>;
declare const PopoverContent: React.ForwardRefExoticComponent<Omit<PopoverPrimitive.PopoverContentProps & React.RefAttributes<HTMLDivElement>, "ref"> & React.RefAttributes<HTMLDivElement>>;

/**
 * One at the root (PcvRoot has it): the tooltips share it, so once one is open
 * the next along a toolbar opens without waiting the delay again.
 */
declare function TooltipProvider({ children, ...props }: React.ComponentProps<typeof TooltipPrimitive.Provider>): react_jsx_runtime.JSX.Element;
declare const Tooltip: React.FC<TooltipPrimitive.TooltipProps>;
declare const TooltipTrigger: React.ForwardRefExoticComponent<TooltipPrimitive.TooltipTriggerProps & React.RefAttributes<HTMLButtonElement>>;
declare const TooltipContent: React.ForwardRefExoticComponent<Omit<TooltipPrimitive.TooltipContentProps & React.RefAttributes<HTMLDivElement>, "ref"> & React.RefAttributes<HTMLDivElement>>;
/**
 * `<Tip label={name}><button aria-label={name}>…`: its one child is the
 * trigger. A parent `asChild` trigger's props pass through to it. Outside a
 * TooltipProvider it brings its own.
 */
declare function Tip({ label, children, onFocus, onPointerMove, ...props }: {
    label: React.ReactNode;
} & React.ComponentProps<typeof TooltipPrimitive.Trigger>): react_jsx_runtime.JSX.Element;

interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    /** The button's name: its aria-label and its tooltip. */
    label: string;
}
/**
 * A button that shows an icon: it names itself in a tooltip on mouse hover and
 * on keyboard focus (not on touch, not on a focus a script moved), and carries
 * no native `title`, which a keyboard never sees and would draw a second bubble.
 */
declare const IconButton: React.ForwardRefExoticComponent<IconButtonProps & React.RefAttributes<HTMLButtonElement>>;

declare const toggleVariants: (props?: ({
    variant?: "default" | "outline" | null | undefined;
    size?: "icon" | "sm" | "md" | null | undefined;
} & class_variance_authority_types.ClassProp) | undefined) => string;
interface ToggleProps extends React.ComponentPropsWithoutRef<typeof TogglePrimitive.Root>, VariantProps<typeof toggleVariants> {
}
declare const Toggle: React.ForwardRefExoticComponent<ToggleProps & React.RefAttributes<HTMLButtonElement>>;

declare const Select: React.FC<SelectPrimitive.SelectProps>;
declare const SelectGroup: React.ForwardRefExoticComponent<SelectPrimitive.SelectGroupProps & React.RefAttributes<HTMLDivElement>>;
declare const SelectValue: React.ForwardRefExoticComponent<SelectPrimitive.SelectValueProps & React.RefAttributes<HTMLSpanElement>>;
declare const SelectTrigger: React.ForwardRefExoticComponent<Omit<SelectPrimitive.SelectTriggerProps & React.RefAttributes<HTMLButtonElement>, "ref"> & React.RefAttributes<HTMLButtonElement>>;
declare const SelectScrollUpButton: React.ForwardRefExoticComponent<Omit<SelectPrimitive.SelectScrollUpButtonProps & React.RefAttributes<HTMLDivElement>, "ref"> & React.RefAttributes<HTMLDivElement>>;
declare const SelectScrollDownButton: React.ForwardRefExoticComponent<Omit<SelectPrimitive.SelectScrollDownButtonProps & React.RefAttributes<HTMLDivElement>, "ref"> & React.RefAttributes<HTMLDivElement>>;
declare const SelectContent: React.ForwardRefExoticComponent<Omit<SelectPrimitive.SelectContentProps & React.RefAttributes<HTMLDivElement>, "ref"> & React.RefAttributes<HTMLDivElement>>;
declare const SelectLabel: React.ForwardRefExoticComponent<Omit<SelectPrimitive.SelectLabelProps & React.RefAttributes<HTMLDivElement>, "ref"> & React.RefAttributes<HTMLDivElement>>;
declare const SelectItem: React.ForwardRefExoticComponent<Omit<SelectPrimitive.SelectItemProps & React.RefAttributes<HTMLDivElement>, "ref"> & React.RefAttributes<HTMLDivElement>>;
declare const SelectSeparator: React.ForwardRefExoticComponent<Omit<SelectPrimitive.SelectSeparatorProps & React.RefAttributes<HTMLDivElement>, "ref"> & React.RefAttributes<HTMLDivElement>>;

interface ViewerComponents {
    Button: React.ComponentType<ButtonProps>;
    Slider: React.ComponentType<SliderProps>;
    Toggle: React.ComponentType<ToggleProps>;
    Dialog: typeof Dialog;
    DialogTrigger: typeof DialogTrigger;
    DialogContent: typeof DialogContent;
    DialogHeader: React.ComponentType<React.HTMLAttributes<HTMLDivElement>>;
    DialogTitle: typeof DialogTitle;
    DialogClose: typeof DialogClose;
    Tabs: typeof Tabs;
    TabsList: typeof TabsList;
    TabsTrigger: typeof TabsTrigger;
    TabsContent: typeof TabsContent;
    Popover: typeof Popover;
    PopoverTrigger: typeof PopoverTrigger;
    PopoverContent: typeof PopoverContent;
    TooltipProvider: typeof TooltipProvider;
    Tooltip: typeof Tooltip;
    TooltipTrigger: typeof TooltipTrigger;
    TooltipContent: typeof TooltipContent;
    Select: typeof Select;
    SelectGroup: typeof SelectGroup;
    SelectValue: typeof SelectValue;
    SelectTrigger: typeof SelectTrigger;
    SelectContent: typeof SelectContent;
    SelectLabel: typeof SelectLabel;
    SelectItem: typeof SelectItem;
    SelectSeparator: typeof SelectSeparator;
}
declare const defaultComponents: ViewerComponents;
interface ComponentsProviderProps {
    /** Partial overrides merged over the shadcn-style defaults. */
    components?: Partial<ViewerComponents>;
    children: ReactNode;
}
declare function ComponentsProvider({ components, children, }: ComponentsProviderProps): react_jsx_runtime.JSX.Element;
/**
 * Returns the active component set from the nearest ComponentsProvider.
 * Falls back to `defaultComponents` if no provider is present so that
 * individual primitives used outside a full PanoCloudViewer tree still work.
 */
declare function useComponents(): ViewerComponents;

declare function cn(...inputs: ClassValue[]): string;

/**
 * Returns a ref to the `.pcv` root element.
 * Use this as the `container` prop for Radix Portal and createPortal so that
 * portalled content inherits the viewer's scoped CSS custom properties.
 *
 * @example
 * function MyDialog() {
 *   const pcvRef = usePcvRoot();
 *   return (
 *     <Dialog.Portal container={pcvRef?.current ?? undefined}>
 *       ...
 *     </Dialog.Portal>
 *   );
 * }
 */
declare function usePcvRoot(): React.RefObject<HTMLDivElement | null> | null;
interface PanoCloudViewerProps {
    /** Data source: S3 bucket, local path, or Electron IPC */
    source: PointCloudSource;
    /**
     * Theme. Controllable: an embedding site can change this prop at runtime
     * (e.g. from its own dark/light toggle) and the viewer follows. When given it
     * also wins on mount over the in-viewer toggle's stored choice
     * (`localStorage["pcv-theme"]`); the toggle still works between prop changes.
     * Omitted: the stored choice, else "dark".
     */
    theme?: "light" | "dark";
    /** CSS class applied to the root element */
    className?: string;
    /**
     * Override UI strings for internationalisation.
     * Import a built-in locale (`en`, `de`) or supply a custom `ViewerLocale` object.
     * Defaults to German when omitted.
     *
     * @example
     * import { de } from '@der-ort/pano-cloud-viewer/i18n';
     * <PanoCloudViewer locale={de} ... />
     */
    locale?: ViewerLocale;
    /**
     * UI complexity mode.
     * - `"professional"` (default): full toolset — all measurements, clipping, display controls, export, all sidebar tabs.
     * - `"lite"`: beginner set — nav modes, basic measurements, panorama/minimap/theme toggles only.
     * - `"view"`: look, don't measure — the bare viewport with panorama markers,
     *   the display settings panel and fullscreen at the top end (`ViewLayout`).
     *   Applies when no `children` are given; with them, the layout is yours.
     */
    uiMode?: UiMode;
    /**
     * Which 360° panorama engine renders the equirectangular overlay when a camera
     * marker is opened. Defaults to `"photo-sphere-viewer"`.
     *
     * - `"photo-sphere-viewer"` (default): feature-rich ([photo-sphere-viewer.js.org](https://photo-sphere-viewer.js.org)),
     *   Three.js based, with on-screen zoom/move/fullscreen controls. Loaded from
     *   CDN with its own isolated Three.js instance, so it does not clash with the
     *   viewer's pinned Three.js version.
     * - `"pannellum"`: lightweight, mature; loaded from CDN. Optional fallback.
     *
     * @example
     * <PanoCloudViewer source={source} panoEngine="pannellum" />
     */
    panoEngine?: PanoEngine;
    /**
     * Show the switch between the two panorama engines in the panorama header.
     * Default `false`: it is for comparing engines, not for customers.
     */
    showPanoEngineSwitch?: boolean;
    /**
     * Scale factor for the UI chrome (toolbars, tool-rail, sidebar, floating
     * palettes, dialogs / overlay panels, status bar).
     *
     * Default `1`. (Up to 0.3 it followed `devicePixelRatio` — 1.15 at DPR ≥ 1.5,
     * 1.25 at DPR ≥ 2 — which left a host's chrome at whatever size the screen
     * happened to pick; pass that number yourself if you want it.)
     *
     * Only the chrome is scaled — the 3D viewport / canvas stays at native
     * resolution and full size, so the point-cloud view remains crisp and you
     * don't lose view area. Implemented via a `--pcv-scale` CSS custom property
     * on the `.pcv` root that chrome containers consume through `zoom`.
     *
     * @example
     * // Enlarge all controls by 25% regardless of display DPI
     * <PanoCloudViewer source={source} uiScale={1.25} />
     */
    uiScale?: number;
    /**
     * Where the camera opens, in the cloud's own coordinates (Z up; `up`
     * defaults to `[0, 0, 1]`). The scan's auto-framing does not override it.
     * Read once, at mount: to move the camera later, use `useViewer().sceneManager`
     * or `cameraAnimator`.
     *
     * @example
     * <PanoCloudViewer source={source} initialView={{ position: [12, -40, 18], target: [12, 3, 2] }} />
     */
    initialView?: ViewerView;
    /**
     * The scan's storeys (`elevation` = finished-floor height in the cloud's own
     * z). The packaged layouts then show a storey rail at the start edge: a
     * storey cuts the cloud from `CUT_BELOW` (0.3 m) under its floor to
     * `offsetAbove` (default 1 m) over it, with a clip box named `"storey-cut"`;
     * the camera does not move. Validated like the platform's `storeys.json`
     * (`validateStoreys`); invalid storeys show no rail and a console warning.
     * Compared by value, so an inline literal is fine.
     *
     * The cut sets every clip box to "keep inside": potree has one clip mode for
     * all boxes, so a box the person set to "keep outside" follows.
     *
     * @example
     * <PanoCloudViewer source={source} storeys={{ storeys: [{ index: 0, elevation: 101.2 }, { index: 1, elevation: 104.5, name: "OG" }] }} />
     */
    storeys?: StoreysConfig;
    /**
     * Extra actions at the end of the storey rail (e.g. the host's own "edit
     * storeys" button). The rail shows with these alone when there are no storeys.
     */
    storeyActions?: React.ReactNode;
    /**
     * Panorama features. `false` reads no cameras.json, so no marker, panorama
     * tab or marker toggle appears (a tier without panoramas). Default `true`.
     */
    panoramas?: boolean;
    /**
     * Custom UI via render prop. Receives the viewport element that must be rendered.
     * When omitted, the default WorkspaceLayout is used.
     *
     * @example
     * <PanoCloudViewer source={source}>
     *   {(viewport) => (
     *     <div className="relative w-full h-full">
     *       {viewport}
     *       <MyToolbar />
     *     </div>
     *   )}
     * </PanoCloudViewer>
     */
    children?: (viewport: React.ReactNode) => React.ReactNode;
    /**
     * Override any of the default shadcn-style UI primitives.
     * Shallow-merged over the built-in defaults. Useful for consumers who
     * already have a component library and want to swap out e.g. Dialog or Button.
     *
     * @example
     * import { Button } from '@/components/ui/button'; // your own shadcn button
     * <PanoCloudViewer components={{ Button }} ... />
     */
    components?: Partial<ViewerComponents>;
    /**
     * What the layouts' fullscreen button puts in fullscreen: `"viewer"`
     * (default, the `.pcv` root, where the viewer's own dialogs portal) or
     * `"document"` (the whole page, for a host whose dialogs portal to `<body>`).
     * The root fills the window while on, also where the browser has no
     * fullscreen (iPhone). Read the state with `useFullscreen()`.
     */
    fullscreenTarget?: FullscreenTarget;
    /**
     * The scan failed to load. The viewport shows a localised error with a retry
     * button either way; this is for the host's own reporting.
     */
    onLoadError?: (error: unknown) => void;
    /**
     * Serve the panorama engines and the MP4 muxer from here instead of
     * jsDelivr — an absolute URL or a root-relative path, e.g. `"/vendor"`
     * (`""` warns and keeps the CDN): `pannellum/pannellum.js`, `pannellum/pannellum.css`,
     * `psv/core.mjs` (a browser ESM bundle of `@photo-sphere-viewer/core` with
     * three inlined), `psv/core.css`, `mp4-muxer.mjs` (`ASSET_PATHS`). Omitted:
     * the CDN. Module-wide, like `setAssetBase()`, which a host without this
     * component calls itself.
     */
    assetBase?: string;
    /**
     * Measurements were created, renamed or removed: the whole list. Several
     * parties can listen at once — this, the viewer's panels, and
     * `measurementManager.addChangeListener` — and a host that still assigns
     * `measurementManager.onChange` silences none of them.
     */
    onMeasurementChange?: (measurements: Measurement[]) => void;
    /**
     * Draw the fullscreen toggle in the packaged layouts. Default `true`; a host
     * with its own button passes `false` (`useFullscreen()` still works).
     */
    showFullscreen?: boolean;
    /** Called when fullscreen turns on or off, Esc included. */
    onFullscreenChange?: (full: boolean) => void;
}
/**
 * Drop-in PanoCloud Viewer component.
 *
 * @example
 * ```tsx
 * import { PanoCloudViewer } from '@der-ort/pano-cloud-viewer';
 * import '@der-ort/pano-cloud-viewer/themes/smart-agile.css';
 *
 * <PanoCloudViewer
 *   source={{ type: 's3', baseUrl: 'https://bucket.s3.amazonaws.com/project/' }}
 *   theme="dark"
 * />
 * ```
 */
declare function PanoCloudViewer({ source, theme, className, locale, uiMode, panoEngine, showPanoEngineSwitch, uiScale, initialView, storeys, children, components, fullscreenTarget, onFullscreenChange, onLoadError, assetBase, onMeasurementChange, showFullscreen, storeyActions, panoramas }: PanoCloudViewerProps): react_jsx_runtime.JSX.Element;

/** Package version, e.g. "0.1.0". */
declare const PCV_VERSION: string;
/** Build identifier — short git SHA + UTC build time, e.g. "a1b2c3d · 2026-06-17 10:54Z". */
declare const PCV_BUILD: string;
/** Convenience: `"v0.1.0 · a1b2c3d · 2026-06-17 10:54Z"`. */
declare const PCV_VERSION_STRING: string;

interface ViewerContextValue {
    sceneManager: SceneManager | null;
    loader: PointCloudLoader | null;
    measurementManager: MeasurementManager | null;
    markerManager: MarkerManager | null;
    cameraAnimator: CameraAnimator | null;
    exporter: ExportManager | null;
    clipManager: ClipManager | null;
    setSceneManager: (sm: SceneManager) => void;
    setLoader: (l: PointCloudLoader) => void;
    setMeasurementManager: (m: MeasurementManager) => void;
    setMarkerManager: (m: MarkerManager) => void;
    setCameraAnimator: (a: CameraAnimator) => void;
    setExporter: (e: ExportManager) => void;
    setClipManager: (c: ClipManager) => void;
    /**
     * The scan has loaded: framed (unless a view was set while it loaded), with
     * the budget and point size defaults applied. Restore a shared view or a
     * saved scene after this, or the load's defaults overwrite it. False again
     * when the viewport unmounts.
     */
    loaded: boolean;
    setLoaded: (v: boolean) => void;
    activeTool: ActiveTool;
    setActiveTool: (tool: ActiveTool) => void;
    pointBudget: number;
    setPointBudget: (v: number) => void;
    pointSize: number;
    setPointSize: (v: number) => void;
    /**
     * Publish the current FPS. FPS is NOT a context value (it changes every
     * second, which would re-render every `useViewer()` consumer — i.e. the whole
     * shell — once per second); it's published to a subscription store instead.
     * Read it with `useFps()`, which re-renders only the calling component.
     */
    setFps: (v: number) => void;
    subscribeFps: (cb: () => void) => () => void;
    getFps: () => number;
    measurementList: Measurement[];
    setMeasurementList: React.Dispatch<React.SetStateAction<Measurement[]>>;
    showMarkers: boolean;
    setShowMarkers: (v: boolean) => void;
    showMeasurements: boolean;
    setShowMeasurements: (v: boolean) => void;
    /** Picking magnifier (zoom inset while measuring). Default on; renders only while a measure tool is active. */
    showMagnifier: boolean;
    setShowMagnifier: (v: boolean) => void;
    selectedCamera: CameraData | null;
    setSelectedCamera: (cam: CameraData | null) => void;
    clipBoxEntries: ClipBoxEntry[];
    setClipBoxEntries: React.Dispatch<React.SetStateAction<ClipBoxEntry[]>>;
    selectedClipBoxId: string | null;
    setSelectedClipBoxId: (id: string | null) => void;
    colorMode: ColorMode;
    setColorMode: (mode: ColorMode) => void;
    navigationMode: NavigationMode;
    setNavigationMode: (mode: NavigationMode) => void;
    projection: CameraProjection;
    setProjection: (mode: CameraProjection) => void;
    displaySettings: DisplaySettings;
    setDisplaySettings: (settings: DisplaySettings) => void;
    /** Resolved UI mode — defaults to "professional" when not set in config */
    uiMode: UiMode;
    /** Active panorama engine — seeded from config (default "photo-sphere-viewer"); switchable at runtime */
    panoEngine: PanoEngine;
    setPanoEngine: (engine: PanoEngine) => void;
    config: ViewerConfig;
}
declare function useViewer(): ViewerContextValue;
/**
 * Subscribe to the live FPS. Re-renders ONLY the calling component when FPS
 * changes (once per second) — use this in a small leaf (e.g. a status pill)
 * rather than reading fps from `useViewer()`, which would re-render the whole
 * subtree every second.
 */
declare function useFps(): number;
interface ViewerProviderProps {
    config: ViewerConfig;
    children: ReactNode;
}
declare function ViewerProvider({ config, children }: ViewerProviderProps): react_jsx_runtime.JSX.Element;

interface ThemeContextValue {
    theme: Theme;
    resolvedTheme: "dark" | "light";
    setTheme: (theme: Theme) => void;
    toggleTheme: () => void;
}
declare function useTheme(): ThemeContextValue;
interface ThemeProviderProps {
    /** Used when nothing is stored: the person's last in-viewer choice wins over it. */
    defaultTheme?: Theme;
    /**
     * The host's theme: wins over the stored choice on mount, and the viewer
     * follows when it changes. The in-viewer toggle still works in between.
     */
    theme?: Theme;
    storageKey?: string;
    children: ReactNode;
}
declare function ThemeProvider({ defaultTheme, theme: hostTheme, storageKey, children, }: ThemeProviderProps): react_jsx_runtime.JSX.Element;

interface DataContextValue {
    cameras: CameraData[];
    metadata: PointCloudMetadata | null;
    loading: boolean;
    error: string | null;
    reload: () => void;
}

declare function useData(): DataContextValue;
interface DataProviderProps {
    adapter: FileSourceAdapter;
    /** `false`: no cameras.json is read, so no panorama marker, tab or toggle appears. Default true. */
    enablePanoramas?: boolean;
    children: ReactNode;
}
declare function DataProvider({ adapter, enablePanoramas, children }: DataProviderProps): react_jsx_runtime.JSX.Element;

interface WorkspaceLayoutProps {
    className?: string;
}
declare function WorkspaceLayout({ className }: WorkspaceLayoutProps): react_jsx_runtime.JSX.Element;

/**
 * The storey rail: one round button per storey of `config.storeys`, top storey
 * on top, and one for the whole building. A storey cuts the cloud horizontally
 * (`cutToStorey`: a little under its floor, `offsetAbove` over it) with a clip
 * box of its own; the camera stays, so paging through the storeys compares
 * them from one view. Renders nothing without valid storeys or before the scan
 * has loaded. The packaged layouts place it at the start edge, centred.
 */
declare function StoreyRail({ className }: {
    className?: string;
}): react_jsx_runtime.JSX.Element | null;

interface MinimalLayoutProps {
    viewport: React.ReactNode;
}
declare function MinimalLayout({ viewport }: MinimalLayoutProps): react_jsx_runtime.JSX.Element;

/**
 * `uiMode: "view"` — look and adjust, don't measure: the bare viewport with a
 * cluster at the top end (panorama markers, the display settings panel,
 * fullscreen) and the storey rail. No measure, clip or export tools.
 * `PanoCloudViewer` renders it for `uiMode="view"` when no `children` are given.
 */
declare function ViewLayout({ viewport }: {
    viewport: React.ReactNode;
}): react_jsx_runtime.JSX.Element;

interface WorkstationLayoutProps {
    viewport: React.ReactNode;
    /** Sidebar position. Default: "left" */
    sidebarSide?: "left" | "right";
}
declare function WorkstationLayout({ viewport, sidebarSide }: WorkstationLayoutProps): react_jsx_runtime.JSX.Element;

interface FloatingPaletteProps {
    title: string;
    icon?: React.ReactNode;
    children: React.ReactNode;
    defaultCollapsed?: boolean;
    className?: string;
}
declare function FloatingPalette({ title, icon, children, defaultCollapsed, className }: FloatingPaletteProps): react_jsx_runtime.JSX.Element;

interface CollapsibleSidebarProps {
    side: "left" | "right";
    children: React.ReactNode;
    defaultOpen?: boolean;
    width?: string;
}
declare function CollapsibleSidebar({ side, children, defaultOpen, width }: CollapsibleSidebarProps): react_jsx_runtime.JSX.Element;

interface ViewportProps {
    className?: string;
}
declare function Viewport({ className }: ViewportProps): react_jsx_runtime.JSX.Element;

declare function Sidebar(): react_jsx_runtime.JSX.Element;

declare function PanoPanel(): react_jsx_runtime.JSX.Element;

declare function ScenePanel(): react_jsx_runtime.JSX.Element;

declare function MeasurementsPanel(): react_jsx_runtime.JSX.Element;

declare function ClassificationPanel(): react_jsx_runtime.JSX.Element;

declare function ScenesPanel(): react_jsx_runtime.JSX.Element;

interface ToolbarSectionProps {
    label?: string;
    children: React.ReactNode;
    className?: string;
}
declare function ToolbarSection({ label, children, className }: ToolbarSectionProps): react_jsx_runtime.JSX.Element;

interface MainToolbarProps {
    onToggleRenderSettings?: () => void;
    renderSettingsOpen?: boolean;
}
declare function MainToolbar({ onToggleRenderSettings, renderSettingsOpen }: MainToolbarProps): react_jsx_runtime.JSX.Element;
interface ToolbarIconBtnProps {
    icon: React.ReactNode;
    label?: string;
    active?: boolean;
    onClick?: () => void;
    /** The name: aria-label and tooltip. */
    title?: string;
}
declare function ToolbarIconBtn({ icon, label, active, onClick, title }: ToolbarIconBtnProps): react_jsx_runtime.JSX.Element;

declare function ViewControls(): react_jsx_runtime.JSX.Element;

declare function MeasureTools(): react_jsx_runtime.JSX.Element;

declare function SectionTools(): react_jsx_runtime.JSX.Element;

declare function DisplayControls(): react_jsx_runtime.JSX.Element;

declare function ExportTools(): react_jsx_runtime.JSX.Element;

declare function ToolRail(): react_jsx_runtime.JSX.Element;

declare function ClipToolbar(): react_jsx_runtime.JSX.Element;

declare function PanoViewer(): react_jsx_runtime.JSX.Element | null;

interface AboutDialogProps {
    onClose: () => void;
}
declare function AboutDialog({ onClose }: AboutDialogProps): react_jsx_runtime.JSX.Element;

interface RenderingSettingsProps {
    open: boolean;
    onClose: () => void;
}
/**
 * Unified Settings panel (top-left) — display + appearance + theme in one place.
 * Replaces the separate quick-settings popover and rendering-settings modal.
 * Appearance sliders write to the potree-core material **uniforms** (the shader
 * reads `uniforms.*.value`; writing `mat.rgbGamma` was a no-op).
 */
declare function RenderingSettings({ open, onClose }: RenderingSettingsProps): react_jsx_runtime.JSX.Element | null;

interface DisplaySettingsDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}
declare function DisplaySettingsDialog({ open, onOpenChange, }: DisplaySettingsDialogProps): react_jsx_runtime.JSX.Element;

type ViewPreset = "top" | "bottom" | "front" | "back" | "left" | "right";
declare function useNavigationActions(): {
    navigationMode: NavigationMode;
    setNavigationMode: (mode: NavigationMode) => void;
    projection: CameraProjection;
    setProjection: (mode: CameraProjection) => void;
    fitToView: () => void;
    flyToView: (preset: ViewPreset) => void;
};

declare function useMeasurementActions(): {
    activeTool: ActiveTool;
    startTool: (type: MeasurementType) => void;
    cancelTool: () => void;
    measurements: Measurement[];
    clearAll: () => void;
    remove: (id: string) => void;
    rename: (id: string, name: string) => void;
    exportCSV: () => void;
};

declare function useClipActions(): {
    boxes: ClipBoxEntry[];
    selectedBoxId: string | null;
    hasClipBox: boolean;
    clipMode: ClipMode;
    isEnabled: boolean;
    outlinesVisible: boolean;
    addBox: () => void;
    clearAll: () => void;
    toggleMode: () => void;
    setEnabled: (enabled: boolean) => void;
    setOutlinesVisible: (visible: boolean) => void;
    selectBox: (id: string | null) => void;
    resetRotation: (id?: string) => void;
    setTransformMode: (_mode: "translate" | "scale" | "rotate") => void;
    removeBox: (id: string) => void;
    setBoxVisible: (id: string, visible: boolean) => void;
    setModeAll: (mode: "outside" | "inside") => void;
};

type QualityPreset = "performance" | "balanced" | "high";
declare function useDisplayActions(): {
    colorMode: ColorMode;
    setColorMode: (mode: ColorMode) => void;
    pointBudget: number;
    setPointBudget: (v: number) => void;
    pointSize: number;
    setPointSize: (v: number) => void;
    setQualityPreset: (preset: QualityPreset) => void;
};

declare function useExportActions(): {
    capture: (options: ExportOptions) => Promise<string | null>;
    download: (dataUrl: string, filename: string) => void;
};

declare function useVisibilityActions(): {
    showMarkers: boolean;
    toggleMarkers: () => void;
};

/**
 * Read/update the viewer's display settings (color mode, point size, marker
 * label mode, …). Thin wrapper over the `ViewerProvider` context that adds
 * preset application and single-key updates.
 */
declare function useDisplaySettings(): {
    settings: DisplaySettings;
    presets: Record<DisplayPreset, DisplaySettings>;
    applyPreset: (preset: DisplayPreset) => void;
    updateSetting: <K extends keyof DisplaySettings>(key: K, value: DisplaySettings[K]) => void;
};

interface DraggableState {
    /** offset applied via transform: translate(x, y) */
    position: {
        x: number;
        y: number;
    };
    /** attach to the drag-handle element's onMouseDown */
    onDragStart: (e: React.MouseEvent) => void;
    /** reset back to {0,0} */
    reset: () => void;
}
interface UseDraggableOptions {
    /** Optional container; the grabbed point is kept within its bounds so the panel can't be lost off-screen. */
    bounds?: React.RefObject<HTMLElement | null>;
}
/**
 * Drag-to-move hook. Attach `onDragStart` to a header element's `onMouseDown`
 * and apply `transform: translate(position.x, position.y)` to the panel.
 */
declare function useDraggable(options?: UseDraggableOptions): DraggableState;

type Viewer = ReturnType<typeof useViewer>;
/** What a scene restore touches: `useViewer()` hands all of it. */
type SceneTarget = Pick<Viewer, "sceneManager" | "cameraAnimator" | "clipManager" | "loader" | "setColorMode" | "setPointSize" | "setPointBudget">;
/** A saved scene without its list bookkeeping (id, name, date). */
type SceneState = Pick<ViewerScene, "camera" | "clipBoxes" | "colorMode" | "pointSize" | "pointBudget">;
/**
 * Restore a scene — the inverse of `captureScene`, and what the Scenes panel's
 * restore button runs: fly the camera there, replace the clip boxes with the
 * scene's, then set colour mode, point size and budget on the loader (which
 * draws) and in the viewer state (which keeps the sliders honest).
 *
 * Call it once `useViewer().loaded` is true, or the load's defaults overwrite
 * the display state.
 *
 * @example
 * const viewer = useViewer();
 * await applyScene(viewer, savedScene);
 */
declare function applyScene(viewer: SceneTarget, scene: SceneState): Promise<void>;

declare function useLocale(): ViewerLocale;
interface LocaleProviderProps {
    locale?: ViewerLocale;
    children: ReactNode;
}
/** German unless the host passes another locale (`en`, or its own). */
declare function LocaleProvider({ locale, children }: LocaleProviderProps): react_jsx_runtime.JSX.Element;

declare const en: ViewerLocale;

declare const de: ViewerLocale;

export { ASSET_PATHS, AboutDialog, type ActiveTool, type AssetName, AxisGizmo, Button, type ButtonProps, CUT_BELOW, CameraAnimator, type CameraData, type CameraPosition, type CameraProjection, type CameraRotation, ClassificationPanel, type ClipBoxEntry, ClipManager, type ClipMode, ClipToolbar, CollapsibleSidebar, type ColorMode, ComponentsProvider, type ComponentsProviderProps, DEFAULT_NUMBER_LOCALE, DEFAULT_OFFSET_ABOVE, DISPLAY_PRESETS, DataProvider, Dialog, DialogClose, DialogContent, DialogHeader, DialogOverlay, DialogPortal, DialogTitle, DialogTrigger, DisplayControls, type DisplayPreset, type DisplaySettings, DisplaySettingsDialog, type DraggableState, type Easing, type ElectronSource, ElectronSourceAdapter, type ExportFormat, ExportManager, type ExportOptions, ExportTools, type ExportView, type FileSourceAdapter, FloatingPalette, type FullscreenState, type FullscreenTarget, type GeoInfo, IconButton, type IconButtonProps, type LocalSource, LocaleProvider, MAGNIFIER_CROP, MAGNIFIER_SIZE, MAGNIFIER_ZOOM, MagnifierRenderer, MainToolbar, MarkerManager, MeasureTools, type Measurement, MeasurementManager, type MeasurementType, MeasurementsPanel, MinimalLayout, type NavigationMode, PCV_BUILD, PCV_VERSION, PCV_VERSION_STRING, PICK_WINDOW, PRECISE_PICK_WINDOW, PanoCloudViewer, type PanoCloudViewerProps, type PanoEngine, PanoPanel, PanoViewer, PointCloudLoader, type PointCloudMetadata, type PointCloudSource, Popover, PopoverAnchor, PopoverContent, PopoverTrigger, PresentationManager, type RecordOptions, RenderingSettings, type S3Source, S3SourceAdapter, STOREY_CUT_NAME, SceneManager, type SceneManagerOptions, ScenePanel, type SceneState, type SceneTarget, ScenesPanel, SectionTools, Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectScrollDownButton, SelectScrollUpButton, SelectSeparator, SelectTrigger, SelectValue, Sidebar, Slider, type SliderProps, type SnapKind, type Storey, StoreyRail, type StoreysConfig, type StoreysResult, Tabs, TabsContent, TabsList, TabsTrigger, type Theme, ThemeProvider, Tip, Toggle, type ToggleProps, ToolRail, ToolbarIconBtn, ToolbarSection, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, type UiMode, type UseDraggableOptions, ViewControls, ViewLayout, type ViewerComponents, type ViewerConfig, type ViewerLocale, ViewerProvider, type ViewerScene, type ViewerView, Viewport, WorkspaceLayout, WorkstationLayout, applyScene, assetUrl, buttonVariants, captureScene, cn, createAdapter, createLocale, cutRange, cutToStorey, de, defaultComponents, en, exportMeasurementsCSV, formatAngle, formatArea, formatCoord, formatLength, formatNumber, formatVolume, insetRect, magnifierCrop, parseNumber, pickWindowSize, projectToInset, setAssetBase, toggleVariants, useClipActions, useComponents, useData, useDisplayActions, useDisplaySettings, useDraggable, useExportActions, useFps, useFullscreen, useLocale, useMeasurementActions, useNavigationActions, usePcvRoot, useTheme, useViewer, useVisibilityActions, validateStoreys };
