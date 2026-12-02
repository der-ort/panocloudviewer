"use client";

import React, { createContext, useContext, useRef, useCallback, useMemo, useState, useEffect, Suspense, lazy } from "react";
import { ThemeProvider, useTheme } from "../providers/theme-provider";
import { ViewerProvider, useViewer } from "../providers/viewer-provider";
import { DataProvider } from "../providers/data-provider";
import { LocaleProvider, useLocale } from "../i18n/locale-context";
import { WorkspaceLayout } from "./workspace-layout";
import { ViewLayout } from "../layouts/view";
import { PanoViewer } from "./overlays/pano-viewer";
import { ComponentsProvider } from "../providers/components-provider";
import { StoreyActionsProvider } from "./storey-rail";
import { FullscreenProvider, useFullscreenState, type FullscreenTarget } from "./fullscreen";
import { createAdapter, setAssetBase } from "@der-ort/pano-cloud-viewer-core";
import type { Measurement, PointCloudSource, UiMode, PanoEngine, StoreysConfig, ViewerView } from "@der-ort/pano-cloud-viewer-core";
import type { ViewerLocale } from "../i18n/types";
import { cn } from "../lib/utils";
import { TooltipProvider } from "../ui/tooltip";
import type { ViewerComponents } from "../providers/components-provider";

const Viewport = lazy(() => import("./viewport").then(m => ({ default: m.Viewport })));

/**
 * Context that exposes the `.pcv` root element so portalled content
 * (Radix Dialog.Portal, createPortal) can render inside the scoped CSS boundary.
 */
const PcvRootContext = createContext<React.RefObject<HTMLDivElement | null> | null>(null);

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
export function usePcvRoot(): React.RefObject<HTMLDivElement | null> | null {
  return useContext(PcvRootContext);
}

/**
 * Context exposing the numeric `uiScale` factor so packaged layouts can read it
 * directly when needed. The primary scaling mechanism is the `--pcv-scale` CSS
 * custom property set on the `.pcv` root; this context is a convenience for
 * components that need the raw number (e.g. for measurement / layout math).
 */
const UiScaleContext = createContext<number>(1);

/** Returns the active UI chrome scale factor (default `1`). */
export function useUiScale(): number {
  return useContext(UiScaleContext);
}

/**
 * Inline style helper that applies the chrome scale via the CSS `zoom` property.
 * Canonical definition lives in `lib/utils`; re-exported here as part of the
 * public API. Apply to non-viewport chrome only — never the 3D canvas.
 */
export { pcvChromeScaleStyle } from "../lib/utils";

