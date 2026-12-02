"use client";

import React, { useEffect, useRef, useCallback, useState } from "react";
import { cn } from "../lib/utils";
import { Button } from "../ui/button";
import { useViewer } from "../providers/viewer-provider";
import { useData } from "../providers/data-provider";
import { useLocale } from "../i18n/locale-context";
import { SceneManager } from "@der-ort/pano-cloud-viewer-core";
import { PointCloudLoader } from "@der-ort/pano-cloud-viewer-core";
import { MeasurementManager } from "@der-ort/pano-cloud-viewer-core";
import { MarkerManager } from "@der-ort/pano-cloud-viewer-core";
import { CameraAnimator } from "@der-ort/pano-cloud-viewer-core";
import { ExportManager } from "@der-ort/pano-cloud-viewer-core";
import { ClipManager } from "@der-ort/pano-cloud-viewer-core";
import { AxisGizmo } from "@der-ort/pano-cloud-viewer-core";
import { MagnifierRenderer, insetRect, pickWindowSize, type SnapKind } from "@der-ort/pano-cloud-viewer-core";
import { createAdapter } from "@der-ort/pano-cloud-viewer-core";
import { useSnapThrottle } from "../hooks/use-snap-throttle";
import { MagnifierReadout, readoutBelow, type LoupeReadout } from "./magnifier-readout";
import * as THREE from "three";

interface ViewportProps {
  className?: string;
}

/** px — a press that travels further is an orbit drag, not a click. */
const DRAG_THRESHOLD = 5;

/** px — after an arrow-key nudge, smaller mouse moves (a hand resting on the mouse) keep the nudge. */
const NUDGE_JITTER = 2;

/** Arrow keys nudge the measuring cursor by one screen pixel. */
const NUDGE: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
};

/** MeasurementManager.updateSnap's crosshair colour before a measurement starts. */
const SNAP_COLOR = "#DCD546";

