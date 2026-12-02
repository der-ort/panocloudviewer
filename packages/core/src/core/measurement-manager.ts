import * as THREE from "three";
import type { DisplaySettings, Measurement, MeasurementType } from "../types";
import { DISPLAY_PRESETS } from "../types";
import { formatLength, formatArea, formatAngle, formatVolume, formatNumber, DEFAULT_NUMBER_LOCALE } from "../format";

let _idCounter = 0;
function nextId() { return `m-${++_idCounter}`; }

const COLORS: Record<MeasurementType, string> = {
  point:    "#DCD546",
  distance: "#DCD546",
  height:   "#9B94FF",
  area:     "#4ADE80",
  volume:   "#F97316",
  angle:    "#EC4899",
  profile:  "#22D3EE",
};

/** An outline whose normal is this close to vertical (|n.z|) is a floor, not a wall. */
const FLOOR_NZ = 0.7;

/**
 * Newell's vector of a closed outline, computed relative to its first point
 * (scans sit at large coordinates): normal to the best-fit plane, twice the
 * polygon's area long.
 */
function newellVector(pts: THREE.Vector3[]): THREE.Vector3 {
  const o = pts[0];
  const n = new THREE.Vector3();
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length];
    const ay = p.y - o.y, az = p.z - o.z, ax = p.x - o.x;
    const by = q.y - o.y, bz = q.z - o.z, bx = q.x - o.x;
    n.x += (ay - by) * (az + bz);
    n.y += (az - bz) * (ax + bx);
    n.z += (ax - bx) * (ay + by);
  });
  return n;
}

/** Manages 3D measurement visualizations in the scene */
export class MeasurementManager {
  private scene: THREE.Scene;
  private group: THREE.Group;
  private measurements: Map<string, { data: Measurement; objects: THREE.Object3D[] }> = new Map();
  private _displaySettings: DisplaySettings = DISPLAY_PRESETS.standard;
  /**
   * One listener, assigned. Kept for hosts that set it; the viewer itself and
   * anything else that should not be overwritten use {@link addChangeListener}.
   */
  onChange?: (measurements: Measurement[]) => void;
  private listeners = new Set<(measurements: Measurement[]) => void>();

  /** Hear every change (create, rename, remove), beside `onChange`. Returns the unsubscribe. */
  addChangeListener(listener: (measurements: Measurement[]) => void): () => void {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }

  private emit(): void {
    const list = this.getAll();
    this.onChange?.(list);
    for (const listener of this.listeners) listener(list);
  }

  // Active drawing state
  activeMeasurement: Measurement | null = null;
  /** BCP 47 language the labels write numbers in (the viewer sets it from its locale). */
  numberLocale = DEFAULT_NUMBER_LOCALE;
  private previewLine: THREE.Line | null = null;

