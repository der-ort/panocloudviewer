import * as THREE from "three";
import type { SceneManager } from "./scene-manager";

/** The size uniforms of a potree-core point material, in pixels. */
interface PointSizes { size: number; minSize: number; maxSize: number }

/**
 * Edge of the GPU pick window, CSS px: the snap takes the rendered point
 * nearest the cursor inside it. Generous, so edges and poles are easy to hit.
 */
export const PICK_WINDOW = 63;
/** The pick window in precision mode: the point under the cursor wins, not the nearest in 63 px. */
export const PRECISE_PICK_WINDOW = 5;

export function pickWindowSize(precise: boolean): number {
  return precise ? PRECISE_PICK_WINDOW : PICK_WINDOW;
}

/** Edge of the loupe inset, CSS px. */
export const MAGNIFIER_SIZE = 240;

/**
 * Edge of the screen crop the loupe magnifies, CSS px: the whole pick window
 * plus an eighth of it on each side, so any point the snap can reach is in
 * the loupe, with some surroundings to recognise where it is.
 */
export function magnifierCrop(pickWindow: number): number {
  return Math.round(pickWindow * 1.25);
}

export const MAGNIFIER_CROP = magnifierCrop(PICK_WINDOW); // 79 px
export const MAGNIFIER_ZOOM = MAGNIFIER_SIZE / MAGNIFIER_CROP; // ≈ 3.04

/**
 * Where the inset goes (CSS px, top-left origin, canvas-relative): up-right of
 * the cursor, flipped near the right/top edges, clamped onto the canvas.
 * `rightInset` px at the right edge are covered by UI (an open sidebar) and
 * count as off-canvas.
 */
export function insetRect(
  cx: number, cy: number, W: number, H: number, rightInset = 0, size = MAGNIFIER_SIZE,
): { left: number; top: number } {
  W -= rightInset;
  const pad = 24;
  let left = cx + pad;
  if (left + size > W) left = cx - pad - size;
  let top = cy - pad - size;
  if (top < 0) top = cy + pad;
  return {
    left: Math.max(0, Math.min(left, W - size)),
    top: Math.max(0, Math.min(top, H - size)),
  };
}

const _p = new THREE.Vector3();

/**
 * A world point's position in the inset (px, top-left origin) when the inset
 * magnifies the `crop` px square centred on the cursor (cx, cy). Null when the
 * point is behind the camera. Works for perspective and orthographic cameras.
 */
export function projectToInset(
  world: THREE.Vector3, camera: THREE.Camera, W: number, H: number, cx: number, cy: number,
  crop = MAGNIFIER_CROP, size = MAGNIFIER_SIZE,
): { x: number; y: number } | null {
  _p.copy(world).project(camera);
  if (_p.z > 1 || _p.z < -1) return null;
  const sx = ((_p.x + 1) / 2) * W;
  const sy = ((1 - _p.y) / 2) * H;
  return { x: ((sx - cx) / crop + 0.5) * size, y: ((sy - cy) / crop + 0.5) * size };
}

/** What a click would place: a scan point, a point on the fallback plane, or nothing. */
export type SnapKind = "point" | "plane" | "none";

/** Line geometry from flat [x0, y0, x1, y1, …] inset-pixel coordinates. */
function lineGeometry(xy: number[]): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < xy.length; i += 2) pts.push(new THREE.Vector3(xy[i], xy[i + 1], 0));
  return new THREE.BufferGeometry().setFromPoints(pts);
}

function lineMaterial(color: number, opacity = 1): THREE.LineBasicMaterial {
  return new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity, depthTest: false });
}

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
export class MagnifierRenderer {
  private sm: SceneManager;
  private enabled = false;
  /** Latest cursor position (canvas-relative CSS px), or null when off-canvas. */
  private cursor: { cx: number; cy: number } | null = null;
  private snap: THREE.Vector3 | null = null;
  private snapKind: SnapKind = "none";
  private precise = false;
  /** CSS px at the canvas's right edge covered by UI (an open sidebar): the inset flips left of it. */
  rightInset = 0;

  // Markers drawn over the inset in a second tiny pass, in inset pixels
  // (origin at the centre, y up).
  private frameScene = new THREE.Scene();
  private frameCamera = new THREE.OrthographicCamera(
    -MAGNIFIER_SIZE / 2, MAGNIFIER_SIZE / 2, MAGNIFIER_SIZE / 2, -MAGNIFIER_SIZE / 2, 0, 1);
  private frameDisposables: (THREE.BufferGeometry | THREE.Material)[] = [];
  private window: THREE.LineLoop;
  private ring: THREE.Group;
  // Transparent (at opacity 1) so it sorts with the halo by renderOrder: three
  // draws every transparent object after the opaque ones, and the halo covered the ring.
  private ringMat = new THREE.MeshBasicMaterial({ color: 0xdcd546, transparent: true, depthTest: false });
  private miss: THREE.LineSegments;
  private lead: THREE.Line;