export function Viewport({ className }: ViewportProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const initialized = useRef(false);
  const t = useLocale().viewport;
  const numberLocale = useLocale().numberLocale;

  const {
    config,
    setSceneManager, setLoader, setMeasurementManager, setMarkerManager,
    setCameraAnimator, setExporter, setClipManager, setLoaded,
    setFps, activeTool, pointBudget, setPointBudget, pointSize, colorMode,
    showMarkers, showMeasurements, showMagnifier, setMeasurementList, selectedCamera, setSelectedCamera,
    clipBoxEntries, setClipBoxEntries, setSelectedClipBoxId,
    navigationMode, projection, displaySettings,
  } = useViewer();
  const { cameras, metadata } = useData();

  // Extract Z range from metadata for clip box height
  const metaZRef = useRef<{ min: number; max: number } | null>(null);
  useEffect(() => {
    if (metadata) {
      metaZRef.current = {
        min: metadata.boundingBox.min[2],
        max: metadata.boundingBox.max[2],
      };
    }
  }, [metadata]);

  const smRef = useRef<SceneManager | null>(null);
  const loaderRef = useRef<PointCloudLoader | null>(null);
  const markerRef = useRef<MarkerManager | null>(null);
  const measureRef = useRef<MeasurementManager | null>(null);
  // The host can switch language after mount: the labels follow. (The init
  // effect below hands the starting language to the new manager.)
  useEffect(() => {
    measureRef.current?.setNumberLocale(numberLocale);
  }, [numberLocale]);
  const clipRef = useRef<ClipManager | null>(null);
  const animRef = useRef<CameraAnimator | null>(null);
  const axisRef = useRef<AxisGizmo | null>(null);
  const magRef = useRef<MagnifierRenderer | null>(null);

  // The GPU dropped the WebGL context. The overlay stays until the person asks
  // for the reload, even if the browser restores the context by itself: the
  // same budget would most likely lose it again.
  const [contextLost, setContextLost] = useState(false);
  const [recovering, setRecovering] = useState(false);
  // The scan did not load (network, a missing metadata.json, a bad file). The
  // overlay's retry runs the load again; `config.onLoadError` hears it too.
  const [loadError, setLoadError] = useState<unknown>(null);
  const retryLoadRef = useRef<(() => void) | null>(null);

  // Clip-box cursor-drop state: current draft box + pointer-down screen pos
  // (used to distinguish a placement click from an orbit drag).
  const clipDraftRef = useRef<THREE.Box3 | null>(null);
  const clipDownRef = useRef<{ x: number; y: number } | null>(null);
  // Where the last press started, for measuring clicks.
  const measureDownRef = useRef<{ x: number; y: number } | null>(null);

  // Volume measurement drag state (two-phase: footprint → height). The
  // footprint plane sits at the Z of the CLOUD POINT picked at drag start (so
  // the box is anchored to real geometry, not an arbitrary plane), and the
  // height phase grows the box from that base plane.
  const volumeDragRef = useRef<{
    phase: "footprint" | "height";
    startWorld: THREE.Vector3;
    planeZ: number;
    footprintBox?: THREE.Box3;
    startClientY?: number;
    /** Z of the footprint base plane the height grows from. */
    baseZ?: number;
  } | null>(null);

  /**
   * World units per screen pixel at the orbit target's distance — the same
   * scale OrbitControls uses for screen-space panning. Used to make the
   * volume height drag feel consistent at any zoom level.
   */
  const worldUnitsPerPixel = useCallback((): number => {
    const sm = smRef.current;
    if (!sm || !containerRef.current) return 0.05;
    const cam = sm.camera;
    const dist = cam.position.distanceTo(sm.controls.target) || 10;
    const vfov = THREE.MathUtils.degToRad(cam.fov || 60);
    return (2 * dist * Math.tan(vfov / 2)) / Math.max(containerRef.current.clientHeight, 1);
  }, []);

  /** Thin footprint preview slab: base plane + a sliver of height. */
  const footprintSlab = useCallback((a: THREE.Vector3, b: THREE.Vector3, baseZ: number): THREE.Box3 => {
    const diag = Math.hypot(b.x - a.x, b.y - a.y);
    const sliver = Math.max(0.5, diag * 0.05);
    return new THREE.Box3(
      new THREE.Vector3(Math.min(a.x, b.x), Math.min(a.y, b.y), baseZ),
      new THREE.Vector3(Math.max(a.x, b.x), Math.max(a.y, b.y), baseZ + sliver),
    );
  }, []);

  // Init Three.js scene once
  useEffect(() => {
    if (!containerRef.current || initialized.current) return;
    initialized.current = true;

    const adapter = createAdapter(config.source);
    const sm = new SceneManager({
      canvas: containerRef.current,
      onFpsUpdate: setFps,
      onContextLost: () => {
        // The cloud's GPU buffers went with the context. Drop its nodes and the
        // potree cache too, or a context the browser restores by itself
        // re-uploads every one of them at once and is lost again.
        loaderRef.current?.clear();
        sm.potree = null;
        setContextLost(true);
      },
    });

    const loader = new PointCloudLoader(sm, adapter);
    const measureMgr = new MeasurementManager(sm.scene);
    measureMgr.numberLocale = numberLocale;
    // Listeners, not `onChange`: a host that assigns `onChange` itself must
    // not silence the panels (or the host's own `onMeasurementChange`).
    measureMgr.addChangeListener((list) => setMeasurementList(list));
    measureMgr.addChangeListener((list) => config.onMeasurementChange?.(list));

    const markerMgr = new MarkerManager(sm.scene);
    const anim = new CameraAnimator(sm.camera, sm.controls);
    const exporter = new ExportManager(sm);

    const clipMgr = new ClipManager(sm);
    // Coalesce onChange to one React update per animation frame. During a
    // handle drag this fires on every pointermove (high-frequency mice poll
    // faster than the display), and each call re-renders every useViewer()
    // consumer; the 3D box updates live through the manager regardless, so
    // pushing the latest entries once per frame is all React needs.
    let clipChangeRaf: number | null = null;
    clipMgr.onChange = () => {
      if (clipChangeRaf != null) return;
      clipChangeRaf = requestAnimationFrame(() => {
        clipChangeRaf = null;
        setClipBoxEntries(clipMgr.getBoxes());
      });
    };
    clipMgr.onSelectChange = (id) => setSelectedClipBoxId(id);

    smRef.current = sm;
    loaderRef.current = loader;
    markerRef.current = markerMgr;
    measureRef.current = measureMgr;
    clipRef.current = clipMgr;
    animRef.current = anim;

    setSceneManager(sm);
    setLoader(loader);
    setMeasurementManager(measureMgr);
    setMarkerManager(markerMgr);
    setCameraAnimator(anim);
    setExporter(exporter);
    setClipManager(clipMgr);

    // Native three.js ViewHelper gizmo (bottom-left) — post-render so it draws
    // on top. Clicking an axis flies the camera there via the Z-up-safe
    // animator (keeping camera.up = (0,0,1); ViewHelper's own Y-up click
    // animation would fight OrbitControls — see AxisGizmo).
    const axisGizmo = new AxisGizmo(sm);
    axisGizmo.onAxisSelect = (dir) => {
      const target = sm.controls.target.clone();
      const dist = sm.camera.position.distanceTo(target) || 10;
      const position = target.clone().addScaledVector(dir, dist);
      const up = new THREE.Vector3(0, 0, 1);
      if (anim) anim.flyTo({ position, target, up, duration: 500 });
      else { sm.camera.position.copy(position); sm.camera.up.copy(up); sm.controls.update(); }
    };
    axisRef.current = axisGizmo;
    // Slide the gizmo left of the sidebar when it overlaps the corner. Reading
    // the sidebar's live rect (translateX transition included) makes the gizmo
    // track the open/close animation and self-handle zoom/breakpoint/closed
    // (off-screen → negative → clamped to 0 = corner). null in layouts without one.
    let sidebarEl: Element | null = null;
    const axisFrame = () => {
      if (!sidebarEl) sidebarEl = document.querySelector("[data-pcv-sidebar]");
      if (sidebarEl) {
        const cr = sm.renderer.domElement.getBoundingClientRect();
        const sr = sidebarEl.getBoundingClientRect();
        axisGizmo.rightOffset = Math.max(0, cr.right - sr.left + 12);
      } else {
        axisGizmo.rightOffset = 0;
      }
      axisGizmo.render();
    };
    sm.addPostRenderCallback(axisFrame);

    // Picking magnifier — zoom inset while measuring (post-render, no-op when off).
    // Hide the (pixelated) measurement snap crosshair inside the inset — the
    // magnifier draws its own crisp crosshair at the same point.
    const magnifier = new MagnifierRenderer(sm);
    magnifier.hideDuringRender(() => measureMgr.snapIndicator);
    magRef.current = magnifier;
    const magFrame = () => {
      magnifier.rightInset = axisGizmo.rightOffset; // keep the inset out from under the sidebar too
      magnifier.render();
    };
    sm.addPostRenderCallback(magFrame);

    sm.start();

    // Load point cloud. Budget: pass only an explicit config value through —
    // otherwise the loader derives it from the cloud's total point count, and we
    // sync the applied value back into React state so sliders/status show it.
    // Frame the building, not the scan: once the coarse octree levels are in,
    // their points give `loader.coreBox`, and the camera eases from the bounding
    // box fit onto it — unless something moved the camera (a viewpoint link, a
    // scene, the person), which wins: before the load finished, so the load kept
    // that view (`loader.keptView`) and there is nothing to ease; or after it,
    // before the coarse levels came in. The box is kept either way for the
    // "Gebäude einpassen" button and the view presets.
    let frameTimer: number | undefined;
    let disposed = false;
    const load = () => {
      // The host's opening view: set on every load (a retry too) and kept by
      // the load (`keepView` → `keptView`), so the auto-frame below stays out.
      const view = config.initialView;
      if (view) {
        sm.camera.position.set(...view.position);
        sm.camera.up.set(...(view.up ?? [0, 0, 1]));
        sm.controls.target.set(...view.target);
        sm.controls.update();
      }
      loader.load("metadata.json", config.pointBudget, { keepView: !!view }).then(() => {
        // Unmounted while loading: the cloud arrived into a disposed scene.
        if (disposed) { loader.clear(); return; }
        setPointBudget(loader.appliedBudget);
        // Boxes added while the scan loaded (a restored scene) reach the cloud too.
        clipMgr.applyAll();
        const opened = { position: sm.camera.position.clone(), target: sm.controls.target.clone() };
        setLoaded(true);
        if (loader.keptView) return;
        const started = performance.now();
        const frame = () => {
          if (loader.coreBox.isEmpty()) {
            if (loader.loadedPointCount < 300_000 && performance.now() - started < 4000) {
              frameTimer = window.setTimeout(frame, 250);
              return;
            }
            const box = loader.computeCoreBox();
            if (!box) return;
            loader.setCoreBox(box);
          }
          const moved = sm.camera.position.distanceTo(opened.position) > 1e-3 || sm.controls.target.distanceTo(opened.target) > 1e-3;
          if (moved) return;
          const { position, target } = sm.fitParams(loader.coreBox);
          anim.flyTo({ position, target, up: new THREE.Vector3(0, 0, 1), duration: 500 });
        };
        frame();
      }).catch((err: unknown) => {
        if (disposed) return;
        // The overlay below offers the retry; the host hears it too.
        console.error(err);
        setLoadError(err);
        config.onLoadError?.(err);
      });
    };
    retryLoadRef.current = () => { setLoadError(null); load(); };
    load();

    return () => {
      disposed = true;
      setLoaded(false);
      if (frameTimer !== undefined) window.clearTimeout(frameTimer);
      if (clipChangeRaf != null) cancelAnimationFrame(clipChangeRaf);
      sm.removePostRenderCallback(axisFrame);
      sm.removePostRenderCallback(magFrame);
      magnifier.dispose();
      // The loaded octree is most of what a viewport holds (about 95 MB for a
      // small scan), and the potree instance caches its nodes. Neither was
      // released, and three's renderer.dispose() leaves the WebGL context to
      // the garbage collector: every scan opened inside a host app stayed in
      // memory with its context, until an integrated GPU dropped the oldest.
      // Released here explicitly, whatever else may still hold `sm`.
      loader.clear();
      sm.potree = null;
      sm.dispose();
      measureMgr.dispose();
      markerMgr.dispose();
      clipMgr.dispose();
      axisGizmo.dispose();
      smRef.current = null;
      initialized.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * "Lower detail and reload": half the point budget, the context back, the
   * scan loaded again, and the view, sections, colour and point size as they
   * were. Same managers throughout, so measurements, markers and whatever a
   * host hung on them survive. If the context does not come back, the overlay
   * stays and says to reload the page.
   */
  const recover = useCallback(async () => {
    const sm = smRef.current;
    const loader = loaderRef.current;
    if (!sm || !loader) return;
    setRecovering(true);
    try {
      const view = { position: sm.camera.position.clone(), target: sm.controls.target.clone(), up: sm.camera.up.clone() };
      // Floored where calcOptimalBudget floors.
      const budget = Math.max(500_000, Math.round(pointBudget / 2));
      if (!(await sm.restoreContext())) return;
      await loader.load("metadata.json", budget);
      // Unmounted meanwhile: the cloud arrived into a disposed scene.
      if (smRef.current !== sm) { loader.clear(); return; }
      sm.camera.position.copy(view.position);
      sm.camera.up.copy(view.up);
      sm.controls.target.copy(view.target);
      sm.controls.update();
      // load() starts the cloud from its defaults.
      clipRef.current?.applyAll();
      await loader.setColorMode(colorMode);
      loader.setPointSize(pointSize);
      setPointBudget(budget);
      setContextLost(false);
      // The scan is back: whatever failed before (a first load) is over.
      setLoadError(null);
      setLoaded(true);
    } catch (err) {
      console.error(err);
    } finally {
      setRecovering(false);
    }
  }, [pointBudget, colorMode, pointSize, setPointBudget, setLoaded]);

  // Rebuild markers when cameras load.
  useEffect(() => {
    if (markerRef.current && cameras.length > 0) {
      const wb = loaderRef.current?.worldBox;
      markerRef.current.build(cameras, wb && !wb.isEmpty() ? wb : undefined);
      markerRef.current.setVisible(showMarkers);
    }
  }, [cameras, showMarkers]);

  // Sync marker visibility
  useEffect(() => {
    markerRef.current?.setVisible(showMarkers);
  }, [showMarkers]);

  // Sync measurement-layer visibility (Layers panel toggle)
  useEffect(() => {
    measureRef.current?.setVisible(showMeasurements);
  }, [showMeasurements]);


  // Cull panorama markers that fall outside the active clip region. Re-runs on
  // every clip mutation (add/remove/move/mode/enable all refresh clipBoxEntries).
  useEffect(() => {
    const mm = markerRef.current;
    const cm = clipRef.current;
    if (!mm) return;
    mm.applyClipFilter(cm ? (p) => cm.isPointVisible(p) : null);
  }, [clipBoxEntries]);

  // Clear snap/draft preview when switching away from a measurement tool
  useEffect(() => {
    lastSnapRef.current = null;
    // A half-drawn measurement belongs to the tool that started it: the next
    // tool's clicks went on adding points to it (a distance click became an
    // area's next corner). Switching keeps it when it is already a whole
    // measurement — an area with 3 corners, a profile with 2 points, as a
    // right-click would — and drops it otherwise.
    const mm = measureRef.current;
    const m = mm?.activeMeasurement;
    if (mm && m && activeTool !== `measure-${m.type}`) {
      const whole = (m.type === "area" && m.points.length >= 3) || (m.type === "profile" && m.points.length >= 2);
      if (whole) mm.finish();
      else mm.cancel();
    }
    if (!activeTool.startsWith("measure-")) {
      measureRef.current?.clearSnap();
    }
    if (activeTool !== "measure-volume") {
      volumeDragRef.current = null;
      measureRef.current?.setVolumeDraft(null);
    }
    if (activeTool !== "section-box") {
      clipDraftRef.current = null;
      clipDownRef.current = null;
      clipRef.current?.setDraft(null);
    }
  }, [activeTool]);

  // Magnifier is active only while a measurement tool is selected AND toggled on.
  useEffect(() => {
    const on = showMagnifier && activeTool.startsWith("measure-");
    magRef.current?.setEnabled(on);
    if (!on) setLoupe(null);
  }, [showMagnifier, activeTool]);

  // Sync navigation mode
  useEffect(() => {
    smRef.current?.setNavigationMode(navigationMode);
  }, [navigationMode]);

  // Sync camera projection
  useEffect(() => {
    smRef.current?.setProjection(projection);
  }, [projection]);

  // Sync display settings to managers
  useEffect(() => {
    measureRef.current?.applyDisplaySettings(displaySettings);
    markerRef.current?.applyDisplaySettings(displaySettings);
  }, [displaySettings]);

  // Helper: project NDC coords onto horizontal plane at given Z
  const projectToPlaneZ = useCallback((nx: number, ny: number, planeZ: number): THREE.Vector3 | null => {
    const sm = smRef.current;
    if (!sm) return null;
    const raycaster = new THREE.Raycaster();
    // The displayed projection: the perspective ray put the ortho fallback point 100+ px off the cursor.
    raycaster.setFromCamera(new THREE.Vector2(nx, ny), sm.getActiveCamera());
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -planeZ);
    const hit = new THREE.Vector3();
    return raycaster.ray.intersectPlane(plane, hit) ? hit : null;
  }, []);

  // Pick the front-most VISIBLE cloud point under the cursor (GPU pick already
  // returns the closest rendered point). Points clipped away by an active
  // section box are rejected so measuring never snaps to hidden geometry; falls
  // back to a ground-plane projection when nothing valid is picked.
  // `kind` says which: a scan point, the fallback plane, or nothing. Holding
  // Alt (precision mode) shrinks the pick window to a few pixels, so the point
  // under the cursor wins rather than the nearest one in 63 px.
  const preciseRef = useRef(false);
  const pickSnap = useCallback((nx: number, ny: number): { point: THREE.Vector3 | null; kind: SnapKind } => {
    const sm = smRef.current;
    if (!sm) return { point: null, kind: "none" };
    const picked = sm.pickPoint(nx, ny, pickWindowSize(preciseRef.current));
    if (picked && (!clipRef.current || clipRef.current.isPointVisible(picked))) {
      return { point: picked, kind: "point" };
    }
    const plane = projectToPlaneZ(nx, ny, sm.controls.target.z);
    return { point: plane, kind: plane ? "plane" : "none" };
  }, [projectToPlaneZ]);
  const pickVisiblePoint = useCallback((nx: number, ny: number) => pickSnap(nx, ny).point, [pickSnap]);

  // Live snap-crosshair preview, throttled to one GPU pick per frame. The last
  // previewed point is kept so a click commits EXACTLY what the crosshair shows
  // (WYSIWYG) instead of re-picking — re-picking could land on a different point.
  const lastSnapRef = useRef<THREE.Vector3 | null>(null);
  // The measuring cursor, canvas CSS px (the arrow keys nudge it away from the
  // mouse at mx/my); w/h the canvas size it was last measured on. Null off-canvas.
  const cursorRef = useRef<{ cx: number; cy: number; mx: number; my: number; w: number; h: number } | null>(null);
  // ponytail: the readout re-renders the Viewport once per snap (≤ 1 per frame,
  // only while the loupe is on); move it to a store + leaf subscriber if that shows.
  const [loupe, setLoupe] = useState<LoupeReadout | null>(null);
  const { scheduleSnap, cancelSnap, resnap, flushSnap } = useSnapThrottle((nx, ny) => {
    const { point: hit, kind } = pickSnap(nx, ny);
    lastSnapRef.current = hit;
    // No hit: no crosshair either — a stale one showed a point a click would not place.
    const mm = measureRef.current;
    if (hit) mm?.updateSnap(hit);
    else mm?.clearSnap();
    // The loupe marks the same point the click will commit.
    const mag = magRef.current;
    const c = cursorRef.current;
    if (!mag?.isEnabled() || !c) return;
    const m = mm?.activeMeasurement;
    const last = m?.points[m.points.length - 1];
    const precise = preciseRef.current;
    const vertical = m?.type === "height";
    mag.setSnap(hit, kind, precise, m?.color ?? SNAP_COLOR);
    const inset = insetRect(c.cx, c.cy, c.w, c.h, mag.rightInset);
    setLoupe({
      ...inset,
      below: readoutBelow(inset.top, c.h),
      kind,
      z: hit ? hit.z : null,
      distance: hit && last ? (vertical ? Math.abs(hit.z - last.z) : hit.distanceTo(last)) : null,
      vertical,
      precise,
    });
  });

  // The camera moved under a still cursor (wheel zoom, damping, WASD, a
  // fly-to): pick again. The crosshair, and the click that commits it, kept
  // the point that used to be under the cursor — 170 px off after one wheel
  // zoom.
  useEffect(() => {
    const controls = smRef.current?.controls;
    if (!controls || !activeTool.startsWith("measure-")) return;
    controls.addEventListener("change", resnap);
    return () => controls.removeEventListener("change", resnap);
  }, [activeTool, resnap]);

  /** The measuring cursor's NDC on the canvas as it is now (it may have resized since the mouse moved). */
  const cursorNdc = useCallback((c: NonNullable<typeof cursorRef.current>) => {
    const r = containerRef.current?.getBoundingClientRect();
    if (r && r.width > 0 && r.height > 0) { c.w = r.width; c.h = r.height; }
    c.cx = Math.min(c.w - 1, Math.max(0, c.cx));
    c.cy = Math.min(c.h - 1, Math.max(0, c.cy));
    return { nx: (c.cx / c.w) * 2 - 1, ny: -(c.cy / c.h) * 2 + 1 };
  }, []);

  // Place a measuring point — a click's and Enter's shared path. The preview
  // may be a frame behind (a move and a click in the same frame, a camera
  // still settling, an arrow-key nudge): pick now, at the measuring cursor
  // with the current window, so what is placed is what is under it, and the
  // loupe shows that point. Volume measures by dragging, not here.
  const commitPoint = useCallback((nx: number, ny: number) => {
    const mm = measureRef.current;
    if (!mm || !activeTool.startsWith("measure-") || activeTool === "measure-volume") return;
    if (!cursorRef.current) scheduleSnap(nx, ny); // no mousemove came first (touch)
    flushSnap();
    const hit = lastSnapRef.current ?? pickVisiblePoint(nx, ny);
    if (!hit) return;
    if (!mm.activeMeasurement) mm.start(activeTool.replace("measure-", "") as import("@der-ort/pano-cloud-viewer-core").MeasurementType);
    mm.addPoint(hit.clone());
    resnap(); // the readout's distance now runs from this point
  }, [activeTool, scheduleSnap, flushSnap, pickVisiblePoint, resnap]);

  // While measuring with the cursor over the canvas: Alt toggles precision
  // mode (and picks again at once), the arrow keys nudge the cursor by one
  // pixel, Enter places the point. Alt is the free modifier: Shift and Ctrl
  // turn an OrbitControls drag into a pan, Shift also speeds up the fly keys.
  // preventDefault keeps Alt from focusing the browser menu and Alt+arrow from
  // navigating; a key a focused control already handled (a Radix tab, slider,
  // select) is left alone, and so is Alt off the canvas.
  useEffect(() => {
    if (!activeTool.startsWith("measure-")) return;
    const setPrecise = (on: boolean) => {
      if (preciseRef.current === on) return;
      preciseRef.current = on;
      resnap();
    };
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (e.defaultPrevented || el?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el?.tagName ?? "")) return;
      const c = cursorRef.current;
      if (!c) return;
      if (e.key === "Alt") {
        e.preventDefault();
        setPrecise(e.type === "keydown");
        return;
      }
      if (e.type !== "keydown") return;
      if (e.key === "Enter") {
        e.preventDefault();
        const { nx, ny } = cursorNdc(c);
        commitPoint(nx, ny);
        return;
      }
      const d = NUDGE[e.key];
      if (!d) return;
      e.preventDefault();
      c.cx += d[0];
      c.cy += d[1];
      const { nx, ny } = cursorNdc(c);
      magRef.current?.update(c.cx, c.cy);
      scheduleSnap(nx, ny);
    };
    // A keyup lost to another window would leave precision mode stuck on.
    const onBlur = () => setPrecise(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      window.removeEventListener("blur", onBlur);
    };
  }, [activeTool, resnap, scheduleSnap, cursorNdc, commitPoint]);

  // Build a section-box draft centered at the cursor's ground point. The box is
  // kept compact (flat in Z) so all six face handles stay on screen.
  const buildClipDraftAt = useCallback((nx: number, ny: number): THREE.Box3 | null => {
    const sm = smRef.current;
    if (!sm) return null;
    const zMid = metaZRef.current
      ? (metaZRef.current.min + metaZRef.current.max) / 2
      : sm.controls.target.z;
    const center = projectToPlaneZ(nx, ny, zMid);
    if (!center) return null;

    // Compact box so all six face handles stay in frame. X/Y capped at ~1/4 of
    // the project bounds; Z made much flatter (~1/12, with a small absolute cap)
    // so even a tall/huge dataset never produces a tall column that pushes the
    // +Z/-Z handles off-screen.
    const wb = loaderRef.current?.worldBox;
    const bounds = new THREE.Vector3(20, 20, 20);
    if (wb && !wb.isEmpty()) wb.getSize(bounds);
    const half = new THREE.Vector3(
      Math.max(0.1, Math.min(bounds.x, bounds.x / 4)) / 2,
      Math.max(0.1, Math.min(bounds.y, bounds.y / 4)) / 2,
      Math.max(0.2, Math.min(bounds.z, bounds.z / 12, 8)) / 2,
    );
    return new THREE.Box3(
      center.clone().sub(half),
      center.clone().add(half),
    );
  }, [projectToPlaneZ]);

  const getNDC = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      nx: ((e.clientX - rect.left) / rect.width) * 2 - 1,
      ny: -((e.clientY - rect.top) / rect.height) * 2 + 1,
    };
  };

  // Double-click to re-focus orbit target at the clicked world position
  const handleDblClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const sm = smRef.current;
    const anim = animRef.current;
    if (!sm || !anim) return;
    const { nx, ny } = getNDC(e);
    // Snap to point cloud first, fall back to plane
    const hit = sm.pickPoint(nx, ny, pickWindowSize(e.altKey)) ?? projectToPlaneZ(nx, ny, sm.controls.target.z);
    if (!hit) return;
    // Keep camera position fixed — only shift the orbit target
    anim.flyTo({ position: sm.camera.position.clone(), target: hit, duration: 600 });
  }, [projectToPlaneZ]);

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const sm = smRef.current;
    if (!sm) return;
    measureDownRef.current = { x: e.clientX, y: e.clientY }; // see handleClick

    // Face-resize arrows — checked before other interactions
    const fh = clipRef.current?.faceHandles;
    if (fh && fh.isAttached() && e.button === 0) {
      if (fh.onPointerDown(e.clientX, e.clientY)) {
        e.preventDefault();
        sm.controls.enabled = false;
        return;
      }
    }

    // Rotation arcs — skipped if the translate gizmo already claimed this press
    // (its native pointerdown listener fires before React's synthetic event).
    const rr = clipRef.current?.rotationRings;
    if (rr && rr.isAttached() && e.button === 0 && !clipRef.current?.isGizmoDragging()) {
      if (rr.onPointerDown(e.clientX, e.clientY)) {
        e.preventDefault();
        sm.controls.enabled = false;
        return;
      }
    }

    // Volume measurement drag — phase 1 (footprint) or phase 2 (height confirm)
    if (activeTool === "measure-volume" && e.button === 0) {
      const vd = volumeDragRef.current;
      if (vd && vd.phase === "height") {
        // Phase 2 click: finalize the volume
        if (vd.footprintBox) {
          measureRef.current?.addVolumeMeasurement(vd.footprintBox);
        }
        volumeDragRef.current = null;
        sm.controls.enabled = true;
        return;
      }
      // Start phase 1: footprint drag — anchor the base plane to the actual
      // cloud point under the cursor (falls back to the target plane inside
      // pickVisiblePoint when nothing is picked).
      e.preventDefault();
      sm.controls.enabled = false;
      const { nx, ny } = getNDC(e);
      const startWorld = pickVisiblePoint(nx, ny);
      if (startWorld) {
        volumeDragRef.current = {
          phase: "footprint",
          startWorld,
          planeZ: startWorld.z,
          baseZ: startWorld.z,
        };
      }
      return;
    }

    if (activeTool !== "section-box" || e.button !== 0) return;
    // Cursor-drop placement: record the down position so mouseup can tell a
    // placement click apart from an orbit drag. Controls stay enabled.
    clipDownRef.current = { x: e.clientX, y: e.clientY };
  }, [activeTool, pickVisiblePoint]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    // Face-resize arrow drag
    const fh = clipRef.current?.faceHandles;
    if (fh && fh.isDragging()) {
      fh.onPointerMove(e.clientX, e.clientY);
      return;
    }
    // Rotation-arc drag
    const rr = clipRef.current?.rotationRings;
    if (rr && rr.isDragging()) {
      rr.onPointerMove(e.clientX, e.clientY);
      return;
    }
    // Hover highlights
    if (fh && fh.isAttached()) fh.updateHover(e.clientX, e.clientY);
    if (rr && rr.isAttached()) rr.updateHover(e.clientX, e.clientY);

    // Volume measurement drag preview
    const vd = volumeDragRef.current;
    if (vd && activeTool === "measure-volume") {
      if (vd.phase === "footprint") {
        const { nx, ny } = getNDC(e);
        const endWorld = projectToPlaneZ(nx, ny, vd.planeZ);
        if (!endWorld) return;
        // Thin slab on the picked base plane — not a full-height tower.
        measureRef.current?.setVolumeDraft(
          footprintSlab(vd.startWorld, endWorld, vd.baseZ ?? vd.planeZ),
        );
      } else if (vd.phase === "height" && vd.footprintBox && vd.startClientY !== undefined) {
        // Height grows FROM the base plane: drag up extends up, down extends
        // down. Sensitivity matches the view (world units per screen pixel).
        const deltaY = vd.startClientY - e.clientY; // up = positive
        const extent = Math.max(0.1, Math.abs(deltaY) * worldUnitsPerPixel());
        const base = vd.baseZ ?? vd.footprintBox.min.z;
        const box = vd.footprintBox.clone();
        if (deltaY >= 0) { box.min.z = base; box.max.z = base + extent; }
        else            { box.min.z = base - extent; box.max.z = base; }
        vd.footprintBox.copy(box);
        measureRef.current?.setVolumeDraft(box);
      }
      return;
    }

    // Clip-box cursor-drop preview — draft box follows the cursor on the ground.
    if (activeTool === "section-box") {
      const { nx, ny } = getNDC(e);
      const box = buildClipDraftAt(nx, ny);
      clipDraftRef.current = box;
      clipRef.current?.setDraft(box);
      return;
    }

    // Measurement snap preview — show where the point will land before clicking.
    // Throttled (see useSnapThrottle) to stay responsive on dense clouds.
    // One getBoundingClientRect for both the NDC and the magnifier feed (each
    // call forces a layout reflow; this runs on every mousemove while measuring).
    if (activeTool.startsWith("measure-") && smRef.current) {
      const rect = e.currentTarget.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      const nx = (cx / rect.width) * 2 - 1;
      const ny = -(cy / rect.height) * 2 + 1;
      preciseRef.current = e.altKey;
      const c = cursorRef.current;
      const nudged = c && (c.cx !== c.mx || c.cy !== c.my);
      if (nudged && Math.hypot(cx - c.mx, cy - c.my) < NUDGE_JITTER) return; // keep the nudge
      cursorRef.current = { cx, cy, mx: cx, my: cy, w: rect.width, h: rect.height };
      scheduleSnap(nx, ny);
      magRef.current?.update(cx, cy); // no-op unless the magnifier is enabled
    }

    // Marker hover: the pin turns white and, in "hover" label mode, shows its label.
    if (activeTool === "none" && showMarkers && markerRef.current && smRef.current) {
      const { nx, ny } = getNDC(e);
      markerRef.current.setHovered(markerRef.current.pick(nx, ny, smRef.current.getActiveCamera()));
    }
  }, [activeTool, showMarkers, scheduleSnap, buildClipDraftAt, footprintSlab, worldUnitsPerPixel]);

  const handleMouseUp = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const sm = smRef.current;

    // Face handle drag end
    const fh = clipRef.current?.faceHandles;
    if (fh && fh.isDragging()) {
      fh.onPointerUp();
      if (sm) sm.controls.enabled = true;
      return;
    }

    // Rotation-arc drag end
    const rrUp = clipRef.current?.rotationRings;
    if (rrUp && rrUp.isDragging()) {
      rrUp.onPointerUp();
      if (sm) sm.controls.enabled = true;
      return;
    }

    // Volume measurement: transition from footprint → height phase
    const vdUp = volumeDragRef.current;
    if (vdUp && vdUp.phase === "footprint" && activeTool === "measure-volume") {
      const { nx, ny } = getNDC(e);
      const endWorld = projectToPlaneZ(nx, ny, vdUp.planeZ);
      if (endWorld) {
        const base = vdUp.baseZ ?? vdUp.planeZ;
        const box = footprintSlab(vdUp.startWorld, endWorld, base);
        if (!box.isEmpty()) {
          volumeDragRef.current = {
            phase: "height",
            startWorld: vdUp.startWorld,
            planeZ: vdUp.planeZ,
            footprintBox: box,
            startClientY: e.clientY,
            baseZ: base,
          };
          // Keep controls disabled during height phase
          return;
        }
      }
      // Invalid footprint — cancel
      volumeDragRef.current = null;
      measureRef.current?.setVolumeDraft(null);
      if (sm) sm.controls.enabled = true;
      return;
    }

    if (sm) sm.controls.enabled = true;

    // Section-box cursor-drop: place a box on a click (down→up without an orbit drag).
    if (activeTool === "section-box" && e.button === 0) {
      const down = clipDownRef.current;
      clipDownRef.current = null;
      const moved = down
        ? Math.hypot(e.clientX - down.x, e.clientY - down.y) > DRAG_THRESHOLD
        : true;
      if (!moved) {
        const { nx, ny } = getNDC(e);
        const box = clipDraftRef.current ?? buildClipDraftAt(nx, ny);
        if (box && !box.isEmpty() && clipRef.current) {
          const entry = clipRef.current.addBox(box);
          clipRef.current.selectBox(entry.id);
          clipDraftRef.current = null;
          clipRef.current.setDraft(null);
        }
      }
      return;
    }
  }, [activeTool, buildClipDraftAt, footprintSlab]);

  const handleClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    // Axis gizmo (bottom-left) — clicking an axis flies to that view and
    // consumes the click, in ANY tool mode.
    if (axisRef.current?.handleClick(e.clientX, e.clientY)) return;

    if (activeTool === "section-box") return;

    const sm = smRef.current;
    if (!sm) return;
    const { nx, ny } = getNDC(e);

    // Marker click — only when markers are visible
    if (activeTool === "none" && showMarkers && markerRef.current) {
      const idx = markerRef.current.pick(nx, ny, sm.getActiveCamera());
      if (idx >= 0) {
        markerRef.current.setSelected(idx);
        setSelectedCamera(cameras[idx]);
        config.onCameraSelect?.(cameras[idx]);
      }
    }

    // Measurement clicks — commit the point the crosshair is previewing (WYSIWYG,
    // see commitPoint). Volume uses drag, not clicks.
    if (activeTool.startsWith("measure-")) {
      // The click that ends an orbit drag is not a measuring click; it placed a point.
      const down = measureDownRef.current;
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > DRAG_THRESHOLD) return;
      commitPoint(nx, ny);
    }
  }, [activeTool, cameras, config, showMarkers, commitPoint]);

  // Hide the snap crosshair (and drop any pending pick) when the cursor leaves.
  const handleMouseLeave = useCallback(() => {
    cancelSnap();
    lastSnapRef.current = null; // a later click must not commit a stale preview
    cursorRef.current = null;
    preciseRef.current = false;
    measureRef.current?.clearSnap();
    magRef.current?.clearCursor();
    setLoupe(null);
    markerRef.current?.setHovered(-1);
  }, [cancelSnap]);

  // Right-click to finish measurement, cancel volume drag, or clear clip box
  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    // Cancel volume drag
    if (volumeDragRef.current) {
      volumeDragRef.current = null;
      measureRef.current?.setVolumeDraft(null);
      const sm = smRef.current;
      if (sm) sm.controls.enabled = true;
      return;
    }
    if (activeTool.startsWith("measure-") && measureRef.current?.activeMeasurement) {
      measureRef.current.finish();
    }
    if (activeTool === "section-box") {
      clipDraftRef.current = null;
      clipDownRef.current = null;
      clipRef.current?.setDraft(null);
      clipRef.current?.clear();
    }
  }, [activeTool]);

  return (
    <div className={cn("relative w-full h-full overflow-hidden bg-[hsl(var(--viewport-bg))]", className)}>
      {/* Main 3D canvas container */}
      <div
        ref={containerRef}
        className="w-full h-full select-none"
        onClick={handleClick}
        onDoubleClick={handleDblClick}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        onContextMenu={handleContextMenu}
        onDragStart={(e) => e.preventDefault()}
        style={{
          // Keep the OS cursor visible while measuring — the user must never
          // lose the pointer. The 3D snap crosshair shows where the pick will
          // LAND (it can differ from the cursor when snapping), the OS
          // crosshair shows where the mouse IS.
          cursor: activeTool === "section-box" || activeTool.startsWith("measure-")
            ? "crosshair"
            : "default",
        }}
      />


      <MagnifierReadout readout={loupe} t={t} lang={numberLocale} />

      {/* Active tool hint */}
      {activeTool !== "none" && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-black/70 text-[hsl(var(--brand))] text-xs font-mono px-3 py-1 rounded-full pointer-events-none">
          {activeTool === "measure-point" && t.hintPoint}
          {activeTool === "measure-distance" && t.hintDistance}
          {activeTool === "measure-height" && t.hintHeight}
          {activeTool === "measure-area" && t.hintArea}
          {activeTool === "measure-angle" && t.hintAngle}
          {activeTool === "measure-profile" && t.hintProfile}
          {activeTool === "measure-volume" && (volumeDragRef.current?.phase === "height" ? t.hintVolumeHeight : t.hintVolumeFootprint)}
          {activeTool === "section-box" && t.hintSectionBox}
        </div>
      )}

      {loadError != null && !contextLost && (
        <div
          data-pcv-load-error
          role="alert"
          className="absolute inset-0 z-10 flex items-center justify-center p-4 bg-[hsl(var(--background)/0.85)]"
        >
          <div className="max-w-sm rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4 text-center text-[hsl(var(--card-foreground))] shadow-lg">
            <p className="text-sm font-medium">{t.loadErrorTitle}</p>
            <p className="mt-1 text-xs text-[hsl(var(--muted-foreground))]">{t.loadErrorBody}</p>
            <Button className="mt-3" size="sm" onClick={() => retryLoadRef.current?.()}>
              {t.loadErrorRetry}
            </Button>
          </div>
        </div>
      )}

      {contextLost && (
        <div
          data-pcv-context-lost
          role="alert"
          className="absolute inset-0 z-10 flex items-center justify-center p-4 bg-[hsl(var(--background)/0.85)]"
        >
          <div className="max-w-sm rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4 text-center text-[hsl(var(--card-foreground))] shadow-lg">
            <p className="text-sm font-medium">{t.contextLostTitle}</p>
            <p className="mt-1 text-xs text-[hsl(var(--muted-foreground))]">{t.contextLostBody}</p>
            <Button className="mt-3" size="sm" disabled={recovering} aria-busy={recovering} onClick={() => void recover()}>
              {t.contextLostReload}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
