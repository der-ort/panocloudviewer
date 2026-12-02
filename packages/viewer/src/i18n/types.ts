/**
 * Full locale dictionary for PanoCloudViewer.
 * Pass a partial override via `createLocale(en, overrides)` or supply a complete object.
 */
export interface ViewerLocale {
  /** BCP 47 language numbers are written in (Intl.NumberFormat), e.g. "de-DE". */
  numberLocale: string;
  toolbar: {
    // View presets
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
    // Display controls
    budget: string;
    pointBudgetTitle: (millions: number) => string;
    size: string;
    pointSizeTitle: (size: number) => string;
    // Right-side toggles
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
    // Color mode
    colorMode: string;
    colorRgb: string;
    colorElevation: string;
    colorIntensity: string;
    colorIntensityGradient: string;
    colorClassification: string;
    colorReturnNumber: string;
    colorSource: string;
    // Quality presets
    quality: string;
    qualityPerformance: string;
    qualityBalanced: string;
    qualityHigh: string;
    // Navigation modes
    navOrbit: string;
    navFree: string;
    navPan: string;
    navOrbitTitle: string;
    navFreeTitle: string;
    navPanTitle: string;
    // Camera projection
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
    // LAS class labels by code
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
export function createLocale(
  base: ViewerLocale,
  overrides: DeepPartial<ViewerLocale>,
): ViewerLocale {
  return deepMerge(base, overrides) as ViewerLocale;
}

type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K];
};

function deepMerge(base: unknown, overrides: unknown): unknown {
  if (typeof base !== "object" || base === null) return overrides ?? base;
  const result = { ...(base as Record<string, unknown>) };
  for (const key of Object.keys(overrides as Record<string, unknown>)) {
    const val = (overrides as Record<string, unknown>)[key];
    result[key] =
      val !== undefined && typeof val === "object" && !Array.isArray(val)
        ? deepMerge(result[key], val)
        : val;
  }
  return result;
}
