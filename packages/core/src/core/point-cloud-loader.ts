import * as THREE from "three";
import type { FileSourceAdapter } from "../data/file-source-adapter";
import type { SceneManager } from "./scene-manager";

export type ColorMode = "rgb" | "height" | "intensity" | "intensity_gradient" | "classification" | "return_number" | "source";

export interface PointCloudMetadata {
  name: string;
  points: number;
  boundingBox: { min: [number, number, number]; max: [number, number, number] };
  spacing?: number;
  version?: string;
  /** Coordinate reference system (proj4/WKT/EPSG). Empty/absent = not georeferenced. */
  projection?: string;
  offset?: [number, number, number];
  scale?: [number, number, number];
}

/** Georeference status of a loaded cloud (surfaced in the cloud info / About). */
export interface GeoInfo {
  /** True when the cloud carries a non-empty CRS in metadata.json. */
  georeferenced: boolean;
  /** The raw CRS string (proj4/WKT/EPSG), or "" when absent. */
  projection: string;
}

/** Loads Potree 2.0 point clouds (octree.bin + hierarchy.bin + metadata.json) via potree-core */
export class PointCloudLoader {
  private sceneManager: SceneManager;
  private adapter: FileSourceAdapter;
  private currentClouds: THREE.Object3D[] = [];
  private hasRgb = false;
  /** CRS string from metadata.json (empty = not georeferenced). */
  private _projection = "";
  /** World-space bounding box of the loaded point cloud (available after load) */
  worldBox: THREE.Box3 = new THREE.Box3();

  constructor(sceneManager: SceneManager, adapter: FileSourceAdapter) {
    this.sceneManager = sceneManager;
    this.adapter = adapter;
  }

  /** Point budget actually applied by the last load() (auto-derived or explicit). */
  appliedBudget = 2_000_000;

  /**
   * True when the last load() left the camera where it was instead of framing
   * the scan, because it had been moved while the scan loaded: a shared view
   * link, a restored scene, the person. That view wins.
   */
  keptView = false;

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
  async load(metadataPath = "metadata.json", pointBudget?: number, options?: { keepView?: boolean }): Promise<void> {
    // Where the camera is now, before the first await: anything that moves it
    // before the scan arrives has set a view, and the fit must not undo it.
    const camera = this.sceneManager.camera;
    const target = this.sceneManager.controls.target;
    const before = { position: camera.position.clone(), target: target.clone() };

    // Lazy-import potree-core (client-only, heavy)
    const { Potree, PointColorType } = await import("potree-core");

    if (!this.sceneManager.potree) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      this.sceneManager.potree = new (Potree as any)();
    }

    // Clear existing clouds
    this.clear();

    // potree-core loadPointCloud accepts either a base URL string
    // or a RequestManager { fetch, getUrl }. Build the appropriate one.
    const requestManager = {
      fetch: (input: RequestInfo | URL, init?: RequestInit) =>
        this.adapter.fetchWithHeaders
          ? this.adapter.fetchWithHeaders(input, init)
          : fetch(input, init),
      getUrl: (url: string) => Promise.resolve(this.adapter.resolveUrl(url)),
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const potree = this.sceneManager.potree as any;

    // Read metadata up-front: RGB detection, CRS, and the total point count
    // that drives the automatic budget.
    let hasRgb = false;
    let totalPoints = 0;
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const meta = await this.adapter.fetchJson<any>(metadataPath);
      const attributes: Array<{ name: string }> = meta?.attributes ?? [];
      hasRgb = attributes.some((a) => {
        const n = (a.name ?? "").toLowerCase();
        return n === "rgb" || n === "rgba" || n === "color";
      });
      // Capture the CRS so consumers can tell whether the cloud is georeferenced.
      this._projection = typeof meta?.projection === "string" ? meta.projection.trim() : "";
      totalPoints = typeof meta?.points === "number" ? meta.points : 0;
    } catch {
      hasRgb = false;
    }
    this.hasRgb = hasRgb;