export interface PanoCloudViewerProps {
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

function ViewportFallback() {
  const t = useLocale().viewport;
  return (
    <div className="w-full h-full flex items-center justify-center bg-[hsl(var(--background))]">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-[hsl(var(--brand))] border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-muted-foreground font-mono">{t.initialisingRenderer}</p>
      </div>
    </div>
  );
}

function PanoOverlayBridge() {
  const { selectedCamera } = useViewer();
  if (!selectedCamera) return null;
  return <PanoViewer />;
}

interface PcvRootProps {
  className?: string;
  showFullscreen?: boolean;
  fullscreenTarget?: FullscreenTarget;
  onFullscreenChange?: (full: boolean) => void;
  /** Chrome scale factor, published as the `--pcv-scale` CSS custom property. */
  uiScale?: number;
  children: React.ReactNode;
}

/**
 * Inner wrapper rendered inside ThemeProvider so it can read `useTheme()`.
 * Applies the `pcv` scoping class and the resolved theme class to the root div,
 * ensuring all CSS tokens and Tailwind `dark:` variants are scoped to this element.
 * Also exposes a ref to this element via PcvRootContext so portalled content
 * (Radix Dialog.Portal, createPortal) can be anchored inside the CSS scope.
 *
 * Publishes `--pcv-scale` so chrome containers can scale via `zoom` while the
 * viewport stays at native resolution.
 */
function PcvRoot({ className, uiScale = 1, fullscreenTarget = "viewer", onFullscreenChange, showFullscreen = true, children }: PcvRootProps) {
  const { resolvedTheme } = useTheme();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const fullscreen = useFullscreenState(rootRef, fullscreenTarget, onFullscreenChange, showFullscreen);

  // `--pcv-scale` is a custom property; cast the style object since these keys
  // aren't part of React's CSSProperties.
  const rootStyle = { "--pcv-scale": uiScale } as React.CSSProperties;

  return (
    <PcvRootContext.Provider value={rootRef}>
      <UiScaleContext.Provider value={uiScale}>
        <FullscreenProvider value={fullscreen}>
          <div
            ref={rootRef}
            className={cn("pcv", resolvedTheme, "w-full h-full", className, fullscreen.full && "fixed inset-0 z-50")}
            data-theme={resolvedTheme}
            data-pcv-fullscreen={fullscreen.full || undefined}
            style={rootStyle}
          >
            <TooltipProvider delayDuration={300}>{children}</TooltipProvider>
          </div>
        </FullscreenProvider>
      </UiScaleContext.Provider>
    </PcvRootContext.Provider>
  );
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
export function PanoCloudViewer({ source, theme, className, locale, uiMode, panoEngine, showPanoEngineSwitch = false, uiScale = 1, initialView, storeys, children, components, fullscreenTarget, onFullscreenChange, onLoadError, assetBase, onMeasurementChange, showFullscreen, storeyActions, panoramas = true }: PanoCloudViewerProps) {
  // Before any child can load an engine: they load on a click, after mount.
  if (assetBase !== undefined) setAssetBase(assetBase);
  // The latest callback, behind a stable function: an inline arrow must not
  // rebuild the config on every render.
  // Storeys by value: an inline literal must not rebuild the config each render.
  const storeysKey = JSON.stringify(storeys ?? null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const stableStoreys = useMemo(() => storeys, [storeysKey]);
  const onLoadErrorRef = useRef(onLoadError);
  onLoadErrorRef.current = onLoadError;
  const onMeasurementChangeRef = useRef(onMeasurementChange);
  onMeasurementChangeRef.current = onMeasurementChange;
  // Memoize so a parent re-render doesn't hand DataProvider/ViewerProvider new
  // object identities — otherwise DataProvider re-fetches cameras/metadata and
  // managers see a "changed" config on every render. Callers passing an inline
  // `source={{…}}` literal still churn identity; document that in the JSDoc.
  const adapter = useMemo(() => createAdapter(source), [source]);
  const config = useMemo(
    () => ({
      source, uiMode, panoEngine, showPanoEngineSwitch, initialView, storeys: stableStoreys, enablePanoramas: panoramas,
      onLoadError: (e: unknown) => onLoadErrorRef.current?.(e),
      onMeasurementChange: (list: Measurement[]) => onMeasurementChangeRef.current?.(list),
    }),
    // initialView is read once, at mount: a new literal each render must not
    // rebuild the config.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [source, uiMode, panoEngine, showPanoEngineSwitch, stableStoreys, panoramas],
  );

  return (
    <LocaleProvider locale={locale}>
      <ThemeProvider theme={theme}>
        <DataProvider adapter={adapter} enablePanoramas={panoramas}>
          <ViewerProvider config={config}>
            <ComponentsProvider components={components}>
              <StoreyActionsProvider value={storeyActions}>
                <PcvRoot className={className} uiScale={uiScale} fullscreenTarget={fullscreenTarget} onFullscreenChange={onFullscreenChange} showFullscreen={showFullscreen}>
                  {children || uiMode === "view" ? (
                    <>
                      {(children ?? ((vp: React.ReactNode) => <ViewLayout viewport={vp} />))(
                        <Suspense fallback={<ViewportFallback />}>
                          <Viewport />
                        </Suspense>
                      )}
                      <PanoOverlayBridge />
                    </>
                  ) : (
                    <WorkspaceLayout />
                  )}
                </PcvRoot>
              </StoreyActionsProvider>
            </ComponentsProvider>
          </ViewerProvider>
        </DataProvider>
      </ThemeProvider>
    </LocaleProvider>
  );
}