  // Snap preview — cursor indicator + rubber-band line to show where the
  // next point will land before the user clicks. The indicator is a constant
  // on-screen crosshair sprite (not a ball) for precise targeting.
  private _snapCross: THREE.Sprite | null = null;
  private _snapLine: THREE.Line | null = null;
  /** Area being drawn: its hatch, with the cursor as the next vertex. */
  private _snapHatch: THREE.Object3D[] = [];
  private _crossTexture?: THREE.CanvasTexture;
  /** Reused Color for the per-frame snap update. */
  private _snapColor = new THREE.Color("#DCD546");
  // Shared vertex-dot texture (white disc + dark ring, tinted per measurement).
  private _dotTexture?: THREE.CanvasTexture;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = "measurements";
    this.scene.add(this.group);
  }

  getAll(): Measurement[] {
    return Array.from(this.measurements.values()).map(v => v.data);
  }

  /**
   * The transient snap-cursor crosshair sprite (null when not measuring). The
   * magnifier hides this during its render pass — its low-res canvas texture
   * looks pixelated when zoomed, and the magnifier draws its own crisp
   * vector crosshair at the same point instead.
   */
  get snapIndicator(): THREE.Sprite | null {
    return this._snapCross;
  }

  /** Write the labels' numbers in another language; redraws the existing ones. */
  setNumberLocale(lang: string): void {
    if (lang === this.numberLocale) return;
    this.numberLocale = lang;
    this._rebuildAll();
  }

  /** Apply new display settings and rebuild all existing measurements */
  applyDisplaySettings(settings: DisplaySettings): void {
    this._displaySettings = settings;
    this._rebuildAll();
  }

  /** Rebuild all existing measurement visuals with current display settings */
  private _rebuildAll(): void {
    for (const [id, entry] of this.measurements) {
      this._disposeObjects(entry.objects);
      const m = entry.data;
      const newObjects = m.box
        ? this.buildVolumeBoxObjects(m, new THREE.Box3(
            new THREE.Vector3(m.box.min[0], m.box.min[1], m.box.min[2]),
            new THREE.Vector3(m.box.max[0], m.box.max[1], m.box.max[2]),
          ))
        : this.buildObjects(m);
      this.measurements.set(id, { data: m, objects: newObjects });
    }
  }

  /** Dispose geometry/materials and remove objects from the group */
  private _disposeObjects(objects: THREE.Object3D[]): void {
    objects.forEach(o => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Line || o instanceof THREE.LineSegments) {
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      } else if (o instanceof THREE.Sprite) {
        const mat = o.material as THREE.SpriteMaterial;
        // Label textures are per-sprite; the vertex-dot texture is SHARED
        // across all measurements and must survive individual removals.
        if (mat.map && mat.map !== this._dotTexture) mat.map.dispose();
        mat.dispose();
      }
      this.group.remove(o);
    });
  }

  /** Start a new measurement (call addPoint for each click, finish() to complete) */
  start(type: MeasurementType): Measurement {
    const m: Measurement = {
      id: nextId(),
      type,
      label: `${type.charAt(0).toUpperCase() + type.slice(1)} ${_idCounter}`,
      points: [],
      color: COLORS[type],
      visible: true,
      selected: false,
    };
    this.activeMeasurement = m;
    return m;
  }

  /** Add a 3D point to the active measurement */
  addPoint(point: THREE.Vector3): Measurement | null {
    if (!this.activeMeasurement) return null;
    this.activeMeasurement.points.push(point.clone());
    const m = this.activeMeasurement;

    // Auto-complete single-point measurements
    if (m.type === "point") {
      return this.finish();
    }

    // For distance: auto-finish after 2 points
    if (m.type === "distance" && m.points.length === 2) return this.finish();
    if (m.type === "height" && m.points.length === 2) return this.finish();
    if (m.type === "angle" && m.points.length === 3) return this.finish();

    this.rebuildPreview();
    return null;
  }

  /** Drop the measurement being drawn without keeping it. */
  cancel(): void {
    this.activeMeasurement = null;
    this.clearPreview();
    this.clearSnap();
  }

  /** Finalize the active measurement */
  finish(): Measurement | null {
    if (!this.activeMeasurement || this.activeMeasurement.points.length === 0) return null;
    const m = this.activeMeasurement;
    this.activeMeasurement = null;
    this.clearPreview();
    this.clearSnap();

    // Compute value
    m.value = this.compute(m);

    // Build scene objects
    const objects = this.buildObjects(m);
    this.measurements.set(m.id, { data: m, objects });
    this.emit();
    return m;
  }

  // ─── Snap Preview ───────────────────────────────────────────────────────────

  /**
   * Show a snap preview at the given world position. Call this on every
   * mousemove while a measurement tool is active. Renders:
   *  - A crosshair at the snap position (shows where the point will be placed)
   *  - A rubber-band line from the last placed point to the snap position
   *  - For an area, its hatch with the snap position as the next vertex
   */
  updateSnap(worldPos: THREE.Vector3, color?: string): void {
    // Reused Color — updateSnap runs ~once/frame while measuring.
    const c = this._snapColor.set(color ?? this.activeMeasurement?.color ?? "#DCD546");

    // ── Snap crosshair (constant on-screen size) ──
    if (!this._snapCross) {
      const mat = new THREE.SpriteMaterial({
        map: this._getCrossTexture(),
        color: c,
        sizeAttenuation: false, // constant pixel size at any zoom
        depthTest: false,       // always visible through the cloud
        depthWrite: false,
        transparent: true,
      });
      this._snapCross = new THREE.Sprite(mat);
      this._snapCross.scale.set(0.05, 0.05, 1);
      this._snapCross.renderOrder = 5;
      this.group.add(this._snapCross);
    }
    this._snapCross.position.copy(worldPos);
    (this._snapCross.material as THREE.SpriteMaterial).color.copy(c);

    // ── Rubber-band line from last placed point → snap position ──
    const lastPt = this.activeMeasurement?.points[this.activeMeasurement.points.length - 1];
    if (lastPt) {
      if (this._snapLine) {
        // Update existing line geometry in-place (relative to its start, see makeLine)
        this._snapLine.position.copy(lastPt);
        const positions = this._snapLine.geometry.attributes.position;
        positions.setXYZ(0, 0, 0, 0);
        positions.setXYZ(1, worldPos.x - lastPt.x, worldPos.y - lastPt.y, worldPos.z - lastPt.z);
        positions.needsUpdate = true;
        // Stale bounds culled the line, stale distances stretched the dashes.
        this._snapLine.geometry.computeBoundingSphere();
        this._snapLine.computeLineDistances();
      } else {
        this._snapLine = this.makeLine([lastPt, worldPos], new THREE.LineDashedMaterial({
          color: c,
          depthTest: false,
          transparent: true,
          opacity: 0.5,
          dashSize: 0.3,
          gapSize: 0.15,
        }));
        this._snapLine.computeLineDistances();
        this._snapLine.renderOrder = 3;
        this.group.add(this._snapLine);
      }
    }

    // ── Area: the hatch follows the cursor as the next vertex ──
    const m = this.activeMeasurement;
    if (m?.type === "area" && m.points.length >= 2) {
      this._disposeObjects(this._snapHatch);
      this._snapHatch = this.makeHatch([...m.points, worldPos], new THREE.Color(m.color));
      for (const o of this._snapHatch) this.group.add(o);
    }
  }

  /** Build (and cache) the stylized crosshair sprite texture. */
  private _getCrossTexture(): THREE.CanvasTexture {
    if (this._crossTexture) return this._crossTexture;
    const S = 64;
    const canvas = document.createElement("canvas");
    canvas.width = S;
    canvas.height = S;
    const ctx = canvas.getContext("2d")!;
    const c = S / 2;
    ctx.strokeStyle = "#ffffff"; // tinted by material.color
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    const gap = 6;   // empty centre so the exact pixel stays visible
    const arm = 22;  // length of each crosshair arm
    ctx.beginPath();
    ctx.moveTo(c - arm, c); ctx.lineTo(c - gap, c); // left
    ctx.moveTo(c + gap, c); ctx.lineTo(c + arm, c); // right
    ctx.moveTo(c, c - arm); ctx.lineTo(c, c - gap); // top
    ctx.moveTo(c, c + gap); ctx.lineTo(c, c + arm); // bottom
    ctx.stroke();
    // Small centre ring
    ctx.beginPath();
    ctx.arc(c, c, 2.5, 0, Math.PI * 2);
    ctx.stroke();
    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    this._crossTexture = tex;
    return tex;
  }

  /** Show/hide ALL measurement objects (the whole group) — used by the Layers panel. */
  setVisible(visible: boolean): void {
    this.group.visible = visible;
  }

  /** Hide the snap preview (call on mouse leave or tool deactivation) */
  clearSnap(): void {
    if (this._snapCross) {
      (this._snapCross.material as THREE.SpriteMaterial).dispose();
      this.group.remove(this._snapCross);
      this._snapCross = null;
    }
    if (this._snapLine) {
      this._snapLine.geometry.dispose();
      (this._snapLine.material as THREE.Material).dispose();
      this.group.remove(this._snapLine);
      this._snapLine = null;
    }
    this._disposeObjects(this._snapHatch);
    this._snapHatch = [];
  }

  // ─── Volume measurement (drag-to-create) ─────────────────────────────────

  private _volumeDraft: THREE.Object3D | null = null;

  /**
   * Show/update a volume draft box preview during drag creation, with a live
   * dimensions readout (L × W × H and m³) so the user sees what they're
   * defining before committing.
   */
  setVolumeDraft(box: THREE.Box3 | null): void {
    // Clear existing draft
    if (this._volumeDraft) {
      this._volumeDraft.traverse(o => {
        if (o instanceof THREE.Sprite) {
          const mat = o.material as THREE.SpriteMaterial;
          mat.map?.dispose();
          mat.dispose();
        } else if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments) {
          o.geometry.dispose();
          (o.material as THREE.Material).dispose();
        }
      });
      this.group.remove(this._volumeDraft);
      this._volumeDraft = null;
    }
    if (!box || box.isEmpty()) return;

    const draftGroup = new THREE.Group();
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);
    const c = new THREE.Color(COLORS.volume);

    // Semi-transparent fill
    const fillGeo = new THREE.BoxGeometry(1, 1, 1);
    const fillMat = new THREE.MeshBasicMaterial({
      color: c, opacity: 0.1, transparent: true, depthWrite: false, depthTest: false,
    });
    const fill = new THREE.Mesh(fillGeo, fillMat);
    fill.position.copy(center);
    fill.scale.copy(size);
    fill.renderOrder = 1;
    draftGroup.add(fill);

    // Wireframe edges
    const edgesGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));
    const edgesMat = new THREE.LineBasicMaterial({ color: c, depthTest: false, transparent: true, opacity: 0.6 });
    const edges = new THREE.LineSegments(edgesGeo, edgesMat);
    edges.position.copy(center);
    edges.scale.copy(size);
    edges.renderOrder = 2;
    draftGroup.add(edges);

    // Live dimensions readout above the box top
    const n = (v: number) => formatNumber(v, 2, this.numberLocale);
    const dims = `${n(size.x)} × ${n(size.y)} × ${n(size.z)} m · ${formatVolume(size.x * size.y * size.z, this.numberLocale)}`;
    const label = this.makeTextSprite(dims, COLORS.volume);
    label.position.copy(center).add(new THREE.Vector3(0, 0, size.z / 2));
    label.center.set(0.5, -0.35); // screen-space lift above the anchor
    draftGroup.add(label);

    this.group.add(draftGroup);
    this._volumeDraft = draftGroup;
  }

  /** Create a volume measurement from a drag-defined box */
  addVolumeMeasurement(box: THREE.Box3): Measurement | null {
    this.setVolumeDraft(null); // clear draft
    this.clearSnap();

    const size = new THREE.Vector3();
    box.getSize(size);
    const volume = size.x * size.y * size.z;
    if (volume <= 0) return null;

    const id = nextId();
    const m: Measurement = {
      id,
      type: "volume",
      label: `Volume ${_idCounter}`,
      points: [], // Not used for box-based volumes
      value: volume,
      box: {
        min: [box.min.x, box.min.y, box.min.z],
        max: [box.max.x, box.max.y, box.max.z],
      },
      color: COLORS.volume,
      visible: true,
      selected: false,
    };

    const objects = this.buildVolumeBoxObjects(m, box);
    this.measurements.set(m.id, { data: m, objects });
    this.emit();
    return m;
  }

  private buildVolumeBoxObjects(m: Measurement, box: THREE.Box3): THREE.Object3D[] {
    const objects: THREE.Object3D[] = [];
    const color = new THREE.Color(m.color);
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);

    // Semi-transparent box fill
    const fillGeo = new THREE.BoxGeometry(1, 1, 1);
    const fillMat = new THREE.MeshBasicMaterial({
      color, opacity: 0.12, transparent: true, depthWrite: false, depthTest: false,
    });
    const fill = new THREE.Mesh(fillGeo, fillMat);
    fill.position.copy(center);
    fill.scale.copy(size);
    fill.renderOrder = 1;
    this.group.add(fill);
    objects.push(fill);

    // Wireframe edges
    const edgesGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));
    const edgesMat = new THREE.LineBasicMaterial({ color, depthTest: false });
    const edges = new THREE.LineSegments(edgesGeo, edgesMat);
    edges.position.copy(center);
    edges.scale.copy(size);
    edges.renderOrder = 2;
    this.group.add(edges);
    objects.push(edges);

    // Volume label — anchored to the box's top face, lifted in screen space.
    const text = formatVolume(m.value!, this.numberLocale);
    const sprite = this.makeTextSprite(text, m.color);
    sprite.position.copy(center).add(new THREE.Vector3(0, 0, size.z / 2));
    sprite.center.set(0.5, -0.35);
    this.group.add(sprite);
    objects.push(sprite);

    return objects;
  }

  // ─── Internals ──────────────────────────────────────────────────────────────

  private compute(m: Measurement): number {
    const pts = m.points;
    switch (m.type) {
      case "point": return 0;
      case "distance": return pts.length >= 2 ? pts[0].distanceTo(pts[1]) : 0;
      case "height": return pts.length >= 2 ? Math.abs(pts[1].z - pts[0].z) : 0;
      case "angle": {
        if (pts.length < 3) return 0;
        const a = pts[0].clone().sub(pts[1]).normalize();
        const b = pts[2].clone().sub(pts[1]).normalize();
        return Math.acos(Math.max(-1, Math.min(1, a.dot(b))));
      }
      case "area": return this.polygonArea(pts);
      case "volume": return this.convexVolume(pts);
      case "profile": return this.pathLength(pts);
      default: return 0;
    }
  }

  /** Total 3D length along a polyline (sum of consecutive segment lengths). */
  private pathLength(pts: THREE.Vector3[]): number {
    let total = 0;
    for (let i = 0; i < pts.length - 1; i++) total += pts[i].distanceTo(pts[i + 1]);
    return total;
  }

  /**
   * Newell's vector holds the outline's area twice over in each axis plane:
   * |n| / 2 in the polygon's own (best-fit) plane, |n.z| / 2 on the floor plan.
   * A floor or a slope up to ~45° (FLOOR_NZ, the hatch's rule) keeps the
   * floor-plan area it always had; on a wall the floor plan is a sliver — a
   * hatched facade read 0.01 m² — so a wall is measured in its own plane.
   */
  private polygonArea(pts: THREE.Vector3[]): number {
    if (pts.length < 3) return 0;
    const n = newellVector(pts);
    const len = n.length();
    if (len === 0) return 0;
    return (Math.abs(n.z) / len > FLOOR_NZ ? Math.abs(n.z) : len) / 2;
  }

  private convexVolume(pts: THREE.Vector3[]): number {
    const box = new THREE.Box3();
    pts.forEach(p => box.expandByPoint(p));
    const size = new THREE.Vector3();
    box.getSize(size);
    return size.x * size.y * size.z;
  }

  /**
   * Vertex marker: a constant screen-size dot sprite (like a map pin, not a
   * world-sized ball) so markers stay small and precise at any zoom level.
   * `measurementSphereRadius` acts as a size multiplier (0.15 = standard).
   */
  private makeVertexDot(position: THREE.Vector3, color: THREE.Color): THREE.Sprite {
    const mat = new THREE.SpriteMaterial({
      map: this._getDotTexture(),
      color,
      sizeAttenuation: false,
      depthTest: false,
      depthWrite: false,
      transparent: true,
    });
    const dot = new THREE.Sprite(mat);
    const s = 0.016 * (this._displaySettings.measurementSphereRadius / 0.15);
    dot.scale.set(s, s, 1);
    dot.position.copy(position);
    dot.renderOrder = 2;
    return dot;
  }

  /** Cached dot texture: white disc (tinted by material color) + dark outline ring. */
  private _getDotTexture(): THREE.CanvasTexture {
    if (this._dotTexture) return this._dotTexture;
    const S = 32;
    const canvas = document.createElement("canvas");
    canvas.width = S; canvas.height = S;
    const ctx = canvas.getContext("2d")!;
    const c = S / 2;
    // Dark ring stays dark after tinting (multiplied) → readable on any background.
    ctx.beginPath(); ctx.arc(c, c, 13, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0,0,0,0.85)"; ctx.fill();
    ctx.beginPath(); ctx.arc(c, c, 9, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff"; ctx.fill();
    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    this._dotTexture = tex;
    return tex;
  }

  private buildObjects(m: Measurement): THREE.Object3D[] {
    const objects: THREE.Object3D[] = [];
    const color = new THREE.Color(m.color);
    const pts = m.points;

    // Constant screen-size dot at each vertex
    pts.forEach(p => {
      const dot = this.makeVertexDot(p, color);
      this.group.add(dot);
      objects.push(dot);
    });

    // Area hatch, under the outline.
    if (m.type === "area") {
      for (const o of this.makeHatch(pts, color)) {
        this.group.add(o);
        objects.push(o);
      }
    }

    // Lines between points — one line per measurement.
    if (pts.length >= 2) {
      const path = m.type === "height"
        // Vertical drop from pt0 up/down to the endpoint's height, then a
        // horizontal connector across to the actual endpoint so it's clear
        // which point the height refers to (an "L" from pt0 to pt1).
        ? [pts[0], new THREE.Vector3(pts[0].x, pts[0].y, pts[1].z), pts[1]]
        : m.type === "area" && pts.length >= 3 ? [...pts, pts[0]] : pts; // area closes the polygon
      // Transparent only to be drawn in the same pass as the hatch, after it.
      const line = this.makeLine(path, new THREE.LineBasicMaterial({ color, depthTest: false, transparent: true }));
      line.renderOrder = 1;
      this.group.add(line);
      objects.push(line);
    }

    // Label — anchored ON the measured geometry (segment midpoint), not floated
    // above it. Point/area/angle labels lift slightly in SCREEN space via
    // sprite.center so they never cover their own vertex dot.
    if (m.value !== undefined) {
      let text = "";
      switch (m.type) {
        case "distance": text = formatLength(m.value, this.numberLocale); break;
        case "height":   text = formatLength(m.value, this.numberLocale); break;
        case "profile":  text = formatLength(m.value, this.numberLocale); break;
        case "area":     text = formatArea(m.value, this.numberLocale); break;
        case "angle":    text = formatAngle(m.value, this.numberLocale); break;
        case "volume":   text = formatVolume(m.value, this.numberLocale); break;
        case "point": {
          const p = pts[0];
          const n = (v: number) => formatNumber(v, 2, this.numberLocale);
          text = `${n(p.x)}; ${n(p.y)}; ${n(p.z)}`;
          break;
        }
      }
      if (text) {
        const anchor = this.labelAnchor(m);
        const onLine = m.type === "distance" || m.type === "height";
        const sprite = this.makeTextSprite(text, m.color);
        sprite.position.copy(anchor);
        // Screen-space lift for labels that would sit on a vertex dot.
        if (!onLine) sprite.center.set(0.5, -0.35);
        this.group.add(sprite);
        objects.push(sprite);
      }
    }

    return objects;
  }

  /** World anchor for a measurement's label. */
  private labelAnchor(m: Measurement): THREE.Vector3 {
    const pts = m.points;
    if (m.type === "height" && pts.length >= 2) {
      // Midpoint of the VERTICAL line actually drawn (pts[0] straight up/down).
      return new THREE.Vector3(pts[0].x, pts[0].y, (pts[0].z + pts[1].z) / 2);
    }
    if (m.type === "angle" && pts.length >= 2) return pts[1].clone(); // the apex
    const mid = new THREE.Vector3();
    for (const p of pts) mid.add(p);
    return mid.divideScalar(Math.max(pts.length, 1));
  }

  /**
   * Value label: constant screen-size sprite (`sizeAttenuation:false`) so it is
   * equally readable on a 5 m room and a 500 m site. Monospaced white text on a
   * dark card with the measurement color as border; the card width fits the
   * text so labels stay compact. `measurementLabelScale` multiplies the size.
   */
  private makeTextSprite(text: string, color: string): THREE.Sprite {
    const FONT = "bold 52px Consolas, 'Cascadia Mono', 'Courier New', monospace";
    const H = 96;
    const PAD = 28;

    // Measure first (throwaway context state), then size the canvas to fit.
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d")!;
    ctx.font = FONT;
    const W = Math.ceil(ctx.measureText(text).width) + PAD * 2;
    canvas.width = W;
    canvas.height = H;
    // Resizing the canvas resets ALL context state — set the font again.
    ctx.font = FONT;

    // Card (each roundRect needs its own beginPath — the path accumulates otherwise)
    ctx.beginPath();
    ctx.roundRect(3, 3, W - 6, H - 6, 14);
    ctx.fillStyle = "rgba(10,10,12,0.88)";
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.stroke();
    // Value text in white (the measurement color is carried by the border)
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, W / 2, H / 2 + 2);

    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      sizeAttenuation: false, // constant on-screen size at any zoom
      depthTest: false,
      depthWrite: false,
    }));
    const ls = this._displaySettings.measurementLabelScale;
    // Constant on-screen HEIGHT (same as the previous fixed-card design);
    // width follows the actual canvas aspect so the card isn't stretched.
    const spriteH = 0.0375 * ls; // = the old 0.20 * 96/512
    sprite.scale.set(spriteH * (W / H), spriteH, 1);
    sprite.renderOrder = 4; // above lines (1) and dots (2)
    return sprite;
  }

  private rebuildPreview() {
    this.clearPreview();
    if (!this.activeMeasurement || this.activeMeasurement.points.length < 1) return;
    this.previewLine = this.makeLine(this.activeMeasurement.points, new THREE.LineBasicMaterial({
      color: new THREE.Color(this.activeMeasurement.color),
      depthTest: false,
      transparent: true,
      opacity: 0.7,
    }));
    this.previewLine.renderOrder = 1;
    this.group.add(this.previewLine);
  }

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
  private makeLine(pts: THREE.Vector3[], material: THREE.LineBasicMaterial): THREE.Line {
    const origin = pts[0];
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map(p => p.clone().sub(origin))), material);
    line.position.copy(origin);
    return line;
  }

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
  private makeHatch(pts: THREE.Vector3[], color: THREE.Color): THREE.Object3D[] {
    if (pts.length < 3) return [];
    const origin = pts[0];
    const rel = pts.map(p => p.clone().sub(origin));
    const n = newellVector(pts);
    if (n.lengthSq() < 1e-12) return []; // collinear: no plane, nothing to fill
    n.normalize();
    // In-plane axes: world X/Y on a floor, horizontal and up on a wall.
    const floor = Math.abs(n.z) > FLOOR_NZ;
    if (floor && n.z < 0) n.negate(); // the same hatch whichever way the outline was drawn
    const u = (floor ? new THREE.Vector3(1, 0, 0).addScaledVector(n, -n.x) : new THREE.Vector3(0, 0, 1).cross(n)).normalize();
    const v = n.clone().cross(u);
    const flat = rel.map(p => new THREE.Vector2(p.dot(u), p.dot(v)));

    const fillGeo = new THREE.BufferGeometry().setFromPoints(rel);
    fillGeo.setIndex(THREE.ShapeUtils.triangulateShape(flat, []).flat());
    const fill = new THREE.Mesh(fillGeo, new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthTest: false, depthWrite: false,
    }));
    fill.renderOrder = 0.5; // fill → hatch → outline (1)

    // Lines t = const in plane coordinates rotated 45°; the outline crossings,
    // paired in order along the line (even-odd), are the segments inside.
    const st = flat.map(q => [(q.x + q.y) * Math.SQRT1_2, (q.y - q.x) * Math.SQRT1_2]);
    const box = new THREE.Box2().setFromPoints(flat);
    const step = 2 ** Math.round(Math.log2(box.min.distanceTo(box.max) / 20));
    const ts = st.map(p => p[1]);
    const tMax = Math.max(...ts);
    const seg: THREE.Vector3[] = [];
    for (let k = Math.ceil(Math.min(...ts) / step); k * step < tMax; k++) {
      const t = k * step;
      const hits: { s: number; p: THREE.Vector3 }[] = [];
      st.forEach(([s0, t0], i) => {
        const j = (i + 1) % st.length;
        const [s1, t1] = st[j];
        if ((t0 <= t) !== (t1 <= t)) {
          const f = (t - t0) / (t1 - t0);
          hits.push({ s: s0 + (s1 - s0) * f, p: rel[i].clone().lerp(rel[j], f) });
        }
      });
      hits.sort((a, b) => a.s - b.s);
      for (let i = 0; i + 1 < hits.length; i += 2) seg.push(hits[i].p, hits[i + 1].p);
    }
    const hatch = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(seg), new THREE.LineBasicMaterial({
      color, transparent: true, opacity: 0.85, depthTest: false, depthWrite: false,
    }));
    hatch.renderOrder = 0.75;

    fill.position.copy(origin);
    hatch.position.copy(origin);
    return [fill, hatch];
  }

  private clearPreview() {
    if (this.previewLine) {
      this.previewLine.geometry.dispose();
      (this.previewLine.material as THREE.Material).dispose();
      this.group.remove(this.previewLine);
      this.previewLine = null;
    }
  }

  rename(id: string, name: string): void {
    const entry = this.measurements.get(id);
    if (!entry) return;
    entry.data.label = name;
    this.emit();
  }

  remove(id: string) {
    const entry = this.measurements.get(id);
    if (!entry) return;
    this._disposeObjects(entry.objects);
    this.measurements.delete(id);
    this.emit();
  }

  clearAll() {
    for (const id of this.measurements.keys()) this.remove(id);
  }

  /**
   * Tearing down the manager is not the user deleting measurements, so it
   * says nothing: the listener is dropped before the list is cleared. A host
   * that saves what `onChange` reports (the SMAAG platform syncs it to its
   * database) otherwise deleted every saved measurement each time the
   * viewport unmounted.
   */
  dispose() {
    this.onChange = undefined;
    this.listeners.clear();
    this.clearAll();
    this.clearPreview();
    this.clearSnap();
    this._crossTexture?.dispose();
    this._crossTexture = undefined;
    this._dotTexture?.dispose();
    this._dotTexture = undefined;
    this.scene.remove(this.group);
  }
}