    // No explicit budget → scale it to the cloud instead of a fixed default,
    // so big clouds aren't artificially starved and small ones aren't padded.
    const budget = pointBudget
      ?? (totalPoints > 0 ? PointCloudLoader.calcOptimalBudget(totalPoints) : 2_000_000);
    this.appliedBudget = budget;
    potree.pointBudget = budget;

    const pointCloud = await potree.loadPointCloud(
      metadataPath,
      requestManager
    );

    pointCloud.material.size = PointCloudLoader.DEFAULT_POINT_SIZE;
    pointCloud.material.pointSizeType = 2; // ADAPTIVE
    pointCloud.material.shape = 1; // CIRCLE

    if (hasRgb) {
      // Keep newFormat as set by loader; use RGB color type
      pointCloud.material.pointColorType = PointColorType.RGB;
    } else {
      pointCloud.material.newFormat = false;
      pointCloud.material.pointColorType = PointColorType.HEIGHT;
    }
    // potree-core default: inputColorEncoding=SRGB, outputColorEncoding=LINEAR.
    // This triggers `fromLinear(vColor)` in the vertex shader which double-encodes
    // sRGB data and causes extreme brightness. Setting outputColorEncoding=SRGB (1)
    // ensures neither conversion condition fires, so sRGB data passes through as-is.
    pointCloud.material.outputColorEncoding = 1; // ColorEncoding.SRGB
    pointCloud.material.needsUpdate = true;

    this.sceneManager.scene.add(pointCloud);
    this.sceneManager.pointClouds.push(pointCloud);
    this.currentClouds.push(pointCloud as THREE.Object3D);

    // Fit camera to cloud
    const box = pointCloud.pcoGeometry?.boundingBox ?? pointCloud.boundingBox;
    const tightBox = pointCloud.pcoGeometry?.tightBoundingBox ?? box;
    const offset = pointCloud.pcoGeometry?.offset;

    // Build world-space bounding box
    const worldBox = new THREE.Box3();
    if (tightBox && offset) {
      worldBox.copy(tightBox);
      worldBox.min.add(offset);
      worldBox.max.add(offset);
    } else if (box) {
      worldBox.copy(box);
    } else {
      worldBox.setFromObject(pointCloud as THREE.Object3D);
    }

    this.worldBox = worldBox.clone();