  // Reused every frame: no camera clone, no vectors.
  private zoomPersp = new THREE.PerspectiveCamera();
  private zoomOrtho = new THREE.OrthographicCamera();
  private savedVp = new THREE.Vector4();
  private savedSc = new THREE.Vector4();

  /** Inset size (CSS px) and zoom factor. */
  static readonly SIZE = MAGNIFIER_SIZE;
  static readonly ZOOM = MAGNIFIER_ZOOM;
  /**
   * Point size factor in the inset. The crop spreads points ZOOM× apart; ×ZOOM
   * sizes made them a few big blobs, ×1 sparse specks. √ZOOM keeps neighbours
   * apart and surfaces closed.
   */
  static readonly POINT_SCALE = Math.sqrt(MAGNIFIER_ZOOM);

  /**
   * Objects hidden ONLY during the magnifier's scene render (restored right
   * after). Used for the measurement snap crosshair, whose low-res sprite
   * looks pixelated when zoomed — the magnifier draws its own crisp ring.
   */
  private hideProviders: Array<() => THREE.Object3D | null | undefined> = [];

  constructor(sm: SceneManager) {
    this.sm = sm;
    const h = MAGNIFIER_SIZE / 2 - 0.5;
    this._add(new THREE.LineLoop(lineGeometry([-h, -h, h, -h, h, h, -h, h]), lineMaterial(0xdcd546)));
    // The pick window: the snap comes from inside this square. Unit square, scaled per frame.
    this.window = this._add(new THREE.LineLoop(lineGeometry([-0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5]), lineMaterial(0xffffff, 0.35)));
    // Faint cursor crosshair with a gap, so the pixels under it stay visible.
    const g = 5, a = 18;
    this._add(new THREE.LineSegments(lineGeometry([-a, 0, -g, 0, g, 0, a, 0, 0, -a, 0, -g, 0, g, 0, a]), lineMaterial(0xffffff, 0.5)));
    // Cursor → snapped point.
    this.lead = this._add(new THREE.Line(lineGeometry([0, 0, 0, 0]), lineMaterial(0xffffff, 0.7)));
    // The snapped point: a ring in the measurement colour on a dark halo, and a centre dot.
    const halo = new THREE.Mesh(new THREE.RingGeometry(5, 10.5, 40),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.55, depthTest: false }));
    const ring = new THREE.Mesh(new THREE.RingGeometry(6.5, 9, 40), this.ringMat);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(1.5, 12), this.ringMat);
    ring.renderOrder = dot.renderOrder = 1;
    this.ring = new THREE.Group().add(halo, ring, dot);
    this.frameScene.add(this.ring);
    this.frameDisposables.push(halo.geometry, halo.material, ring.geometry, dot.geometry, this.ringMat);
    // Nothing to place, or only the fallback plane: an X, coloured per kind.
    const x = 7;
    this.miss = this._add(new THREE.LineSegments(lineGeometry([-x, -x, x, x, -x, x, x, -x]), lineMaterial(0xff4040)));
  }

  private _add<T extends THREE.Line>(o: T): T {
    this.frameDisposables.push(o.geometry, o.material as THREE.Material);
    this.frameScene.add(o);
    return o;
  }

  /** Register an object (via a getter, since it may be created lazily) to hide
   *  during the magnifier's render pass only. */
  hideDuringRender(provider: () => THREE.Object3D | null | undefined): void {
    this.hideProviders.push(provider);
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) this.cursor = null;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Feed the latest cursor position (canvas-relative CSS px).
   * Call on mousemove while a measurement tool is active.
   */
  update(cx: number, cy: number): void {
    this.cursor = { cx, cy };
  }

  /**
   * The point a click will place — the same one the click commits — and what
   * it is; `color` is the measurement colour. `precise` draws the precision
   * pick window and a smaller ring.
   */
  setSnap(point: THREE.Vector3 | null, kind: SnapKind, precise = false, color?: string): void {
    this.snap = point;
    this.snapKind = point ? kind : "none";
    this.precise = precise;
    if (color) this.ringMat.color.set(color);
  }

  /** Hide the inset (cursor left the canvas / tool deactivated). */
  clearCursor(): void {
    this.cursor = null;
  }

  /** Place the markers for this frame, in inset pixels (origin at the centre, y up). */
  private _placeMarkers(W: number, H: number, cx: number, cy: number, camera: THREE.Camera): void {
    const S = MAGNIFIER_SIZE;
    const w = pickWindowSize(this.precise) * MAGNIFIER_ZOOM;
    this.window.scale.set(w, w, 1);
    const p = this.snap ? projectToInset(this.snap, camera, W, H, cx, cy) : null;
    const x = p ? p.x - S / 2 : 0;
    const y = p ? S / 2 - p.y : 0;
    const hit = this.snapKind === "point" && p !== null;
    this.ring.visible = hit;
    this.ring.position.set(x, y, 0);
    this.ring.scale.setScalar(this.precise ? 0.7 : 1);
    this.miss.visible = !hit;
    this.miss.position.set(x, y, 0);
    // Orange: a click places a point on the fallback plane; red: it places nothing.
    (this.miss.material as THREE.LineBasicMaterial).color.setHex(this.snapKind === "plane" ? 0xffa030 : 0xff4040);
    this.lead.visible = hit && Math.hypot(x, y) > 10;
    const pos = this.lead.geometry.attributes.position as THREE.BufferAttribute;
    pos.setXY(1, x, y);
    pos.needsUpdate = true;
  }

  /** Render the inset. Register as a SceneManager post-render callback. */
  render(): void {
    if (!this.enabled || !this.cursor) return;
    const renderer = this.sm.renderer;
    const el = renderer.domElement;
    const W = el.clientWidth;
    const H = el.clientHeight;
    if (W === 0 || H === 0) return;

    const size = MAGNIFIER_SIZE;
    const { cx, cy } = this.cursor;
    const { left, top } = insetRect(cx, cy, W, H, this.rightInset, size);
    const bottom = H - top - size; // GL viewport origin is BOTTOM-left

    // Zoom camera: a copy of the ACTIVE camera (perspective or the synced ortho
    // one) rendering only the crop centred on the cursor — crop → magnification.
    const active = this.sm.getActiveCamera();
    const zoomCamera = (active as THREE.OrthographicCamera).isOrthographicCamera
      ? this.zoomOrtho.copy(active as THREE.OrthographicCamera, false)
      : this.zoomPersp.copy(active as THREE.PerspectiveCamera, false); // recursive copy appended child clones every frame
    const sub = MAGNIFIER_CROP;
    zoomCamera.setViewOffset(W, H, cx - sub / 2, cy - sub / 2, sub, sub);
    zoomCamera.updateProjectionMatrix();

    // Save renderer state
    const { savedVp, savedSc } = this;
    renderer.getViewport(savedVp);
    renderer.getScissor(savedSc);
    const savedScTest = renderer.getScissorTest();
    const savedAutoClear = renderer.autoClear;

    // Everything below runs in try/finally: a pass that throws must not leave
    // point sizes scaled (×POINT_SCALE more every frame), objects hidden, or
    // the main render stuck in the inset's viewport.
    const restore: THREE.Object3D[] = [];
    const mats = (this.sm.pointClouds as { material?: PointSizes }[])
      .map(pc => pc.material)
      .filter((m): m is PointSizes => m !== undefined);
    const sizes = mats.map(m => [m.size, m.minSize, m.maxSize]);
    try {
      renderer.autoClear = false;
      renderer.setScissorTest(true);
      renderer.setScissor(left, bottom, size, size);
      renderer.setViewport(left, bottom, size, size);

      // Hide registered objects (the pixelated snap crosshair) for this pass only.
      for (const provider of this.hideProviders) {
        const obj = provider();
        if (obj && obj.visible) { obj.visible = false; restore.push(obj); }
      }

      // Potree sizes points in pixels for the main camera; see POINT_SCALE.
      // Plain uniforms, no shader rebuild; restored right after.
      const k = MagnifierRenderer.POINT_SCALE;
      for (const m of mats) { m.size *= k; m.minSize *= k; m.maxSize *= k; }

      // The scene's own background fills the square (clearDepth keeps the main
      // image outside the scissor untouched).
      renderer.clearDepth();
      renderer.render(this.sm.scene, zoomCamera);
      this._restore(mats, sizes, restore);

      // Frame, pick window, cursor cross and the snapped point on top
      this._placeMarkers(W, H, cx, cy, active);
      renderer.clearDepth();
      renderer.render(this.frameScene, this.frameCamera);
    } finally {
      this._restore(mats, sizes, restore);
      renderer.setViewport(savedVp);
      renderer.setScissor(savedSc);
      renderer.setScissorTest(savedScTest);
      renderer.autoClear = savedAutoClear;
    }
  }

  /** Put the point sizes back and show the hidden objects again; a second call is a no-op. */
  private _restore(mats: PointSizes[], sizes: number[][], hidden: THREE.Object3D[]): void {
    mats.forEach((m, i) => { [m.size, m.minSize, m.maxSize] = sizes[i]; });
    for (const obj of hidden) obj.visible = true;
    hidden.length = 0;
  }

  dispose(): void {
    for (const d of this.frameDisposables) d.dispose();
    this.frameDisposables = [];
  }
}
