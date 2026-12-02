// @der-ort/pano-cloud-viewer-core — headless point-cloud engine (no React, no UI).
// Three.js manager classes, data adapters, shared types, and formatting helpers.

// ─── Managers ─────────────────────────────────────────────────────────────────
export { SceneManager } from "./core/scene-manager";
export type { SceneManagerOptions } from "./core/scene-manager";
export { PointCloudLoader } from "./core/point-cloud-loader";
export type { ColorMode, PointCloudMetadata, GeoInfo } from "./core/point-cloud-loader";
export { CameraAnimator } from "./core/camera-animator";
export type { Easing } from "./core/camera-animator";
export { MarkerManager } from "./core/marker-manager";
export { MeasurementManager } from "./core/measurement-manager";
export { ExportManager } from "./core/export-manager";
export type { RecordOptions } from "./core/export-manager";
export { ClipManager } from "./core/clip-manager";
export type { ClipMode, ClipBoxEntry } from "./core/clip-manager";
export { AxisGizmo } from "./core/axis-gizmo";
export {
  MagnifierRenderer, PICK_WINDOW, PRECISE_PICK_WINDOW, pickWindowSize,
  MAGNIFIER_SIZE, MAGNIFIER_CROP, MAGNIFIER_ZOOM, magnifierCrop, insetRect, projectToInset,
} from "./core/magnifier";
export type { SnapKind } from "./core/magnifier";
export { PresentationManager, captureScene } from "./core/presentation-manager";
export type { ViewerScene } from "./core/presentation-manager";

// ─── Data adapters ────────────────────────────────────────────────────────────
export { createAdapter, S3SourceAdapter, ElectronSourceAdapter } from "./data/file-source-adapter";
export type { FileSourceAdapter } from "./data/file-source-adapter";

// ─── Types ────────────────────────────────────────────────────────────────────
export type {
  PointCloudSource,
  S3Source,
  LocalSource,
  ElectronSource,
  CameraData,
  CameraPosition,
  CameraRotation,
  Measurement,
  MeasurementType,
  ActiveTool,
  NavigationMode,
  CameraProjection,
  ExportOptions,
  ExportView,
  ExportFormat,
  DisplayPreset,
  DisplaySettings,
  ViewerConfig,
  ViewerView,
  Theme,
  UiMode,
  PanoEngine,
} from "./types";
export { DISPLAY_PRESETS } from "./types";

// ─── Runtime-loaded assets (panorama engines, mp4 muxer) ─────────────────────
export { ASSET_PATHS, assetUrl, setAssetBase } from "./assets";
export type { AssetName } from "./assets";

// ─── Storeys ─────────────────────────────────────────────────────────────────
export { CUT_BELOW, DEFAULT_OFFSET_ABOVE, STOREY_CUT_NAME, cutRange, cutToStorey, validateStoreys } from "./storeys";
export type { Storey, StoreysConfig, StoreysResult } from "./storeys";

// ─── Formatting helpers ───────────────────────────────────────────────────────
export {
  formatNumber,
  parseNumber,
  DEFAULT_NUMBER_LOCALE,
  formatLength,
  formatArea,
  formatVolume,
  formatAngle,
  formatCoord,
  exportMeasurementsCSV,
} from "./format";