    this.keptView = !!options?.keepView || camera.position.distanceTo(before.position) > 1e-3 || target.distanceTo(before.target) > 1e-3;
    if (!worldBox.isEmpty()) {
      if (!this.keptView) this.sceneManager.fitToBox(worldBox);

      // Set height range for elevation-based coloring
      const zMin = worldBox.min.z;
      const zMax = worldBox.max.z;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const mat = (pointCloud as any).material;
      if (mat) {
        mat.heightMin = zMin;
        mat.heightMax = zMax;
        // Improve default RGB appearance
        mat.rgbGamma = 1.0;
        mat.rgbBrightness = 0;
        mat.rgbContrast = 0;
      }
    }
  }

  /**
   * The building, not the scan: the box the camera frames. A scan's bounding box
   * also holds the street, the neighbours and stray points metres up in the sky,
   * so framing it aims at empty space. Empty until set or computed; `frameBox`
   * falls back to `worldBox`.
   */
  coreBox: THREE.Box3 = new THREE.Box3();

  get frameBox(): THREE.Box3 {
    return this.coreBox.isEmpty() ? this.worldBox : this.coreBox;
  }

  /** A box the delivery carries (`frame.json`): wins over the computed one. */
  setCoreBox(box: THREE.Box3) {
    this.coreBox = box.clone();
  }

  /** Points loaded so far across all clouds — what `computeCoreBox` has to work with. */
  get loadedPointCount(): number {
    let n = 0;
    for (const cloud of this.currentClouds) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      for (const node of ((cloud as any).visibleNodes ?? []) as any[]) {
        n += (node.sceneNode as THREE.Points | undefined)?.geometry?.getAttribute("position")?.count ?? 0;
      }
    }
    return n;
  }

  /**
   * Per axis the 2nd to 98th percentile of the loaded points, in world space.
   * The coarse octree levels load first and are an even sample of the whole
   * scan, so a few hundred thousand points are enough; the tails cut are the
   * outliers. Returns null with too few points to say anything.
   */
  computeCoreBox(sample = 60_000, tail = 0.02): THREE.Box3 | null {
    const parts: Array<{ points: THREE.Points; count: number }> = [];
    for (const cloud of this.currentClouds) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      for (const node of ((cloud as any).visibleNodes ?? []) as any[]) {
        const points = node.sceneNode as THREE.Points | undefined;
        const count = points?.geometry?.getAttribute("position")?.count ?? 0;
        if (points && count) parts.push({ points, count });
      }
    }
    const total = parts.reduce((n, p) => n + p.count, 0);
    if (total < 1000) return null;
    const step = Math.max(1, Math.floor(total / sample));
    const xs: number[] = [], ys: number[] = [], zs: number[] = [];
    const v = new THREE.Vector3();
    for (const { points, count } of parts) {
      points.updateMatrixWorld();
      const pos = points.geometry.getAttribute("position");
      for (let i = 0; i < count; i += step) {
        v.fromBufferAttribute(pos, i).applyMatrix4(points.matrixWorld);
        xs.push(v.x); ys.push(v.y); zs.push(v.z);
      }
    }
    const q = (a: number[], f: number) => a[Math.min(a.length - 1, Math.max(0, Math.round(f * (a.length - 1))))];
    for (const a of [xs, ys, zs]) a.sort((m, n) => m - n);
    const box = new THREE.Box3(
      new THREE.Vector3(q(xs, tail), q(ys, tail), q(zs, tail)),
      new THREE.Vector3(q(xs, 1 - tail), q(ys, 1 - tail), q(zs, 1 - tail)),
    );
    // Never larger than the scan itself.
    return this.worldBox.isEmpty() ? box : box.intersect(this.worldBox);
  }

  /** Set color mode on all loaded clouds */
  async setColorMode(mode: ColorMode): Promise<void> {
    const { PointColorType } = await import("potree-core");
    for (const cloud of this.currentClouds) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const mat = (cloud as any).material;
      if (!mat) continue;

      // Ensure height range is always set
      if (!this.worldBox.isEmpty()) {
        mat.heightMin = this.worldBox.min.z;
        mat.heightMax = this.worldBox.max.z;
      }

      switch (mode) {
        case "rgb":
          if (this.hasRgb) {
            mat.newFormat = true;
            mat.pointColorType = PointColorType.RGB;
          } else {
            mat.newFormat = false;
            mat.pointColorType = PointColorType.HEIGHT;
          }
          break;
        case "height":
          mat.newFormat = false;
          mat.pointColorType = PointColorType.HEIGHT;
          break;
        case "intensity":
          mat.newFormat = false;
          mat.pointColorType = PointColorType.INTENSITY;
          break;
        case "intensity_gradient":
          mat.newFormat = false;
          mat.pointColorType = PointColorType.INTENSITY_GRADIENT;
          break;
        case "classification":
          mat.newFormat = false;
          mat.pointColorType = PointColorType.CLASSIFICATION;
          break;
        case "return_number":
          mat.newFormat = false;
          mat.pointColorType = PointColorType.RETURN_NUMBER;
          break;
        case "source":
          mat.newFormat = false;
          mat.pointColorType = PointColorType.SOURCE;
          break;
      }
      // Preserve fix: prevent double-gamma encoding (see load() for explanation)
      mat.outputColorEncoding = 1; // ColorEncoding.SRGB
      mat.needsUpdate = true;
    }
  }

  /** Whether the loaded cloud has RGB data */
  get hasRgbData(): boolean {
    return this.hasRgb;
  }

  /** CRS string from metadata.json ("" when not georeferenced). */
  get projection(): string {
    return this._projection;
  }

  /** Whether the cloud carries a non-empty CRS. */
  get isGeoreferenced(): boolean {
    return this._projection.length > 0;
  }

  /** Georeference status for the cloud info / About dialog. */
  getGeoInfo(): GeoInfo {
    return { georeferenced: this.isGeoreferenced, projection: this._projection };
  }

  /** Remove all loaded point clouds from scene, releasing their GPU buffers. */
  clear() {
    for (const cloud of this.currentClouds) {
      this.sceneManager.scene.remove(cloud);
      // Best-effort: potree octrees hold GPU geometry. dispose() isn't part of
      // potree-core's typed surface, so guard the call; skipping it leaks VRAM
      // across project switches.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      try { (cloud as any).dispose?.(); } catch { /* not all potree builds implement dispose */ }
    }
    this.currentClouds = [];
    this.sceneManager.pointClouds = [];
  }

  /** Set point budget on all loaded clouds */
  setPointBudget(budget: number) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if (this.sceneManager.potree) (this.sceneManager.potree as any).pointBudget = budget;
  }

  /** Survey-density clouds read as a solid wall of splats at 1.0; 0.1 shows the geometry. */
  static readonly DEFAULT_POINT_SIZE = 0.1;

  /** Set point size on all loaded clouds */
  setPointSize(size: number) {
    for (const cloud of this.currentClouds) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const mat = (cloud as any).material;
      if (mat) mat.size = size;
    }
  }

  /** Set point shape: 0=SQUARE, 1=CIRCLE, 2=PARABOLOID */
  setPointShape(shape: number) {
    for (const cloud of this.currentClouds) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const mat = (cloud as any).material;
      if (mat) {
        mat.shape = shape;
        mat.needsUpdate = true;
      }
    }
  }

  /** Set point size type: 0=FIXED, 1=ATTENUATED, 2=ADAPTIVE */
  setPointSizeType(type: number) {
    for (const cloud of this.currentClouds) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const mat = (cloud as any).material;
      if (mat) {
        mat.pointSizeType = type;
        mat.needsUpdate = true;
      }
    }
  }

  /** Read metadata.json from adapter */
  async readMetadata(path = "metadata.json"): Promise<PointCloudMetadata | null> {
    try {
      return await this.adapter.fetchJson<PointCloudMetadata>(path);
    } catch {
      return null;
    }
  }

  /** Return the first loaded point cloud object, if any */
  getPointCloud(): THREE.Object3D | null {
    return this.currentClouds[0] ?? null;
  }

  /**
   * The most an automatic budget asks for. 8% of an 870 M-point scan was a
   * 70 M budget: about 1.1 GB of point data once streamed, twice what a
   * laptop's integrated GPU has, at 8–10 fps. 6 M stays fluid there and still
   * shows a building in detail; the budget slider (an explicit budget) can go
   * higher on a machine that has the memory.
   */
  static readonly MAX_AUTO_BUDGET = 6_000_000;

  /**
   * Calculate an optimal point budget from the total point count.
   * Proportional (30% / 15% / 8% by cloud size), floored at 500K, never above
   * the cloud's own total, and capped at {@link MAX_AUTO_BUDGET}.
   */
  static calcOptimalBudget(totalPoints: number): number {
    const ratio = totalPoints < 5_000_000 ? 0.3 : totalPoints < 50_000_000 ? 0.15 : 0.08;
    const raw = Math.round(totalPoints * ratio / 100_000) * 100_000;
    return Math.min(Math.max(raw, 500_000), Math.max(totalPoints, 500_000), PointCloudLoader.MAX_AUTO_BUDGET);
  }
}
