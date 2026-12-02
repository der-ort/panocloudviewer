import type * as THREE from "three";
import type { StoreysConfig } from "./storeys";

// ── Source adapters ──────────────────────────────────────────

export interface S3Source {
  type: "s3";
  /** Base URL for all point cloud files, ending with "/" */
  baseUrl: string;
  /** Optional auth headers (e.g. { Authorization: "Bearer ..." }) */
  headers?: Record<string, string>;
}

export interface LocalSource {
  type: "local";
  /** Absolute path to the point cloud folder (Electron only) */
  basePath: string;
}

export interface ElectronSource {
  type: "electron";
  /** Absolute path to the point cloud folder */
  basePath: string;
}

export type PointCloudSource = S3Source | LocalSource | ElectronSource;

// ── Camera / panorama data ───────────────────────────────────

export interface CameraPosition {
  x: number;
  y: number;
  z: number;
}

export interface CameraRotation {
  x: number;
  y: number;
  z: number;
  w: number;
}

export interface CameraData {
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

// ── Measurements ─────────────────────────────────────────────

export type MeasurementType =
  | "point"
  | "distance"
  | "height"
  | "area"
  | "volume"
  | "angle"
  | "profile";

export interface Measurement {
  id: string;
  type: MeasurementType;
  label: string;
  points: THREE.Vector3[];
  /** Computed result value (meters, m², m³, radians depending on type) */
  value?: number;
  /** For volume measurements: the defining box (serializable) */
  box?: { min: [number, number, number]; max: [number, number, number] };
  color: string;
  visible: boolean;
  selected: boolean;
}


// ── Export ───────────────────────────────────────────────────

export type ExportView = "current" | "top" | "front" | "side" | "back" | "custom";
export type ExportFormat = "png" | "jpeg";

export interface ExportOptions {
  view: ExportView;
  scale: 1 | 2 | 4;
  background: "white" | "black" | "transparent";
  showScaleBar: boolean;
  format: ExportFormat;
  quality?: number; // 0-1, jpeg only
}

// ── Viewer config ─────────────────────────────────────────────

export type Theme = "dark" | "light" | "system";

/**
 * - `"professional"`: the full toolset.
 * - `"lite"`: nav modes, basic measurements, panorama/theme toggles.
 * - `"view"`: look and adjust, don't measure — the viewport, panorama markers,
 *   display settings and fullscreen; no measure, clip or export (`ViewLayout`).
 */
export type UiMode = "professional" | "lite" | "view";

/**
 * Which 360° panorama viewer engine renders the equirectangular overlay when a
 * camera marker is opened.
 * - `"photo-sphere-viewer"` (default): feature-rich (zoom, markers, gallery,
 *   virtual-tour, …), Three.js based; loaded from CDN with its own isolated
 *   Three.js instance so it does not clash with the viewer's pinned Three.js.
 * - `"pannellum"`: lightweight, mature; loaded from CDN. Optional fallback.
 */
export type PanoEngine = "pannellum" | "photo-sphere-viewer";

/** A camera pose in the cloud's own coordinates (Z up). */
export interface ViewerView {
  position: [number, number, number];
  target: [number, number, number];
  /** Default `[0, 0, 1]`. */
  up?: [number, number, number];
}

export interface ViewerConfig {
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

export type ActiveTool =
  | "none"
  | "measure-point"
  | "measure-distance"
  | "measure-height"
  | "measure-area"
  | "measure-volume"
  | "measure-angle"
  | "measure-profile"
  | "section-box"
  | "section-plane"
  | "annotate";

export type NavigationMode = "orbit" | "free" | "pan";
export type CameraProjection = "perspective" | "orthographic";

// ── Display settings ────────────────────────────────────────

export type DisplayPreset = "compact" | "standard" | "prominent";

export interface DisplaySettings {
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

export const DISPLAY_PRESETS: Record<DisplayPreset, DisplaySettings> = {
  compact: {
    preset: "compact",
    measurementLineWidth: 1,
    measurementLabelScale: 0.6,
    measurementSphereRadius: 0.08,
    markerSphereScale: 0.7,
    markerSphereOpacity: 0.8,
    markerLabelScale: 0.85,
    markerLabelMode: "hover",
  },
  standard: {
    preset: "standard",
    measurementLineWidth: 2,
    measurementLabelScale: 1.0,
    measurementSphereRadius: 0.15,
    markerSphereScale: 1.0,
    markerSphereOpacity: 0.9,
    markerLabelScale: 1.0,
    markerLabelMode: "hover",
  },
  prominent: {
    preset: "prominent",
    measurementLineWidth: 4,
    measurementLabelScale: 1.6,
    measurementSphereRadius: 0.3,
    markerSphereScale: 1.6,
    markerSphereOpacity: 1.0,
    markerLabelScale: 1.3,
    markerLabelMode: "always",
  },
};
