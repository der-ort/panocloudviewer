'use strict';

var THREE6 = require('three');
var OrbitControls_js = require('three/examples/jsm/controls/OrbitControls.js');
var ViewHelper_js = require('three/examples/jsm/helpers/ViewHelper.js');
var React30 = require('react');
var jsxRuntime = require('react/jsx-runtime');
var clsx = require('clsx');
var tailwindMerge = require('tailwind-merge');
var classVarianceAuthority = require('class-variance-authority');
var lucideReact = require('lucide-react');
var TooltipPrimitive = require('@radix-ui/react-tooltip');
var reactDom = require('react-dom');
var SliderPrimitive = require('@radix-ui/react-slider');
var DialogPrimitive = require('@radix-ui/react-dialog');
var TabsPrimitive = require('@radix-ui/react-tabs');
var PopoverPrimitive = require('@radix-ui/react-popover');
var TogglePrimitive = require('@radix-ui/react-toggle');
var SelectPrimitive = require('@radix-ui/react-select');

function _interopDefault (e) { return e && e.__esModule ? e : { default: e }; }

function _interopNamespace(e) {
  if (e && e.__esModule) return e;
  var n = Object.create(null);
  if (e) {
    Object.keys(e).forEach(function (k) {
      if (k !== 'default') {
        var d = Object.getOwnPropertyDescriptor(e, k);
        Object.defineProperty(n, k, d.get ? d : {
          enumerable: true,
          get: function () { return e[k]; }
        });
      }
    });
  }
  n.default = e;
  return Object.freeze(n);
}

var THREE6__namespace = /*#__PURE__*/_interopNamespace(THREE6);
var React30__default = /*#__PURE__*/_interopDefault(React30);
var TooltipPrimitive__namespace = /*#__PURE__*/_interopNamespace(TooltipPrimitive);
var SliderPrimitive__namespace = /*#__PURE__*/_interopNamespace(SliderPrimitive);
var DialogPrimitive__namespace = /*#__PURE__*/_interopNamespace(DialogPrimitive);
var TabsPrimitive__namespace = /*#__PURE__*/_interopNamespace(TabsPrimitive);
var PopoverPrimitive__namespace = /*#__PURE__*/_interopNamespace(PopoverPrimitive);
var TogglePrimitive__namespace = /*#__PURE__*/_interopNamespace(TogglePrimitive);
var SelectPrimitive__namespace = /*#__PURE__*/_interopNamespace(SelectPrimitive);

var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
function pickWindowSize(precise) {
  return precise ? exports.PRECISE_PICK_WINDOW : exports.PICK_WINDOW;
}
function magnifierCrop(pickWindow) {
  return Math.round(pickWindow * 1.25);
}
function insetRect(cx, cy, W, H, rightInset = 0, size = exports.MAGNIFIER_SIZE) {
  W -= rightInset;
  const pad = 24;
  let left = cx + pad;
  if (left + size > W) left = cx - pad - size;
  let top = cy - pad - size;
  if (top < 0) top = cy + pad;
  return {
    left: Math.max(0, Math.min(left, W - size)),
    top: Math.max(0, Math.min(top, H - size))
  };
}
function projectToInset(world, camera, W, H, cx, cy, crop = exports.MAGNIFIER_CROP, size = exports.MAGNIFIER_SIZE) {
  _p.copy(world).project(camera);
  if (_p.z > 1 || _p.z < -1) return null;
  const sx = (_p.x + 1) / 2 * W;
  const sy = (1 - _p.y) / 2 * H;
  return { x: ((sx - cx) / crop + 0.5) * size, y: ((sy - cy) / crop + 0.5) * size };
}
function lineGeometry(xy) {
  const pts = [];
  for (let i = 0; i < xy.length; i += 2) pts.push(new THREE6__namespace.Vector3(xy[i], xy[i + 1], 0));
  return new THREE6__namespace.BufferGeometry().setFromPoints(pts);
}
function lineMaterial(color, opacity = 1) {
  return new THREE6__namespace.LineBasicMaterial({ color, transparent: opacity < 1, opacity, depthTest: false });
}
function formatNumber(value, digits = 2, lang = exports.DEFAULT_NUMBER_LOCALE) {
  const key = `${lang}|${digits}`;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat(lang, { minimumFractionDigits: digits, maximumFractionDigits: digits });
    formatters.set(key, f);
  }
  return f.format(value);
}
function parseNumber(text, lang = exports.DEFAULT_NUMBER_LOCALE) {
  const parts = new Intl.NumberFormat(lang).formatToParts(11111.1);
  const group = parts.find((p) => p.type === "group")?.value ?? "";
  const decimal = parts.find((p) => p.type === "decimal")?.value ?? ".";
  const s = text.trim().replace(/^−/, "-");
  const [int, frac, extra] = s.split(decimal);
  if (extra !== void 0) return NaN;
  const groups = group ? int.split(group) : [int];
  const sign = /^[+-]/.test(groups[0]) ? groups[0][0] : "";
  groups[0] = groups[0].slice(sign.length);
  const groupsOk = groups.length === 1 ? /^\d*$/.test(groups[0]) : /^\d{1,3}$/.test(groups[0]) && groups.slice(1).every((g) => /^\d{3}$/.test(g));
  if (!groupsOk || frac !== void 0 && !/^\d*$/.test(frac)) return NaN;
  const digits = groups.join("") + (frac ? `.${frac}` : "");
  return /\d/.test(digits) ? Number(sign + digits) : NaN;
}
function formatLength(meters, lang = exports.DEFAULT_NUMBER_LOCALE) {
  return `${formatNumber(meters, 2, lang)} m`;
}
function formatArea(m2, lang = exports.DEFAULT_NUMBER_LOCALE) {
  return `${formatNumber(m2, 2, lang)} m\xB2`;
}
function formatVolume(m3, lang = exports.DEFAULT_NUMBER_LOCALE) {
  return `${formatNumber(m3, 2, lang)} m\xB3`;
}
function formatAngle(radians, lang = exports.DEFAULT_NUMBER_LOCALE) {
  return `${formatNumber(radians * 180 / Math.PI, 1, lang)}\xB0`;
}
function formatCoord(x, y, z, decimals = 2, lang = exports.DEFAULT_NUMBER_LOCALE) {
  const f = (v) => formatNumber(v, decimals, lang);
  return `X: ${f(x)}; Y: ${f(y)}; Z: ${f(z)}`;
}
function measurementUnit(type) {
  switch (type) {
    case "distance":
    case "height":
      return "m";
    case "area":
      return "m\xB2";
    case "volume":
      return "m\xB3";
    case "angle":
      return "\xB0";
    default:
      return "";
  }
}
function rawValue(m) {
  if (m.value === void 0) return "";
  switch (m.type) {
    case "distance":
    case "height":
      return m.value.toFixed(4);
    case "area":
      return m.value.toFixed(4);
    case "volume":
      return m.value.toFixed(4);
    case "angle":
      return (m.value * 180 / Math.PI).toFixed(2);
    case "point":
      return "";
    default:
      return m.value.toFixed(4);
  }
}
function csvField(val) {
  if (val.includes(",") || val.includes('"') || val.includes("\n")) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
}
function exportMeasurementsCSV(measurements) {
  const maxPoints = measurements.reduce((max, m) => Math.max(max, m.points.length), 0);
  const header = ["#", "Type", "Label", "Value", "Unit"];
  for (let i = 1; i <= maxPoints; i++) {
    header.push(`Point ${i} X`, `Point ${i} Y`, `Point ${i} Z`);
  }
  const rows = [header.join(",")];
  measurements.forEach((m, idx) => {
    const fields = [
      String(idx + 1),
      csvField(m.type),
      csvField(m.label),
      rawValue(m),
      measurementUnit(m.type)
    ];
    for (let i = 0; i < maxPoints; i++) {
      const p = m.points[i];
      if (p) {
        fields.push(p.x.toFixed(4), p.y.toFixed(4), p.z.toFixed(4));
      } else {
        fields.push("", "", "");
      }
    }
    rows.push(fields.join(","));
  });
  return rows.join("\n");
}
function nextId() {
  return `m-${++_idCounter}`;
}
function newellVector(pts) {
  const o = pts[0];
  const n3 = new THREE6__namespace.Vector3();
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length];
    const ay = p.y - o.y, az = p.z - o.z, ax = p.x - o.x;
    const by = q.y - o.y, bz = q.z - o.z, bx = q.x - o.x;
    n3.x += (ay - by) * (az + bz);
    n3.y += (az - bz) * (ax + bx);
    n3.z += (ax - bx) * (ay + by);
  });
  return n3;
}
function setAssetBase(next) {
  if (next === "" && !warnedEmpty) {
    warnedEmpty = true;
    console.warn("[pano-cloud-viewer] assetBase is empty: loading the panorama engines from the CDN");
  }
  base = next ? next.replace(/\/+$/, "") : null;
}
function assetUrl(name) {
  return base === null ? CDN[name] : `${base}/${exports.ASSET_PATHS[name]}`;
}
function loadMp4Muxer() {
  if (!_muxerPromise) {
    const runtimeImport2 = new Function("u", "return import(u)");
    _muxerPromise = runtimeImport2(assetUrl("mp4Muxer"));
  }
  return _muxerPromise;
}
function worldPerPixel(camera, position, heightPx) {
  const h = Math.max(heightPx, 1);
  if (camera.isOrthographicCamera) {
    const ortho = camera;
    return (ortho.top - ortho.bottom) / ortho.zoom / h;
  }
  const persp = camera;
  const dist = position.distanceTo(camera.getWorldPosition(new THREE6__namespace.Vector3()));
  return 2 * Math.tan(THREE6__namespace.MathUtils.degToRad(persp.fov) / 2) * dist / persp.zoom / h;
}
function fitEachFrame(group, fit) {
  const update = group.updateMatrixWorld.bind(group);
  group.updateMatrixWorld = (force) => {
    if (group.visible) fit();
    update(force);
  };
}
function genId() {
  return `clip_${_nextId++}`;
}
function genSceneId() {
  return `scene_${Date.now()}_${_nextId2++}`;
}
function captureScene(name, cameraPos, cameraTarget, clipBoxes, colorMode, pointSize, pointBudget, cameraUp = { x: 0, y: 0, z: 1 }) {
  return {
    name,
    camera: {
      position: [cameraPos.x, cameraPos.y, cameraPos.z],
      target: [cameraTarget.x, cameraTarget.y, cameraTarget.z],
      up: [cameraUp.x, cameraUp.y, cameraUp.z]
    },
    clipBoxes: clipBoxes.map((b) => ({
      name: b.name,
      min: [b.box.min.x, b.box.min.y, b.box.min.z],
      max: [b.box.max.x, b.box.max.y, b.box.max.z],
      mode: b.mode,
      visible: b.visible
    })),
    colorMode,
    pointSize,
    pointBudget
  };
}
function createAdapter(source) {
  switch (source.type) {
    case "s3":
      return new exports.S3SourceAdapter(source.baseUrl, source.headers);
    case "electron":
      return new exports.ElectronSourceAdapter(source.basePath);
    case "local":
      return new exports.S3SourceAdapter(source.basePath);
  }
}
function cutRange(elevation, offsetAbove) {
  return [elevation - exports.CUT_BELOW, elevation + Math.max(0, offsetAbove)];
}
function cutToStorey(clipManager, worldBox, elevation, offsetAbove = exports.DEFAULT_OFFSET_ABOVE) {
  for (const entry of clipManager.getBoxes()) if (entry.name === exports.STOREY_CUT_NAME) clipManager.removeBox(entry.id);
  if (elevation === null) return;
  const [zMin, zMax] = cutRange(elevation, offsetAbove);
  clipManager.addBox(
    new THREE6__namespace.Box3(
      new THREE6__namespace.Vector3(worldBox.min.x - 1, worldBox.min.y - 1, zMin),
      new THREE6__namespace.Vector3(worldBox.max.x + 1, worldBox.max.y + 1, zMax)
    ),
    exports.STOREY_CUT_NAME
  );
  clipManager.setModeAll("outside");
  clipManager.setEnabled(true);
}
function validateStoreys(input) {
  const issues = [];
  const doc = input;
  if (typeof doc !== "object" || doc === null || !Array.isArray(doc.storeys)) {
    return { ok: false, issues: ["storeys: expected an array"] };
  }
  const offsetAbove = doc.offsetAbove === void 0 ? exports.DEFAULT_OFFSET_ABOVE : doc.offsetAbove;
  if (typeof offsetAbove !== "number" || !(offsetAbove >= 0 && offsetAbove <= 10)) issues.push("offsetAbove: 0 to 10");
  if (doc.storeys.length < 1 || doc.storeys.length > 60) issues.push("storeys: 1 to 60");
  const seen = /* @__PURE__ */ new Set();
  const storeys = doc.storeys.map((s, i) => {
    const at = `storeys[${i}]`;
    if (!Number.isInteger(s?.index) || s.index < -20 || s.index > 200) issues.push(`${at}.index: an integer from -20 to 200`);
    else if (seen.has(s.index)) issues.push(`${at}.index: ${s.index} is used twice`);
    seen.add(s?.index);
    if (typeof s?.elevation !== "number" || !Number.isFinite(s.elevation)) issues.push(`${at}.elevation: a finite number`);
    else if (i > 0 && s.elevation <= doc.storeys[i - 1].elevation) issues.push(`${at}.elevation: storeys must rise with their elevation`);
    if (s?.name === void 0) return { index: s?.index, elevation: s?.elevation };
    const name = typeof s.name === "string" ? s.name.trim() : "";
    if (name.length < 1 || name.length > 80) issues.push(`${at}.name: 1 to 80 characters`);
    return { index: s.index, elevation: s.elevation, name };
  });
  return issues.length ? { ok: false, issues } : { ok: true, value: { storeys, offsetAbove } };
}
exports.PICK_WINDOW = void 0; exports.PRECISE_PICK_WINDOW = void 0; exports.MAGNIFIER_SIZE = void 0; exports.MAGNIFIER_CROP = void 0; exports.MAGNIFIER_ZOOM = void 0; var _p; exports.MagnifierRenderer = void 0; exports.SceneManager = void 0; exports.PointCloudLoader = void 0; var EASINGS; exports.CameraAnimator = void 0; exports.DISPLAY_PRESETS = void 0; var MARKER_COLOR_DEFAULT, MARKER_COLOR_HOVER, MARKER_COLOR_SELECTED, PIN_SCREEN_FRACTION, GHOST_OPACITY_FACTOR, MAX_LABELS, MIN_PICK_RADIUS_PX; exports.MarkerManager = void 0; exports.DEFAULT_NUMBER_LOCALE = void 0; var formatters, _idCounter, COLORS, FLOOR_NZ; exports.MeasurementManager = void 0; var PANNELLUM, PSV, CDN; exports.ASSET_PATHS = void 0; var base, warnedEmpty, VIEW_DIRECTIONS, _muxerPromise; exports.ExportManager = void 0; var ARROW_PX, AXIS_COLOR, HANDLE_HOVER_COLOR, HANDLE_DRAG_COLOR, FaceHandleController, RING_RADIUS_PX, RING_COLOR, RING_HOVER_COLOR, RING_DRAG_COLOR, RotationRingController, _nextId; exports.ClipManager = void 0; exports.AxisGizmo = void 0; var AXIS_DIR, MAX_SCENES, _nextId2; exports.PresentationManager = void 0; exports.S3SourceAdapter = void 0; exports.ElectronSourceAdapter = void 0; exports.DEFAULT_OFFSET_ABOVE = void 0; exports.CUT_BELOW = void 0; exports.STOREY_CUT_NAME = void 0;
var init_dist = __esm({
  "../core/dist/index.js"() {
    exports.PICK_WINDOW = 63;
    exports.PRECISE_PICK_WINDOW = 5;
    exports.MAGNIFIER_SIZE = 240;
    exports.MAGNIFIER_CROP = magnifierCrop(exports.PICK_WINDOW);
    exports.MAGNIFIER_ZOOM = exports.MAGNIFIER_SIZE / exports.MAGNIFIER_CROP;
    _p = new THREE6__namespace.Vector3();
    exports.MagnifierRenderer = class _MagnifierRenderer {
      sm;
      enabled = false;
      /** Latest cursor position (canvas-relative CSS px), or null when off-canvas. */
      cursor = null;
      snap = null;
      snapKind = "none";
      precise = false;
      /** CSS px at the canvas's right edge covered by UI (an open sidebar): the inset flips left of it. */
      rightInset = 0;
      // Markers drawn over the inset in a second tiny pass, in inset pixels
      // (origin at the centre, y up).
      frameScene = new THREE6__namespace.Scene();
      frameCamera = new THREE6__namespace.OrthographicCamera(
        -exports.MAGNIFIER_SIZE / 2,
        exports.MAGNIFIER_SIZE / 2,
        exports.MAGNIFIER_SIZE / 2,
        -exports.MAGNIFIER_SIZE / 2,
        0,
        1
      );
      frameDisposables = [];
      window;
      ring;
      // Transparent (at opacity 1) so it sorts with the halo by renderOrder: three
      // draws every transparent object after the opaque ones, and the halo covered the ring.
      ringMat = new THREE6__namespace.MeshBasicMaterial({ color: 14472518, transparent: true, depthTest: false });
      miss;
      lead;
      // Reused every frame: no camera clone, no vectors.
      zoomPersp = new THREE6__namespace.PerspectiveCamera();
      zoomOrtho = new THREE6__namespace.OrthographicCamera();
      savedVp = new THREE6__namespace.Vector4();
      savedSc = new THREE6__namespace.Vector4();
      /** Inset size (CSS px) and zoom factor. */
      static SIZE = exports.MAGNIFIER_SIZE;
      static ZOOM = exports.MAGNIFIER_ZOOM;
      /**
       * Point size factor in the inset. The crop spreads points ZOOM× apart; ×ZOOM
       * sizes made them a few big blobs, ×1 sparse specks. √ZOOM keeps neighbours
       * apart and surfaces closed.
       */
      static POINT_SCALE = Math.sqrt(exports.MAGNIFIER_ZOOM);
      /**
       * Objects hidden ONLY during the magnifier's scene render (restored right
       * after). Used for the measurement snap crosshair, whose low-res sprite
       * looks pixelated when zoomed — the magnifier draws its own crisp ring.
       */
      hideProviders = [];
      constructor(sm) {
        this.sm = sm;
        const h = exports.MAGNIFIER_SIZE / 2 - 0.5;
        this._add(new THREE6__namespace.LineLoop(lineGeometry([-h, -h, h, -h, h, h, -h, h]), lineMaterial(14472518)));
        this.window = this._add(new THREE6__namespace.LineLoop(lineGeometry([-0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5]), lineMaterial(16777215, 0.35)));
        const g = 5, a = 18;
        this._add(new THREE6__namespace.LineSegments(lineGeometry([-a, 0, -g, 0, g, 0, a, 0, 0, -a, 0, -g, 0, g, 0, a]), lineMaterial(16777215, 0.5)));
        this.lead = this._add(new THREE6__namespace.Line(lineGeometry([0, 0, 0, 0]), lineMaterial(16777215, 0.7)));
        const halo = new THREE6__namespace.Mesh(
          new THREE6__namespace.RingGeometry(5, 10.5, 40),
          new THREE6__namespace.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.55, depthTest: false })
        );
        const ring = new THREE6__namespace.Mesh(new THREE6__namespace.RingGeometry(6.5, 9, 40), this.ringMat);
        const dot = new THREE6__namespace.Mesh(new THREE6__namespace.CircleGeometry(1.5, 12), this.ringMat);
        ring.renderOrder = dot.renderOrder = 1;
        this.ring = new THREE6__namespace.Group().add(halo, ring, dot);
        this.frameScene.add(this.ring);
        this.frameDisposables.push(halo.geometry, halo.material, ring.geometry, dot.geometry, this.ringMat);
        const x = 7;
        this.miss = this._add(new THREE6__namespace.LineSegments(lineGeometry([-x, -x, x, x, -x, x, x, -x]), lineMaterial(16728128)));
      }
      _add(o) {
        this.frameDisposables.push(o.geometry, o.material);
        this.frameScene.add(o);
        return o;
      }
      /** Register an object (via a getter, since it may be created lazily) to hide
       *  during the magnifier's render pass only. */
      hideDuringRender(provider) {
        this.hideProviders.push(provider);
      }
      setEnabled(enabled) {
        this.enabled = enabled;
        if (!enabled) this.cursor = null;
      }
      isEnabled() {
        return this.enabled;
      }
      /**
       * Feed the latest cursor position (canvas-relative CSS px).
       * Call on mousemove while a measurement tool is active.
       */
      update(cx, cy) {
        this.cursor = { cx, cy };
      }
      /**
       * The point a click will place — the same one the click commits — and what
       * it is; `color` is the measurement colour. `precise` draws the precision
       * pick window and a smaller ring.
       */
      setSnap(point, kind, precise = false, color) {
        this.snap = point;
        this.snapKind = point ? kind : "none";
        this.precise = precise;
        if (color) this.ringMat.color.set(color);
      }
      /** Hide the inset (cursor left the canvas / tool deactivated). */
      clearCursor() {
        this.cursor = null;
      }
      /** Place the markers for this frame, in inset pixels (origin at the centre, y up). */
      _placeMarkers(W, H, cx, cy, camera) {
        const S = exports.MAGNIFIER_SIZE;
        const w = pickWindowSize(this.precise) * exports.MAGNIFIER_ZOOM;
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
        this.miss.material.color.setHex(this.snapKind === "plane" ? 16752688 : 16728128);
        this.lead.visible = hit && Math.hypot(x, y) > 10;
        const pos = this.lead.geometry.attributes.position;
        pos.setXY(1, x, y);
        pos.needsUpdate = true;
      }
      /** Render the inset. Register as a SceneManager post-render callback. */
      render() {
        if (!this.enabled || !this.cursor) return;
        const renderer = this.sm.renderer;
        const el = renderer.domElement;
        const W = el.clientWidth;
        const H = el.clientHeight;
        if (W === 0 || H === 0) return;
        const size = exports.MAGNIFIER_SIZE;
        const { cx, cy } = this.cursor;
        const { left, top } = insetRect(cx, cy, W, H, this.rightInset, size);
        const bottom = H - top - size;
        const active = this.sm.getActiveCamera();
        const zoomCamera = active.isOrthographicCamera ? this.zoomOrtho.copy(active, false) : this.zoomPersp.copy(active, false);
        const sub = exports.MAGNIFIER_CROP;
        zoomCamera.setViewOffset(W, H, cx - sub / 2, cy - sub / 2, sub, sub);
        zoomCamera.updateProjectionMatrix();
        const { savedVp, savedSc } = this;
        renderer.getViewport(savedVp);
        renderer.getScissor(savedSc);
        const savedScTest = renderer.getScissorTest();
        const savedAutoClear = renderer.autoClear;
        const restore = [];
        const mats = this.sm.pointClouds.map((pc) => pc.material).filter((m) => m !== void 0);
        const sizes = mats.map((m) => [m.size, m.minSize, m.maxSize]);
        try {
          renderer.autoClear = false;
          renderer.setScissorTest(true);
          renderer.setScissor(left, bottom, size, size);
          renderer.setViewport(left, bottom, size, size);
          for (const provider of this.hideProviders) {
            const obj = provider();
            if (obj && obj.visible) {
              obj.visible = false;
              restore.push(obj);
            }
          }
          const k = _MagnifierRenderer.POINT_SCALE;
          for (const m of mats) {
            m.size *= k;
            m.minSize *= k;
            m.maxSize *= k;
          }
          renderer.clearDepth();
          renderer.render(this.sm.scene, zoomCamera);
          this._restore(mats, sizes, restore);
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
      _restore(mats, sizes, hidden) {
        mats.forEach((m, i) => {
          [m.size, m.minSize, m.maxSize] = sizes[i];
        });
        for (const obj of hidden) obj.visible = true;
        hidden.length = 0;
      }
      dispose() {
        for (const d of this.frameDisposables) d.dispose();
        this.frameDisposables = [];
      }
    };
    exports.SceneManager = class _SceneManager {
      scene;
      camera;
      renderer;
      controls;
      _navMode = "orbit";
      _projection = "perspective";
      _orthoCamera = null;
      /** WASD/QE fly speed as a fraction of the camera→target distance per second
       *  (scales with zoom so it feels consistent at room and site scale). */
      flySpeed = 0.9;
      heldKeys = /* @__PURE__ */ new Set();
      _flyFwd = new THREE6__namespace.Vector3();
      _flyRight = new THREE6__namespace.Vector3();
      _flyMove = new THREE6__namespace.Vector3();
      animationId = null;
      lastTime = 0;
      frameCount = 0;
      fpsInterval = 0;
      onFpsUpdate;
      onPointsUpdate;
      onContextLost;
      onContextRestored;
      _contextLost = false;
      /** Fetched while the context is alive: getExtension returns null once it is lost. */
      _loseContextExt = null;
      resizeObserver;
      frameCallbacks = [];
      postRenderCallbacks = [];
      // potree-core Potree instance (set after lazy import)
      potree = null;
      pointClouds = [];
      constructor({ canvas, onFpsUpdate, onPointsUpdate, onContextLost, onContextRestored }) {
        this.onFpsUpdate = onFpsUpdate;
        this.onPointsUpdate = onPointsUpdate;
        this.onContextLost = onContextLost;
        this.onContextRestored = onContextRestored;
        this.scene = new THREE6__namespace.Scene();
        this.scene.background = new THREE6__namespace.Color(657930);
        const w = Math.max(canvas.clientWidth, 1);
        const h = Math.max(canvas.clientHeight, 1);
        this.camera = new THREE6__namespace.PerspectiveCamera(60, w / h, 0.01, 1e5);
        this.camera.up.set(0, 0, 1);
        this.camera.position.set(0, -50, 30);
        this.renderer = new THREE6__namespace.WebGLRenderer({
          antialias: true,
          logarithmicDepthBuffer: true
        });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
        this.renderer.setSize(w, h);
        this.renderer.outputColorSpace = THREE6__namespace.LinearSRGBColorSpace;
        this.renderer.autoClear = false;
        canvas.appendChild(this.renderer.domElement);
        this.renderer.domElement.style.touchAction = "none";
        this.renderer.domElement.style.userSelect = "none";
        this.renderer.domElement.addEventListener("dragstart", this.preventDragStart);
        this._loseContextExt = this.renderer.getContext().getExtension("WEBGL_lose_context");
        this.renderer.domElement.addEventListener("webglcontextlost", this.handleContextLost);
        this.renderer.domElement.addEventListener("webglcontextrestored", this.handleContextRestored);
        window.addEventListener("keydown", this.onKeyDown);
        window.addEventListener("keyup", this.onKeyUp);
        window.addEventListener("blur", this.onWindowBlur);
        this.controls = new OrbitControls_js.OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.06;
        this.controls.screenSpacePanning = true;
        this.controls.minPolarAngle = 0.01;
        this.controls.maxPolarAngle = Math.PI - 0.01;
        this.controls.zoomSpeed = 1.5;
        this.controls.rotateSpeed = 0.8;
        this.controls.zoomToCursor = false;
        this.controls.mouseButtons = {
          LEFT: THREE6__namespace.MOUSE.ROTATE,
          MIDDLE: THREE6__namespace.MOUSE.DOLLY,
          RIGHT: THREE6__namespace.MOUSE.PAN
        };
        this.scene.add(new THREE6__namespace.AmbientLight(16777215, 0.5));
        const dir = new THREE6__namespace.DirectionalLight(16777215, 1);
        dir.position.set(1, 2, 3);
        this.scene.add(dir);
        this.resizeObserver = new ResizeObserver(() => this.onResize(canvas));
        this.resizeObserver.observe(canvas);
        this.fpsInterval = performance.now();
      }
      /** Bound so it can be removed in dispose(); blocks native drag/ghost-image. */
      preventDragStart = (e) => e.preventDefault();
      handleContextLost = (e) => {
        e.preventDefault();
        this._contextLost = true;
        this.onContextLost?.();
      };
      handleContextRestored = () => {
        this._contextLost = false;
        this.onContextRestored?.();
      };
      /** True between webglcontextlost and webglcontextrestored. */
      get contextLost() {
        return this._contextLost;
      }
      /**
       * Ask for a lost context back. Resolves true once it is restored (at once if
       * it is not lost), false if it has not come back within `timeoutMs`.
       *
       * Only a context lost through WEBGL_lose_context can be asked back; after a
       * real GPU loss the browser restores it by itself, or not at all.
       */
      restoreContext(timeoutMs = 5e3) {
        if (!this._contextLost) return Promise.resolve(true);
        const canvas = this.renderer.domElement;
        return new Promise((resolve) => {
          const done = (restored) => {
            window.clearTimeout(timer);
            canvas.removeEventListener("webglcontextrestored", onRestored);
            resolve(restored);
          };
          const onRestored = () => done(true);
          const timer = window.setTimeout(() => done(false), timeoutMs);
          canvas.addEventListener("webglcontextrestored", onRestored);
          this._loseContextExt?.restoreContext();
        });
      }
      /** Keys we fly with (layout-independent physical codes). */
      static FLY_CODES = /* @__PURE__ */ new Set(["KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyE"]);
      onKeyDown = (e) => {
        if (!_SceneManager.FLY_CODES.has(e.code)) return;
        const el = document.activeElement;
        if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable)) return;
        this.heldKeys.add(e.code);
      };
      onKeyUp = (e) => {
        this.heldKeys.delete(e.code);
      };
      /** Held keys would otherwise stick if the window loses focus mid-press. */
      onWindowBlur = () => this.heldKeys.clear();
      /**
       * Apply WASD (fly along the view) + Q/E (world up/down) for this frame.
       * Moves the camera AND the orbit target by the same vector so OrbitControls
       * stays consistent (the pivot travels with the camera, like a fly cam).
       */
      _applyFlyKeys(deltaMs) {
        const keys = this.heldKeys;
        if (keys.size === 0) return;
        this.camera.getWorldDirection(this._flyFwd);
        this._flyRight.setFromMatrixColumn(this.camera.matrixWorld, 0);
        const move = this._flyMove.set(0, 0, 0);
        if (keys.has("KeyW")) move.add(this._flyFwd);
        if (keys.has("KeyS")) move.sub(this._flyFwd);
        if (keys.has("KeyD")) move.add(this._flyRight);
        if (keys.has("KeyA")) move.sub(this._flyRight);
        if (keys.has("KeyQ")) move.z += 1;
        if (keys.has("KeyE")) move.z -= 1;
        if (move.lengthSq() === 0) return;
        const dist = Math.max(this.camera.position.distanceTo(this.controls.target), 1);
        move.normalize().multiplyScalar(this.flySpeed * dist * (deltaMs / 1e3));
        this.camera.position.add(move);
        this.controls.target.add(move);
      }
      onResize(canvas) {
        const w = Math.max(canvas.clientWidth, 1);
        const h = Math.max(canvas.clientHeight, 1);
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(w, h);
      }
      /** Start the render loop */
      start() {
        const loop = (now) => {
          this.animationId = requestAnimationFrame(loop);
          if (this._contextLost) return;
          const delta = this.lastTime === 0 ? 16 : now - this.lastTime;
          this.lastTime = now;
          this.renderer.setScissorTest(false);
          this.renderer.clear();
          this._applyFlyKeys(delta);
          this.controls.update();
          if (this.potree && this.pointClouds.length > 0) {
            this.potree.updatePointClouds(
              this.pointClouds,
              this.camera,
              this.renderer
            );
          }
          for (const cb of this.frameCallbacks) cb();
          if (this._projection === "orthographic") {
            const factor = this.camera.position.distanceTo(this.controls.target);
            const scaled = this._scaleScreenSprites(factor);
            this.renderer.render(this.scene, this._syncOrthoCamera());
            for (const s of scaled) s.scale.multiplyScalar(1 / factor);
          } else {
            this.renderer.render(this.scene, this.camera);
          }
          this.renderer.setScissorTest(false);
          for (const cb of this.postRenderCallbacks) cb();
          this.frameCount++;
          if (now - this.fpsInterval >= 1e3) {
            this.onFpsUpdate?.(this.frameCount);
            this.frameCount = 0;
            this.fpsInterval = now;
          }
        };
        this.animationId = requestAnimationFrame(loop);
      }
      /** Register a callback run every frame before render */
      addFrameCallback(cb) {
        this.frameCallbacks.push(cb);
      }
      /** Remove a previously registered pre-render frame callback */
      removeFrameCallback(cb) {
        this.frameCallbacks = this.frameCallbacks.filter((fn) => fn !== cb);
      }
      /** Register a callback run every frame AFTER the main render (for overlays) */
      addPostRenderCallback(cb) {
        this.postRenderCallbacks.push(cb);
      }
      /** Remove a previously registered post-render callback */
      removePostRenderCallback(cb) {
        this.postRenderCallbacks = this.postRenderCallbacks.filter((fn) => fn !== cb);
      }
      /** Current navigation mode */
      get navigationMode() {
        return this._navMode;
      }
      /** Current camera projection */
      get projection() {
        return this._projection;
      }
      /**
       * Switch between perspective and orthographic projection.
       * PerspectiveCamera always drives OrbitControls and potree LOD — the ortho
       * camera is synced from it each frame and used only for rendering.
       */
      setProjection(mode) {
        if (mode === this._projection) return;
        this._projection = mode;
        if (mode === "orthographic" && !this._orthoCamera) {
          this._orthoCamera = new THREE6__namespace.OrthographicCamera(-1, 1, 1, -1, 0.01, 1e5);
        }
      }
      /**
       * Sync the ortho camera to the perspective camera's view each frame.
       * Frustum is derived from the perspective camera's FOV and current distance
       * to the orbit target so the visual scale matches.
       */
      _syncOrthoCamera() {
        const cam = this._orthoCamera;
        cam.position.copy(this.camera.position);
        cam.quaternion.copy(this.camera.quaternion);
        const dist = this.camera.position.distanceTo(this.controls.target);
        const h = 2 * dist * Math.tan(THREE6__namespace.MathUtils.degToRad(this.camera.fov / 2));
        const w = h * this.camera.aspect;
        cam.left = -w / 2;
        cam.right = w / 2;
        cam.top = h / 2;
        cam.bottom = -h / 2;
        cam.near = 0.01;
        cam.far = 1e5;
        cam.updateProjectionMatrix();
        return cam;
      }
      /**
       * Switch between navigation modes. All three reconfigure the SAME OrbitControls
       * instance (zoom-to-cursor + damping throughout) so the orbit target remains
       * authoritative for clipping, minimap, camera animation and ortho sync.
       * - orbit: CAD turntable — left-drag rotate, middle dolly, right pan, full sphere.
       * - free:  Blender-ish free orbit — left/middle drag rotate, right pan, full sphere.
       * - pan:   Map / top-down — left-drag pans, horizon-locked, right-drag rotates.
       */
      setNavigationMode(mode) {
        if (mode === this._navMode) return;
        this._navMode = mode;
        const c = this.controls;
        c.enabled = true;
        c.enableRotate = true;
        c.screenSpacePanning = true;
        if (mode === "pan") {
          c.minPolarAngle = 0.01;
          c.maxPolarAngle = Math.PI / 2.05;
          c.mouseButtons = {
            LEFT: THREE6__namespace.MOUSE.PAN,
            MIDDLE: THREE6__namespace.MOUSE.DOLLY,
            RIGHT: THREE6__namespace.MOUSE.ROTATE
          };
        } else if (mode === "free") {
          c.minPolarAngle = 0.01;
          c.maxPolarAngle = Math.PI - 0.01;
          c.mouseButtons = {
            LEFT: THREE6__namespace.MOUSE.ROTATE,
            MIDDLE: THREE6__namespace.MOUSE.ROTATE,
            RIGHT: THREE6__namespace.MOUSE.PAN
          };
        } else {
          c.minPolarAngle = 0.01;
          c.maxPolarAngle = Math.PI - 0.01;
          c.mouseButtons = {
            LEFT: THREE6__namespace.MOUSE.ROTATE,
            MIDDLE: THREE6__namespace.MOUSE.DOLLY,
            RIGHT: THREE6__namespace.MOUSE.PAN
          };
        }
        c.update();
      }
      /**
       * Set fly movement speed. Kept for API compatibility.
       */
      setFlySpeed(speed) {
        this.flySpeed = speed;
      }
      /** Stop animation loop and dispose resources */
      dispose() {
        if (this.animationId !== null) cancelAnimationFrame(this.animationId);
        this.resizeObserver.disconnect();
        this.renderer.domElement.removeEventListener("dragstart", this.preventDragStart);
        this.renderer.domElement.removeEventListener("webglcontextlost", this.handleContextLost);
        this.renderer.domElement.removeEventListener("webglcontextrestored", this.handleContextRestored);
        window.removeEventListener("keydown", this.onKeyDown);
        window.removeEventListener("keyup", this.onKeyUp);
        window.removeEventListener("blur", this.onWindowBlur);
        this.controls.dispose();
        this.renderer.dispose();
        if (!this._contextLost) this.renderer.forceContextLoss();
        this.renderer.domElement.remove();
      }
      /**
       * Where the camera goes to frame `box`: the target at its centre, the
       * distance at which it fills the view, along `dir` (default the oblique 3/4
       * view from the front, slightly above, so the Z-up horizon stays level).
       */
      fitParams(box, dir = new THREE6__namespace.Vector3(0, -0.82, 0.57)) {
        const target = new THREE6__namespace.Vector3();
        const size = new THREE6__namespace.Vector3();
        box.getCenter(target);
        box.getSize(size);
        const maxDim = Math.max(size.x, size.y, size.z);
        const fov = this.camera.fov * (Math.PI / 180);
        const dist = maxDim / (2 * Math.tan(fov / 2)) * 1.5;
        return { target, position: target.clone().addScaledVector(dir.clone().normalize(), dist) };
      }
      /** Fit camera to bounding box */
      fitToBox(box) {
        const { target, position } = this.fitParams(box);
        this.camera.position.copy(position);
        this.controls.target.copy(target);
        this.controls.update();
      }
      /**
       * The camera the scene is actually rendered with — the synced ortho camera in
       * orthographic mode, otherwise the perspective camera. Picking/raycasting MUST
       * use this so screen rays match what's displayed (perspective rays diverge,
       * ortho rays are parallel).
       */
      getActiveCamera() {
        return this._projection === "orthographic" ? this._syncOrthoCamera() : this.camera;
      }
      /** Scale registered screen-space sprites by `factor` (for the ortho pass); returns those scaled so the caller can restore them. */
      _screenGroups = [];
      _scaleScreenSprites(factor) {
        if (this._screenGroups.length === 0) {
          for (const name of ["measurements", "pano-markers"]) {
            const g = this.scene.getObjectByName(name);
            if (g) this._screenGroups.push(g);
          }
        }
        const scaled = [];
        for (const g of this._screenGroups) {
          g.traverse((o) => {
            const s = o;
            if (s.isSprite && s.material.sizeAttenuation === false) {
              s.scale.multiplyScalar(factor);
              scaled.push(s);
            }
          });
        }
        return scaled;
      }
      /** Raycast against objects in scene */
      raycast(normalizedX, normalizedY, objects) {
        const raycaster = new THREE6__namespace.Raycaster();
        const pointer = new THREE6__namespace.Vector2(normalizedX, normalizedY);
        raycaster.setFromCamera(pointer, this.getActiveCamera());
        return raycaster.intersectObjects(objects, true);
      }
      /**
       * Pick a point on the point cloud using potree-core's GPU picker.
       * Returns the world-space position of the closest point under the cursor,
       * or null if nothing was hit. `windowPx` is the pick window's edge in CSS
       * px: the point nearest the cursor inside it wins (`PRECISE_PICK_WINDOW`
       * for the point under the cursor).
       */
      pickPoint(normalizedX, normalizedY, windowPx = exports.PICK_WINDOW) {
        if (this.pointClouds.length === 0) return null;
        const camera = this.getActiveCamera();
        const raycaster = new THREE6__namespace.Raycaster();
        raycaster.setFromCamera(new THREE6__namespace.Vector2(normalizedX, normalizedY), camera);
        const pr = this.renderer.getPixelRatio();
        const w = Math.ceil(this.renderer.domElement.clientWidth * pr);
        const h = Math.ceil(this.renderer.domElement.clientHeight * pr);
        const x = (normalizedX + 1) / 2 * w;
        const y = (normalizedY + 1) / 2 * h;
        const half = Math.max(0, Math.floor(Math.min(x, w - 1 - x, y, h - 1 - y, (windowPx * pr - 1) / 2)));
        for (const pc of this.pointClouds) {
          const octree = pc;
          if (typeof octree.pick !== "function") continue;
          const result = octree.pick(this.renderer, camera, raycaster.ray, {
            pickWindowSize: (2 * half + 1.5) / pr,
            pixelPosition: new THREE6__namespace.Vector3(x, y, 0),
            // The pick pass drew points as small as they are shown (2 px), so the
            // cursor pixel often fell between a wall's points onto whatever lay
            // behind it: half the picks on a facade landed 0.1–14 m inside the
            // house. A 6 px minimum closes the front surface, and paraboloid depth
            // lets the point whose centre is nearest the cursor win among its
            // neighbours (Potree picks with paraboloids too).
            onBeforePickRender: (material) => {
              material.minSize = 6 * pr;
              material.shape = 2;
            }
          });
          if (result?.position) {
            return result.position.clone();
          }
        }
        return null;
      }
    };
    exports.PointCloudLoader = class _PointCloudLoader {
      sceneManager;
      adapter;
      currentClouds = [];
      hasRgb = false;
      /** CRS string from metadata.json (empty = not georeferenced). */
      _projection = "";
      /** World-space bounding box of the loaded point cloud (available after load) */
      worldBox = new THREE6__namespace.Box3();
      constructor(sceneManager, adapter) {
        this.sceneManager = sceneManager;
        this.adapter = adapter;
      }
      /** Point budget actually applied by the last load() (auto-derived or explicit). */
      appliedBudget = 2e6;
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
      async load(metadataPath = "metadata.json", pointBudget, options) {
        const camera = this.sceneManager.camera;
        const target = this.sceneManager.controls.target;
        const before = { position: camera.position.clone(), target: target.clone() };
        const { Potree, PointColorType } = await import('potree-core');
        if (!this.sceneManager.potree) {
          this.sceneManager.potree = new Potree();
        }
        this.clear();
        const requestManager = {
          fetch: (input, init) => this.adapter.fetchWithHeaders ? this.adapter.fetchWithHeaders(input, init) : fetch(input, init),
          getUrl: (url) => Promise.resolve(this.adapter.resolveUrl(url))
        };
        const potree = this.sceneManager.potree;
        let hasRgb = false;
        let totalPoints = 0;
        try {
          const meta = await this.adapter.fetchJson(metadataPath);
          const attributes = meta?.attributes ?? [];
          hasRgb = attributes.some((a) => {
            const n3 = (a.name ?? "").toLowerCase();
            return n3 === "rgb" || n3 === "rgba" || n3 === "color";
          });
          this._projection = typeof meta?.projection === "string" ? meta.projection.trim() : "";
          totalPoints = typeof meta?.points === "number" ? meta.points : 0;
        } catch {
          hasRgb = false;
        }
        this.hasRgb = hasRgb;
        const budget = pointBudget ?? (totalPoints > 0 ? _PointCloudLoader.calcOptimalBudget(totalPoints) : 2e6);
        this.appliedBudget = budget;
        potree.pointBudget = budget;
        const pointCloud = await potree.loadPointCloud(
          metadataPath,
          requestManager
        );
        pointCloud.material.size = _PointCloudLoader.DEFAULT_POINT_SIZE;
        pointCloud.material.pointSizeType = 2;
        pointCloud.material.shape = 1;
        if (hasRgb) {
          pointCloud.material.pointColorType = PointColorType.RGB;
        } else {
          pointCloud.material.newFormat = false;
          pointCloud.material.pointColorType = PointColorType.HEIGHT;
        }
        pointCloud.material.outputColorEncoding = 1;
        pointCloud.material.needsUpdate = true;
        this.sceneManager.scene.add(pointCloud);
        this.sceneManager.pointClouds.push(pointCloud);
        this.currentClouds.push(pointCloud);
        const box = pointCloud.pcoGeometry?.boundingBox ?? pointCloud.boundingBox;
        const tightBox = pointCloud.pcoGeometry?.tightBoundingBox ?? box;
        const offset = pointCloud.pcoGeometry?.offset;
        const worldBox = new THREE6__namespace.Box3();
        if (tightBox && offset) {
          worldBox.copy(tightBox);
          worldBox.min.add(offset);
          worldBox.max.add(offset);
        } else if (box) {
          worldBox.copy(box);
        } else {
          worldBox.setFromObject(pointCloud);
        }
        this.worldBox = worldBox.clone();
        this.keptView = !!options?.keepView || camera.position.distanceTo(before.position) > 1e-3 || target.distanceTo(before.target) > 1e-3;
        if (!worldBox.isEmpty()) {
          if (!this.keptView) this.sceneManager.fitToBox(worldBox);
          const zMin = worldBox.min.z;
          const zMax = worldBox.max.z;
          const mat = pointCloud.material;
          if (mat) {
            mat.heightMin = zMin;
            mat.heightMax = zMax;
            mat.rgbGamma = 1;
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
      coreBox = new THREE6__namespace.Box3();
      get frameBox() {
        return this.coreBox.isEmpty() ? this.worldBox : this.coreBox;
      }
      /** A box the delivery carries (`frame.json`): wins over the computed one. */
      setCoreBox(box) {
        this.coreBox = box.clone();
      }
      /** Points loaded so far across all clouds — what `computeCoreBox` has to work with. */
      get loadedPointCount() {
        let n3 = 0;
        for (const cloud of this.currentClouds) {
          for (const node of cloud.visibleNodes ?? []) {
            n3 += node.sceneNode?.geometry?.getAttribute("position")?.count ?? 0;
          }
        }
        return n3;
      }
      /**
       * Per axis the 2nd to 98th percentile of the loaded points, in world space.
       * The coarse octree levels load first and are an even sample of the whole
       * scan, so a few hundred thousand points are enough; the tails cut are the
       * outliers. Returns null with too few points to say anything.
       */
      computeCoreBox(sample = 6e4, tail = 0.02) {
        const parts = [];
        for (const cloud of this.currentClouds) {
          for (const node of cloud.visibleNodes ?? []) {
            const points = node.sceneNode;
            const count = points?.geometry?.getAttribute("position")?.count ?? 0;
            if (points && count) parts.push({ points, count });
          }
        }
        const total = parts.reduce((n3, p) => n3 + p.count, 0);
        if (total < 1e3) return null;
        const step = Math.max(1, Math.floor(total / sample));
        const xs = [], ys = [], zs = [];
        const v = new THREE6__namespace.Vector3();
        for (const { points, count } of parts) {
          points.updateMatrixWorld();
          const pos = points.geometry.getAttribute("position");
          for (let i = 0; i < count; i += step) {
            v.fromBufferAttribute(pos, i).applyMatrix4(points.matrixWorld);
            xs.push(v.x);
            ys.push(v.y);
            zs.push(v.z);
          }
        }
        const q = (a, f) => a[Math.min(a.length - 1, Math.max(0, Math.round(f * (a.length - 1))))];
        for (const a of [xs, ys, zs]) a.sort((m, n3) => m - n3);
        const box = new THREE6__namespace.Box3(
          new THREE6__namespace.Vector3(q(xs, tail), q(ys, tail), q(zs, tail)),
          new THREE6__namespace.Vector3(q(xs, 1 - tail), q(ys, 1 - tail), q(zs, 1 - tail))
        );
        return this.worldBox.isEmpty() ? box : box.intersect(this.worldBox);
      }
      /** Set color mode on all loaded clouds */
      async setColorMode(mode) {
        const { PointColorType } = await import('potree-core');
        for (const cloud of this.currentClouds) {
          const mat = cloud.material;
          if (!mat) continue;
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
          mat.outputColorEncoding = 1;
          mat.needsUpdate = true;
        }
      }
      /** Whether the loaded cloud has RGB data */
      get hasRgbData() {
        return this.hasRgb;
      }
      /** CRS string from metadata.json ("" when not georeferenced). */
      get projection() {
        return this._projection;
      }
      /** Whether the cloud carries a non-empty CRS. */
      get isGeoreferenced() {
        return this._projection.length > 0;
      }
      /** Georeference status for the cloud info / About dialog. */
      getGeoInfo() {
        return { georeferenced: this.isGeoreferenced, projection: this._projection };
      }
      /** Remove all loaded point clouds from scene, releasing their GPU buffers. */
      clear() {
        for (const cloud of this.currentClouds) {
          this.sceneManager.scene.remove(cloud);
          try {
            cloud.dispose?.();
          } catch {
          }
        }
        this.currentClouds = [];
        this.sceneManager.pointClouds = [];
      }
      /** Set point budget on all loaded clouds */
      setPointBudget(budget) {
        if (this.sceneManager.potree) this.sceneManager.potree.pointBudget = budget;
      }
      /** Survey-density clouds read as a solid wall of splats at 1.0; 0.1 shows the geometry. */
      static DEFAULT_POINT_SIZE = 0.1;
      /** Set point size on all loaded clouds */
      setPointSize(size) {
        for (const cloud of this.currentClouds) {
          const mat = cloud.material;
          if (mat) mat.size = size;
        }
      }
      /** Set point shape: 0=SQUARE, 1=CIRCLE, 2=PARABOLOID */
      setPointShape(shape) {
        for (const cloud of this.currentClouds) {
          const mat = cloud.material;
          if (mat) {
            mat.shape = shape;
            mat.needsUpdate = true;
          }
        }
      }
      /** Set point size type: 0=FIXED, 1=ATTENUATED, 2=ADAPTIVE */
      setPointSizeType(type) {
        for (const cloud of this.currentClouds) {
          const mat = cloud.material;
          if (mat) {
            mat.pointSizeType = type;
            mat.needsUpdate = true;
          }
        }
      }
      /** Read metadata.json from adapter */
      async readMetadata(path = "metadata.json") {
        try {
          return await this.adapter.fetchJson(path);
        } catch {
          return null;
        }
      }
      /** Return the first loaded point cloud object, if any */
      getPointCloud() {
        return this.currentClouds[0] ?? null;
      }
      /**
       * The most an automatic budget asks for. 8% of an 870 M-point scan was a
       * 70 M budget: about 1.1 GB of point data once streamed, twice what a
       * laptop's integrated GPU has, at 8–10 fps. 6 M stays fluid there and still
       * shows a building in detail; the budget slider (an explicit budget) can go
       * higher on a machine that has the memory.
       */
      static MAX_AUTO_BUDGET = 6e6;
      /**
       * Calculate an optimal point budget from the total point count.
       * Proportional (30% / 15% / 8% by cloud size), floored at 500K, never above
       * the cloud's own total, and capped at {@link MAX_AUTO_BUDGET}.
       */
      static calcOptimalBudget(totalPoints) {
        const ratio = totalPoints < 5e6 ? 0.3 : totalPoints < 5e7 ? 0.15 : 0.08;
        const raw = Math.round(totalPoints * ratio / 1e5) * 1e5;
        return Math.min(Math.max(raw, 5e5), Math.max(totalPoints, 5e5), _PointCloudLoader.MAX_AUTO_BUDGET);
      }
    };
    EASINGS = {
      smooth: (t) => 1 - Math.pow(1 - t, 4),
      // quartic ease-out (default)
      linear: (t) => t,
      easeInOut: (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
    };
    exports.CameraAnimator = class {
      camera;
      controls;
      animId = null;
      constructor(camera, controls) {
        this.camera = camera;
        this.controls = controls;
      }
      flyTo({ position, target, up, duration = 800, easing = "smooth" }) {
        return new Promise((resolve) => {
          if (this.animId !== null) cancelAnimationFrame(this.animId);
          const startPos = this.camera.position.clone();
          const startTarget = this.controls.target.clone();
          const startUp = this.camera.up.clone();
          const endUp = up ? up.clone().normalize() : null;
          const ease = EASINGS[easing] ?? EASINGS.smooth;
          const startTime = performance.now();
          const animate = (now) => {
            const t = Math.min((now - startTime) / duration, 1);
            const e = ease(t);
            this.camera.position.lerpVectors(startPos, position, e);
            this.controls.target.lerpVectors(startTarget, target, e);
            if (endUp) this.camera.up.copy(startUp).lerp(endUp, e).normalize();
            this.controls.update();
            if (t < 1) {
              this.animId = requestAnimationFrame(animate);
            } else {
              if (endUp) this.camera.up.copy(endUp);
              this.controls.update();
              this.animId = null;
              resolve();
            }
          };
          this.animId = requestAnimationFrame(animate);
        });
      }
      /** Fly to a camera marker position (offset behind the camera by `offset` units) */
      flyToCamera(camPos, yawDeg = 0, offset = 5, duration = 800) {
        const pos = Array.isArray(camPos) ? new THREE6__namespace.Vector3(camPos[0], camPos[1], camPos[2]) : camPos;
        const yaw = yawDeg * Math.PI / 180;
        const viewerPos = new THREE6__namespace.Vector3(
          pos.x - Math.sin(yaw) * offset,
          pos.y - Math.cos(yaw) * offset,
          pos.z + 2
        );
        return this.flyTo({ position: viewerPos, target: pos, duration });
      }
      /**
       * Stop any in-flight animation. Note: the Promise returned by the interrupted
       * `flyTo()` is abandoned (never resolves) — callers awaiting it should not rely
       * on cancel() to settle it. Starting a new `flyTo()` cancels the previous one
       * the same way; that path is fine because the old promise is simply discarded.
       */
      cancel() {
        if (this.animId !== null) {
          cancelAnimationFrame(this.animId);
          this.animId = null;
        }
      }
    };
    exports.DISPLAY_PRESETS = {
      compact: {
        preset: "compact",
        measurementLineWidth: 1,
        measurementLabelScale: 0.6,
        measurementSphereRadius: 0.08,
        markerSphereScale: 0.7,
        markerSphereOpacity: 0.8,
        markerLabelScale: 0.85,
        markerLabelMode: "hover"
      },
      standard: {
        preset: "standard",
        measurementLineWidth: 2,
        measurementLabelScale: 1,
        measurementSphereRadius: 0.15,
        markerSphereScale: 1,
        markerSphereOpacity: 0.9,
        markerLabelScale: 1,
        markerLabelMode: "hover"
      },
      prominent: {
        preset: "prominent",
        measurementLineWidth: 4,
        measurementLabelScale: 1.6,
        measurementSphereRadius: 0.3,
        markerSphereScale: 1.6,
        markerSphereOpacity: 1,
        markerLabelScale: 1.3,
        markerLabelMode: "always"
      }
    };
    MARKER_COLOR_DEFAULT = 14472518;
    MARKER_COLOR_HOVER = 16777215;
    MARKER_COLOR_SELECTED = 16737860;
    PIN_SCREEN_FRACTION = 0.019;
    GHOST_OPACITY_FACTOR = 0.2;
    MAX_LABELS = 24;
    MIN_PICK_RADIUS_PX = 8;
    exports.MarkerManager = class {
      scene;
      group;
      hoveredIdx = -1;
      selectedIdx = -1;
      labelMode = "hover";
      _displaySettings = exports.DISPLAY_PRESETS.standard;
      _cameras = [];
      _worldBox;
      /** Shared circular pin texture (white; tinted per vertex). */
      _pinTexture;
      /** World-space vertical offset for the label anchor above the pin. */
      _labelOffset = 0.5;
      /** Optional clip predicate — markers whose position fails it are hidden. */
      _clipFilter = null;
      _geometry = null;
      _pins = null;
      _ghosts = null;
      /** Per camera: has a position and passes the clip filter. */
      _shown = [];
      _labels = /* @__PURE__ */ new Map();
      /** "always" mode: the shown markers nearest the camera, which get labels. */
      _nearest = /* @__PURE__ */ new Set();
      /** Camera position the nearest set was computed for (Infinity = recompute). */
      _nearestFrom = new THREE6__namespace.Vector3(Infinity, 0, 0);
      /** Canvas size and pin size in CSS pixels at the last render, for pick(). */
      _view = new THREE6__namespace.Vector2(1, 1);
      _pinPx = 16;
      _tmp = new THREE6__namespace.Vector3();
      _tmpColor = new THREE6__namespace.Color();
      _tmpMatrix = new THREE6__namespace.Matrix4();
      constructor(scene) {
        this.scene = scene;
        this.group = new THREE6__namespace.Group();
        this.group.name = "pano-markers";
        this.scene.add(this.group);
      }
      /** Apply new display settings and rebuild all markers */
      applyDisplaySettings(settings) {
        this._displaySettings = settings;
        if (this._cameras.length > 0) {
          this.build(this._cameras, this._worldBox);
        }
      }
      /** Build markers from camera data. Pass worldBox for auto-scaling. */
      build(cameras, worldBox) {
        this._cameras = cameras;
        this._worldBox = worldBox;
        this.labelMode = this._displaySettings.markerLabelMode ?? "hover";
        this.clear();
        if (worldBox && !worldBox.isEmpty()) {
          const size = new THREE6__namespace.Vector3();
          worldBox.getSize(size);
          const maxDim = Math.max(size.x, size.y, size.z);
          this._labelOffset = Math.max(0.2, Math.min(4, maxDim * 0.01));
        }
        if (cameras.length === 0) return;
        const positions = new Float32Array(cameras.length * 3);
        cameras.forEach((cam, i) => {
          if (cam.position) positions.set([cam.position.x, cam.position.y, cam.position.z], i * 3);
        });
        const geometry = new THREE6__namespace.BufferGeometry();
        geometry.setAttribute("position", new THREE6__namespace.BufferAttribute(positions, 3));
        geometry.setAttribute("color", new THREE6__namespace.BufferAttribute(new Float32Array(cameras.length * 4), 4));
        this._geometry = geometry;
        for (let i = 0; i < cameras.length; i++) this._recolor(i, MARKER_COLOR_DEFAULT);
        this._pins = this._makePins(geometry, "front");
        this._ghosts = this._makePins(geometry, "behind");
        this.group.add(this._pins, this._ghosts);
        this._applyAllMarkerVisibility();
      }
      /**
       * Hide panorama markers whose camera position falls outside the kept clip
       * region. Pass `null` to clear the filter (all markers visible). The predicate
       * is typically `ClipManager.isPointVisible`.
       */
      applyClipFilter(predicate) {
        this._clipFilter = predicate;
        this._applyAllMarkerVisibility();
      }
      _applyAllMarkerVisibility() {
        const color = this._geometry?.getAttribute("color");
        if (!color) return;
        for (let i = 0; i < this._cameras.length; i++) {
          const p = this._cameras[i].position;
          this._shown[i] = !!p && (!this._clipFilter || this._clipFilter(this._tmp.set(p.x, p.y, p.z)));
          color.setW(i, this._shown[i] ? 1 : 0);
        }
        color.needsUpdate = true;
        this._nearestFrom.set(Infinity, 0, 0);
        this._syncLabels();
      }
      /** Lazily build (and cache) the shared circular pin texture. */
      _getPinTexture() {
        if (this._pinTexture) return this._pinTexture;
        const S = 64;
        const canvas = document.createElement("canvas");
        canvas.width = S;
        canvas.height = S;
        const ctx = canvas.getContext("2d");
        const c = S / 2;
        ctx.beginPath();
        ctx.arc(c, c, S * 0.46, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(0,0,0,0.18)";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(c, c, S * 0.34, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(20,20,20,0.85)";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(c, c, S * 0.27, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        const tex = new THREE6__namespace.CanvasTexture(canvas);
        tex.minFilter = THREE6__namespace.LinearFilter;
        this._pinTexture = tex;
        return tex;
      }
      /**
       * One pass over all pins.
       *
       * `pass` selects which half of the depth range it is allowed to draw in —
       * see the class comment. The two passes together cover every pixel exactly
       * once, so the pair never reads as one brighter marker.
       */
      _makePins(geometry, pass) {
        const behind = pass === "behind";
        const material = new THREE6__namespace.PointsMaterial({
          map: this._getPinTexture(),
          vertexColors: true,
          // RGBA: colour = state, alpha = shown
          sizeAttenuation: false,
          // constant on-screen size at any zoom, ortho included
          depthTest: true,
          // GreaterDepth draws ONLY the occluded part; the default LessEqualDepth
          // draws only the unoccluded part.
          depthFunc: behind ? THREE6__namespace.GreaterDepth : THREE6__namespace.LessEqualDepth,
          depthWrite: false,
          transparent: true,
          opacity: this._displaySettings.markerSphereOpacity * (behind ? GHOST_OPACITY_FACTOR : 1)
        });
        const points = new THREE6__namespace.Points(geometry, material);
        points.frustumCulled = false;
        points.onBeforeRender = (renderer, _scene, camera) => this._beforeRender(renderer, camera, material);
        return points;
      }
      /**
       * Per pass, per render: size the pins to the viewport (a PointsMaterial size
       * is pixels, the pin is a fraction of the view), and once per frame refresh
       * the "always" labels when the camera has moved.
       */
      _beforeRender(renderer, camera, material) {
        const ratio = renderer.getPixelRatio();
        const target = renderer.getRenderTarget();
        const heightPx = target ? target.height / ratio : renderer.getSize(this._view).y;
        material.size = PIN_SCREEN_FRACTION * this._displaySettings.markerSphereScale * heightPx;
        if (target || material !== this._pins?.material) return;
        this._pinPx = material.size;
        if (this.labelMode === "always" && camera.position.distanceToSquared(this._nearestFrom) > 1e-6) {
          this._nearestFrom.copy(camera.position);
          this._updateNearest(camera.position);
        }
      }
      /** ponytail: a sort of every shown marker per moving frame, ~0.5 ms at 3,400; a spatial index if it ever shows up in a profile. */
      _updateNearest(from) {
        const pos = this._geometry.getAttribute("position");
        const byDistance = [];
        for (let i = 0; i < this._shown.length; i++) {
          if (this._shown[i]) byDistance.push([this._tmp.fromBufferAttribute(pos, i).distanceToSquared(from), i]);
        }
        byDistance.sort((a, b) => a[0] - b[0]);
        this._nearest = new Set(byDistance.slice(0, MAX_LABELS).map(([, i]) => i));
        this._syncLabels();
      }
      /** Resolve whether a marker's label should be visible under the current mode. */
      _labelShouldShow(idx) {
        if (!this._shown[idx] || this.labelMode === "hidden") return false;
        if (idx === this.hoveredIdx || idx === this.selectedIdx) return true;
        return this.labelMode === "always" && this._nearest.has(idx);
      }
      /** Create the labels that should show, dispose the ones that should not. */
      _syncLabels() {
        for (const idx of [...this._nearest, this.hoveredIdx, this.selectedIdx]) {
          if (idx >= 0 && this._labelShouldShow(idx) && !this._labels.has(idx)) {
            const p = this._cameras[idx].position;
            const label = this._makeLabel(this._cameras[idx].name);
            label.position.set(p.x, p.y, p.z + this._labelOffset);
            this.group.add(label);
            this._labels.set(idx, label);
          }
        }
        for (const idx of [...this._labels.keys()]) {
          if (!this._labelShouldShow(idx)) this._disposeLabel(idx);
        }
      }
      _disposeLabel(idx) {
        const label = this._labels.get(idx);
        if (!label) return;
        label.material.map?.dispose();
        label.material.dispose();
        this.group.remove(label);
        this._labels.delete(idx);
      }
      _makeLabel(text) {
        const W = 200;
        const H = 48;
        const canvas = document.createElement("canvas");
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "rgba(15,15,15,0.55)";
        ctx.beginPath();
        ctx.roundRect(0, 0, W, H, 8);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.92)";
        ctx.font = "500 18px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text.substring(0, 22), W / 2, H / 2 + 1);
        const tex = new THREE6__namespace.CanvasTexture(canvas);
        tex.minFilter = THREE6__namespace.LinearFilter;
        const mat = new THREE6__namespace.SpriteMaterial({
          map: tex,
          sizeAttenuation: false,
          // constant on-screen size — never huge
          depthTest: false,
          depthWrite: false,
          transparent: true
        });
        const sprite = new THREE6__namespace.Sprite(mat);
        const ls = this._displaySettings.markerLabelScale;
        const h = 0.05 * ls;
        sprite.scale.set(h * (W / H), h, 1);
        return sprite;
      }
      /** Set a pin's colour (both passes read the same vertex). */
      _recolor(idx, color) {
        const attr = this._geometry?.getAttribute("color");
        if (!attr || idx < 0 || idx >= attr.count) return;
        const c = this._tmpColor.setHex(color);
        attr.setXYZ(idx, c.r, c.g, c.b);
        attr.needsUpdate = true;
      }
      setVisible(visible) {
        this.group.visible = visible;
      }
      /**
       * The marker under a screen point: NDC in (as for `SceneManager.raycast`),
       * camera index out, -1 for none. Pass `sceneManager.getActiveCamera()`.
       * Nearest on screen wins; hidden and clipped markers never do.
       */
      pick(ndcX, ndcY, camera) {
        const pos = this._geometry?.getAttribute("position");
        if (!pos || !this.group.visible) return -1;
        camera.updateMatrixWorld();
        const m = this._tmpMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        const halfW = this._view.x / 2;
        const halfH = this._view.y / 2;
        const radius = Math.max(this._pinPx / 2, MIN_PICK_RADIUS_PX);
        let best = -1;
        let bestSq = radius * radius;
        for (let i = 0; i < this._shown.length; i++) {
          if (!this._shown[i]) continue;
          const p = this._tmp.fromBufferAttribute(pos, i).applyMatrix4(m);
          if (p.z < -1 || p.z > 1) continue;
          const dx = (p.x - ndcX) * halfW;
          const dy = (p.y - ndcY) * halfH;
          const sq = dx * dx + dy * dy;
          if (sq <= bestSq) {
            best = i;
            bestSq = sq;
          }
        }
        return best;
      }
      /**
       * @deprecated Use {@link pick}: the pins are one `THREE.Points` now, so a
       * raycast hit carries the camera index as `intersection.index` (not
       * `object.userData.cameraIndex`), and three's Points threshold is in world
       * units while the pins are a pixel size.
       */
      getMeshes() {
        return this._pins ? [this._pins] : [];
      }
      setHovered(idx) {
        if (this.hoveredIdx === idx) return;
        const prev = this.hoveredIdx;
        this.hoveredIdx = idx;
        if (prev >= 0 && prev !== this.selectedIdx) this._recolor(prev, MARKER_COLOR_DEFAULT);
        if (idx >= 0 && idx !== this.selectedIdx) this._recolor(idx, MARKER_COLOR_HOVER);
        this._syncLabels();
      }
      setSelected(idx) {
        const prev = this.selectedIdx;
        this.selectedIdx = idx;
        if (prev >= 0) this._recolor(prev, prev === this.hoveredIdx ? MARKER_COLOR_HOVER : MARKER_COLOR_DEFAULT);
        if (idx >= 0) this._recolor(idx, MARKER_COLOR_SELECTED);
        this._syncLabels();
      }
      clear() {
        for (const idx of [...this._labels.keys()]) this._disposeLabel(idx);
        for (const points of [this._pins, this._ghosts]) {
          if (!points) continue;
          points.material.dispose();
          this.group.remove(points);
        }
        this._geometry?.dispose();
        this._geometry = null;
        this._pins = null;
        this._ghosts = null;
        this._shown = [];
        this._nearest = /* @__PURE__ */ new Set();
        this._nearestFrom.set(Infinity, 0, 0);
        this.hoveredIdx = -1;
        this.selectedIdx = -1;
      }
      dispose() {
        this.clear();
        this._pinTexture?.dispose();
        this._pinTexture = void 0;
        this.scene.remove(this.group);
      }
    };
    exports.DEFAULT_NUMBER_LOCALE = "de-DE";
    formatters = /* @__PURE__ */ new Map();
    _idCounter = 0;
    COLORS = {
      point: "#DCD546",
      distance: "#DCD546",
      height: "#9B94FF",
      area: "#4ADE80",
      volume: "#F97316",
      angle: "#EC4899",
      profile: "#22D3EE"
    };
    FLOOR_NZ = 0.7;
    exports.MeasurementManager = class {
      scene;
      group;
      measurements = /* @__PURE__ */ new Map();
      _displaySettings = exports.DISPLAY_PRESETS.standard;
      /**
       * One listener, assigned. Kept for hosts that set it; the viewer itself and
       * anything else that should not be overwritten use {@link addChangeListener}.
       */
      onChange;
      listeners = /* @__PURE__ */ new Set();
      /** Hear every change (create, rename, remove), beside `onChange`. Returns the unsubscribe. */
      addChangeListener(listener) {
        this.listeners.add(listener);
        return () => {
          this.listeners.delete(listener);
        };
      }
      emit() {
        const list = this.getAll();
        this.onChange?.(list);
        for (const listener of this.listeners) listener(list);
      }
      // Active drawing state
      activeMeasurement = null;
      /** BCP 47 language the labels write numbers in (the viewer sets it from its locale). */
      numberLocale = exports.DEFAULT_NUMBER_LOCALE;
      previewLine = null;
      // Snap preview — cursor indicator + rubber-band line to show where the
      // next point will land before the user clicks. The indicator is a constant
      // on-screen crosshair sprite (not a ball) for precise targeting.
      _snapCross = null;
      _snapLine = null;
      /** Area being drawn: its hatch, with the cursor as the next vertex. */
      _snapHatch = [];
      _crossTexture;
      /** Reused Color for the per-frame snap update. */
      _snapColor = new THREE6__namespace.Color("#DCD546");
      // Shared vertex-dot texture (white disc + dark ring, tinted per measurement).
      _dotTexture;
      constructor(scene) {
        this.scene = scene;
        this.group = new THREE6__namespace.Group();
        this.group.name = "measurements";
        this.scene.add(this.group);
      }
      getAll() {
        return Array.from(this.measurements.values()).map((v) => v.data);
      }
      /**
       * The transient snap-cursor crosshair sprite (null when not measuring). The
       * magnifier hides this during its render pass — its low-res canvas texture
       * looks pixelated when zoomed, and the magnifier draws its own crisp
       * vector crosshair at the same point instead.
       */
      get snapIndicator() {
        return this._snapCross;
      }
      /** Write the labels' numbers in another language; redraws the existing ones. */
      setNumberLocale(lang) {
        if (lang === this.numberLocale) return;
        this.numberLocale = lang;
        this._rebuildAll();
      }
      /** Apply new display settings and rebuild all existing measurements */
      applyDisplaySettings(settings) {
        this._displaySettings = settings;
        this._rebuildAll();
      }
      /** Rebuild all existing measurement visuals with current display settings */
      _rebuildAll() {
        for (const [id, entry] of this.measurements) {
          this._disposeObjects(entry.objects);
          const m = entry.data;
          const newObjects = m.box ? this.buildVolumeBoxObjects(m, new THREE6__namespace.Box3(
            new THREE6__namespace.Vector3(m.box.min[0], m.box.min[1], m.box.min[2]),
            new THREE6__namespace.Vector3(m.box.max[0], m.box.max[1], m.box.max[2])
          )) : this.buildObjects(m);
          this.measurements.set(id, { data: m, objects: newObjects });
        }
      }
      /** Dispose geometry/materials and remove objects from the group */
      _disposeObjects(objects) {
        objects.forEach((o) => {
          if (o instanceof THREE6__namespace.Mesh || o instanceof THREE6__namespace.Line || o instanceof THREE6__namespace.LineSegments) {
            o.geometry.dispose();
            o.material.dispose();
          } else if (o instanceof THREE6__namespace.Sprite) {
            const mat = o.material;
            if (mat.map && mat.map !== this._dotTexture) mat.map.dispose();
            mat.dispose();
          }
          this.group.remove(o);
        });
      }
      /** Start a new measurement (call addPoint for each click, finish() to complete) */
      start(type) {
        const m = {
          id: nextId(),
          type,
          label: `${type.charAt(0).toUpperCase() + type.slice(1)} ${_idCounter}`,
          points: [],
          color: COLORS[type],
          visible: true,
          selected: false
        };
        this.activeMeasurement = m;
        return m;
      }
      /** Add a 3D point to the active measurement */
      addPoint(point) {
        if (!this.activeMeasurement) return null;
        this.activeMeasurement.points.push(point.clone());
        const m = this.activeMeasurement;
        if (m.type === "point") {
          return this.finish();
        }
        if (m.type === "distance" && m.points.length === 2) return this.finish();
        if (m.type === "height" && m.points.length === 2) return this.finish();
        if (m.type === "angle" && m.points.length === 3) return this.finish();
        this.rebuildPreview();
        return null;
      }
      /** Drop the measurement being drawn without keeping it. */
      cancel() {
        this.activeMeasurement = null;
        this.clearPreview();
        this.clearSnap();
      }
      /** Finalize the active measurement */
      finish() {
        if (!this.activeMeasurement || this.activeMeasurement.points.length === 0) return null;
        const m = this.activeMeasurement;
        this.activeMeasurement = null;
        this.clearPreview();
        this.clearSnap();
        m.value = this.compute(m);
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
      updateSnap(worldPos, color) {
        const c = this._snapColor.set(color ?? this.activeMeasurement?.color ?? "#DCD546");
        if (!this._snapCross) {
          const mat = new THREE6__namespace.SpriteMaterial({
            map: this._getCrossTexture(),
            color: c,
            sizeAttenuation: false,
            // constant pixel size at any zoom
            depthTest: false,
            // always visible through the cloud
            depthWrite: false,
            transparent: true
          });
          this._snapCross = new THREE6__namespace.Sprite(mat);
          this._snapCross.scale.set(0.05, 0.05, 1);
          this._snapCross.renderOrder = 5;
          this.group.add(this._snapCross);
        }
        this._snapCross.position.copy(worldPos);
        this._snapCross.material.color.copy(c);
        const lastPt = this.activeMeasurement?.points[this.activeMeasurement.points.length - 1];
        if (lastPt) {
          if (this._snapLine) {
            this._snapLine.position.copy(lastPt);
            const positions = this._snapLine.geometry.attributes.position;
            positions.setXYZ(0, 0, 0, 0);
            positions.setXYZ(1, worldPos.x - lastPt.x, worldPos.y - lastPt.y, worldPos.z - lastPt.z);
            positions.needsUpdate = true;
            this._snapLine.geometry.computeBoundingSphere();
            this._snapLine.computeLineDistances();
          } else {
            this._snapLine = this.makeLine([lastPt, worldPos], new THREE6__namespace.LineDashedMaterial({
              color: c,
              depthTest: false,
              transparent: true,
              opacity: 0.5,
              dashSize: 0.3,
              gapSize: 0.15
            }));
            this._snapLine.computeLineDistances();
            this._snapLine.renderOrder = 3;
            this.group.add(this._snapLine);
          }
        }
        const m = this.activeMeasurement;
        if (m?.type === "area" && m.points.length >= 2) {
          this._disposeObjects(this._snapHatch);
          this._snapHatch = this.makeHatch([...m.points, worldPos], new THREE6__namespace.Color(m.color));
          for (const o of this._snapHatch) this.group.add(o);
        }
      }
      /** Build (and cache) the stylized crosshair sprite texture. */
      _getCrossTexture() {
        if (this._crossTexture) return this._crossTexture;
        const S = 64;
        const canvas = document.createElement("canvas");
        canvas.width = S;
        canvas.height = S;
        const ctx = canvas.getContext("2d");
        const c = S / 2;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        const gap = 6;
        const arm = 22;
        ctx.beginPath();
        ctx.moveTo(c - arm, c);
        ctx.lineTo(c - gap, c);
        ctx.moveTo(c + gap, c);
        ctx.lineTo(c + arm, c);
        ctx.moveTo(c, c - arm);
        ctx.lineTo(c, c - gap);
        ctx.moveTo(c, c + gap);
        ctx.lineTo(c, c + arm);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(c, c, 2.5, 0, Math.PI * 2);
        ctx.stroke();
        const tex = new THREE6__namespace.CanvasTexture(canvas);
        tex.minFilter = THREE6__namespace.LinearFilter;
        this._crossTexture = tex;
        return tex;
      }
      /** Show/hide ALL measurement objects (the whole group) — used by the Layers panel. */
      setVisible(visible) {
        this.group.visible = visible;
      }
      /** Hide the snap preview (call on mouse leave or tool deactivation) */
      clearSnap() {
        if (this._snapCross) {
          this._snapCross.material.dispose();
          this.group.remove(this._snapCross);
          this._snapCross = null;
        }
        if (this._snapLine) {
          this._snapLine.geometry.dispose();
          this._snapLine.material.dispose();
          this.group.remove(this._snapLine);
          this._snapLine = null;
        }
        this._disposeObjects(this._snapHatch);
        this._snapHatch = [];
      }
      // ─── Volume measurement (drag-to-create) ─────────────────────────────────
      _volumeDraft = null;
      /**
       * Show/update a volume draft box preview during drag creation, with a live
       * dimensions readout (L × W × H and m³) so the user sees what they're
       * defining before committing.
       */
      setVolumeDraft(box) {
        if (this._volumeDraft) {
          this._volumeDraft.traverse((o) => {
            if (o instanceof THREE6__namespace.Sprite) {
              const mat = o.material;
              mat.map?.dispose();
              mat.dispose();
            } else if (o instanceof THREE6__namespace.Mesh || o instanceof THREE6__namespace.LineSegments) {
              o.geometry.dispose();
              o.material.dispose();
            }
          });
          this.group.remove(this._volumeDraft);
          this._volumeDraft = null;
        }
        if (!box || box.isEmpty()) return;
        const draftGroup = new THREE6__namespace.Group();
        const center = new THREE6__namespace.Vector3();
        const size = new THREE6__namespace.Vector3();
        box.getCenter(center);
        box.getSize(size);
        const c = new THREE6__namespace.Color(COLORS.volume);
        const fillGeo = new THREE6__namespace.BoxGeometry(1, 1, 1);
        const fillMat = new THREE6__namespace.MeshBasicMaterial({
          color: c,
          opacity: 0.1,
          transparent: true,
          depthWrite: false,
          depthTest: false
        });
        const fill = new THREE6__namespace.Mesh(fillGeo, fillMat);
        fill.position.copy(center);
        fill.scale.copy(size);
        fill.renderOrder = 1;
        draftGroup.add(fill);
        const edgesGeo = new THREE6__namespace.EdgesGeometry(new THREE6__namespace.BoxGeometry(1, 1, 1));
        const edgesMat = new THREE6__namespace.LineBasicMaterial({ color: c, depthTest: false, transparent: true, opacity: 0.6 });
        const edges = new THREE6__namespace.LineSegments(edgesGeo, edgesMat);
        edges.position.copy(center);
        edges.scale.copy(size);
        edges.renderOrder = 2;
        draftGroup.add(edges);
        const n3 = (v) => formatNumber(v, 2, this.numberLocale);
        const dims = `${n3(size.x)} \xD7 ${n3(size.y)} \xD7 ${n3(size.z)} m \xB7 ${formatVolume(size.x * size.y * size.z, this.numberLocale)}`;
        const label = this.makeTextSprite(dims, COLORS.volume);
        label.position.copy(center).add(new THREE6__namespace.Vector3(0, 0, size.z / 2));
        label.center.set(0.5, -0.35);
        draftGroup.add(label);
        this.group.add(draftGroup);
        this._volumeDraft = draftGroup;
      }
      /** Create a volume measurement from a drag-defined box */
      addVolumeMeasurement(box) {
        this.setVolumeDraft(null);
        this.clearSnap();
        const size = new THREE6__namespace.Vector3();
        box.getSize(size);
        const volume = size.x * size.y * size.z;
        if (volume <= 0) return null;
        const id = nextId();
        const m = {
          id,
          type: "volume",
          label: `Volume ${_idCounter}`,
          points: [],
          // Not used for box-based volumes
          value: volume,
          box: {
            min: [box.min.x, box.min.y, box.min.z],
            max: [box.max.x, box.max.y, box.max.z]
          },
          color: COLORS.volume,
          visible: true,
          selected: false
        };
        const objects = this.buildVolumeBoxObjects(m, box);
        this.measurements.set(m.id, { data: m, objects });
        this.emit();
        return m;
      }
      buildVolumeBoxObjects(m, box) {
        const objects = [];
        const color = new THREE6__namespace.Color(m.color);
        const center = new THREE6__namespace.Vector3();
        const size = new THREE6__namespace.Vector3();
        box.getCenter(center);
        box.getSize(size);
        const fillGeo = new THREE6__namespace.BoxGeometry(1, 1, 1);
        const fillMat = new THREE6__namespace.MeshBasicMaterial({
          color,
          opacity: 0.12,
          transparent: true,
          depthWrite: false,
          depthTest: false
        });
        const fill = new THREE6__namespace.Mesh(fillGeo, fillMat);
        fill.position.copy(center);
        fill.scale.copy(size);
        fill.renderOrder = 1;
        this.group.add(fill);
        objects.push(fill);
        const edgesGeo = new THREE6__namespace.EdgesGeometry(new THREE6__namespace.BoxGeometry(1, 1, 1));
        const edgesMat = new THREE6__namespace.LineBasicMaterial({ color, depthTest: false });
        const edges = new THREE6__namespace.LineSegments(edgesGeo, edgesMat);
        edges.position.copy(center);
        edges.scale.copy(size);
        edges.renderOrder = 2;
        this.group.add(edges);
        objects.push(edges);
        const text = formatVolume(m.value, this.numberLocale);
        const sprite = this.makeTextSprite(text, m.color);
        sprite.position.copy(center).add(new THREE6__namespace.Vector3(0, 0, size.z / 2));
        sprite.center.set(0.5, -0.35);
        this.group.add(sprite);
        objects.push(sprite);
        return objects;
      }
      // ─── Internals ──────────────────────────────────────────────────────────────
      compute(m) {
        const pts = m.points;
        switch (m.type) {
          case "point":
            return 0;
          case "distance":
            return pts.length >= 2 ? pts[0].distanceTo(pts[1]) : 0;
          case "height":
            return pts.length >= 2 ? Math.abs(pts[1].z - pts[0].z) : 0;
          case "angle": {
            if (pts.length < 3) return 0;
            const a = pts[0].clone().sub(pts[1]).normalize();
            const b = pts[2].clone().sub(pts[1]).normalize();
            return Math.acos(Math.max(-1, Math.min(1, a.dot(b))));
          }
          case "area":
            return this.polygonArea(pts);
          case "volume":
            return this.convexVolume(pts);
          case "profile":
            return this.pathLength(pts);
          default:
            return 0;
        }
      }
      /** Total 3D length along a polyline (sum of consecutive segment lengths). */
      pathLength(pts) {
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
      polygonArea(pts) {
        if (pts.length < 3) return 0;
        const n3 = newellVector(pts);
        const len = n3.length();
        if (len === 0) return 0;
        return (Math.abs(n3.z) / len > FLOOR_NZ ? Math.abs(n3.z) : len) / 2;
      }
      convexVolume(pts) {
        const box = new THREE6__namespace.Box3();
        pts.forEach((p) => box.expandByPoint(p));
        const size = new THREE6__namespace.Vector3();
        box.getSize(size);
        return size.x * size.y * size.z;
      }
      /**
       * Vertex marker: a constant screen-size dot sprite (like a map pin, not a
       * world-sized ball) so markers stay small and precise at any zoom level.
       * `measurementSphereRadius` acts as a size multiplier (0.15 = standard).
       */
      makeVertexDot(position, color) {
        const mat = new THREE6__namespace.SpriteMaterial({
          map: this._getDotTexture(),
          color,
          sizeAttenuation: false,
          depthTest: false,
          depthWrite: false,
          transparent: true
        });
        const dot = new THREE6__namespace.Sprite(mat);
        const s = 0.016 * (this._displaySettings.measurementSphereRadius / 0.15);
        dot.scale.set(s, s, 1);
        dot.position.copy(position);
        dot.renderOrder = 2;
        return dot;
      }
      /** Cached dot texture: white disc (tinted by material color) + dark outline ring. */
      _getDotTexture() {
        if (this._dotTexture) return this._dotTexture;
        const S = 32;
        const canvas = document.createElement("canvas");
        canvas.width = S;
        canvas.height = S;
        const ctx = canvas.getContext("2d");
        const c = S / 2;
        ctx.beginPath();
        ctx.arc(c, c, 13, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(0,0,0,0.85)";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(c, c, 9, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        const tex = new THREE6__namespace.CanvasTexture(canvas);
        tex.minFilter = THREE6__namespace.LinearFilter;
        this._dotTexture = tex;
        return tex;
      }
      buildObjects(m) {
        const objects = [];
        const color = new THREE6__namespace.Color(m.color);
        const pts = m.points;
        pts.forEach((p) => {
          const dot = this.makeVertexDot(p, color);
          this.group.add(dot);
          objects.push(dot);
        });
        if (m.type === "area") {
          for (const o of this.makeHatch(pts, color)) {
            this.group.add(o);
            objects.push(o);
          }
        }
        if (pts.length >= 2) {
          const path = m.type === "height" ? [pts[0], new THREE6__namespace.Vector3(pts[0].x, pts[0].y, pts[1].z), pts[1]] : m.type === "area" && pts.length >= 3 ? [...pts, pts[0]] : pts;
          const line = this.makeLine(path, new THREE6__namespace.LineBasicMaterial({ color, depthTest: false, transparent: true }));
          line.renderOrder = 1;
          this.group.add(line);
          objects.push(line);
        }
        if (m.value !== void 0) {
          let text = "";
          switch (m.type) {
            case "distance":
              text = formatLength(m.value, this.numberLocale);
              break;
            case "height":
              text = formatLength(m.value, this.numberLocale);
              break;
            case "profile":
              text = formatLength(m.value, this.numberLocale);
              break;
            case "area":
              text = formatArea(m.value, this.numberLocale);
              break;
            case "angle":
              text = formatAngle(m.value, this.numberLocale);
              break;
            case "volume":
              text = formatVolume(m.value, this.numberLocale);
              break;
            case "point": {
              const p = pts[0];
              const n3 = (v) => formatNumber(v, 2, this.numberLocale);
              text = `${n3(p.x)}; ${n3(p.y)}; ${n3(p.z)}`;
              break;
            }
          }
          if (text) {
            const anchor = this.labelAnchor(m);
            const onLine = m.type === "distance" || m.type === "height";
            const sprite = this.makeTextSprite(text, m.color);
            sprite.position.copy(anchor);
            if (!onLine) sprite.center.set(0.5, -0.35);
            this.group.add(sprite);
            objects.push(sprite);
          }
        }
        return objects;
      }
      /** World anchor for a measurement's label. */
      labelAnchor(m) {
        const pts = m.points;
        if (m.type === "height" && pts.length >= 2) {
          return new THREE6__namespace.Vector3(pts[0].x, pts[0].y, (pts[0].z + pts[1].z) / 2);
        }
        if (m.type === "angle" && pts.length >= 2) return pts[1].clone();
        const mid = new THREE6__namespace.Vector3();
        for (const p of pts) mid.add(p);
        return mid.divideScalar(Math.max(pts.length, 1));
      }
      /**
       * Value label: constant screen-size sprite (`sizeAttenuation:false`) so it is
       * equally readable on a 5 m room and a 500 m site. Monospaced white text on a
       * dark card with the measurement color as border; the card width fits the
       * text so labels stay compact. `measurementLabelScale` multiplies the size.
       */
      makeTextSprite(text, color) {
        const FONT = "bold 52px Consolas, 'Cascadia Mono', 'Courier New', monospace";
        const H = 96;
        const PAD = 28;
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        ctx.font = FONT;
        const W = Math.ceil(ctx.measureText(text).width) + PAD * 2;
        canvas.width = W;
        canvas.height = H;
        ctx.font = FONT;
        ctx.beginPath();
        ctx.roundRect(3, 3, W - 6, H - 6, 14);
        ctx.fillStyle = "rgba(10,10,12,0.88)";
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text, W / 2, H / 2 + 2);
        const tex = new THREE6__namespace.CanvasTexture(canvas);
        tex.minFilter = THREE6__namespace.LinearFilter;
        const sprite = new THREE6__namespace.Sprite(new THREE6__namespace.SpriteMaterial({
          map: tex,
          transparent: true,
          sizeAttenuation: false,
          // constant on-screen size at any zoom
          depthTest: false,
          depthWrite: false
        }));
        const ls = this._displaySettings.measurementLabelScale;
        const spriteH = 0.0375 * ls;
        sprite.scale.set(spriteH * (W / H), spriteH, 1);
        sprite.renderOrder = 4;
        return sprite;
      }
      rebuildPreview() {
        this.clearPreview();
        if (!this.activeMeasurement || this.activeMeasurement.points.length < 1) return;
        this.previewLine = this.makeLine(this.activeMeasurement.points, new THREE6__namespace.LineBasicMaterial({
          color: new THREE6__namespace.Color(this.activeMeasurement.color),
          depthTest: false,
          transparent: true,
          opacity: 0.7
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
      makeLine(pts, material) {
        const origin = pts[0];
        const line = new THREE6__namespace.Line(new THREE6__namespace.BufferGeometry().setFromPoints(pts.map((p) => p.clone().sub(origin))), material);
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
      makeHatch(pts, color) {
        if (pts.length < 3) return [];
        const origin = pts[0];
        const rel = pts.map((p) => p.clone().sub(origin));
        const n3 = newellVector(pts);
        if (n3.lengthSq() < 1e-12) return [];
        n3.normalize();
        const floor = Math.abs(n3.z) > FLOOR_NZ;
        if (floor && n3.z < 0) n3.negate();
        const u = (floor ? new THREE6__namespace.Vector3(1, 0, 0).addScaledVector(n3, -n3.x) : new THREE6__namespace.Vector3(0, 0, 1).cross(n3)).normalize();
        const v = n3.clone().cross(u);
        const flat = rel.map((p) => new THREE6__namespace.Vector2(p.dot(u), p.dot(v)));
        const fillGeo = new THREE6__namespace.BufferGeometry().setFromPoints(rel);
        fillGeo.setIndex(THREE6__namespace.ShapeUtils.triangulateShape(flat, []).flat());
        const fill = new THREE6__namespace.Mesh(fillGeo, new THREE6__namespace.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.12,
          side: THREE6__namespace.DoubleSide,
          depthTest: false,
          depthWrite: false
        }));
        fill.renderOrder = 0.5;
        const st = flat.map((q) => [(q.x + q.y) * Math.SQRT1_2, (q.y - q.x) * Math.SQRT1_2]);
        const box = new THREE6__namespace.Box2().setFromPoints(flat);
        const step = 2 ** Math.round(Math.log2(box.min.distanceTo(box.max) / 20));
        const ts = st.map((p) => p[1]);
        const tMax = Math.max(...ts);
        const seg = [];
        for (let k = Math.ceil(Math.min(...ts) / step); k * step < tMax; k++) {
          const t = k * step;
          const hits = [];
          st.forEach(([s0, t0], i) => {
            const j = (i + 1) % st.length;
            const [s1, t1] = st[j];
            if (t0 <= t !== t1 <= t) {
              const f = (t - t0) / (t1 - t0);
              hits.push({ s: s0 + (s1 - s0) * f, p: rel[i].clone().lerp(rel[j], f) });
            }
          });
          hits.sort((a, b) => a.s - b.s);
          for (let i = 0; i + 1 < hits.length; i += 2) seg.push(hits[i].p, hits[i + 1].p);
        }
        const hatch = new THREE6__namespace.LineSegments(new THREE6__namespace.BufferGeometry().setFromPoints(seg), new THREE6__namespace.LineBasicMaterial({
          color,
          transparent: true,
          opacity: 0.85,
          depthTest: false,
          depthWrite: false
        }));
        hatch.renderOrder = 0.75;
        fill.position.copy(origin);
        hatch.position.copy(origin);
        return [fill, hatch];
      }
      clearPreview() {
        if (this.previewLine) {
          this.previewLine.geometry.dispose();
          this.previewLine.material.dispose();
          this.group.remove(this.previewLine);
          this.previewLine = null;
        }
      }
      rename(id, name) {
        const entry = this.measurements.get(id);
        if (!entry) return;
        entry.data.label = name;
        this.emit();
      }
      remove(id) {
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
        this.onChange = void 0;
        this.listeners.clear();
        this.clearAll();
        this.clearPreview();
        this.clearSnap();
        this._crossTexture?.dispose();
        this._crossTexture = void 0;
        this._dotTexture?.dispose();
        this._dotTexture = void 0;
        this.scene.remove(this.group);
      }
    };
    PANNELLUM = "https://cdn.jsdelivr.net/npm/pannellum@2.5.6/build";
    PSV = "https://cdn.jsdelivr.net/npm/@photo-sphere-viewer/core@5";
    CDN = {
      pannellumJs: `${PANNELLUM}/pannellum.js`,
      pannellumCss: `${PANNELLUM}/pannellum.css`,
      /** jsDelivr's `+esm` build inlines PSV's own three, so it never meets the viewer's. */
      psvEsm: `${PSV}/+esm`,
      psvCss: `${PSV}/index.css`,
      mp4Muxer: "https://cdn.jsdelivr.net/npm/mp4-muxer@5/+esm"
    };
    exports.ASSET_PATHS = {
      pannellumJs: "pannellum/pannellum.js",
      pannellumCss: "pannellum/pannellum.css",
      psvEsm: "psv/core.mjs",
      psvCss: "psv/core.css",
      mp4Muxer: "mp4-muxer.mjs"
    };
    base = null;
    warnedEmpty = false;
    VIEW_DIRECTIONS = {
      top: { pos: new THREE6__namespace.Vector3(0, 0, 1), up: new THREE6__namespace.Vector3(0, 1, 0) },
      front: { pos: new THREE6__namespace.Vector3(0, -1, 0), up: new THREE6__namespace.Vector3(0, 0, 1) },
      side: { pos: new THREE6__namespace.Vector3(1, 0, 0), up: new THREE6__namespace.Vector3(0, 0, 1) },
      back: { pos: new THREE6__namespace.Vector3(0, 1, 0), up: new THREE6__namespace.Vector3(0, 0, 1) },
      custom: { pos: new THREE6__namespace.Vector3(0, 0, 1), up: new THREE6__namespace.Vector3(0, 1, 0) }
    };
    _muxerPromise = null;
    exports.ExportManager = class _ExportManager {
      sceneManager;
      constructor(sceneManager) {
        this.sceneManager = sceneManager;
      }
      /**
       * Record a camera animation to an MP4 Blob by rendering **frame by frame** at a
       * fixed resolution (default 1920×1080) and encoding with WebCodecs (exact
       * per-frame timestamps → no stutter, high bitrate → not over-compressed).
       * Rendering is deterministic (not real-time), so it's smooth regardless of how
       * long each frame takes. Requires WebCodecs (Chrome/Edge).
       */
      async recordAnimation(opts) {
        const {
          sampleCamera,
          durationSec,
          fps = 30,
          width = 1920,
          height = 1080,
          background = "current",
          bitrate = 12e6,
          onProgress
        } = opts;
        const w = window;
        if (typeof w.VideoEncoder === "undefined" || typeof w.VideoFrame === "undefined") {
          throw new Error("This browser doesn't support WebCodecs video recording \u2014 try Chrome or Edge.");
        }
        const { renderer, scene } = this.sceneManager;
        const potree = this.sceneManager.potree;
        const muxMod = await loadMp4Muxer();
        const Muxer = muxMod.Muxer ?? muxMod.default?.Muxer;
        const ArrayBufferTarget = muxMod.ArrayBufferTarget ?? muxMod.default?.ArrayBufferTarget;
        const muxer = new Muxer({
          target: new ArrayBufferTarget(),
          video: { codec: "avc", width, height },
          fastStart: "in-memory"
        });
        const encoder = new w.VideoEncoder({
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
          error: (e) => console.error("[recordAnimation]", e)
        });
        encoder.configure({
          codec: "avc1.640028",
          width,
          height,
          bitrate,
          framerate: fps,
          avc: { format: "avc" }
        });
        const prevSize = new THREE6__namespace.Vector2();
        renderer.getSize(prevSize);
        const prevPR = renderer.getPixelRatio();
        const prevBg = scene.background;
        renderer.setPixelRatio(1);
        renderer.setSize(width, height, false);
        if (background === "white") scene.background = new THREE6__namespace.Color(16777215);
        else if (background === "black") scene.background = new THREE6__namespace.Color(0);
        else if (background === "transparent") scene.background = null;
        const rt = new THREE6__namespace.WebGLRenderTarget(width, height, {
          format: THREE6__namespace.RGBAFormat,
          minFilter: THREE6__namespace.LinearFilter,
          magFilter: THREE6__namespace.LinearFilter
        });
        const c2d = document.createElement("canvas");
        c2d.width = width;
        c2d.height = height;
        const ctx = c2d.getContext("2d");
        const pixels = new Uint8Array(width * height * 4);
        const frameDur = Math.round(1e6 / fps);
        const total = Math.max(1, Math.round(durationSec * fps));
        try {
          for (let f = 0; f < total; f++) {
            sampleCamera(f / fps);
            const cam = this.sceneManager.camera;
            if (potree && this.sceneManager.pointClouds.length > 0) {
              potree.updatePointClouds(this.sceneManager.pointClouds, cam, renderer);
            }
            renderer.setRenderTarget(rt);
            renderer.clear();
            renderer.render(scene, cam);
            renderer.setRenderTarget(null);
            renderer.readRenderTargetPixels(rt, 0, 0, width, height, pixels);
            ctx.putImageData(new ImageData(_ExportManager.flipY(pixels, width, height), width, height), 0, 0);
            const frame = new w.VideoFrame(c2d, { timestamp: f * frameDur, duration: frameDur });
            encoder.encode(frame, { keyFrame: f % (fps * 2) === 0 });
            frame.close();
            onProgress?.((f + 1) / total);
            if (encoder.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 0));
          }
          await encoder.flush();
          muxer.finalize();
          return new Blob([muxer.target.buffer], { type: "video/mp4" });
        } finally {
          try {
            encoder.close();
          } catch {
          }
          renderer.setRenderTarget(null);
          renderer.setPixelRatio(prevPR);
          renderer.setSize(prevSize.x, prevSize.y, false);
          scene.background = prevBg;
          rt.dispose();
        }
      }
      /**
       * Flip a bottom-up WebGL pixel buffer into top-down image order.
       * `readRenderTargetPixels` returns rows starting at the bottom of the frame;
       * ImageData / canvas expect the top row first.
       */
      static flipY(pixels, width, height) {
        const flipped = new Uint8ClampedArray(width * height * 4);
        const row = width * 4;
        for (let y = 0; y < height; y++) {
          const src = (height - 1 - y) * row;
          flipped.set(pixels.subarray(src, src + row), y * row);
        }
        return flipped;
      }
      /** World-space bounds of the loaded point clouds (potree octrees aren't Meshes). */
      cloudBounds() {
        const box = new THREE6__namespace.Box3();
        for (const pc of this.sceneManager.pointClouds) {
          const g = pc.pcoGeometry;
          const tb = g?.tightBoundingBox ?? g?.boundingBox ?? pc.boundingBox;
          const off = g?.offset;
          if (tb) {
            const wb = tb.clone();
            if (off) {
              wb.min.add(off);
              wb.max.add(off);
            }
            box.union(wb);
          } else {
            try {
              box.expandByObject(pc);
            } catch {
            }
          }
        }
        return box;
      }
      /**
       * Capture a view to an image data URL. `view: "current"` snapshots exactly what
       * the user sees (the live camera); the other views render an orthographic shot
       * framed to the cloud bounds.
       */
      async capture(options) {
        const { view, scale, background, format, quality = 0.95 } = options;
        const { scene, renderer } = this.sceneManager;
        const potree = this.sceneManager.potree;
        const baseW = renderer.domElement.width;
        const baseH = renderer.domElement.height;
        const maxDim = renderer.capabilities.maxTextureSize || 4096;
        const outW = Math.max(1, Math.min(Math.round(baseW * scale), maxDim));
        const outH = Math.max(1, Math.min(Math.round(baseH * scale), maxDim));
        const aspect = outW / outH;
        let camera;
        if (view === "current") {
          const cam = this.sceneManager.camera.clone();
          cam.aspect = aspect;
          cam.updateProjectionMatrix();
          camera = cam;
        } else {
          const box = this.cloudBounds();
          const size = new THREE6__namespace.Vector3();
          const center = new THREE6__namespace.Vector3();
          box.getSize(size);
          box.getCenter(center);
          const maxExt = Math.max(size.x, size.y, size.z, 1);
          const dir = VIEW_DIRECTIONS[view] ?? VIEW_DIRECTIONS.top;
          const halfH = maxExt * 0.6;
          const halfW = halfH * aspect;
          const ortho = new THREE6__namespace.OrthographicCamera(-halfW, halfW, halfH, -halfH, 0.01, maxExt * 10 + 1e4);
          ortho.position.copy(center).addScaledVector(dir.pos, maxExt * 2);
          ortho.up.copy(dir.up);
          ortho.lookAt(center);
          ortho.updateMatrixWorld();
          camera = ortho;
        }
        const rt = new THREE6__namespace.WebGLRenderTarget(outW, outH, {
          minFilter: THREE6__namespace.LinearFilter,
          magFilter: THREE6__namespace.LinearFilter,
          format: THREE6__namespace.RGBAFormat
        });
        const prevBg = scene.background;
        if (background === "white") scene.background = new THREE6__namespace.Color(16777215);
        else if (background === "black") scene.background = new THREE6__namespace.Color(0);
        else scene.background = null;
        if (potree && this.sceneManager.pointClouds.length > 0) {
          potree.updatePointClouds(this.sceneManager.pointClouds, camera, renderer);
        }
        renderer.setRenderTarget(rt);
        renderer.clear();
        renderer.render(scene, camera);
        renderer.setRenderTarget(null);
        scene.background = prevBg;
        const pixels = new Uint8Array(outW * outH * 4);
        renderer.readRenderTargetPixels(rt, 0, 0, outW, outH, pixels);
        rt.dispose();
        const flipped = _ExportManager.flipY(pixels, outW, outH);
        const canvas = document.createElement("canvas");
        canvas.width = outW;
        canvas.height = outH;
        canvas.getContext("2d").putImageData(new ImageData(flipped, outW, outH), 0, 0);
        const mime = format === "jpeg" ? "image/jpeg" : "image/png";
        return canvas.toDataURL(mime, quality);
      }
      /** Download a data URL as a file */
      static download(dataUrl, filename) {
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = filename;
        a.click();
      }
    };
    ARROW_PX = 52;
    AXIS_COLOR = {
      x: 15680580,
      y: 2278750,
      z: 3900150
    };
    HANDLE_HOVER_COLOR = 16777215;
    HANDLE_DRAG_COLOR = 16347926;
    FaceHandleController = class {
      scene;
      camera;
      domElement;
      handles = [];
      box = null;
      onChange = null;
      drag = null;
      hoveredHandle = null;
      raycaster = new THREE6__namespace.Raycaster();
      group;
      disposed = false;
      /** Orientation of the box (full 3-axis rotation). */
      _quaternion = new THREE6__namespace.Quaternion();
      constructor(scene, camera, domElement) {
        this.scene = scene;
        this.camera = camera;
        this.domElement = domElement;
        this.group = new THREE6__namespace.Group();
        this.group.name = "face-handles";
        this.scene.add(this.group);
        this.createHandles();
        fitEachFrame(this.group, () => this.fitToScreen());
      }
      // Shared arrow geometries for all 6 handles — each disposed once in dispose().
      // Local space: arrow points along +Y, base at the origin (mounted on the face),
      // one unit long — scaled to ARROW_PX on screen.
      shaftGeometry = new THREE6__namespace.CylinderGeometry(0.035, 0.035, 0.6, 8).translate(0, 0.3, 0);
      coneGeometry = new THREE6__namespace.ConeGeometry(0.15, 0.4, 16).translate(0, 0.8, 0);
      grabGeometry = new THREE6__namespace.SphereGeometry(0.5, 8, 6).translate(0, 0.55, 0);
      /** One invisible material shared by all grab spheres. */
      grabMaterial = new THREE6__namespace.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthTest: false,
        depthWrite: false
      });
      createHandles() {
        const axes = ["x", "y", "z"];
        const signs = [1, -1];
        const UP = new THREE6__namespace.Vector3(0, 1, 0);
        for (const axis of axes) {
          for (const sign of signs) {
            const material = new THREE6__namespace.MeshBasicMaterial({
              color: AXIS_COLOR[axis],
              transparent: true,
              opacity: 0.95,
              depthTest: false
            });
            const shaft = new THREE6__namespace.Mesh(this.shaftGeometry, material);
            const cone = new THREE6__namespace.Mesh(this.coneGeometry, material);
            const grab = new THREE6__namespace.Mesh(this.grabGeometry, this.grabMaterial);
            shaft.renderOrder = cone.renderOrder = 10;
            const arrow = new THREE6__namespace.Group();
            arrow.add(shaft, cone, grab);
            arrow.visible = false;
            arrow.userData = { faceHandle: true, axis, sign };
            const dir = new THREE6__namespace.Vector3(
              axis === "x" ? sign : 0,
              axis === "y" ? sign : 0,
              axis === "z" ? sign : 0
            );
            const localQuat = new THREE6__namespace.Quaternion().setFromUnitVectors(UP, dir);
            this.group.add(arrow);
            this.handles.push({
              group: arrow,
              material,
              grab,
              localQuat,
              axis,
              sign,
              base: new THREE6__namespace.Vector3(),
              dir: new THREE6__namespace.Vector3()
            });
          }
        }
      }
      attach(box, onChange) {
        this.box = box;
        this.onChange = onChange;
        this.updatePositions();
        for (const h of this.handles) h.group.visible = true;
      }
      /** Set the box's orientation (full 3-axis) so handles follow it. */
      setQuaternion(q) {
        this._quaternion.copy(q);
        if (this.box) this.updatePositions();
      }
      detach() {
        this.box = null;
        this.onChange = null;
        this.drag = null;
        this.hoveredHandle = null;
        for (const h of this.handles) h.group.visible = false;
      }
      isAttached() {
        return this.box !== null;
      }
      /** Show/hide the whole handle group without detaching (keeps box binding). */
      setGroupVisible(visible) {
        this.group.visible = visible;
      }
      isDragging() {
        return this.drag !== null;
      }
      getHandleMeshes() {
        return this.handles.map((h) => h.grab);
      }
      /** Mount each arrow on its face of the current box (size: see fitToScreen). */
      updatePositions() {
        if (!this.box) return;
        const center = new THREE6__namespace.Vector3();
        this.box.getCenter(center);
        for (const h of this.handles) {
          const offset = new THREE6__namespace.Vector3();
          offset[h.axis] = (h.sign === 1 ? this.box.max : this.box.min)[h.axis] - center[h.axis];
          h.base.copy(offset.applyQuaternion(this._quaternion)).add(center);
          h.dir.set(0, 0, 0);
          h.dir[h.axis] = h.sign;
          h.dir.applyQuaternion(this._quaternion);
          h.group.quaternion.copy(this._quaternion).multiply(h.localQuat);
        }
        this.fitToScreen();
      }
      /**
       * One size on screen, whatever the box: sized to the box diagonal, the
       * arrows grew with every resize and turned into blobs on a room-sized box.
       * Each arrow stands a few pixels off its face, pointing outward.
       */
      fitToScreen() {
        if (!this.box) return;
        const heightPx = this.domElement.clientHeight;
        for (const h of this.handles) {
          const scale = ARROW_PX * worldPerPixel(this.camera, h.base, heightPx);
          h.group.scale.setScalar(scale);
          h.group.position.copy(h.base).addScaledVector(h.dir, scale * 0.12);
        }
      }
      /**
       * Try to start a drag. Call on pointerdown.
       * Returns true if a handle was grabbed (caller should disable orbit controls).
       */
      onPointerDown(clientX, clientY) {
        if (!this.box) return false;
        const handle = this.hitTest(clientX, clientY);
        if (!handle) return false;
        const cameraDir = new THREE6__namespace.Vector3();
        this.camera.getWorldDirection(cameraDir);
        const plane = new THREE6__namespace.Plane().setFromNormalAndCoplanarPoint(
          cameraDir.negate(),
          handle.group.position.clone()
        );
        this.setRaycasterFromClient(clientX, clientY);
        const startIntersect = new THREE6__namespace.Vector3();
        if (!this.raycaster.ray.intersectPlane(plane, startIntersect)) return false;
        const startCenter = new THREE6__namespace.Vector3();
        const startSize = new THREE6__namespace.Vector3();
        this.box.getCenter(startCenter);
        this.box.getSize(startSize);
        this.drag = {
          handle,
          plane,
          startIntersect,
          startCenter,
          startSize,
          worldAxis: this.worldAxisFor(handle.axis)
        };
        this.setHandleColor(handle, HANDLE_DRAG_COLOR);
        return true;
      }
      /** World-space unit vector for a box-local face axis, rotated by the box orientation. */
      worldAxisFor(axis) {
        const local = new THREE6__namespace.Vector3(
          axis === "x" ? 1 : 0,
          axis === "y" ? 1 : 0,
          axis === "z" ? 1 : 0
        );
        return local.applyQuaternion(this._quaternion);
      }
      /** Update the box during a drag. Call on pointermove. */
      onPointerMove(clientX, clientY) {
        if (!this.drag || !this.box) return;
        this.setRaycasterFromClient(clientX, clientY);
        const currentIntersect = new THREE6__namespace.Vector3();
        if (!this.raycaster.ray.intersectPlane(this.drag.plane, currentIntersect)) return;
        const axis = this.drag.handle.axis;
        const s = this.drag.handle.sign;
        const worldDelta = currentIntersect.clone().sub(this.drag.startIntersect);
        const delta = worldDelta.dot(this.drag.worldAxis);
        const MIN_SIZE = 0.1;
        const startSizeA = this.drag.startSize[axis];
        const newSizeA = Math.max(MIN_SIZE, startSizeA + s * delta);
        const grow = newSizeA - startSizeA;
        const center = this.drag.startCenter.clone().addScaledVector(this.drag.worldAxis, s * grow / 2);
        const size = this.drag.startSize.clone();
        size[axis] = newSizeA;
        const half = size.clone().multiplyScalar(0.5);
        this.box.min.copy(center).sub(half);
        this.box.max.copy(center).add(half);
        this.updatePositions();
        this.onChange?.(this.box);
      }
      /** End the drag. Call on pointerup. */
      onPointerUp() {
        if (this.drag) {
          this.setHandleColor(this.drag.handle, AXIS_COLOR[this.drag.handle.axis]);
          this.drag = null;
        }
      }
      /** Update hover highlight. Call on pointermove when not dragging. */
      updateHover(clientX, clientY) {
        if (this.drag || !this.box) return;
        const hit = this.hitTest(clientX, clientY);
        if (hit !== this.hoveredHandle) {
          if (this.hoveredHandle) {
            this.setHandleColor(this.hoveredHandle, AXIS_COLOR[this.hoveredHandle.axis]);
          }
          this.hoveredHandle = hit;
          if (hit) {
            this.setHandleColor(hit, HANDLE_HOVER_COLOR);
          }
        }
      }
      dispose() {
        if (this.disposed) return;
        this.disposed = true;
        this.shaftGeometry.dispose();
        this.coneGeometry.dispose();
        this.grabGeometry.dispose();
        this.grabMaterial.dispose();
        for (const h of this.handles) {
          h.material.dispose();
        }
        this.scene.remove(this.group);
      }
      hitTest(clientX, clientY) {
        if (!this.box) return null;
        this.setRaycasterFromClient(clientX, clientY);
        const grabs = this.handles.filter((h) => h.group.visible).map((h) => h.grab);
        const intersects = this.raycaster.intersectObjects(grabs);
        if (intersects.length === 0) return null;
        const hit = intersects[0].object;
        return this.handles.find((h) => h.grab === hit) ?? null;
      }
      setRaycasterFromClient(clientX, clientY) {
        const rect = this.domElement.getBoundingClientRect();
        const nx = (clientX - rect.left) / rect.width * 2 - 1;
        const ny = -((clientY - rect.top) / rect.height) * 2 + 1;
        this.raycaster.setFromCamera(new THREE6__namespace.Vector2(nx, ny), this.camera);
      }
      setHandleColor(handle, color) {
        handle.material.color.setHex(color);
      }
    };
    RING_RADIUS_PX = 130;
    RING_COLOR = {
      x: 15680580,
      y: 2278750,
      z: 3900150
    };
    RING_HOVER_COLOR = 16777215;
    RING_DRAG_COLOR = 16347926;
    RotationRingController = class {
      scene;
      camera;
      domElement;
      group;
      rings = [];
      raycaster = new THREE6__namespace.Raycaster();
      drag = null;
      hovered = null;
      onRotate = null;
      center = new THREE6__namespace.Vector3();
      quaternion = new THREE6__namespace.Quaternion();
      attached = false;
      constructor(scene, camera, domElement) {
        this.scene = scene;
        this.camera = camera;
        this.domElement = domElement;
        this.group = new THREE6__namespace.Group();
        this.group.name = "clip-rotation-rings";
        this.group.visible = false;
        this.scene.add(this.group);
        this.buildRings();
        fitEachFrame(this.group, () => {
          const px = worldPerPixel(this.camera, this.center, this.domElement.clientHeight);
          this.group.scale.setScalar(RING_RADIUS_PX * px);
        });
      }
      buildRings() {
        const arcGeo = new THREE6__namespace.TorusGeometry(1, 0.012, 8, 48, Math.PI / 2);
        const pickGeo = new THREE6__namespace.TorusGeometry(1, 0.1, 8, 24, Math.PI / 2);
        const cycle = new THREE6__namespace.Quaternion().setFromAxisAngle(
          new THREE6__namespace.Vector3(1, 1, 1).normalize(),
          2 * Math.PI / 3
        );
        const orientations = [
          { axis: "z", q: new THREE6__namespace.Quaternion() },
          // XY plane: +X→+Y
          { axis: "x", q: cycle.clone() },
          // YZ plane: +Y→+Z
          { axis: "y", q: cycle.clone().multiply(cycle) }
          // ZX plane: +Z→+X
        ];
        for (const { axis, q } of orientations) {
          const material = new THREE6__namespace.MeshBasicMaterial({
            color: RING_COLOR[axis],
            depthTest: false,
            depthWrite: false,
            transparent: true,
            opacity: 0.95
          });
          const arc = new THREE6__namespace.Mesh(arcGeo, material);
          arc.quaternion.copy(q);
          arc.renderOrder = 6;
          const picker = new THREE6__namespace.Mesh(pickGeo, new THREE6__namespace.MeshBasicMaterial({
            visible: true,
            transparent: true,
            opacity: 0,
            depthTest: false,
            depthWrite: false
          }));
          picker.quaternion.copy(q);
          picker.userData.ringAxis = axis;
          this.group.add(arc, picker);
          this.rings.push({ axis, arc, picker, material });
        }
      }
      /** Show the rings on a box and receive the new orientation while dragging. */
      attach(box, quaternion, onRotate) {
        this.onRotate = onRotate;
        this.attached = true;
        this.group.visible = true;
        this.updatePose(box, quaternion);
      }
      detach() {
        this.attached = false;
        this.group.visible = false;
        this.drag = null;
        this.onRotate = null;
        this.setHover(null);
      }
      isAttached() {
        return this.attached;
      }
      isDragging() {
        return this.drag !== null;
      }
      /** Show/hide without detaching (outline toggle). */
      setGroupVisible(visible) {
        this.group.visible = visible && this.attached;
      }
      /** Follow the box: center and orientation (the radius is set per frame). */
      updatePose(box, quaternion) {
        box.getCenter(this.center);
        this.quaternion.copy(quaternion);
        this.group.position.copy(this.center);
        this.group.quaternion.copy(quaternion);
      }
      /** Try to start a rotation drag. Returns true if an arc was grabbed. */
      onPointerDown(clientX, clientY) {
        if (!this.attached || !this.group.visible) return false;
        const ring = this.hitTest(clientX, clientY);
        if (!ring) return false;
        const local = new THREE6__namespace.Vector3(
          ring.axis === "x" ? 1 : 0,
          ring.axis === "y" ? 1 : 0,
          ring.axis === "z" ? 1 : 0
        );
        const worldAxis = local.applyQuaternion(this.quaternion).normalize();
        const plane = new THREE6__namespace.Plane().setFromNormalAndCoplanarPoint(worldAxis, this.center);
        this.setRay(clientX, clientY);
        const hit = new THREE6__namespace.Vector3();
        if (!this.raycaster.ray.intersectPlane(plane, hit)) return false;
        this.drag = {
          axis: ring.axis,
          plane,
          worldAxis,
          startVec: hit.sub(this.center).normalize(),
          startQuat: this.quaternion.clone(),
          center: this.center.clone()
        };
        ring.material.color.setHex(RING_DRAG_COLOR);
        return true;
      }
      /** Rotate while dragging: signed angle between start and current plane vector. */
      onPointerMove(clientX, clientY) {
        if (!this.drag) return;
        this.setRay(clientX, clientY);
        const hit = new THREE6__namespace.Vector3();
        if (!this.raycaster.ray.intersectPlane(this.drag.plane, hit)) return;
        const cur = hit.sub(this.drag.center).normalize();
        const angle = Math.atan2(
          new THREE6__namespace.Vector3().crossVectors(this.drag.startVec, cur).dot(this.drag.worldAxis),
          this.drag.startVec.dot(cur)
        );
        const q = new THREE6__namespace.Quaternion().setFromAxisAngle(this.drag.worldAxis, angle).multiply(this.drag.startQuat);
        this.onRotate?.(q);
      }
      onPointerUp() {
        if (!this.drag) return;
        const ring = this.rings.find((r) => r.axis === this.drag.axis);
        ring?.material.color.setHex(RING_COLOR[this.drag.axis]);
        this.drag = null;
      }
      /** Hover highlight. Call on pointermove when not dragging. */
      updateHover(clientX, clientY) {
        if (this.drag || !this.attached || !this.group.visible) return;
        this.setHover(this.hitTest(clientX, clientY));
      }
      setHover(ring) {
        if (ring === this.hovered) return;
        if (this.hovered) this.hovered.material.color.setHex(RING_COLOR[this.hovered.axis]);
        this.hovered = ring;
        if (ring) ring.material.color.setHex(RING_HOVER_COLOR);
      }
      hitTest(clientX, clientY) {
        this.setRay(clientX, clientY);
        const pickers = this.rings.map((r) => r.picker);
        const hits = this.raycaster.intersectObjects(pickers);
        if (hits.length === 0) return null;
        const axis = hits[0].object.userData.ringAxis;
        return this.rings.find((r) => r.axis === axis) ?? null;
      }
      setRay(clientX, clientY) {
        const rect = this.domElement.getBoundingClientRect();
        const nx = (clientX - rect.left) / rect.width * 2 - 1;
        const ny = -((clientY - rect.top) / rect.height) * 2 + 1;
        this.raycaster.setFromCamera(new THREE6__namespace.Vector2(nx, ny), this.camera);
      }
      dispose() {
        this.rings[0]?.arc.geometry.dispose();
        this.rings[0]?.picker.geometry.dispose();
        for (const r of this.rings) {
          r.material.dispose();
          r.picker.material.dispose();
        }
        this.rings = [];
        this.scene.remove(this.group);
      }
    };
    _nextId = 1;
    exports.ClipManager = class {
      sm;
      entries = [];
      helpers = /* @__PURE__ */ new Map();
      fills = /* @__PURE__ */ new Map();
      draftHelper = null;
      selectedId = null;
      /** Move gizmo (translate arrows at the box center) — three.js TransformControls. */
      tcMove = null;
      pivot = null;
      /** Face-mounted resize arrows (scaling). */
      _faceHandles = null;
      /** Quarter-circle rotation arcs (custom — exact hitboxes, see RotationRingController). */
      _rotRings = null;
      /** Active transform mode for the selected box (move / scale / rotate). */
      _transformMode = "scale";
      /** Global clipping enable flag. When false, boxes stay visible but no clipping is applied. */
      _enabled = true;
      /** Whether box outlines / fills / handles render at all (off = clean screenshots). */
      _outlinesVisible = true;
      onChange;
      onSelectChange;
      constructor(sm) {
        this.sm = sm;
      }
      /** Look up a box entry by id. */
      entryOf(id) {
        return id ? this.entries.find((e) => e.id === id) : void 0;
      }
      /**
       * Remove a Box3Helper from the scene and dispose BOTH its geometry and its
       * internally-created LineBasicMaterial. Box3Helper owns its material, so
       * disposing only the geometry (the easy-to-forget half) leaks it.
       */
      disposeBox3Helper(helper) {
        if (!helper) return;
        this.sm.scene.remove(helper);
        helper.geometry.dispose();
        helper.material.dispose();
      }
      /** Remove the invisible transform pivot mesh and dispose its geometry + material. */
      disposePivot() {
        if (!this.pivot) return;
        this.sm.scene.remove(this.pivot);
        this.pivot.geometry.dispose();
        this.pivot.material.dispose();
        this.pivot = null;
      }
      /** In-flight init promise — guards against concurrent selectBox() double-init. */
      _initTcPromise = null;
      initTransformControls() {
        if (this.tcMove) return Promise.resolve();
        if (!this._initTcPromise) this._initTcPromise = this._doInitTransformControls();
        return this._initTcPromise;
      }
      async _doInitTransformControls() {
        const { TransformControls } = await import('three/examples/jsm/controls/TransformControls.js');
        const tc = new TransformControls(this.sm.camera, this.sm.renderer.domElement);
        tc.setSpace("world");
        tc.setMode("translate");
        tc.setSize(0.6);
        tc.addEventListener("change", () => this.syncFromPivot());
        tc.addEventListener("dragging-changed", (e) => {
          this.sm.controls.enabled = !e.value;
        });
        this.sm.scene.add(tc.getHelper());
        this.tcMove = tc;
        this._removePlaneHandles(tc);
        this._raiseGizmo();
      }
      /**
       * Strip the translate gizmo's two-axis PLANE quads (children named XY/YZ/XZ)
       * so only the single-axis arrows and the center handle remain — the rotation
       * arcs occupy the mid-region instead. Hiding is NOT enough: the gizmo's
       * updateMatrixWorld forces `visible = true` on every handle each frame, so
       * the quads must be REMOVED from both the visible gizmo and the invisible
       * picker trees. Names are non-unique — collect first, then remove.
       */
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      _removePlaneHandles(tc) {
        const root = tc?.getHelper?.();
        const gz = root?.children?.find((c) => c.gizmo && c.picker);
        for (const group of [gz?.gizmo?.translate, gz?.picker?.translate]) {
          if (!group?.children) continue;
          const planes = group.children.filter((c) => c.name === "XY" || c.name === "YZ" || c.name === "XZ");
          for (const p of planes) group.remove(p);
        }
      }
      /** Whether the translate gizmo is mid-drag (viewport uses this for ordering). */
      isGizmoDragging() {
        return this.tcMove?.dragging === true;
      }
      /**
       * Force the TransformControls gizmos to render on top of the point cloud.
       * The gizmos use default materials (depthTest=true, renderOrder=0) so they are
       * occluded by the dense cloud. Traverse each gizmo tree and disable depth
       * testing so the arrows/rings draw through.
       */
      _raiseGizmo() {
        const helper = this.tcMove?.getHelper?.();
        if (!helper) return;
        helper.traverse((child) => {
          if (!child.material) return;
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          for (const m of mats) {
            m.depthTest = false;
            m.depthWrite = false;
            m.transparent = true;
          }
          child.renderOrder = 5;
        });
      }
      /**
       * Build an axis-aligned box centered on the current view target, sized to sit
       * comfortably INSIDE the viewport at the current camera distance, then clamped
       * to the cloud bounds. This replaces the old behavior of spanning the whole
       * world box, which routinely extended far outside the viewport (and dwarfed
       * the resize handles). The result is always fully visible and easy to grab.
       */
      makeViewportBox(worldBox) {
        const cam = this.sm.camera;
        const target = this.sm.controls.target.clone();
        const dist = cam.position.distanceTo(target) || 1;
        const vfov = THREE6__namespace.MathUtils.degToRad(cam.fov || 50);
        const halfH = Math.tan(vfov / 2) * dist;
        const halfW = halfH * (cam.aspect || 1);
        let half = Math.min(halfH, halfW) * 0.45;
        let halfZ = half * 0.6;
        if (worldBox && !worldBox.isEmpty()) {
          const ws = new THREE6__namespace.Vector3();
          worldBox.getSize(ws);
          half = Math.min(half, ws.x * 0.5, ws.y * 0.5);
          halfZ = Math.min(halfZ, ws.z * 0.5);
          target.clamp(worldBox.min, worldBox.max);
        }
        half = Math.max(half, 0.25);
        halfZ = Math.max(halfZ, 0.15);
        return new THREE6__namespace.Box3(
          new THREE6__namespace.Vector3(target.x - half, target.y - half, target.z - halfZ),
          new THREE6__namespace.Vector3(target.x + half, target.y + half, target.z + halfZ)
        );
      }
      /**
       * Add a clip box sized to fit the current viewport (see {@link makeViewportBox}).
       * Preferred over `addBox(worldBox.clone())` for the "create default box" action.
       */
      addDefaultBox(worldBox, name) {
        return this.addBox(this.makeViewportBox(worldBox), name);
      }
      addBox(box, name) {
        const id = genId();
        const entry = {
          id,
          name: name ?? `Box ${this.entries.length + 1}`,
          box: box.clone(),
          mode: "outside",
          visible: true,
          quaternion: new THREE6__namespace.Quaternion()
        };
        this.entries.push(entry);
        this.updateHelper(entry);
        this.applyAll();
        this.onChange?.(this.getBoxes());
        return entry;
      }
      async selectBox(id) {
        this._highlightHelper(this.selectedId, false);
        this._detachHandles();
        this.disposePivot();
        this.selectedId = id;
        this.onSelectChange?.(id);
        if (!id) return;
        const entry = this.entryOf(id);
        if (!entry) return;
        await this.initTransformControls();
        const center = new THREE6__namespace.Vector3();
        const size = new THREE6__namespace.Vector3();
        entry.box.getCenter(center);
        entry.box.getSize(size);
        const geo = new THREE6__namespace.BoxGeometry(1, 1, 1);
        const mat = new THREE6__namespace.MeshBasicMaterial({ visible: false });
        this.pivot = new THREE6__namespace.Mesh(geo, mat);
        this.pivot.position.copy(center);
        this.pivot.scale.copy(size);
        this.pivot.quaternion.copy(entry.quaternion);
        this.pivot.userData.clipId = id;
        this.sm.scene.add(this.pivot);
        if (!this._faceHandles) {
          this._faceHandles = new FaceHandleController(
            this.sm.scene,
            this.sm.camera,
            this.sm.renderer.domElement
          );
        }
        if (!this._rotRings) {
          this._rotRings = new RotationRingController(
            this.sm.scene,
            this.sm.camera,
            this.sm.renderer.domElement
          );
        }
        this._showSelectionHandles();
        this._applyOutlineVisibility();
        this._highlightHelper(id, true);
      }
      /**
       * @deprecated All handle sets (move / scale / rotate) now show simultaneously
       * — there are no modes to switch. Kept as a no-op for API compatibility.
       */
      setTransformMode(_mode) {
      }
      /** @deprecated See {@link setTransformMode}. Always returns "scale". */
      getTransformMode() {
        return this._transformMode;
      }
      /** Get the face handle controller (for viewport event forwarding) */
      get faceHandles() {
        return this._faceHandles;
      }
      /** Get the rotation-ring controller (for viewport event forwarding). */
      get rotationRings() {
        return this._rotRings;
      }
      /** Attach the face-resize handles to the selected box with the sync callback. */
      _attachFaceHandles(entry) {
        if (!this._faceHandles) return;
        this._faceHandles.setQuaternion(entry.quaternion);
        this._faceHandles.attach(entry.box, () => {
          this.updateHelper(entry);
          this.applyAll();
          if (this.pivot) {
            const c = new THREE6__namespace.Vector3();
            const s = new THREE6__namespace.Vector3();
            entry.box.getCenter(c);
            entry.box.getSize(s);
            this.pivot.position.copy(c);
            this.pivot.scale.copy(s);
          }
          this._rotRings?.updatePose(entry.box, entry.quaternion);
          this.onChange?.(this.getBoxes());
        });
      }
      /**
       * Attach ALL handle sets to the selected box at once — no mode switching:
       * - translate arrows at the center (TransformControls),
       * - 6 face-mounted resize arrows (scaling),
       * - 3 quarter-circle rotation arcs whose hitboxes match the visible arcs
       *   exactly, so they cannot contend with the resize arrows.
       */
      _showSelectionHandles() {
        if (!this.pivot || !this.selectedId) return;
        const move = this.tcMove;
        const entry = this.entryOf(this.selectedId);
        if (entry) {
          if (!this._faceHandles?.isAttached()) this._attachFaceHandles(entry);
          this._faceHandles?.setGroupVisible(true);
          this._faceHandles?.updatePositions();
          this._rotRings?.attach(entry.box, entry.quaternion, (q) => {
            this.pivot?.quaternion.copy(q);
            this.syncFromPivot();
          });
          this._rotRings?.setGroupVisible(true);
        }
        if (move) {
          move.attach(this.pivot);
          move.enabled = true;
          move.showX = move.showY = move.showZ = true;
        }
        this._raiseGizmo();
      }
      /** Detach every selection handle set: translate gizmo, resize arrows, rotation arcs. */
      _detachHandles() {
        this.tcMove?.detach();
        this._faceHandles?.detach();
        this._rotRings?.detach();
      }
      /**
       * Reset a box's orientation back to axis-aligned (identity rotation). Targets
       * the given box, or the selected one when omitted.
       */
      resetRotation(id) {
        const targetId = id ?? this.selectedId;
        if (!targetId) return;
        const entry = this.entryOf(targetId);
        if (!entry) return;
        entry.quaternion.identity();
        if (this.selectedId === targetId) {
          this.pivot?.quaternion.identity();
          this._faceHandles?.setQuaternion(entry.quaternion);
          this._rotRings?.updatePose(entry.box, entry.quaternion);
        }
        this.updateHelper(entry);
        this.applyAll();
        this.onChange?.(this.getBoxes());
      }
      removeBox(id) {
        const idx = this.entries.findIndex((e) => e.id === id);
        if (idx === -1) return;
        this.entries.splice(idx, 1);
        this.disposeBox3Helper(this.helpers.get(id) ?? null);
        this.helpers.delete(id);
        const fill = this.fills.get(id);
        if (fill) {
          this.sm.scene.remove(fill);
          fill.geometry.dispose();
          fill.material.dispose();
          this.fills.delete(id);
        }
        if (this.selectedId === id) {
          this._detachHandles();
          this.disposePivot();
          this.selectedId = null;
          this.onSelectChange?.(null);
        }
        this.applyAll();
        this.onChange?.(this.getBoxes());
      }
      setBoxMode(id, mode) {
        const entry = this.entryOf(id);
        if (!entry) return;
        entry.mode = mode;
        this.applyAll();
        this.onChange?.(this.getBoxes());
      }
      /**
       * Set the clip mode for ALL boxes at once. potree-core only supports a single
       * global clip mode, so boxes must never diverge — use this instead of
       * per-box setBoxMode when changing the effective mode.
       */
      setModeAll(mode) {
        for (const entry of this.entries) {
          entry.mode = mode;
        }
        this.applyAll();
        this.onChange?.(this.getBoxes());
      }
      /**
       * Globally enable/disable clipping without removing any boxes. When disabled,
       * boxes remain visible as wireframes/fills but no actual clipping is applied.
       */
      setEnabled(enabled) {
        this._enabled = enabled;
        this.applyAll();
        this.onChange?.(this.getBoxes());
      }
      isEnabled() {
        return this._enabled;
      }
      /**
       * Whether a world-space point survives the current clipping (i.e. is part of
       * the kept/visible region). Used to cull out-of-bounds panorama markers and to
       * reject picks on clipped-away points. Returns true when clipping is off or
       * there are no visible boxes.
       */
      isPointVisible(p) {
        if (!this._enabled) return true;
        const visible = this.entries.filter((e) => e.visible);
        if (visible.length === 0) return true;
        const insideAny = visible.some((e) => this._pointInBox(p, e));
        return visible[0].mode === "outside" ? insideAny : !insideAny;
      }
      /** Point-in-(rotated)-box test using the entry's center, size and quaternion. */
      _pointInBox(p, entry) {
        const center = new THREE6__namespace.Vector3();
        const size = new THREE6__namespace.Vector3();
        entry.box.getCenter(center);
        entry.box.getSize(size);
        const local = p.clone().sub(center).applyQuaternion(entry.quaternion.clone().invert());
        return Math.abs(local.x) <= size.x / 2 && Math.abs(local.y) <= size.y / 2 && Math.abs(local.z) <= size.z / 2;
      }
      /**
       * Globally show/hide ALL box outlines, fills, handles and gizmos WITHOUT
       * affecting clipping — clipping stays active so you keep the cropped view but
       * get a clean image (e.g. for screenshots). Per-box visibility still applies
       * when outlines are on.
       */
      setOutlinesVisible(visible) {
        this._outlinesVisible = visible;
        this._applyOutlineVisibility();
      }
      areOutlinesVisible() {
        return this._outlinesVisible;
      }
      /** Apply the global outline flag (and per-box visibility) to all scene objects. */
      _applyOutlineVisibility() {
        const show = this._outlinesVisible;
        for (const entry of this.entries) {
          const helper = this.helpers.get(entry.id);
          if (helper) helper.visible = show && entry.visible;
          const fill = this.fills.get(entry.id);
          if (fill) fill.visible = show && entry.visible;
        }
        const selected = show && this.selectedId !== null;
        if (selected) {
          this._showSelectionHandles();
        } else {
          this.tcMove?.detach();
          this._faceHandles?.setGroupVisible(false);
          this._rotRings?.setGroupVisible(false);
        }
      }
      setBoxVisible(id, visible) {
        const entry = this.entryOf(id);
        if (!entry) return;
        entry.visible = visible;
        const helper = this.helpers.get(id);
        if (helper) helper.visible = visible && this._outlinesVisible;
        const fill = this.fills.get(id);
        if (fill) fill.visible = visible && this._outlinesVisible;
        this.applyAll();
        this.onChange?.(this.getBoxes());
      }
      renameBox(id, name) {
        const entry = this.entryOf(id);
        if (!entry) return;
        entry.name = name;
        this.onChange?.(this.getBoxes());
      }
      getBoxes() {
        return this.entries.map((e) => ({ ...e, box: e.box.clone() }));
      }
      getSelectedId() {
        return this.selectedId;
      }
      hasBox() {
        return this.entries.length > 0;
      }
      /** Draft box — live drag preview, no clip applied */
      setDraft(box) {
        this.disposeBox3Helper(this.draftHelper);
        this.draftHelper = null;
        if (box && !box.isEmpty()) {
          this.draftHelper = new THREE6__namespace.Box3Helper(box, new THREE6__namespace.Color(14472518));
          this.draftHelper.material.transparent = true;
          this.draftHelper.material.opacity = 0.6;
          this.draftHelper.renderOrder = 3;
          this.sm.scene.add(this.draftHelper);
        }
      }
      clear() {
        this._detachHandles();
        this.disposePivot();
        for (const [, helper] of this.helpers) this.disposeBox3Helper(helper);
        this.helpers.clear();
        for (const [, fill] of this.fills) {
          this.sm.scene.remove(fill);
          fill.geometry.dispose();
          fill.material.dispose();
        }
        this.fills.clear();
        this.entries = [];
        this.selectedId = null;
        this.disposeBox3Helper(this.draftHelper);
        this.draftHelper = null;
        this.applyAll();
        this.onChange?.([]);
        this.onSelectChange?.(null);
      }
      dispose() {
        this.clear();
        const tc = this.tcMove;
        if (tc) {
          this.sm.scene.remove(tc.getHelper());
          tc.dispose();
        }
        this.tcMove = null;
        this._initTcPromise = null;
        if (this._faceHandles) {
          this._faceHandles.dispose();
          this._faceHandles = null;
        }
        if (this._rotRings) {
          this._rotRings.dispose();
          this._rotRings = null;
        }
      }
      syncFromPivot() {
        if (!this.pivot || !this.selectedId) return;
        const entry = this.entryOf(this.selectedId);
        if (!entry) return;
        const center = this.pivot.position.clone();
        const halfSize = new THREE6__namespace.Vector3(
          Math.abs(this.pivot.scale.x) * 0.5,
          Math.abs(this.pivot.scale.y) * 0.5,
          Math.abs(this.pivot.scale.z) * 0.5
        );
        entry.box.min.copy(center).sub(halfSize);
        entry.box.max.copy(center).add(halfSize);
        entry.quaternion.copy(this.pivot.quaternion);
        this._faceHandles?.setQuaternion(entry.quaternion);
        this._rotRings?.updatePose(entry.box, entry.quaternion);
        this.updateHelper(entry);
        this.applyAll();
        this.onChange?.(this.getBoxes());
      }
      /**
       * Set wireframe color: selected → bright yellow; deselected → black so the
       * inactive crop boxes recede (and read cleanly on light point clouds).
       */
      _highlightHelper(id, selected) {
        if (!id) return;
        const helper = this.helpers.get(id);
        if (helper) {
          helper.material.color.setHex(
            selected ? 16777028 : 0
          );
        }
      }
      updateHelper(entry) {
        if (!this.helpers.has(entry.id)) {
          const helper2 = new THREE6__namespace.Box3Helper(entry.box, new THREE6__namespace.Color(0));
          helper2.material.linewidth = 1;
          helper2.renderOrder = 3;
          helper2.visible = entry.visible && this._outlinesVisible;
          this.sm.scene.add(helper2);
          this.helpers.set(entry.id, helper2);
        }
        const helper = this.helpers.get(entry.id);
        if (helper) helper.quaternion.copy(entry.quaternion);
        const center = new THREE6__namespace.Vector3();
        const size = new THREE6__namespace.Vector3();
        entry.box.getCenter(center);
        entry.box.getSize(size);
        const existingFill = this.fills.get(entry.id);
        if (existingFill) {
          existingFill.position.copy(center);
          existingFill.scale.copy(size);
          existingFill.quaternion.copy(entry.quaternion);
        } else {
          const fillGeo = new THREE6__namespace.BoxGeometry(1, 1, 1);
          const fillMat = new THREE6__namespace.MeshBasicMaterial({
            color: 14472518,
            opacity: 0.08,
            transparent: true,
            depthWrite: false,
            side: THREE6__namespace.FrontSide
          });
          const fillMesh = new THREE6__namespace.Mesh(fillGeo, fillMat);
          fillMesh.position.copy(center);
          fillMesh.scale.copy(size);
          fillMesh.quaternion.copy(entry.quaternion);
          fillMesh.renderOrder = 2;
          fillMesh.visible = entry.visible && this._outlinesVisible;
          this.sm.scene.add(fillMesh);
          this.fills.set(entry.id, fillMesh);
        }
      }
      /**
       * Push the boxes to every loaded cloud's material. Every mutation does this;
       * call it yourself after loading a cloud, which arrives without them.
       */
      applyAll() {
        if (!this._enabled) {
          for (const pc of this.sm.pointClouds) {
            const mat = pc.material;
            if (!mat) continue;
            mat.setClipBoxes([]);
            mat.clipMode = 0;
          }
          return;
        }
        const visible = this.entries.filter((e) => e.visible);
        for (const pc of this.sm.pointClouds) {
          const mat = pc.material;
          if (!mat) continue;
          if (visible.length === 0) {
            mat.setClipBoxes([]);
            mat.clipMode = 0;
            continue;
          }
          const clipBoxes = visible.map((entry) => {
            const size = new THREE6__namespace.Vector3();
            const center = new THREE6__namespace.Vector3();
            entry.box.getSize(size);
            entry.box.getCenter(center);
            const matrix = new THREE6__namespace.Matrix4().compose(center, entry.quaternion, size);
            const inverse = matrix.clone().invert();
            return {
              box: entry.box.clone(),
              inverse,
              matrix,
              position: center.clone()
            };
          });
          mat.setClipBoxes(clipBoxes);
          mat.clipMode = visible[0].mode === "outside" ? 1 : 2;
        }
      }
    };
    exports.AxisGizmo = class {
      sm;
      helper;
      /** Replica of ViewHelper's internal ortho camera (frustum + position) for render + hit-testing. */
      orthoCamera = new THREE6__namespace.OrthographicCamera(-2, 2, 2, -2, 0, 4);
      raycaster = new THREE6__namespace.Raycaster();
      _mouse = new THREE6__namespace.Vector2();
      _savedVp = new THREE6__namespace.Vector4();
      dim = 128;
      // gizmo size in px (ViewHelper's own dim)
      /** Shift the gizmo this many px left of the bottom-right corner (0 = corner). */
      rightOffset = 0;
      /**
       * Called when the user clicks an axis. `dir` is the unit direction from the
       * orbit target toward the desired camera position (already nudged off the
       * ±Z pole so the Z-up orbit stays stable). The Viewport flies the camera there.
       */
      onAxisSelect = null;
      constructor(sm) {
        this.sm = sm;
        this.helper = new ViewHelper_js.ViewHelper(sm.camera, sm.renderer.domElement);
        this.helper.setLabels("X", "Y", "Z");
        this.orthoCamera.position.set(0, 0, 2);
        this.orthoCamera.updateMatrixWorld();
      }
      /**
       * Render the gizmo into the bottom-right corner (shifted left by `rightOffset`).
       * Call from a post-render callback after the main scene renders. Mirrors
       * ViewHelper.render() but with our own viewport rect; scissor is already off
       * (the loop resets it before post-render callbacks).
       */
      render() {
        const renderer = this.sm.renderer;
        const el = renderer.domElement;
        if (el.clientWidth === 0 || el.clientHeight === 0) return;
        this.helper.quaternion.copy(this.sm.camera.quaternion).invert();
        this.helper.updateMatrixWorld();
        const x = el.clientWidth - this.dim - this.rightOffset;
        renderer.getViewport(this._savedVp);
        renderer.clearDepth();
        renderer.setViewport(x, 0, this.dim, this.dim);
        renderer.render(this.helper, this.orthoCamera);
        renderer.setViewport(this._savedVp.x, this._savedVp.y, this._savedVp.z, this._savedVp.w);
      }
      /**
       * Hit-test a click against the gizmo axes (bottom-right dim×dim square, shifted
       * left by `rightOffset`). Returns true (and invokes `onAxisSelect`) if an axis
       * was clicked; false to let the click fall through to normal viewport handling.
       */
      handleClick(clientX, clientY) {
        if (!this.onAxisSelect) return false;
        const el = this.sm.renderer.domElement;
        const rect = el.getBoundingClientRect();
        const dim = this.dim;
        const offsetX = rect.right - this.rightOffset - dim;
        const offsetY = rect.bottom - dim;
        if (clientX < offsetX || clientX > offsetX + dim) return false;
        if (clientY < offsetY || clientY > offsetY + dim) return false;
        this._mouse.set(
          (clientX - offsetX) / dim * 2 - 1,
          -((clientY - offsetY) / dim) * 2 + 1
        );
        this.raycaster.setFromCamera(this._mouse, this.orthoCamera);
        const hits = this.raycaster.intersectObjects(this.helper.children, false);
        const hit = hits.find((h) => typeof h.object.userData.type === "string");
        if (!hit) return false;
        const dir = AXIS_DIR[hit.object.userData.type];
        if (!dir) return false;
        this.onAxisSelect(dir.clone());
        return true;
      }
      dispose() {
        this.helper.dispose();
      }
    };
    AXIS_DIR = {
      posX: new THREE6__namespace.Vector3(1, 0, 0),
      negX: new THREE6__namespace.Vector3(-1, 0, 0),
      posY: new THREE6__namespace.Vector3(0, 1, 0),
      negY: new THREE6__namespace.Vector3(0, -1, 0),
      posZ: new THREE6__namespace.Vector3(0, -0.035, 1).normalize(),
      negZ: new THREE6__namespace.Vector3(0, -0.035, -1).normalize()
    };
    MAX_SCENES = 50;
    _nextId2 = 1;
    exports.PresentationManager = class {
      storageKey;
      scenes = [];
      onChange;
      constructor(sourceKey) {
        this.storageKey = `pcv_scenes_${sourceKey}`;
        this.load();
      }
      load() {
        try {
          const raw = localStorage.getItem(this.storageKey);
          if (raw) this.scenes = JSON.parse(raw);
        } catch (err) {
          console.warn("[PresentationManager] Failed to parse saved scenes, resetting.", err);
          this.scenes = [];
        }
      }
      persist() {
        try {
          localStorage.setItem(this.storageKey, JSON.stringify(this.scenes));
        } catch {
        }
        this.onChange?.(this.getScenes());
      }
      getScenes() {
        return [...this.scenes];
      }
      addScene(scene) {
        const entry = {
          ...scene,
          id: genSceneId(),
          createdAt: (/* @__PURE__ */ new Date()).toISOString()
        };
        this.scenes.unshift(entry);
        if (this.scenes.length > MAX_SCENES) this.scenes.length = MAX_SCENES;
        this.persist();
        return entry;
      }
      removeScene(id) {
        this.scenes = this.scenes.filter((s) => s.id !== id);
        this.persist();
      }
      renameScene(id, name) {
        const scene = this.scenes.find((s) => s.id === id);
        if (scene) {
          scene.name = name;
          this.persist();
        }
      }
      /** Export all scenes as a JSON string (for sharing / backup) */
      exportJSON() {
        return JSON.stringify(this.scenes, null, 2);
      }
      /** Import scenes from JSON string, merging with existing */
      importJSON(json) {
        try {
          const imported = JSON.parse(json);
          if (!Array.isArray(imported)) return 0;
          const existingIds = new Set(this.scenes.map((s) => s.id));
          let count = 0;
          for (const scene of imported) {
            if (!scene.id || !scene.name || !Array.isArray(scene.camera?.position) || !Array.isArray(scene.camera?.target)) continue;
            if (existingIds.has(scene.id)) {
              scene.id = genSceneId();
            }
            this.scenes.push(scene);
            count++;
          }
          if (this.scenes.length > MAX_SCENES) this.scenes.length = MAX_SCENES;
          this.persist();
          return count;
        } catch {
          return 0;
        }
      }
      clear() {
        this.scenes = [];
        this.persist();
      }
    };
    exports.S3SourceAdapter = class {
      baseUrl;
      headers;
      constructor(baseUrl, headers = {}) {
        this.baseUrl = baseUrl.endsWith("/") ? baseUrl : baseUrl + "/";
        this.headers = headers;
      }
      resolveUrl(relativePath) {
        return this.baseUrl + relativePath;
      }
      async fetchJson(relativePath) {
        const res = await fetch(this.resolveUrl(relativePath), { headers: this.headers });
        if (!res.ok) throw new Error(`HTTP ${res.status}: ${relativePath}`);
        return res.json();
      }
      async fetchBinary(relativePath) {
        const res = await fetch(this.resolveUrl(relativePath), { headers: this.headers });
        if (!res.ok) throw new Error(`HTTP ${res.status}: ${relativePath}`);
        return res.arrayBuffer();
      }
      fetchWithHeaders(input, init) {
        const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
        const ours = url.startsWith(this.baseUrl);
        const mergedHeaders = ours ? { ...this.headers, ...init?.headers } : init?.headers;
        return fetch(input, { ...init, headers: mergedHeaders });
      }
    };
    exports.ElectronSourceAdapter = class {
      basePath;
      constructor(basePath) {
        this.basePath = basePath.replace(/\\/g, "/");
        if (!this.basePath.endsWith("/")) this.basePath += "/";
      }
      resolveUrl(relativePath) {
        return "file:///" + this.basePath + relativePath;
      }
      async fetchJson(relativePath) {
        const abs = this.basePath + relativePath;
        const win = window;
        if (!win.electronFS) throw new Error("electronFS not available - is preload loaded?");
        const data = await win.electronFS.readFile(abs, "utf-8");
        return JSON.parse(data);
      }
      async fetchBinary(relativePath) {
        const abs = this.basePath + relativePath;
        const win = window;
        if (!win.electronFS) throw new Error("electronFS not available");
        const buffer = await win.electronFS.readFileBinary(abs);
        return buffer;
      }
      async listDirectories(path) {
        const win = window;
        if (!win.electronFS) return [];
        return win.electronFS.readdir(this.basePath + path);
      }
    };
    exports.DEFAULT_OFFSET_ABOVE = 1;
    exports.CUT_BELOW = 0.3;
    exports.STOREY_CUT_NAME = "storey-cut";
  }
});
function useViewer() {
  const ctx = React30.useContext(ViewerContext);
  if (!ctx) throw new Error("useViewer must be used inside <ViewerProvider>");
  return ctx;
}
function useFps() {
  const { subscribeFps, getFps } = useViewer();
  return React30.useSyncExternalStore(subscribeFps, getFps, getFps);
}
function ViewerProvider({ config, children }) {
  const [sceneManager, _setSceneManager] = React30.useState(null);
  const [loader, _setLoader] = React30.useState(null);
  const [measurementManager, _setMeasurementManager] = React30.useState(null);
  const [markerManager, _setMarkerManager] = React30.useState(null);
  const [cameraAnimator, _setCameraAnimator] = React30.useState(null);
  const [exporter, _setExporter] = React30.useState(null);
  const [clipManager, _setClipManager] = React30.useState(null);
  const [loaded, setLoaded] = React30.useState(false);
  const [activeTool, setActiveTool] = React30.useState("none");
  const [pointBudget, setPointBudget] = React30.useState(config.pointBudget ?? 2e6);
  const [pointSize, setPointSize] = React30.useState(0.1);
  const fpsRef = React30.useRef(0);
  const fpsListeners = React30.useRef(/* @__PURE__ */ new Set());
  const setFps = React30.useCallback((v) => {
    fpsRef.current = v;
    fpsListeners.current.forEach((l) => l());
  }, []);
  const subscribeFps = React30.useCallback((cb) => {
    fpsListeners.current.add(cb);
    return () => {
      fpsListeners.current.delete(cb);
    };
  }, []);
  const getFps = React30.useCallback(() => fpsRef.current, []);
  const [measurementList, setMeasurementList] = React30.useState([]);
  const [showMarkers, setShowMarkers] = React30.useState(true);
  const [showMeasurements, setShowMeasurements] = React30.useState(true);
  const [showMagnifier, setShowMagnifier] = React30.useState(false);
  const [selectedCamera, setSelectedCamera] = React30.useState(null);
  const [clipBoxEntries, setClipBoxEntries] = React30.useState([]);
  const [selectedClipBoxId, setSelectedClipBoxId] = React30.useState(null);
  const [colorMode, setColorMode] = React30.useState("rgb");
  const [navigationMode, _setNavigationMode] = React30.useState("orbit");
  const [projection, _setProjection] = React30.useState("perspective");
  const [displaySettings, setDisplaySettings] = React30.useState(() => ({
    ...exports.DISPLAY_PRESETS.standard,
    ...config.displaySettings
  }));
  const setNavigationMode = React30.useCallback((mode) => {
    _setNavigationMode(mode);
  }, []);
  const setProjection = React30.useCallback((mode) => {
    _setProjection(mode);
  }, []);
  const setSceneManager = React30.useCallback((sm) => _setSceneManager(sm), []);
  const setLoader = React30.useCallback((l) => _setLoader(l), []);
  const setMeasurementManager = React30.useCallback((m) => _setMeasurementManager(m), []);
  const setMarkerManager = React30.useCallback((m) => _setMarkerManager(m), []);
  const setCameraAnimator = React30.useCallback((a) => _setCameraAnimator(a), []);
  const setExporter = React30.useCallback((e) => _setExporter(e), []);
  const setClipManager = React30.useCallback((c) => _setClipManager(c), []);
  const uiMode = config.uiMode ?? "professional";
  const [panoEngine, setPanoEngine] = React30.useState(config.panoEngine ?? "photo-sphere-viewer");
  const value = {
    sceneManager,
    loader,
    measurementManager,
    markerManager,
    cameraAnimator,
    exporter,
    clipManager,
    setSceneManager,
    setLoader,
    setMeasurementManager,
    setMarkerManager,
    setCameraAnimator,
    setExporter,
    setClipManager,
    loaded,
    setLoaded,
    activeTool,
    setActiveTool,
    pointBudget,
    setPointBudget,
    pointSize,
    setPointSize,
    setFps,
    subscribeFps,
    getFps,
    measurementList,
    setMeasurementList,
    showMarkers,
    setShowMarkers,
    showMeasurements,
    setShowMeasurements,
    showMagnifier,
    setShowMagnifier,
    selectedCamera,
    setSelectedCamera,
    clipBoxEntries,
    setClipBoxEntries,
    selectedClipBoxId,
    setSelectedClipBoxId,
    colorMode,
    setColorMode,
    navigationMode,
    setNavigationMode,
    projection,
    setProjection,
    displaySettings,
    setDisplaySettings,
    uiMode,
    panoEngine,
    setPanoEngine,
    config
  };
  return /* @__PURE__ */ jsxRuntime.jsx(ViewerContext.Provider, { value, children });
}
var ViewerContext;
var init_viewer_provider = __esm({
  "src/providers/viewer-provider.tsx"() {
    "use client";
    init_dist();
    ViewerContext = React30.createContext(null);
  }
});
function useData() {
  const ctx = React30.useContext(DataContext);
  if (!ctx) throw new Error("useData must be used inside <DataProvider>");
  return ctx;
}
function DataProvider({ adapter, enablePanoramas = true, children }) {
  const [cameras, setCameras] = React30.useState([]);
  const [metadata, setMetadata] = React30.useState(null);
  const [loading, setLoading] = React30.useState(true);
  const [error, setError] = React30.useState(null);
  const [rev, setRev] = React30.useState(0);
  React30.useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const load = async () => {
      try {
        const [cams, meta] = await Promise.allSettled([
          enablePanoramas ? adapter.fetchJson("cameras.json") : Promise.resolve([]),
          adapter.fetchJson("metadata.json")
        ]);
        if (cancelled) return;
        if (cams.status === "fulfilled") {
          const resolved = (cams.value ?? []).map((cam) => ({
            ...cam,
            image: cam.image ? adapter.resolveUrl(cam.image) : null,
            thumbnail: cam.thumbnail ? adapter.resolveUrl(cam.thumbnail) : null
          }));
          setCameras(resolved);
        }
        if (meta.status === "fulfilled") setMetadata(meta.value);
      } catch (e) {
        if (!cancelled) setError(String(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [adapter, rev, enablePanoramas]);
  const reload = () => setRev((r) => r + 1);
  return /* @__PURE__ */ jsxRuntime.jsx(DataContext.Provider, { value: { cameras, metadata, loading, error, reload }, children });
}
var DataContext;
var init_data_provider = __esm({
  "src/providers/data-provider.tsx"() {
    "use client";
    DataContext = React30.createContext(null);
  }
});

// src/i18n/types.ts
function createLocale(base2, overrides) {
  return deepMerge(base2, overrides);
}
function deepMerge(base2, overrides) {
  if (typeof base2 !== "object" || base2 === null) return overrides ?? base2;
  const result = { ...base2 };
  for (const key of Object.keys(overrides)) {
    const val = overrides[key];
    result[key] = val !== void 0 && typeof val === "object" && !Array.isArray(val) ? deepMerge(result[key], val) : val;
  }
  return result;
}
var init_types = __esm({
  "src/i18n/types.ts"() {
  }
});

// src/i18n/en.ts
var n, percentFormat, pct; exports.en = void 0;
var init_en = __esm({
  "src/i18n/en.ts"() {
    init_dist();
    n = (v, digits = 1) => formatNumber(v, digits, "en-US");
    percentFormat = new Intl.NumberFormat("en-US", { style: "percent" });
    pct = (p) => percentFormat.format(p / 100);
    exports.en = {
      numberLocale: "en-US",
      toolbar: {
        viewFit: "Fit building",
        viewTop: "Top view",
        viewTopLabel: "T",
        viewFront: "Front view",
        viewFrontLabel: "Fr",
        viewBack: "Back view",
        viewBackLabel: "Bk",
        viewLeft: "Left view",
        viewLeftLabel: "L",
        viewRight: "Right view",
        viewRightLabel: "R",
        viewBottom: "Bottom view",
        viewBottomLabel: "Bt",
        budget: "Budget",
        pointBudgetTitle: (m) => `Point budget: ${n(m)}M`,
        size: "Size",
        pointSizeTitle: (s) => `Point size: ${n(s)}`,
        panoramas: "Panoramas",
        togglePanoramas: "Toggle panorama markers",
        minimap: "Minimap",
        toggleMinimap: "Toggle minimap",
        clouds: "Clouds",
        cloudSelector: "Point cloud selector",
        theme: "Theme",
        switchToLight: "Switch to light",
        switchToDark: "Switch to dark",
        about: "About",
        sidebar: "Sidebar",
        toggleSidebar: "Toggle sidebar",
        colorMode: "Color mode",
        colorRgb: "RGB",
        colorElevation: "Elevation",
        colorIntensity: "Intensity",
        colorIntensityGradient: "Intensity Gradient",
        colorClassification: "Classification",
        colorReturnNumber: "Return Number",
        colorSource: "Source",
        quality: "Quality",
        qualityPerformance: "Performance",
        qualityBalanced: "Balanced",
        qualityHigh: "High Quality",
        navOrbit: "Orbit",
        navFree: "Free",
        navPan: "Pan",
        navOrbitTitle: "Orbit \u2014 CAD turntable, rotate around target",
        navFreeTitle: "Free rotate \u2014 Blender-style, no up-vector lock",
        navPanTitle: "Pan / Map \u2014 left-drag pans, horizon locked",
        camPerspective: "Persp",
        camOrthographic: "Ortho",
        camPerspectiveTitle: "Perspective camera",
        camOrthographicTitle: "Orthographic camera",
        settings: "Settings",
        millionUnit: "M"
      },
      exportPanel: {
        exportImageTitle: "Export orthographic image",
        title: "Export Image",
        view: "View",
        viewCurrent: "Current view",
        viewTop: "Top (Plan)",
        viewFront: "Front",
        viewSide: "Side",
        viewBack: "Back",
        scale: "Scale",
        background: "Background",
        bgWhite: "white",
        bgBlack: "black",
        bgTransparent: "Alpha",
        format: "Format",
        exporting: "Exporting\u2026",
        download: "Download"
      },
      toolRail: {
        measureGroup: "M",
        sectionGroup: "S",
        measurePoint: "Point coordinate",
        measureDistance: "Distance",
        measureHeight: "Height difference",
        measureArea: "Area",
        measureVolume: "Volume",
        measureAngle: "Angle",
        measureProfile: "Profile",
        magnifier: "Magnifier (zoom while picking)",
        clearMeasurements: "Clear all measurements",
        drawClipBox: "Draw clip box (drag in viewport)",
        clipModeKeepInside: "Mode: keep inside (click to invert)",
        clipModeKeepOutside: "Mode: keep outside (click to invert)",
        removeClipBox: "Remove clip box",
        deselectClipBox: "Deselect section (crop stays active)",
        editClipBox: "Edit section",
        clipBox: "Clipping box",
        clipPlane: "Clipping plane",
        cancelMeasurement: "Cancel measurement"
      },
      sidebar: {
        tabLayers: "Layers",
        tabPanoramas: "Panoramas",
        tabScene: "Scene",
        tabMeasurements: "Measurements",
        tabClassification: "Classification",
        tabScenes: "Scenes",
        collapse: "Collapse sidebar",
        expand: "Expand sidebar"
      },
      scenePanel: {
        pointClouds: "Point Clouds",
        noCloudLoaded: "No cloud loaded",
        measurements: "Measurements",
        clearAll: "Clear all",
        none: "None",
        sections: "Sections",
        sectionHint: "Use toolbar to add clipping volumes",
        clipModeNote: "Clip mode applies to all boxes"
      },
      panoPanel: {
        searchPlaceholder: "Search panoramas\u2026",
        noResults: "No panoramas found",
        flyTo: "Fly to"
      },
      classificationPanel: {
        title: "LAS Classes",
        all: "All",
        none: "None",
        classLabels: {
          0: "Never classified",
          1: "Unclassified",
          2: "Ground",
          3: "Low Vegetation",
          4: "Medium Vegetation",
          5: "High Vegetation",
          6: "Building",
          7: "Low Point (Noise)",
          9: "Water",
          17: "Bridge Deck",
          18: "High Noise"
        }
      },
      measurementsPanel: {
        noMeasurements: "No measurements yet.",
        useMeasureToolHint: "Use the toolbar to start measuring.",
        measurementCount: (n3) => `${n3} measurement${n3 === 1 ? "" : "s"}`,
        confirmClearAll: (n3) => `Delete ${n3 === 1 ? "the measurement" : `all ${n3} measurements`}? Deleted measurements cannot be restored.`,
        downloadCsv: "Download CSV",
        csv: "CSV",
        clearAll: "Clear all",
        typePoint: "Point",
        typeDistance: "Distance",
        typeHeight: "Height",
        typeArea: "Area",
        typeVolume: "Volume",
        typeAngle: "Angle",
        typeProfile: "Profile",
        clickToRename: "Click to rename",
        delete: "Delete measurement"
      },
      viewport: {
        overview: "OVERVIEW",
        hintPoint: "Click to place point \u2022 Esc to cancel",
        hintDistance: "Click 2 points \u2022 Right-click to finish",
        hintHeight: "Click start then end point",
        hintArea: "Click polygon vertices \u2022 Right-click to close",
        hintAngle: "Click 3 points (vertex is middle)",
        hintProfile: "Click points along a path \u2022 Right-click to finish",
        hintSectionBox: "Drag to define clipping box",
        hintVolumeFootprint: "Drag to draw volume footprint",
        hintVolumeHeight: "Move mouse up/down to set height \u2022 Click to confirm",
        initialisingRenderer: "Initialising renderer\u2026",
        contextLostTitle: "The graphics card stopped drawing the 3D view",
        contextLostBody: "This usually means the scan needed more graphics memory than this device has. Reloading at lower detail brings it back; if it does not, reload the page.",
        contextLostReload: "Lower detail and reload",
        statusPts: (m) => `${n(m)}M pts`,
        statusBudget: (m) => `Budget: ${n(m)}M`,
        statusFps: (fps) => `${fps} fps`,
        loadErrorTitle: "The scan could not be loaded",
        loadErrorBody: "The connection may have dropped or the files may be unavailable. Try again; if it keeps failing, reload the page.",
        loadErrorRetry: "Try again",
        fullscreen: "Fullscreen",
        exitFullscreen: "Exit fullscreen",
        loupeHeight: "Height",
        loupeDistance: "Distance",
        loupeHeightDiff: "Height difference",
        loupeNoPoint: "No point",
        loupePlane: "No scan point: plane",
        loupePrecise: "Precise",
        loupePreciseHint: "Alt: precise \xB7 Arrow keys: nudge \xB7 Enter: place"
      },
      renderingSettings: {
        title: "Rendering Settings",
        rgbSection: "RGB Adjustments",
        intensitySection: "Intensity Adjustments",
        elevationSection: "Elevation Range",
        generalSection: "General",
        gamma: "Gamma",
        brightness: "Brightness",
        contrast: "Contrast",
        range: "Range",
        rangeFrom: "Range from",
        rangeTo: "Range to",
        elevMin: "Min Z",
        elevMax: "Max Z",
        opacity: "Opacity",
        reset: "Reset to defaults",
        display: "Display",
        measurementsAndMarkers: "Measurements & markers",
        close: "Close settings"
      },
      scenesPanel: {
        saveScene: "Save Current View",
        namePlaceholder: "Scene name\u2026",
        save: "Save",
        savedScenes: "Saved Scenes",
        noScenes: "No saved scenes yet.",
        restore: "Restore scene",
        exportJson: "Export scenes as JSON",
        importJson: "Import scenes from JSON",
        defaultName: (i) => `Scene ${i}`,
        doubleClickToRename: "Double-click to rename",
        deleteScene: "Delete scene",
        clipCount: (c) => `${c} ${c === 1 ? "section" : "sections"}`,
        animation: "Animation",
        flyTime: "Fly time",
        stay: "Stay",
        easing: "Motion",
        easeSmooth: "Smooth",
        easeLinear: "Linear",
        easeInOut: "Ease in-out",
        videoBackground: "Video background",
        bgCurrent: "Current",
        bgWhite: "White",
        bgBlack: "Black",
        bgTransparent: "Clear",
        loop: "Loop",
        play: "Play",
        stop: "Stop",
        video: "Video",
        videoTitle: "Render a 1080p MP4 of one pass (frame by frame)",
        rendering: (p) => `Rendering 1080p MP4 frame by frame\u2026 ${pct(p)}`,
        needTwoScenes: "Save at least two scenes to animate.",
        recordingFailed: "Recording failed. Video recording needs WebCodecs (Chrome or Edge).",
        seconds: (s) => `${n(s)} s`,
        percent: (p) => pct(p)
      },
      displaySettings: {
        title: "Display Settings",
        presetsTab: "Presets",
        advancedTab: "Advanced",
        preset_compact: "Compact",
        preset_compact_desc: "Small labels & markers",
        preset_standard: "Standard",
        preset_standard_desc: "Default sizes",
        preset_prominent: "Prominent",
        preset_prominent_desc: "Large labels & markers",
        measurementsSection: "Measurements",
        lineWidth: "Line Width",
        labelScale: "Label Size",
        sphereRadius: "Point Size",
        markersSection: "Panorama Markers",
        markerScale: "Pin Size",
        markerOpacity: "Pin Opacity",
        markerLabelScale: "Label Size",
        markerLabels: "Labels",
        markerLabelHover: "On hover",
        markerLabelAlways: "Always",
        markerLabelHidden: "Hidden",
        close: "Close display settings"
      },
      about: {
        title: "About",
        productName: "PanoCloud Viewer",
        description: "A modular point cloud and panorama viewer built with Next.js 15, potree-core, Three.js, and shadcn/ui.",
        engineLabel: "Engine: potree-core + Three.js",
        panoramasLabel: "Panoramas: Pannellum 2.5.6",
        uiLabel: "UI: shadcn/ui + Tailwind CSS",
        versionTitle: "Viewer version \xB7 build",
        georeference: "Georeference:",
        georeferenced: "yes",
        notGeoreferenced: "no (local coordinates)",
        close: "Close"
      },
      panoViewer: {
        close: "Close panorama"
      },
      palettes: {
        tools: "Tools",
        view: "View",
        measure: "Measure",
        clipping: "Clipping",
        navigation: "Navigation",
        projection: "Projection"
      },
      storeys: {
        group: "Storeys",
        jump: (index, name) => name ? `Storey ${index}: ${name}` : `Storey ${index}`,
        whole: "Whole building"
      },
      uiModes: {
        professional: "Professional",
        lite: "Lite",
        view: "View",
        modeLabel: "Mode"
      },
      clipToolbar: {
        title: "Clipping",
        empty: "No section boxes. Use the section tool to add one.",
        addBox: "Add box",
        clearAll: "Clear all",
        keepInside: "Keep inside (all)",
        keepOutside: "Keep outside (all)",
        show: "Show",
        hide: "Hide",
        delete: "Delete",
        move: "Move",
        scale: "Scale",
        rotateZ: "Rotate",
        clippingOn: "Clipping on",
        clippingOff: "Clipping off",
        outlinesOn: "Outlines on",
        outlinesOff: "Outlines off",
        resetRotation: "Reset rotation"
      }
    };
  }
});

// src/i18n/de.ts
var n2, percentFormat2, pct2; exports.de = void 0;
var init_de = __esm({
  "src/i18n/de.ts"() {
    init_types();
    init_en();
    init_dist();
    n2 = (v, digits = 1) => formatNumber(v, digits, "de-DE");
    percentFormat2 = new Intl.NumberFormat("de-DE", { style: "percent" });
    pct2 = (p) => percentFormat2.format(p / 100);
    exports.de = createLocale(exports.en, {
      numberLocale: "de-DE",
      toolbar: {
        viewFit: "Geb\xE4ude einpassen",
        viewTop: "Draufsicht",
        viewTopLabel: "O",
        viewFront: "Vorderansicht",
        viewFrontLabel: "Vd",
        viewBack: "R\xFCckansicht",
        viewBackLabel: "Rk",
        viewLeft: "Linke Ansicht",
        viewLeftLabel: "L",
        viewRight: "Rechte Ansicht",
        viewRightLabel: "R",
        viewBottom: "Unteransicht",
        viewBottomLabel: "U",
        budget: "Budget",
        pointBudgetTitle: (m) => `Punktbudget: ${n2(m)} Mio.`,
        size: "Gr\xF6\xDFe",
        pointSizeTitle: (s) => `Punktgr\xF6\xDFe: ${n2(s)}`,
        panoramas: "Panoramen",
        togglePanoramas: "Panorama-Marker umschalten",
        minimap: "Minikarte",
        toggleMinimap: "Minikarte umschalten",
        clouds: "Wolken",
        cloudSelector: "Punktwolkenauswahl",
        theme: "Design",
        switchToLight: "Zu hell wechseln",
        switchToDark: "Zu dunkel wechseln",
        about: "Info",
        sidebar: "Seitenleiste",
        toggleSidebar: "Seitenleiste umschalten",
        colorMode: "Farbmodus",
        colorRgb: "RGB",
        colorElevation: "H\xF6he",
        colorIntensity: "Intensit\xE4t",
        colorIntensityGradient: "Intensit\xE4tsgradient",
        colorClassification: "Klassifikation",
        colorReturnNumber: "R\xFCcklaufnummer",
        colorSource: "Quelle",
        quality: "Qualit\xE4t",
        qualityPerformance: "Leistung",
        qualityBalanced: "Ausgewogen",
        qualityHigh: "Hohe Qualit\xE4t",
        navOrbit: "Orbit",
        navFree: "Frei",
        navPan: "Verschieben",
        navOrbitTitle: "Orbit \u2014 CAD-Drehscheibe, um Ziel rotieren",
        navFreeTitle: "Frei drehen \u2014 Blender-Stil, keine Horizontbindung",
        navPanTitle: "Verschieben / Karte \u2014 linke Maustaste verschiebt, Horizont fixiert",
        camPerspective: "Perspek.",
        camOrthographic: "Ortho",
        camPerspectiveTitle: "Perspektivische Kamera",
        camOrthographicTitle: "Orthografische Kamera",
        settings: "Einstellungen",
        millionUnit: "Mio."
      },
      exportPanel: {
        exportImageTitle: "Orthografisches Bild exportieren",
        title: "Bild exportieren",
        view: "Ansicht",
        viewCurrent: "Aktuelle Ansicht",
        viewTop: "Oben (Plan)",
        viewFront: "Vorne",
        viewSide: "Seite",
        viewBack: "Hinten",
        scale: "Ma\xDFstab",
        background: "Hintergrund",
        bgWhite: "wei\xDF",
        bgBlack: "schwarz",
        bgTransparent: "Alpha",
        format: "Format",
        exporting: "Exportiere\u2026",
        download: "Herunterladen"
      },
      toolRail: {
        measureGroup: "M",
        sectionGroup: "S",
        measurePoint: "Punktkoordinate",
        measureDistance: "Abstand",
        measureHeight: "H\xF6henunterschied",
        measureArea: "Fl\xE4che",
        measureVolume: "Volumen",
        measureAngle: "Winkel",
        measureProfile: "Profil",
        magnifier: "Lupe (Zoom beim Messen)",
        clearMeasurements: "Alle Messungen l\xF6schen",
        drawClipBox: "Ausschnittrahmen ziehen (im Viewport)",
        clipModeKeepInside: "Modus: innen behalten (zum Umkehren klicken)",
        clipModeKeepOutside: "Modus: au\xDFen behalten (zum Umkehren klicken)",
        removeClipBox: "Ausschnittrahmen entfernen",
        deselectClipBox: "Schnitt abw\xE4hlen (Zuschnitt bleibt aktiv)",
        editClipBox: "Schnitt bearbeiten",
        clipBox: "Schnittbox",
        clipPlane: "Schnittebene",
        cancelMeasurement: "Messung abbrechen"
      },
      sidebar: {
        tabLayers: "Ebenen",
        tabPanoramas: "Panoramen",
        tabScene: "Szene",
        tabMeasurements: "Messungen",
        tabClassification: "Klassifikation",
        tabScenes: "Szenen",
        collapse: "Seitenleiste einklappen",
        expand: "Seitenleiste ausklappen"
      },
      scenePanel: {
        pointClouds: "Punktwolken",
        noCloudLoaded: "Keine Wolke geladen",
        measurements: "Messungen",
        clearAll: "Alle l\xF6schen",
        none: "Keine",
        sections: "Schnitte",
        sectionHint: "Werkzeuge nutzen um Schnittvolumen hinzuzuf\xFCgen",
        clipModeNote: "Schnittmodus gilt f\xFCr alle Boxen"
      },
      panoPanel: {
        searchPlaceholder: "Panoramen suchen\u2026",
        noResults: "Keine Panoramen gefunden",
        flyTo: "Dorthin fliegen"
      },
      classificationPanel: {
        title: "LAS-Klassen",
        all: "Alle",
        none: "Keine",
        classLabels: {
          0: "Nie klassifiziert",
          1: "Unklassifiziert",
          2: "Boden",
          3: "Niedrige Vegetation",
          4: "Mittlere Vegetation",
          5: "Hohe Vegetation",
          6: "Geb\xE4ude",
          7: "Tiefpunkt (Rauschen)",
          9: "Wasser",
          17: "Br\xFCckenbelag",
          18: "Starkes Rauschen"
        }
      },
      measurementsPanel: {
        noMeasurements: "Noch keine Messungen.",
        useMeasureToolHint: "Werkzeuge nutzen um zu messen.",
        measurementCount: (n3) => `${n3} Messung${n3 === 1 ? "" : "en"}`,
        confirmClearAll: (n3) => `${n3 === 1 ? "Die Messung" : `Alle ${n3} Messungen`} l\xF6schen? Gel\xF6schte Messungen lassen sich nicht wiederherstellen.`,
        downloadCsv: "CSV herunterladen",
        csv: "CSV",
        clearAll: "Alle l\xF6schen",
        typePoint: "Punkt",
        typeDistance: "Abstand",
        typeHeight: "H\xF6he",
        typeArea: "Fl\xE4che",
        typeVolume: "Volumen",
        typeAngle: "Winkel",
        typeProfile: "Profil",
        clickToRename: "Zum Umbenennen klicken",
        delete: "Messung l\xF6schen"
      },
      viewport: {
        overview: "\xDCBERSICHT",
        hintPoint: "Klicken um Punkt zu setzen \u2022 Esc zum Abbrechen",
        hintDistance: "2 Punkte klicken \u2022 Rechtsklick zum Beenden",
        hintHeight: "Start- dann Endpunkt klicken",
        hintArea: "Polygonpunkte klicken \u2022 Rechtsklick zum Schlie\xDFen",
        hintAngle: "3 Punkte klicken (Mittelpunkt ist der Scheitelpunkt)",
        hintProfile: "Punkte entlang eines Pfades klicken \u2022 Rechtsklick zum Beenden",
        hintSectionBox: "Ziehen um Ausschnittrahmen zu definieren",
        hintVolumeFootprint: "Ziehen um die Volumen-Grundfl\xE4che zu zeichnen",
        hintVolumeHeight: "Maus hoch/runter f\xFCr die H\xF6he \u2022 Klick zum Best\xE4tigen",
        initialisingRenderer: "Renderer wird initialisiert\u2026",
        contextLostTitle: "Die Grafikkarte hat die 3D-Ansicht verloren",
        contextLostBody: "Meist brauchte der Scan mehr Grafikspeicher, als dieses Ger\xE4t hat. Mit weniger Detail neu laden bringt die Ansicht zur\xFCck; wenn nicht, die Seite neu laden.",
        contextLostReload: "Detail verringern und neu laden",
        statusPts: (m) => `${n2(m)} Mio. Pkt.`,
        statusBudget: (m) => `Budget: ${n2(m)} Mio.`,
        statusFps: (fps) => `${fps} fps`,
        loadErrorTitle: "Der Scan konnte nicht geladen werden",
        loadErrorBody: "Vielleicht ist die Verbindung abgebrochen oder die Dateien sind nicht erreichbar. Erneut versuchen; wenn es weiter scheitert, die Seite neu laden.",
        loadErrorRetry: "Erneut versuchen",
        fullscreen: "Vollbild",
        exitFullscreen: "Vollbild beenden",
        loupeHeight: "H\xF6he",
        loupeDistance: "Abstand",
        loupeHeightDiff: "H\xF6hendifferenz",
        loupeNoPoint: "Kein Punkt",
        loupePlane: "Kein Scanpunkt: Ebene",
        loupePrecise: "Pr\xE4zise",
        loupePreciseHint: "Alt: pr\xE4zise \xB7 Pfeiltasten: verschieben \xB7 Enter: setzen"
      },
      renderingSettings: {
        title: "Rendereinstellungen",
        rgbSection: "RGB-Anpassungen",
        intensitySection: "Intensit\xE4ts-Anpassungen",
        elevationSection: "H\xF6henbereich",
        generalSection: "Allgemein",
        gamma: "Gamma",
        brightness: "Helligkeit",
        contrast: "Kontrast",
        range: "Bereich",
        rangeFrom: "Bereich von",
        rangeTo: "Bereich bis",
        elevMin: "Min Z",
        elevMax: "Max Z",
        opacity: "Deckkraft",
        reset: "Standardwerte wiederherstellen",
        display: "Anzeige",
        measurementsAndMarkers: "Messungen & Marker",
        close: "Einstellungen schlie\xDFen"
      },
      scenesPanel: {
        saveScene: "Aktuelle Ansicht speichern",
        namePlaceholder: "Szenenname\u2026",
        save: "Speichern",
        savedScenes: "Gespeicherte Szenen",
        noScenes: "Noch keine gespeicherten Szenen.",
        restore: "Szene wiederherstellen",
        exportJson: "Szenen als JSON exportieren",
        importJson: "Szenen aus JSON importieren",
        defaultName: (i) => `Szene ${i}`,
        doubleClickToRename: "Zum Umbenennen doppelklicken",
        deleteScene: "Szene l\xF6schen",
        clipCount: (c) => `${c} ${c === 1 ? "Schnitt" : "Schnitte"}`,
        animation: "Animation",
        flyTime: "Flugzeit",
        stay: "Verweilen",
        easing: "Bewegung",
        easeSmooth: "Weich",
        easeLinear: "Linear",
        easeInOut: "Ein- und ausblenden",
        videoBackground: "Videohintergrund",
        bgCurrent: "Aktuell",
        bgWhite: "Wei\xDF",
        bgBlack: "Schwarz",
        bgTransparent: "Transparent",
        loop: "Endlos",
        play: "Abspielen",
        stop: "Stopp",
        video: "Video",
        videoTitle: "Einen Durchlauf als 1080p-MP4 rendern (Bild f\xFCr Bild)",
        rendering: (p) => `1080p-MP4 wird Bild f\xFCr Bild gerendert\u2026 ${pct2(p)}`,
        needTwoScenes: "Zum Animieren mindestens zwei Szenen speichern.",
        recordingFailed: "Die Aufnahme ist fehlgeschlagen. Videoaufnahme braucht WebCodecs (Chrome oder Edge).",
        seconds: (s) => `${n2(s)} s`,
        percent: (p) => pct2(p)
      },
      displaySettings: {
        title: "Anzeigeeinstellungen",
        presetsTab: "Voreinstellungen",
        advancedTab: "Erweitert",
        preset_compact: "Kompakt",
        preset_compact_desc: "Kleine Beschriftungen & Marker",
        preset_standard: "Standard",
        preset_standard_desc: "Standardgr\xF6\xDFen",
        preset_prominent: "Auff\xE4llig",
        preset_prominent_desc: "Gro\xDFe Beschriftungen & Marker",
        measurementsSection: "Messungen",
        lineWidth: "Linienbreite",
        labelScale: "Beschriftungsgr\xF6\xDFe",
        sphereRadius: "Punktgr\xF6\xDFe",
        markersSection: "Panorama-Marker",
        markerScale: "Pin-Gr\xF6\xDFe",
        markerOpacity: "Pin-Deckkraft",
        markerLabelScale: "Beschriftungsgr\xF6\xDFe",
        markerLabels: "Beschriftungen",
        markerLabelHover: "Bei Hover",
        markerLabelAlways: "Immer",
        markerLabelHidden: "Aus",
        close: "Anzeigeeinstellungen schlie\xDFen"
      },
      about: {
        title: "Info",
        productName: "PanoCloud Viewer",
        description: "Ein modularer Punktwolken- und Panorama-Viewer, erstellt mit Next.js 15, potree-core, Three.js und shadcn/ui.",
        engineLabel: "Engine: potree-core + Three.js",
        panoramasLabel: "Panoramen: Pannellum 2.5.6",
        uiLabel: "UI: shadcn/ui + Tailwind CSS",
        versionTitle: "Viewer-Version \xB7 Build",
        georeference: "Georeferenz:",
        georeferenced: "ja",
        notGeoreferenced: "nein (lokale Koordinaten)",
        close: "Schlie\xDFen"
      },
      panoViewer: {
        close: "Panorama schlie\xDFen"
      },
      palettes: {
        tools: "Werkzeuge",
        view: "Ansicht",
        measure: "Messen",
        clipping: "Schnitte",
        navigation: "Navigation",
        projection: "Projektion"
      },
      storeys: {
        group: "Geschosse",
        jump: (index, name) => name ? `Geschoss ${index}: ${name}` : `Geschoss ${index}`,
        whole: "Ganzes Geb\xE4ude"
      },
      uiModes: {
        professional: "Professionell",
        lite: "Lite",
        view: "Ansicht",
        modeLabel: "Modus"
      },
      clipToolbar: {
        title: "Schnitte",
        empty: "Keine Schnittboxen. Mit dem Schnittwerkzeug hinzuf\xFCgen.",
        addBox: "Box hinzuf\xFCgen",
        clearAll: "Alle entfernen",
        keepInside: "Innen behalten (alle)",
        keepOutside: "Au\xDFen behalten (alle)",
        show: "Anzeigen",
        hide: "Ausblenden",
        delete: "L\xF6schen",
        move: "Verschieben",
        scale: "Skalieren",
        rotateZ: "Drehen",
        clippingOn: "Zuschnitt an",
        clippingOff: "Zuschnitt aus",
        outlinesOn: "Umrisse an",
        outlinesOff: "Umrisse aus",
        resetRotation: "Drehung zur\xFCcksetzen"
      }
    });
  }
});
function useLocale() {
  return React30.useContext(LocaleContext);
}
function LocaleProvider({ locale = exports.de, children }) {
  return /* @__PURE__ */ jsxRuntime.jsx(LocaleContext.Provider, { value: locale, children });
}
var LocaleContext;
var init_locale_context = __esm({
  "src/i18n/locale-context.tsx"() {
    "use client";
    init_de();
    LocaleContext = React30.createContext(exports.de);
  }
});
function cn(...inputs) {
  return tailwindMerge.twMerge(clsx.clsx(inputs));
}
function budgetSliderRange(totalPoints) {
  const max = totalPoints && totalPoints > 1e6 ? totalPoints : 1e7;
  const step = Math.max(1e5, Math.round(max / 100 / 1e5) * 1e5);
  return { min: 5e5, max, step };
}
var pcvChromeScaleStyle;
var init_utils = __esm({
  "src/lib/utils.ts"() {
    init_dist();
    pcvChromeScaleStyle = { zoom: "var(--pcv-scale, 1)" };
  }
});
exports.buttonVariants = void 0; exports.Button = void 0;
var init_button = __esm({
  "src/ui/button.tsx"() {
    "use client";
    init_utils();
    exports.buttonVariants = classVarianceAuthority.cva(
      "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))] focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50",
      {
        variants: {
          variant: {
            default: "bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] hover:bg-[hsl(var(--primary)/.85)]",
            secondary: "bg-[hsl(var(--secondary))] text-[hsl(var(--secondary-foreground))] hover:bg-[hsl(var(--secondary)/.8)]",
            ghost: "hover:bg-[hsl(var(--accent))] hover:text-[hsl(var(--accent-foreground))]",
            outline: "border border-[hsl(var(--border))] bg-transparent hover:bg-[hsl(var(--accent))] hover:text-[hsl(var(--accent-foreground))]",
            destructive: "bg-[hsl(var(--destructive))] text-[hsl(var(--destructive-foreground))] hover:bg-[hsl(var(--destructive)/.85)]"
          },
          size: {
            sm: "h-7 px-2.5 text-xs",
            md: "h-9 px-4",
            icon: "h-8 w-8 p-0"
          }
        },
        defaultVariants: {
          variant: "default",
          size: "md"
        }
      }
    );
    exports.Button = React30__default.default.forwardRef(
      ({ className, variant, size, ...props }, ref) => /* @__PURE__ */ jsxRuntime.jsx(
        "button",
        {
          ref,
          className: cn(exports.buttonVariants({ variant, size }), className),
          ...props
        }
      )
    );
    exports.Button.displayName = "Button";
  }
});
function useSnapThrottle(pick) {
  const rafRef = React30.useRef(null);
  const ndcRef = React30.useRef(null);
  const pickRef = React30.useRef(pick);
  pickRef.current = pick;
  const scheduleSnap = React30.useCallback((nx, ny) => {
    ndcRef.current = { nx, ny };
    if (rafRef.current == null) {
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        const p = ndcRef.current;
        if (p) pickRef.current(p.nx, p.ny);
      });
    }
  }, []);
  const resnap = React30.useCallback(() => {
    const p = ndcRef.current;
    if (p) scheduleSnap(p.nx, p.ny);
  }, [scheduleSnap]);
  const flushSnap = React30.useCallback(() => {
    if (rafRef.current == null) return;
    cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    const p = ndcRef.current;
    if (p) pickRef.current(p.nx, p.ny);
  }, []);
  const cancelSnap = React30.useCallback(() => {
    ndcRef.current = null;
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);
  React30.useEffect(() => cancelSnap, [cancelSnap]);
  return { scheduleSnap, cancelSnap, resnap, flushSnap };
}
var init_use_snap_throttle = __esm({
  "src/hooks/use-snap-throttle.ts"() {
    "use client";
  }
});
function readoutBelow(insetTop, H) {
  return insetTop + exports.MAGNIFIER_SIZE + READOUT_ROOM <= H;
}
function readoutText(r, t, lang) {
  return {
    height: r.z === null ? null : formatLength(r.z, lang),
    distance: r.distance === null ? null : formatLength(r.distance, lang),
    distanceLabel: r.vertical ? t.loupeHeightDiff : t.loupeDistance,
    status: r.kind === "none" ? t.loupeNoPoint : r.kind === "plane" ? t.loupePlane : r.precise ? t.loupePrecise : t.loupePreciseHint
  };
}
function MagnifierReadout({ readout, t, lang }) {
  if (!readout) return null;
  const { height, distance, distanceLabel, status } = readoutText(readout, t, lang);
  const warn = readout.kind !== "point";
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      "data-pcv-loupe-readout": true,
      className: "absolute pointer-events-none flex flex-wrap items-baseline gap-x-3 bg-black/75 px-2 py-1 font-mono text-xs leading-tight text-white",
      style: readout.below ? { left: readout.left, top: readout.top + exports.MAGNIFIER_SIZE + 2, width: exports.MAGNIFIER_SIZE } : { left: readout.left, top: readout.top - 2, width: exports.MAGNIFIER_SIZE, transform: "translateY(-100%)" },
      children: [
        height !== null && /* @__PURE__ */ jsxRuntime.jsxs("span", { children: [
          t.loupeHeight,
          " ",
          height
        ] }),
        distance !== null && /* @__PURE__ */ jsxRuntime.jsxs("span", { children: [
          distanceLabel,
          " ",
          distance
        ] }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { className: warn ? readout.kind === "plane" ? "text-orange-300" : "text-red-300" : "text-white/70", children: status })
      ]
    }
  );
}
var READOUT_ROOM;
var init_magnifier_readout = __esm({
  "src/components/magnifier-readout.tsx"() {
    "use client";
    init_dist();
    READOUT_ROOM = 64;
  }
});

// src/components/viewport.tsx
var viewport_exports = {};
__export(viewport_exports, {
  Viewport: () => Viewport
});
function Viewport({ className }) {
  const containerRef = React30.useRef(null);
  const initialized = React30.useRef(false);
  const t = useLocale().viewport;
  const numberLocale = useLocale().numberLocale;
  const {
    config,
    setSceneManager,
    setLoader,
    setMeasurementManager,
    setMarkerManager,
    setCameraAnimator,
    setExporter,
    setClipManager,
    setLoaded,
    setFps,
    activeTool,
    pointBudget,
    setPointBudget,
    pointSize,
    colorMode,
    showMarkers,
    showMeasurements,
    showMagnifier,
    setMeasurementList,
    selectedCamera,
    setSelectedCamera,
    clipBoxEntries,
    setClipBoxEntries,
    setSelectedClipBoxId,
    navigationMode,
    projection,
    displaySettings
  } = useViewer();
  const { cameras, metadata } = useData();
  const metaZRef = React30.useRef(null);
  React30.useEffect(() => {
    if (metadata) {
      metaZRef.current = {
        min: metadata.boundingBox.min[2],
        max: metadata.boundingBox.max[2]
      };
    }
  }, [metadata]);
  const smRef = React30.useRef(null);
  const loaderRef = React30.useRef(null);
  const markerRef = React30.useRef(null);
  const measureRef = React30.useRef(null);
  React30.useEffect(() => {
    measureRef.current?.setNumberLocale(numberLocale);
  }, [numberLocale]);
  const clipRef = React30.useRef(null);
  const animRef = React30.useRef(null);
  const axisRef = React30.useRef(null);
  const magRef = React30.useRef(null);
  const [contextLost, setContextLost] = React30.useState(false);
  const [recovering, setRecovering] = React30.useState(false);
  const [loadError, setLoadError] = React30.useState(null);
  const retryLoadRef = React30.useRef(null);
  const clipDraftRef = React30.useRef(null);
  const clipDownRef = React30.useRef(null);
  const measureDownRef = React30.useRef(null);
  const volumeDragRef = React30.useRef(null);
  const worldUnitsPerPixel = React30.useCallback(() => {
    const sm = smRef.current;
    if (!sm || !containerRef.current) return 0.05;
    const cam = sm.camera;
    const dist = cam.position.distanceTo(sm.controls.target) || 10;
    const vfov = THREE6__namespace.MathUtils.degToRad(cam.fov || 60);
    return 2 * dist * Math.tan(vfov / 2) / Math.max(containerRef.current.clientHeight, 1);
  }, []);
  const footprintSlab = React30.useCallback((a, b, baseZ) => {
    const diag = Math.hypot(b.x - a.x, b.y - a.y);
    const sliver = Math.max(0.5, diag * 0.05);
    return new THREE6__namespace.Box3(
      new THREE6__namespace.Vector3(Math.min(a.x, b.x), Math.min(a.y, b.y), baseZ),
      new THREE6__namespace.Vector3(Math.max(a.x, b.x), Math.max(a.y, b.y), baseZ + sliver)
    );
  }, []);
  React30.useEffect(() => {
    if (!containerRef.current || initialized.current) return;
    initialized.current = true;
    const adapter = createAdapter(config.source);
    const sm = new exports.SceneManager({
      canvas: containerRef.current,
      onFpsUpdate: setFps,
      onContextLost: () => {
        loaderRef.current?.clear();
        sm.potree = null;
        setContextLost(true);
      }
    });
    const loader = new exports.PointCloudLoader(sm, adapter);
    const measureMgr = new exports.MeasurementManager(sm.scene);
    measureMgr.numberLocale = numberLocale;
    measureMgr.addChangeListener((list) => setMeasurementList(list));
    measureMgr.addChangeListener((list) => config.onMeasurementChange?.(list));
    const markerMgr = new exports.MarkerManager(sm.scene);
    const anim = new exports.CameraAnimator(sm.camera, sm.controls);
    const exporter = new exports.ExportManager(sm);
    const clipMgr = new exports.ClipManager(sm);
    let clipChangeRaf = null;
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
    const axisGizmo = new exports.AxisGizmo(sm);
    axisGizmo.onAxisSelect = (dir) => {
      const target = sm.controls.target.clone();
      const dist = sm.camera.position.distanceTo(target) || 10;
      const position = target.clone().addScaledVector(dir, dist);
      const up = new THREE6__namespace.Vector3(0, 0, 1);
      if (anim) anim.flyTo({ position, target, up, duration: 500 });
      else {
        sm.camera.position.copy(position);
        sm.camera.up.copy(up);
        sm.controls.update();
      }
    };
    axisRef.current = axisGizmo;
    let sidebarEl = null;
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
    const magnifier = new exports.MagnifierRenderer(sm);
    magnifier.hideDuringRender(() => measureMgr.snapIndicator);
    magRef.current = magnifier;
    const magFrame = () => {
      magnifier.rightInset = axisGizmo.rightOffset;
      magnifier.render();
    };
    sm.addPostRenderCallback(magFrame);
    sm.start();
    let frameTimer;
    let disposed = false;
    const load = () => {
      const view = config.initialView;
      if (view) {
        sm.camera.position.set(...view.position);
        sm.camera.up.set(...view.up ?? [0, 0, 1]);
        sm.controls.target.set(...view.target);
        sm.controls.update();
      }
      loader.load("metadata.json", config.pointBudget, { keepView: !!view }).then(() => {
        if (disposed) {
          loader.clear();
          return;
        }
        setPointBudget(loader.appliedBudget);
        clipMgr.applyAll();
        const opened = { position: sm.camera.position.clone(), target: sm.controls.target.clone() };
        setLoaded(true);
        if (loader.keptView) return;
        const started = performance.now();
        const frame = () => {
          if (loader.coreBox.isEmpty()) {
            if (loader.loadedPointCount < 3e5 && performance.now() - started < 4e3) {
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
          anim.flyTo({ position, target, up: new THREE6__namespace.Vector3(0, 0, 1), duration: 500 });
        };
        frame();
      }).catch((err) => {
        if (disposed) return;
        console.error(err);
        setLoadError(err);
        config.onLoadError?.(err);
      });
    };
    retryLoadRef.current = () => {
      setLoadError(null);
      load();
    };
    load();
    return () => {
      disposed = true;
      setLoaded(false);
      if (frameTimer !== void 0) window.clearTimeout(frameTimer);
      if (clipChangeRaf != null) cancelAnimationFrame(clipChangeRaf);
      sm.removePostRenderCallback(axisFrame);
      sm.removePostRenderCallback(magFrame);
      magnifier.dispose();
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
  }, []);
  const recover = React30.useCallback(async () => {
    const sm = smRef.current;
    const loader = loaderRef.current;
    if (!sm || !loader) return;
    setRecovering(true);
    try {
      const view = { position: sm.camera.position.clone(), target: sm.controls.target.clone(), up: sm.camera.up.clone() };
      const budget = Math.max(5e5, Math.round(pointBudget / 2));
      if (!await sm.restoreContext()) return;
      await loader.load("metadata.json", budget);
      if (smRef.current !== sm) {
        loader.clear();
        return;
      }
      sm.camera.position.copy(view.position);
      sm.camera.up.copy(view.up);
      sm.controls.target.copy(view.target);
      sm.controls.update();
      clipRef.current?.applyAll();
      await loader.setColorMode(colorMode);
      loader.setPointSize(pointSize);
      setPointBudget(budget);
      setContextLost(false);
      setLoadError(null);
      setLoaded(true);
    } catch (err) {
      console.error(err);
    } finally {
      setRecovering(false);
    }
  }, [pointBudget, colorMode, pointSize, setPointBudget, setLoaded]);
  React30.useEffect(() => {
    if (markerRef.current && cameras.length > 0) {
      const wb = loaderRef.current?.worldBox;
      markerRef.current.build(cameras, wb && !wb.isEmpty() ? wb : void 0);
      markerRef.current.setVisible(showMarkers);
    }
  }, [cameras, showMarkers]);
  React30.useEffect(() => {
    markerRef.current?.setVisible(showMarkers);
  }, [showMarkers]);
  React30.useEffect(() => {
    measureRef.current?.setVisible(showMeasurements);
  }, [showMeasurements]);
  React30.useEffect(() => {
    const mm = markerRef.current;
    const cm = clipRef.current;
    if (!mm) return;
    mm.applyClipFilter(cm ? (p) => cm.isPointVisible(p) : null);
  }, [clipBoxEntries]);
  React30.useEffect(() => {
    lastSnapRef.current = null;
    const mm = measureRef.current;
    const m = mm?.activeMeasurement;
    if (mm && m && activeTool !== `measure-${m.type}`) {
      const whole = m.type === "area" && m.points.length >= 3 || m.type === "profile" && m.points.length >= 2;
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
  React30.useEffect(() => {
    const on = showMagnifier && activeTool.startsWith("measure-");
    magRef.current?.setEnabled(on);
    if (!on) setLoupe(null);
  }, [showMagnifier, activeTool]);
  React30.useEffect(() => {
    smRef.current?.setNavigationMode(navigationMode);
  }, [navigationMode]);
  React30.useEffect(() => {
    smRef.current?.setProjection(projection);
  }, [projection]);
  React30.useEffect(() => {
    measureRef.current?.applyDisplaySettings(displaySettings);
    markerRef.current?.applyDisplaySettings(displaySettings);
  }, [displaySettings]);
  const projectToPlaneZ = React30.useCallback((nx, ny, planeZ) => {
    const sm = smRef.current;
    if (!sm) return null;
    const raycaster = new THREE6__namespace.Raycaster();
    raycaster.setFromCamera(new THREE6__namespace.Vector2(nx, ny), sm.getActiveCamera());
    const plane = new THREE6__namespace.Plane(new THREE6__namespace.Vector3(0, 0, 1), -planeZ);
    const hit = new THREE6__namespace.Vector3();
    return raycaster.ray.intersectPlane(plane, hit) ? hit : null;
  }, []);
  const preciseRef = React30.useRef(false);
  const pickSnap = React30.useCallback((nx, ny) => {
    const sm = smRef.current;
    if (!sm) return { point: null, kind: "none" };
    const picked = sm.pickPoint(nx, ny, pickWindowSize(preciseRef.current));
    if (picked && (!clipRef.current || clipRef.current.isPointVisible(picked))) {
      return { point: picked, kind: "point" };
    }
    const plane = projectToPlaneZ(nx, ny, sm.controls.target.z);
    return { point: plane, kind: plane ? "plane" : "none" };
  }, [projectToPlaneZ]);
  const pickVisiblePoint = React30.useCallback((nx, ny) => pickSnap(nx, ny).point, [pickSnap]);
  const lastSnapRef = React30.useRef(null);
  const cursorRef = React30.useRef(null);
  const [loupe, setLoupe] = React30.useState(null);
  const { scheduleSnap, cancelSnap, resnap, flushSnap } = useSnapThrottle((nx, ny) => {
    const { point: hit, kind } = pickSnap(nx, ny);
    lastSnapRef.current = hit;
    const mm = measureRef.current;
    if (hit) mm?.updateSnap(hit);
    else mm?.clearSnap();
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
      distance: hit && last ? vertical ? Math.abs(hit.z - last.z) : hit.distanceTo(last) : null,
      vertical,
      precise
    });
  });
  React30.useEffect(() => {
    const controls = smRef.current?.controls;
    if (!controls || !activeTool.startsWith("measure-")) return;
    controls.addEventListener("change", resnap);
    return () => controls.removeEventListener("change", resnap);
  }, [activeTool, resnap]);
  const cursorNdc = React30.useCallback((c) => {
    const r = containerRef.current?.getBoundingClientRect();
    if (r && r.width > 0 && r.height > 0) {
      c.w = r.width;
      c.h = r.height;
    }
    c.cx = Math.min(c.w - 1, Math.max(0, c.cx));
    c.cy = Math.min(c.h - 1, Math.max(0, c.cy));
    return { nx: c.cx / c.w * 2 - 1, ny: -(c.cy / c.h) * 2 + 1 };
  }, []);
  const commitPoint = React30.useCallback((nx, ny) => {
    const mm = measureRef.current;
    if (!mm || !activeTool.startsWith("measure-") || activeTool === "measure-volume") return;
    if (!cursorRef.current) scheduleSnap(nx, ny);
    flushSnap();
    const hit = lastSnapRef.current ?? pickVisiblePoint(nx, ny);
    if (!hit) return;
    if (!mm.activeMeasurement) mm.start(activeTool.replace("measure-", ""));
    mm.addPoint(hit.clone());
    resnap();
  }, [activeTool, scheduleSnap, flushSnap, pickVisiblePoint, resnap]);
  React30.useEffect(() => {
    if (!activeTool.startsWith("measure-")) return;
    const setPrecise = (on) => {
      if (preciseRef.current === on) return;
      preciseRef.current = on;
      resnap();
    };
    const onKey = (e) => {
      const el = e.target;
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
        const { nx: nx2, ny: ny2 } = cursorNdc(c);
        commitPoint(nx2, ny2);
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
  const buildClipDraftAt = React30.useCallback((nx, ny) => {
    const sm = smRef.current;
    if (!sm) return null;
    const zMid = metaZRef.current ? (metaZRef.current.min + metaZRef.current.max) / 2 : sm.controls.target.z;
    const center = projectToPlaneZ(nx, ny, zMid);
    if (!center) return null;
    const wb = loaderRef.current?.worldBox;
    const bounds = new THREE6__namespace.Vector3(20, 20, 20);
    if (wb && !wb.isEmpty()) wb.getSize(bounds);
    const half = new THREE6__namespace.Vector3(
      Math.max(0.1, Math.min(bounds.x, bounds.x / 4)) / 2,
      Math.max(0.1, Math.min(bounds.y, bounds.y / 4)) / 2,
      Math.max(0.2, Math.min(bounds.z, bounds.z / 12, 8)) / 2
    );
    return new THREE6__namespace.Box3(
      center.clone().sub(half),
      center.clone().add(half)
    );
  }, [projectToPlaneZ]);
  const getNDC = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      nx: (e.clientX - rect.left) / rect.width * 2 - 1,
      ny: -((e.clientY - rect.top) / rect.height) * 2 + 1
    };
  };
  const handleDblClick = React30.useCallback((e) => {
    const sm = smRef.current;
    const anim = animRef.current;
    if (!sm || !anim) return;
    const { nx, ny } = getNDC(e);
    const hit = sm.pickPoint(nx, ny, pickWindowSize(e.altKey)) ?? projectToPlaneZ(nx, ny, sm.controls.target.z);
    if (!hit) return;
    anim.flyTo({ position: sm.camera.position.clone(), target: hit, duration: 600 });
  }, [projectToPlaneZ]);
  const handleMouseDown = React30.useCallback((e) => {
    const sm = smRef.current;
    if (!sm) return;
    measureDownRef.current = { x: e.clientX, y: e.clientY };
    const fh = clipRef.current?.faceHandles;
    if (fh && fh.isAttached() && e.button === 0) {
      if (fh.onPointerDown(e.clientX, e.clientY)) {
        e.preventDefault();
        sm.controls.enabled = false;
        return;
      }
    }
    const rr = clipRef.current?.rotationRings;
    if (rr && rr.isAttached() && e.button === 0 && !clipRef.current?.isGizmoDragging()) {
      if (rr.onPointerDown(e.clientX, e.clientY)) {
        e.preventDefault();
        sm.controls.enabled = false;
        return;
      }
    }
    if (activeTool === "measure-volume" && e.button === 0) {
      const vd = volumeDragRef.current;
      if (vd && vd.phase === "height") {
        if (vd.footprintBox) {
          measureRef.current?.addVolumeMeasurement(vd.footprintBox);
        }
        volumeDragRef.current = null;
        sm.controls.enabled = true;
        return;
      }
      e.preventDefault();
      sm.controls.enabled = false;
      const { nx, ny } = getNDC(e);
      const startWorld = pickVisiblePoint(nx, ny);
      if (startWorld) {
        volumeDragRef.current = {
          phase: "footprint",
          startWorld,
          planeZ: startWorld.z,
          baseZ: startWorld.z
        };
      }
      return;
    }
    if (activeTool !== "section-box" || e.button !== 0) return;
    clipDownRef.current = { x: e.clientX, y: e.clientY };
  }, [activeTool, pickVisiblePoint]);
  const handleMouseMove = React30.useCallback((e) => {
    const fh = clipRef.current?.faceHandles;
    if (fh && fh.isDragging()) {
      fh.onPointerMove(e.clientX, e.clientY);
      return;
    }
    const rr = clipRef.current?.rotationRings;
    if (rr && rr.isDragging()) {
      rr.onPointerMove(e.clientX, e.clientY);
      return;
    }
    if (fh && fh.isAttached()) fh.updateHover(e.clientX, e.clientY);
    if (rr && rr.isAttached()) rr.updateHover(e.clientX, e.clientY);
    const vd = volumeDragRef.current;
    if (vd && activeTool === "measure-volume") {
      if (vd.phase === "footprint") {
        const { nx, ny } = getNDC(e);
        const endWorld = projectToPlaneZ(nx, ny, vd.planeZ);
        if (!endWorld) return;
        measureRef.current?.setVolumeDraft(
          footprintSlab(vd.startWorld, endWorld, vd.baseZ ?? vd.planeZ)
        );
      } else if (vd.phase === "height" && vd.footprintBox && vd.startClientY !== void 0) {
        const deltaY = vd.startClientY - e.clientY;
        const extent = Math.max(0.1, Math.abs(deltaY) * worldUnitsPerPixel());
        const base2 = vd.baseZ ?? vd.footprintBox.min.z;
        const box = vd.footprintBox.clone();
        if (deltaY >= 0) {
          box.min.z = base2;
          box.max.z = base2 + extent;
        } else {
          box.min.z = base2 - extent;
          box.max.z = base2;
        }
        vd.footprintBox.copy(box);
        measureRef.current?.setVolumeDraft(box);
      }
      return;
    }
    if (activeTool === "section-box") {
      const { nx, ny } = getNDC(e);
      const box = buildClipDraftAt(nx, ny);
      clipDraftRef.current = box;
      clipRef.current?.setDraft(box);
      return;
    }
    if (activeTool.startsWith("measure-") && smRef.current) {
      const rect = e.currentTarget.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      const nx = cx / rect.width * 2 - 1;
      const ny = -(cy / rect.height) * 2 + 1;
      preciseRef.current = e.altKey;
      const c = cursorRef.current;
      const nudged = c && (c.cx !== c.mx || c.cy !== c.my);
      if (nudged && Math.hypot(cx - c.mx, cy - c.my) < NUDGE_JITTER) return;
      cursorRef.current = { cx, cy, mx: cx, my: cy, w: rect.width, h: rect.height };
      scheduleSnap(nx, ny);
      magRef.current?.update(cx, cy);
    }
    if (activeTool === "none" && showMarkers && markerRef.current && smRef.current) {
      const { nx, ny } = getNDC(e);
      markerRef.current.setHovered(markerRef.current.pick(nx, ny, smRef.current.getActiveCamera()));
    }
  }, [activeTool, showMarkers, scheduleSnap, buildClipDraftAt, footprintSlab, worldUnitsPerPixel]);
  const handleMouseUp = React30.useCallback((e) => {
    const sm = smRef.current;
    const fh = clipRef.current?.faceHandles;
    if (fh && fh.isDragging()) {
      fh.onPointerUp();
      if (sm) sm.controls.enabled = true;
      return;
    }
    const rrUp = clipRef.current?.rotationRings;
    if (rrUp && rrUp.isDragging()) {
      rrUp.onPointerUp();
      if (sm) sm.controls.enabled = true;
      return;
    }
    const vdUp = volumeDragRef.current;
    if (vdUp && vdUp.phase === "footprint" && activeTool === "measure-volume") {
      const { nx, ny } = getNDC(e);
      const endWorld = projectToPlaneZ(nx, ny, vdUp.planeZ);
      if (endWorld) {
        const base2 = vdUp.baseZ ?? vdUp.planeZ;
        const box = footprintSlab(vdUp.startWorld, endWorld, base2);
        if (!box.isEmpty()) {
          volumeDragRef.current = {
            phase: "height",
            startWorld: vdUp.startWorld,
            planeZ: vdUp.planeZ,
            footprintBox: box,
            startClientY: e.clientY,
            baseZ: base2
          };
          return;
        }
      }
      volumeDragRef.current = null;
      measureRef.current?.setVolumeDraft(null);
      if (sm) sm.controls.enabled = true;
      return;
    }
    if (sm) sm.controls.enabled = true;
    if (activeTool === "section-box" && e.button === 0) {
      const down = clipDownRef.current;
      clipDownRef.current = null;
      const moved = down ? Math.hypot(e.clientX - down.x, e.clientY - down.y) > DRAG_THRESHOLD : true;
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
  const handleClick = React30.useCallback((e) => {
    if (axisRef.current?.handleClick(e.clientX, e.clientY)) return;
    if (activeTool === "section-box") return;
    const sm = smRef.current;
    if (!sm) return;
    const { nx, ny } = getNDC(e);
    if (activeTool === "none" && showMarkers && markerRef.current) {
      const idx = markerRef.current.pick(nx, ny, sm.getActiveCamera());
      if (idx >= 0) {
        markerRef.current.setSelected(idx);
        setSelectedCamera(cameras[idx]);
        config.onCameraSelect?.(cameras[idx]);
      }
    }
    if (activeTool.startsWith("measure-")) {
      const down = measureDownRef.current;
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > DRAG_THRESHOLD) return;
      commitPoint(nx, ny);
    }
  }, [activeTool, cameras, config, showMarkers, commitPoint]);
  const handleMouseLeave = React30.useCallback(() => {
    cancelSnap();
    lastSnapRef.current = null;
    cursorRef.current = null;
    preciseRef.current = false;
    measureRef.current?.clearSnap();
    magRef.current?.clearCursor();
    setLoupe(null);
    markerRef.current?.setHovered(-1);
  }, [cancelSnap]);
  const handleContextMenu = React30.useCallback((e) => {
    e.preventDefault();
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
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: cn("relative w-full h-full overflow-hidden bg-[hsl(var(--viewport-bg))]", className), children: [
    /* @__PURE__ */ jsxRuntime.jsx(
      "div",
      {
        ref: containerRef,
        className: "w-full h-full select-none",
        onClick: handleClick,
        onDoubleClick: handleDblClick,
        onMouseDown: handleMouseDown,
        onMouseMove: handleMouseMove,
        onMouseUp: handleMouseUp,
        onMouseLeave: handleMouseLeave,
        onContextMenu: handleContextMenu,
        onDragStart: (e) => e.preventDefault(),
        style: {
          // Keep the OS cursor visible while measuring — the user must never
          // lose the pointer. The 3D snap crosshair shows where the pick will
          // LAND (it can differ from the cursor when snapping), the OS
          // crosshair shows where the mouse IS.
          cursor: activeTool === "section-box" || activeTool.startsWith("measure-") ? "crosshair" : "default"
        }
      }
    ),
    /* @__PURE__ */ jsxRuntime.jsx(MagnifierReadout, { readout: loupe, t, lang: numberLocale }),
    activeTool !== "none" && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "absolute top-3 left-1/2 -translate-x-1/2 bg-black/70 text-[hsl(var(--brand))] text-xs font-mono px-3 py-1 rounded-full pointer-events-none", children: [
      activeTool === "measure-point" && t.hintPoint,
      activeTool === "measure-distance" && t.hintDistance,
      activeTool === "measure-height" && t.hintHeight,
      activeTool === "measure-area" && t.hintArea,
      activeTool === "measure-angle" && t.hintAngle,
      activeTool === "measure-profile" && t.hintProfile,
      activeTool === "measure-volume" && (volumeDragRef.current?.phase === "height" ? t.hintVolumeHeight : t.hintVolumeFootprint),
      activeTool === "section-box" && t.hintSectionBox
    ] }),
    loadError != null && !contextLost && /* @__PURE__ */ jsxRuntime.jsx(
      "div",
      {
        "data-pcv-load-error": true,
        role: "alert",
        className: "absolute inset-0 z-10 flex items-center justify-center p-4 bg-[hsl(var(--background)/0.85)]",
        children: /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "max-w-sm rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4 text-center text-[hsl(var(--card-foreground))] shadow-lg", children: [
          /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-sm font-medium", children: t.loadErrorTitle }),
          /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-1 text-xs text-[hsl(var(--muted-foreground))]", children: t.loadErrorBody }),
          /* @__PURE__ */ jsxRuntime.jsx(exports.Button, { className: "mt-3", size: "sm", onClick: () => retryLoadRef.current?.(), children: t.loadErrorRetry })
        ] })
      }
    ),
    contextLost && /* @__PURE__ */ jsxRuntime.jsx(
      "div",
      {
        "data-pcv-context-lost": true,
        role: "alert",
        className: "absolute inset-0 z-10 flex items-center justify-center p-4 bg-[hsl(var(--background)/0.85)]",
        children: /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "max-w-sm rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4 text-center text-[hsl(var(--card-foreground))] shadow-lg", children: [
          /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-sm font-medium", children: t.contextLostTitle }),
          /* @__PURE__ */ jsxRuntime.jsx("p", { className: "mt-1 text-xs text-[hsl(var(--muted-foreground))]", children: t.contextLostBody }),
          /* @__PURE__ */ jsxRuntime.jsx(exports.Button, { className: "mt-3", size: "sm", disabled: recovering, "aria-busy": recovering, onClick: () => void recover(), children: t.contextLostReload })
        ] })
      }
    )
  ] });
}
var DRAG_THRESHOLD, NUDGE_JITTER, NUDGE, SNAP_COLOR;
var init_viewport = __esm({
  "src/components/viewport.tsx"() {
    "use client";
    init_utils();
    init_button();
    init_viewer_provider();
    init_data_provider();
    init_locale_context();
    init_dist();
    init_dist();
    init_dist();
    init_dist();
    init_dist();
    init_dist();
    init_dist();
    init_dist();
    init_dist();
    init_dist();
    init_use_snap_throttle();
    init_magnifier_readout();
    DRAG_THRESHOLD = 5;
    NUDGE_JITTER = 2;
    NUDGE = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1]
    };
    SNAP_COLOR = "#DCD546";
  }
});

// src/index.ts
init_dist();
var ThemeContext = React30.createContext(null);
function useTheme() {
  const ctx = React30.useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside <ThemeProvider>");
  return ctx;
}
function ThemeProvider({
  defaultTheme = "dark",
  theme: hostTheme,
  storageKey = "pcv-theme",
  children
}) {
  const [theme, setThemeState] = React30.useState(() => {
    if (hostTheme) return hostTheme;
    if (typeof window === "undefined") return defaultTheme;
    return localStorage.getItem(storageKey) ?? defaultTheme;
  });
  const [, forceUpdate] = React30.useReducer((n3) => n3 + 1, 0);
  const followed = hostTheme ?? defaultTheme;
  const firstRun = React30.useRef(true);
  React30.useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    setThemeState(followed);
  }, [followed]);
  const resolvedTheme = theme === "system" ? typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light" : theme;
  React30.useEffect(() => {
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", forceUpdate);
    return () => mq.removeEventListener("change", forceUpdate);
  }, [theme]);
  const setTheme = (t) => {
    setThemeState(t);
    if (typeof window !== "undefined") localStorage.setItem(storageKey, t);
  };
  const toggleTheme = () => setTheme(resolvedTheme === "dark" ? "light" : "dark");
  return /* @__PURE__ */ jsxRuntime.jsx(ThemeContext.Provider, { value: { theme, resolvedTheme, setTheme, toggleTheme }, children });
}

// src/components/pano-cloud-viewer.tsx
init_viewer_provider();
init_data_provider();
init_locale_context();

// src/components/workspace-layout.tsx
init_utils();

// src/ui/tooltip.tsx
init_utils();
var armed = false;
var keyboard = false;
if (typeof document !== "undefined") {
  document.addEventListener("keydown", (e) => {
    const key = typeof e.key === "string" ? e.key : "";
    armed = key === "Tab" || key.startsWith("Arrow");
  }, true);
  document.addEventListener("pointerdown", () => armed = false, true);
  document.addEventListener("focusin", () => {
    keyboard = armed;
    armed = false;
  }, true);
}
var Grouped = React30__default.default.createContext(false);
function TooltipProvider({ children, ...props }) {
  return /* @__PURE__ */ jsxRuntime.jsx(TooltipPrimitive__namespace.Provider, { ...props, children: /* @__PURE__ */ jsxRuntime.jsx(Grouped.Provider, { value: true, children }) });
}
var Tooltip = TooltipPrimitive__namespace.Root;
var TooltipTrigger = TooltipPrimitive__namespace.Trigger;
var TooltipContent = React30__default.default.forwardRef(({ className, sideOffset = 4, ...props }, ref) => {
  const root = usePcvRoot();
  return /* @__PURE__ */ jsxRuntime.jsx(TooltipPrimitive__namespace.Portal, { container: root?.current ?? void 0, children: /* @__PURE__ */ jsxRuntime.jsx(
    TooltipPrimitive__namespace.Content,
    {
      ref,
      sideOffset,
      className: cn(
        "z-50 overflow-hidden rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--popover))] px-3 py-1.5 text-xs text-[hsl(var(--popover-foreground))] shadow-md",
        "animate-in fade-in-0 zoom-in-95",
        "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
        "data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2",
        "data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
        className
      ),
      ...props
    }
  ) });
});
TooltipContent.displayName = "TooltipContent";
function Tip({ label, children, onFocus, onPointerMove, ...props }) {
  const grouped = React30__default.default.useContext(Grouped);
  const repeatsName = React30__default.default.isValidElement(children) && children.props["aria-label"] === label;
  const tip = /* @__PURE__ */ jsxRuntime.jsxs(TooltipPrimitive__namespace.Root, { children: [
    /* @__PURE__ */ jsxRuntime.jsx(
      TooltipPrimitive__namespace.Trigger,
      {
        asChild: true,
        ...props,
        ...repeatsName ? { "aria-describedby": void 0 } : {},
        onFocus: (e) => {
          onFocus?.(e);
          if (!keyboard) e.preventDefault();
        },
        onPointerMove: (e) => {
          onPointerMove?.(e);
          if (e.pointerType !== "mouse") e.preventDefault();
        },
        children
      }
    ),
    /* @__PURE__ */ jsxRuntime.jsx(TooltipContent, { children: label })
  ] });
  return grouped ? tip : /* @__PURE__ */ jsxRuntime.jsx(TooltipPrimitive__namespace.Provider, { children: tip });
}
var IconButton = React30__default.default.forwardRef(({ label, type = "button", ...props }, ref) => /* @__PURE__ */ jsxRuntime.jsx(Tip, { label, children: /* @__PURE__ */ jsxRuntime.jsx("button", { ref, type, "aria-label": label, ...props }) }));
IconButton.displayName = "IconButton";

// src/components/workspace-layout.tsx
init_viewer_provider();
init_data_provider();
init_locale_context();
function useIsMobile(breakpointPx = 768) {
  const [isMobile, setIsMobile] = React30.useState(
    () => typeof window !== "undefined" ? window.innerWidth < breakpointPx : false
  );
  React30.useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${breakpointPx - 1}px)`);
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [breakpointPx]);
  return isMobile;
}

// src/components/toolbar/main-toolbar.tsx
init_utils();
init_viewer_provider();
init_locale_context();

// src/hooks/use-navigation-actions.ts
init_viewer_provider();
var PRESET_DIRS = {
  top: [0, -0.035, 1],
  bottom: [0, -0.035, -1],
  front: [0, -1, 0],
  back: [0, 1, 0],
  left: [-1, 0, 0],
  right: [1, 0, 0]
};
function useNavigationActions() {
  const { sceneManager, cameraAnimator, loader, navigationMode, setNavigationMode, projection, setProjection } = useViewer();
  const flyToFrame = React30.useCallback((dir) => {
    if (!sceneManager || !loader) return;
    const box = loader.frameBox;
    if (box.isEmpty()) return;
    const { position, target } = sceneManager.fitParams(box, dir);
    const up = new THREE6__namespace.Vector3(0, 0, 1);
    if (cameraAnimator) {
      cameraAnimator.flyTo({ position, target, up, duration: 600 });
    } else {
      sceneManager.camera.position.copy(position);
      sceneManager.camera.up.copy(up);
      sceneManager.controls.target.copy(target);
      sceneManager.controls.update();
    }
  }, [sceneManager, loader, cameraAnimator]);
  const fitToView = React30.useCallback(() => flyToFrame(), [flyToFrame]);
  const flyToView = React30.useCallback((preset) => {
    const d = PRESET_DIRS[preset];
    flyToFrame(new THREE6__namespace.Vector3(d[0], d[1], d[2]));
  }, [flyToFrame]);
  return {
    navigationMode,
    setNavigationMode,
    projection,
    setProjection,
    fitToView,
    flyToView
  };
}

// src/components/toolbar/view-controls.tsx
init_locale_context();
var CUBE_WIRE = /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
  /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M12 2L22 8V16L12 22L2 16V8Z", stroke: "currentColor", strokeWidth: "1.2", strokeLinejoin: "round", fill: "none" }),
  /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M12 12L22 8", stroke: "currentColor", strokeWidth: "1.2" }),
  /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M12 12L2 8", stroke: "currentColor", strokeWidth: "1.2" }),
  /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M12 12V22", stroke: "currentColor", strokeWidth: "1.2" })
] });
function TopIcon() {
  return /* @__PURE__ */ jsxRuntime.jsxs("svg", { viewBox: "0 0 24 24", width: "14", height: "14", children: [
    CUBE_WIRE,
    /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M2 8L12 2L22 8L12 12Z", fill: "currentColor", fillOpacity: "0.35" })
  ] });
}
function BottomIcon() {
  return /* @__PURE__ */ jsxRuntime.jsxs("svg", { viewBox: "0 0 24 24", width: "14", height: "14", children: [
    CUBE_WIRE,
    /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M2 16L12 22L22 16L12 12Z", fill: "currentColor", fillOpacity: "0.35" })
  ] });
}
function FrontIcon() {
  return /* @__PURE__ */ jsxRuntime.jsxs("svg", { viewBox: "0 0 24 24", width: "14", height: "14", children: [
    CUBE_WIRE,
    /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M2 8L12 12V22L2 16Z", fill: "currentColor", fillOpacity: "0.35" })
  ] });
}
function BackIcon() {
  return /* @__PURE__ */ jsxRuntime.jsxs("svg", { viewBox: "0 0 24 24", width: "14", height: "14", children: [
    CUBE_WIRE,
    /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M22 8L12 12V22L22 16Z", fill: "currentColor", fillOpacity: "0.35" })
  ] });
}
function LeftIcon() {
  return /* @__PURE__ */ jsxRuntime.jsxs("svg", { viewBox: "0 0 24 24", width: "14", height: "14", children: [
    CUBE_WIRE,
    /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M2 8L12 2V12L2 16Z", fill: "currentColor", fillOpacity: "0.35" })
  ] });
}
function RightIcon() {
  return /* @__PURE__ */ jsxRuntime.jsxs("svg", { viewBox: "0 0 24 24", width: "14", height: "14", children: [
    CUBE_WIRE,
    /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M22 8L12 2V12L22 16Z", fill: "currentColor", fillOpacity: "0.35" })
  ] });
}
var VIEW_DEFS = [
  { titleKey: "viewTop", preset: "top", icon: TopIcon },
  { titleKey: "viewBottom", preset: "bottom", icon: BottomIcon },
  { titleKey: "viewFront", preset: "front", icon: FrontIcon },
  { titleKey: "viewBack", preset: "back", icon: BackIcon },
  { titleKey: "viewLeft", preset: "left", icon: LeftIcon },
  { titleKey: "viewRight", preset: "right", icon: RightIcon }
];
function FitIcon() {
  return /* @__PURE__ */ jsxRuntime.jsxs("svg", { viewBox: "0 0 24 24", width: "14", height: "14", fill: "none", stroke: "currentColor", strokeWidth: "1.2", strokeLinejoin: "round", children: [
    /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M2 7V2h5M17 2h5v5M22 17v5h-5M7 22H2v-5" }),
    /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M7 12l5-4 5 4v5H7z", fill: "currentColor", fillOpacity: "0.35" })
  ] });
}
function ViewControls() {
  const { flyToView, fitToView } = useNavigationActions();
  const t = useLocale().toolbar;
  return /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
    /* @__PURE__ */ jsxRuntime.jsx(ToolbarIconBtn, { icon: /* @__PURE__ */ jsxRuntime.jsx(FitIcon, {}), title: t.viewFit, active: false, onClick: fitToView }),
    VIEW_DEFS.map((v) => /* @__PURE__ */ jsxRuntime.jsx(
      ToolbarIconBtn,
      {
        icon: /* @__PURE__ */ jsxRuntime.jsx(v.icon, {}),
        title: t[v.titleKey] ?? v.titleKey,
        active: false,
        onClick: () => flyToView(v.preset)
      },
      v.titleKey
    ))
  ] });
}

// src/components/toolbar/display-controls.tsx
init_viewer_provider();
init_data_provider();
init_locale_context();
init_utils();
var COLOR_MODES = [
  { value: "rgb", labelKey: "colorRgb" },
  { value: "height", labelKey: "colorElevation" },
  { value: "intensity", labelKey: "colorIntensity" },
  { value: "intensity_gradient", labelKey: "colorIntensityGradient" },
  { value: "classification", labelKey: "colorClassification" },
  { value: "return_number", labelKey: "colorReturnNumber" },
  { value: "source", labelKey: "colorSource" }
];
var QUALITY_PRESETS = [
  { value: "performance", shape: 0, sizeType: 0, label: "qualityPerformance" },
  // SQUARE + FIXED
  { value: "balanced", shape: 1, sizeType: 2, label: "qualityBalanced" },
  // CIRCLE + ADAPTIVE
  { value: "high", shape: 2, sizeType: 2, label: "qualityHigh" }
  // PARABOLOID + ADAPTIVE
];
function OrbitIcon({ className }) {
  return /* @__PURE__ */ jsxRuntime.jsxs("svg", { viewBox: "0 0 24 24", fill: "none", className, width: "14", height: "14", children: [
    /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M5 8l7-4 7 4v8l-7 4-7-4V8z", stroke: "currentColor", strokeWidth: "1.3", strokeLinejoin: "round" }),
    /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M5 8l7 4 7-4", stroke: "currentColor", strokeWidth: "1.3", strokeLinejoin: "round" }),
    /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M12 12v8", stroke: "currentColor", strokeWidth: "1.3" }),
    /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M20 5a9.5 9.5 0 0 0-4-2.5", stroke: "currentColor", strokeWidth: "1.3", strokeLinecap: "round" }),
    /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M20 5l-1.5-2M20 5l2-1", stroke: "currentColor", strokeWidth: "1", strokeLinecap: "round" })
  ] });
}
function FreeIcon({ className }) {
  return /* @__PURE__ */ jsxRuntime.jsxs("svg", { viewBox: "0 0 24 24", fill: "none", className, width: "14", height: "14", children: [
    /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M7 9l5-3 5 3v6l-5 3-5-3V9z", stroke: "currentColor", strokeWidth: "1.3", strokeLinejoin: "round" }),
    /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M7 9l5 3 5-3", stroke: "currentColor", strokeWidth: "1.3", strokeLinejoin: "round" }),
    /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M12 12v6", stroke: "currentColor", strokeWidth: "1.3" }),
    /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M4 8a8.5 8.5 0 0 1 2-3", stroke: "currentColor", strokeWidth: "1.3", strokeLinecap: "round" }),
    /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M4 8l-1.5-1.5M4 8l1.5-2", stroke: "currentColor", strokeWidth: "1", strokeLinecap: "round" })
  ] });
}
function PanIcon({ className }) {
  return /* @__PURE__ */ jsxRuntime.jsxs("svg", { viewBox: "0 0 24 24", fill: "none", className, width: "14", height: "14", children: [
    /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M5 8l7-4 7 4v8l-7 4-7-4V8z", stroke: "currentColor", strokeWidth: "1.3", strokeLinejoin: "round" }),
    /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M5 8l7 4 7-4", stroke: "currentColor", strokeWidth: "1.3", strokeLinejoin: "round" }),
    /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M12 12v8", stroke: "currentColor", strokeWidth: "1.3" }),
    /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M5 8l7-4 7 4-7 4z", fill: "currentColor", fillOpacity: "0.25" }),
    /* @__PURE__ */ jsxRuntime.jsx("path", { d: "M3 20h4M3 20l1.5-1.5M3 20l1.5 1.5", stroke: "currentColor", strokeWidth: "1", strokeLinecap: "round" })
  ] });
}
function PerspectiveIcon({ className }) {
  return /* @__PURE__ */ jsxRuntime.jsxs("svg", { viewBox: "0 0 24 24", fill: "none", className, width: "14", height: "14", children: [
    /* @__PURE__ */ jsxRuntime.jsx("rect", { x: "3", y: "4", width: "12", height: "12", rx: "0.5", stroke: "currentColor", strokeWidth: "1.3" }),
    /* @__PURE__ */ jsxRuntime.jsx("rect", { x: "9", y: "7", width: "12", height: "12", rx: "0.5", stroke: "currentColor", strokeWidth: "1.3" }),
    /* @__PURE__ */ jsxRuntime.jsx("line", { x1: "3", y1: "4", x2: "9", y2: "7", stroke: "currentColor", strokeWidth: "1.3" }),
    /* @__PURE__ */ jsxRuntime.jsx("line", { x1: "15", y1: "4", x2: "21", y2: "7", stroke: "currentColor", strokeWidth: "1.3" }),
    /* @__PURE__ */ jsxRuntime.jsx("line", { x1: "3", y1: "16", x2: "9", y2: "19", stroke: "currentColor", strokeWidth: "1.3" }),
    /* @__PURE__ */ jsxRuntime.jsx("line", { x1: "15", y1: "16", x2: "21", y2: "19", stroke: "currentColor", strokeWidth: "1.3" })
  ] });
}
function OrthoIcon({ className }) {
  return /* @__PURE__ */ jsxRuntime.jsxs("svg", { viewBox: "0 0 24 24", fill: "none", className, width: "14", height: "14", children: [
    /* @__PURE__ */ jsxRuntime.jsx("rect", { x: "4", y: "4", width: "10", height: "10", stroke: "currentColor", strokeWidth: "1.3" }),
    /* @__PURE__ */ jsxRuntime.jsx("rect", { x: "10", y: "10", width: "10", height: "10", stroke: "currentColor", strokeWidth: "1.3" }),
    /* @__PURE__ */ jsxRuntime.jsx("line", { x1: "4", y1: "4", x2: "10", y2: "10", stroke: "currentColor", strokeWidth: "1.3" }),
    /* @__PURE__ */ jsxRuntime.jsx("line", { x1: "14", y1: "4", x2: "20", y2: "10", stroke: "currentColor", strokeWidth: "1.3" }),
    /* @__PURE__ */ jsxRuntime.jsx("line", { x1: "4", y1: "14", x2: "10", y2: "20", stroke: "currentColor", strokeWidth: "1.3" }),
    /* @__PURE__ */ jsxRuntime.jsx("line", { x1: "14", y1: "14", x2: "20", y2: "20", stroke: "currentColor", strokeWidth: "1.3" })
  ] });
}
var NAV_MODES = [
  { value: "orbit", icon: OrbitIcon, titleKey: "navOrbitTitle" },
  { value: "free", icon: FreeIcon, titleKey: "navFreeTitle" },
  { value: "pan", icon: PanIcon, titleKey: "navPanTitle" }
];
var PROJ_MODES = [
  { value: "perspective", icon: PerspectiveIcon, titleKey: "camPerspectiveTitle" },
  { value: "orthographic", icon: OrthoIcon, titleKey: "camOrthographicTitle" }
];
var iconBtnClass = (active) => `flex items-center justify-center min-w-8 min-h-8 p-1 rounded transition-colors cursor-pointer border ${active ? "bg-[hsl(var(--brand)/0.2)] text-[hsl(var(--brand))] border-[hsl(var(--brand)/0.4)]" : "text-muted-foreground hover:text-foreground border-transparent hover:border-[hsl(var(--border))]"}`;
function ViewModeControls() {
  const { navigationMode, setNavigationMode, projection, setProjection } = useViewer();
  const t = useLocale().toolbar;
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-1.5 px-1", children: [
    /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex items-center gap-0.5 border border-[hsl(var(--border))] rounded p-0.5", children: NAV_MODES.map((nm) => /* @__PURE__ */ jsxRuntime.jsx(
      IconButton,
      {
        className: iconBtnClass(navigationMode === nm.value),
        label: t[nm.titleKey],
        "aria-pressed": navigationMode === nm.value,
        onClick: () => setNavigationMode(nm.value),
        children: /* @__PURE__ */ jsxRuntime.jsx(nm.icon, {})
      },
      nm.value
    )) }),
    /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex items-center gap-0.5 border border-[hsl(var(--border))] rounded p-0.5", children: PROJ_MODES.map((pm) => /* @__PURE__ */ jsxRuntime.jsx(
      IconButton,
      {
        className: iconBtnClass(projection === pm.value),
        label: t[pm.titleKey],
        "aria-pressed": projection === pm.value,
        onClick: () => setProjection(pm.value),
        children: /* @__PURE__ */ jsxRuntime.jsx(pm.icon, {})
      },
      pm.value
    )) })
  ] });
}
function DisplayControls() {
  const { pointBudget, setPointBudget, pointSize, setPointSize, loader, colorMode, setColorMode, uiMode } = useViewer();
  const { metadata } = useData();
  const budgetRange = budgetSliderRange(metadata?.points);
  const t = useLocale().toolbar;
  const lang = useLocale().numberLocale;
  const [quality, setQuality] = React30.useState("balanced");
  const isPro = uiMode === "professional";
  const handleBudget = (e) => {
    const val = Number(e.target.value);
    setPointBudget(val);
    loader?.setPointBudget(val);
  };
  const handleSize = (e) => {
    const val = Number(e.target.value);
    setPointSize(val);
    loader?.setPointSize(val);
  };
  const handleColorMode = async (e) => {
    const mode = e.target.value;
    setColorMode(mode);
    await loader?.setColorMode(mode);
  };
  const handleQuality = (e) => {
    const preset = QUALITY_PRESETS.find((p) => p.value === e.target.value);
    if (!preset) return;
    setQuality(preset.value);
    loader?.setPointShape(preset.shape);
    loader?.setPointSizeType(preset.sizeType);
  };
  const selectClass = "bg-[hsl(var(--toolbar-bg))] border border-[hsl(var(--border))] rounded px-1 py-0.5 text-xs font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-[hsl(var(--brand))] cursor-pointer";
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-2 px-1", children: [
    isPro && /* @__PURE__ */ jsxRuntime.jsx(
      "select",
      {
        value: colorMode,
        onChange: handleColorMode,
        className: selectClass,
        title: t.colorMode,
        children: COLOR_MODES.map((cm) => /* @__PURE__ */ jsxRuntime.jsx("option", { value: cm.value, children: t[cm.labelKey] ?? cm.value }, cm.value))
      }
    ),
    isPro && /* @__PURE__ */ jsxRuntime.jsx(
      "select",
      {
        value: quality,
        onChange: handleQuality,
        className: selectClass,
        title: t.quality,
        children: QUALITY_PRESETS.map((q) => /* @__PURE__ */ jsxRuntime.jsx("option", { value: q.value, children: t[q.label] ?? q.value }, q.value))
      }
    ),
    isPro && /* @__PURE__ */ jsxRuntime.jsxs("label", { className: "flex items-center gap-1.5 text-xs text-muted-foreground font-mono", children: [
      /* @__PURE__ */ jsxRuntime.jsx("span", { className: "hidden lg:block", children: t.budget }),
      /* @__PURE__ */ jsxRuntime.jsx(
        "input",
        {
          type: "range",
          min: budgetRange.min,
          max: budgetRange.max,
          step: budgetRange.step,
          value: pointBudget,
          onChange: handleBudget,
          className: "pcv-slider w-16",
          title: t.pointBudgetTitle(pointBudget / 1e6)
        }
      ),
      /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "text-right tabular-nums whitespace-nowrap", children: [
        formatNumber(pointBudget / 1e6, 0, lang),
        " ",
        t.millionUnit
      ] })
    ] }),
    isPro && /* @__PURE__ */ jsxRuntime.jsxs("label", { className: "flex items-center gap-1.5 text-xs text-muted-foreground font-mono", children: [
      /* @__PURE__ */ jsxRuntime.jsx("span", { className: "hidden lg:block", children: t.size }),
      /* @__PURE__ */ jsxRuntime.jsx(
        "input",
        {
          type: "range",
          min: 0.1,
          max: 5,
          step: 0.1,
          value: pointSize,
          onChange: handleSize,
          className: "pcv-slider w-12",
          title: t.pointSizeTitle(pointSize)
        }
      )
    ] })
  ] });
}

// src/components/toolbar/export-tools.tsx
init_viewer_provider();
init_locale_context();
init_dist();
function ExportTools() {
  const { exporter } = useViewer();
  const t = useLocale().exportPanel;
  const pcvRoot = usePcvRoot();
  const [open, setOpen] = React30.useState(false);
  const [view, setView] = React30.useState("current");
  const [scale, setScale] = React30.useState(2);
  const [bg, setBg] = React30.useState("white");
  const [fmt, setFmt] = React30.useState("png");
  const [exporting, setExporting] = React30.useState(false);
  const btnRef = React30.useRef(null);
  const popoverRef = React30.useRef(null);
  const [pos, setPos] = React30.useState({ top: 0, right: 0 });
  React30.useEffect(() => {
    if (open && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      setPos({ top: rect.bottom + 4, right: window.innerWidth - rect.right });
    }
  }, [open]);
  const handleClickOutside = React30.useCallback((e) => {
    if (popoverRef.current && !popoverRef.current.contains(e.target) && btnRef.current && !btnRef.current.contains(e.target)) {
      setOpen(false);
    }
  }, []);
  React30.useEffect(() => {
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [open, handleClickOutside]);
  const doExport = async () => {
    if (!exporter) return;
    setExporting(true);
    try {
      const url = await exporter.capture({ view, scale, background: bg, showScaleBar: false, format: fmt });
      const date = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
      exports.ExportManager.download(url, `pointcloud_${view}_${date}.${fmt}`);
    } finally {
      setExporting(false);
      setOpen(false);
    }
  };
  const views = [
    { value: "current", label: t.viewCurrent },
    { value: "top", label: t.viewTop },
    { value: "front", label: t.viewFront },
    { value: "side", label: t.viewSide },
    { value: "back", label: t.viewBack }
  ];
  const bgLabels = {
    white: t.bgWhite,
    black: t.bgBlack,
    transparent: t.bgTransparent
  };
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { ref: btnRef, children: [
    /* @__PURE__ */ jsxRuntime.jsx(
      ToolbarIconBtn,
      {
        icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Download, { size: 14 }),
        title: t.exportImageTitle,
        active: open,
        onClick: () => setOpen(!open)
      }
    ),
    open && reactDom.createPortal(
      /* @__PURE__ */ jsxRuntime.jsxs(
        "div",
        {
          ref: popoverRef,
          style: { position: "fixed", top: pos.top, right: pos.right, zIndex: 9999 },
          className: "bg-[hsl(var(--popover))] border border-[hsl(var(--border))] rounded-lg shadow-xl p-3 w-52 text-xs text-foreground",
          children: [
            /* @__PURE__ */ jsxRuntime.jsx("p", { className: "font-bold mb-2 text-[hsl(var(--brand))]", children: t.title }),
            /* @__PURE__ */ jsxRuntime.jsx("label", { className: "block mb-1 text-muted-foreground", children: t.view }),
            /* @__PURE__ */ jsxRuntime.jsx(
              "select",
              {
                value: view,
                onChange: (e) => setView(e.target.value),
                className: "w-full mb-2 bg-muted text-foreground rounded px-1 py-0.5 text-xs border border-[hsl(var(--border))]",
                children: views.map((v) => /* @__PURE__ */ jsxRuntime.jsx("option", { value: v.value, children: v.label }, v.value))
              }
            ),
            /* @__PURE__ */ jsxRuntime.jsx("label", { className: "block mb-1 text-muted-foreground", children: t.scale }),
            /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex gap-1 mb-2", children: [1, 2, 4].map((s) => /* @__PURE__ */ jsxRuntime.jsxs(
              "button",
              {
                onClick: () => setScale(s),
                className: `flex-1 py-0.5 rounded text-xs border transition-colors ${scale === s ? "border-[hsl(var(--brand))] text-[hsl(var(--brand))] bg-[hsl(var(--brand)/0.15)]" : "border-[hsl(var(--border))] text-muted-foreground hover:text-foreground"}`,
                children: [
                  s,
                  "x"
                ]
              },
              s
            )) }),
            /* @__PURE__ */ jsxRuntime.jsx("label", { className: "block mb-1 text-muted-foreground", children: t.background }),
            /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex gap-1 mb-2", children: ["white", "black", "transparent"].map((b) => /* @__PURE__ */ jsxRuntime.jsx(
              "button",
              {
                onClick: () => setBg(b),
                className: `flex-1 py-0.5 rounded text-xs border transition-colors ${bg === b ? "border-[hsl(var(--brand))] text-[hsl(var(--brand))] bg-[hsl(var(--brand)/0.15)]" : "border-[hsl(var(--border))] text-muted-foreground hover:text-foreground"}`,
                children: bgLabels[b]
              },
              b
            )) }),
            /* @__PURE__ */ jsxRuntime.jsx("label", { className: "block mb-1 text-muted-foreground", children: t.format }),
            /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex gap-1 mb-3", children: ["png", "jpeg"].map((f) => /* @__PURE__ */ jsxRuntime.jsx(
              "button",
              {
                onClick: () => setFmt(f),
                className: `flex-1 py-0.5 rounded text-xs border transition-colors uppercase ${fmt === f ? "border-[hsl(var(--brand))] text-[hsl(var(--brand))] bg-[hsl(var(--brand)/0.15)]" : "border-[hsl(var(--border))] text-muted-foreground hover:text-foreground"}`,
                children: f
              },
              f
            )) }),
            /* @__PURE__ */ jsxRuntime.jsx(
              "button",
              {
                onClick: doExport,
                disabled: exporting,
                className: "w-full py-1.5 bg-[hsl(var(--brand))] text-[hsl(var(--brand-foreground))] rounded font-medium hover:opacity-90 disabled:opacity-50 transition-opacity",
                children: exporting ? t.exporting : t.download
              }
            )
          ]
        }
      ),
      pcvRoot?.current ?? document.body
    )
  ] });
}
var FullscreenContext = React30.createContext(null);
var FullscreenProvider = FullscreenContext.Provider;
function useFullscreen() {
  return React30.useContext(FullscreenContext);
}
function useFullscreenState(root, target, onChange, show = true) {
  const [full, setFull] = React30.useState(false);
  React30.useEffect(() => {
    const follow = () => {
      if (!document.fullscreenElement) setFull(false);
    };
    document.addEventListener("fullscreenchange", follow);
    return () => document.removeEventListener("fullscreenchange", follow);
  }, []);
  React30.useEffect(() => {
    if (!full) return;
    const esc = (e) => {
      if (e.key === "Escape" && !e.defaultPrevented && !document.fullscreenElement) setFull(false);
    };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [full]);
  const fullRef = React30.useRef(full);
  fullRef.current = full;
  React30.useEffect(() => () => {
    if (target === "document" && fullRef.current && document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {
      });
    }
  }, [target]);
  const changed = React30.useRef(onChange);
  changed.current = onChange;
  const first = React30.useRef(true);
  React30.useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    changed.current?.(full);
  }, [full]);
  const toggle = React30.useCallback(() => {
    if (full) {
      setFull(false);
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {
      });
    } else {
      setFull(true);
      const el = target === "document" ? document.documentElement : root.current;
      void el?.requestFullscreen?.()?.catch(() => {
      });
    }
  }, [full, target, root]);
  return { full, toggle, show };
}
function FullscreenIcon({ full, size = 16 }) {
  return full ? /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Minimize2, { size, "aria-hidden": true }) : /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Maximize2, { size, "aria-hidden": true });
}
function ToolbarSection({ label, children, className }) {
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: cn("flex items-center gap-0.5 px-2 border-r border-[hsl(var(--toolbar-border))] last:border-r-0", className), children: [
    children,
    label && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-xs text-muted-foreground/50 ml-1 hidden xl:block font-mono uppercase tracking-wider", children: label })
  ] });
}
function MainToolbar({ onToggleRenderSettings, renderSettingsOpen }) {
  const { uiMode } = useViewer();
  const t = useLocale().toolbar;
  const tv = useLocale().viewport;
  const fs = useFullscreen();
  const isPro = uiMode === "professional";
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center h-10 px-2 gap-0 select-none overflow-x-auto", children: [
    /* @__PURE__ */ jsxRuntime.jsxs(ToolbarSection, { children: [
      /* @__PURE__ */ jsxRuntime.jsx(ViewControls, {}),
      /* @__PURE__ */ jsxRuntime.jsx(ViewModeControls, {})
    ] }),
    /* @__PURE__ */ jsxRuntime.jsxs(ToolbarSection, { children: [
      /* @__PURE__ */ jsxRuntime.jsx(DisplayControls, {}),
      isPro && /* @__PURE__ */ jsxRuntime.jsx(
        ToolbarIconBtn,
        {
          icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.SlidersHorizontal, { size: 14 }),
          active: renderSettingsOpen,
          onClick: onToggleRenderSettings,
          title: t.settings
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex-1" }),
    /* @__PURE__ */ jsxRuntime.jsxs(ToolbarSection, { children: [
      isPro && /* @__PURE__ */ jsxRuntime.jsx(ExportTools, {}),
      fs?.show && /* @__PURE__ */ jsxRuntime.jsx(
        ToolbarIconBtn,
        {
          icon: /* @__PURE__ */ jsxRuntime.jsx(FullscreenIcon, { full: fs.full, size: 14 }),
          active: fs.full,
          onClick: fs.toggle,
          title: fs.full ? tv.exitFullscreen : tv.fullscreen
        }
      )
    ] })
  ] });
}
function ToolbarIconBtn({ icon, label, active, onClick, title }) {
  return /* @__PURE__ */ jsxRuntime.jsxs(
    IconButton,
    {
      label: title ?? label ?? "",
      onClick,
      className: cn(
        // 32 px hit target around the 14 px icon.
        "flex items-center justify-center gap-1 min-w-8 min-h-8 px-1.5 py-1 rounded text-xs transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))]",
        active ? "bg-[hsl(var(--brand)/0.2)] text-[hsl(var(--brand))]" : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
      ),
      children: [
        icon,
        label && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "hidden xl:block", children: label })
      ]
    }
  );
}

// src/components/toolbar/tool-rail.tsx
init_utils();
init_viewer_provider();
init_locale_context();

// src/lib/confirm-clear.ts
function confirmClearAll(manager, question) {
  const count = manager?.getAll().length ?? 0;
  if (count === 0) return false;
  return window.confirm(question(count));
}
function RailBtn({ icon, title, active, onClick, disabled, compact }) {
  return /* @__PURE__ */ jsxRuntime.jsx(
    IconButton,
    {
      label: title,
      "aria-pressed": active,
      onClick,
      disabled,
      className: cn(
        "flex items-center justify-center rounded transition-colors",
        compact ? "w-8 h-8" : "w-9 h-9",
        active ? "bg-[hsl(var(--brand)/0.2)] text-[hsl(var(--brand))]" : "text-muted-foreground hover:text-foreground hover:bg-muted/60",
        disabled && "opacity-30 cursor-not-allowed"
      ),
      children: icon
    }
  );
}
function Divider() {
  return /* @__PURE__ */ jsxRuntime.jsx("div", { className: "w-px h-6 my-auto bg-[hsl(var(--border))] mx-0.5" });
}
var BASIC_MEASURES = [
  { type: "point", tool: "measure-point", icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.MapPin, { size: 15 }), titleKey: "measurePoint" },
  { type: "distance", tool: "measure-distance", icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Ruler, { size: 15 }), titleKey: "measureDistance" },
  { type: "height", tool: "measure-height", icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowUpDown, { size: 15 }), titleKey: "measureHeight" }
];
var ADVANCED_MEASURES = [
  { type: "area", tool: "measure-area", icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Pentagon, { size: 15 }), titleKey: "measureArea" },
  { type: "volume", tool: "measure-volume", icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Package, { size: 15 }), titleKey: "measureVolume" },
  { type: "angle", tool: "measure-angle", icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Triangle, { size: 15 }), titleKey: "measureAngle" },
  { type: "profile", tool: "measure-profile", icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Waypoints, { size: 15 }), titleKey: "measureProfile" }
];
function ToolRail() {
  const { activeTool, setActiveTool, clipManager, loader, measurementManager, setMeasurementList, uiMode, selectedClipBoxId, showMagnifier, setShowMagnifier } = useViewer();
  const t = useLocale().toolRail;
  const confirmQuestion = useLocale().measurementsPanel.confirmClearAll;
  const isPro = uiMode === "professional";
  const toggle = (tool) => setActiveTool(activeTool === tool ? "none" : tool);
  const boxes = clipManager?.getBoxes() ?? [];
  const hasClipBox = boxes.length > 0;
  const clipSelected = !!selectedClipBoxId;
  const toggleClipBox = () => {
    if (!clipManager || !loader) return;
    if (!hasClipBox) {
      if (loader.worldBox.isEmpty()) return;
      const entry = clipManager.addDefaultBox(loader.worldBox);
      clipManager.selectBox(entry.id);
    } else if (clipSelected) {
      clipManager.selectBox(null);
    } else {
      clipManager.selectBox(boxes[0].id);
    }
  };
  const clearClipBox = () => {
    clipManager?.clear();
    if (activeTool === "section-box") setActiveTool("none");
  };
  const clearMeasurements = () => {
    if (!confirmClearAll(measurementManager, confirmQuestion)) return;
    measurementManager?.clearAll();
    setMeasurementList([]);
  };
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-row items-center gap-0.5 px-2 py-1 h-11 shrink-0", children: [
    BASIC_MEASURES.map((def) => /* @__PURE__ */ jsxRuntime.jsx(
      RailBtn,
      {
        icon: def.icon,
        title: t[def.titleKey],
        active: activeTool === def.tool,
        onClick: () => toggle(def.tool)
      },
      def.tool
    )),
    isPro && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
      /* @__PURE__ */ jsxRuntime.jsx(Divider, {}),
      ADVANCED_MEASURES.map((def) => /* @__PURE__ */ jsxRuntime.jsx(
        RailBtn,
        {
          icon: def.icon,
          title: t[def.titleKey],
          active: activeTool === def.tool,
          onClick: () => toggle(def.tool)
        },
        def.tool
      ))
    ] }),
    /* @__PURE__ */ jsxRuntime.jsx(
      RailBtn,
      {
        icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ZoomIn, { size: 14 }),
        title: t.magnifier,
        active: showMagnifier,
        onClick: () => setShowMagnifier(!showMagnifier),
        compact: true
      }
    ),
    /* @__PURE__ */ jsxRuntime.jsx(
      RailBtn,
      {
        icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { size: 13 }),
        title: t.clearMeasurements,
        onClick: clearMeasurements,
        compact: true
      }
    ),
    isPro && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
      /* @__PURE__ */ jsxRuntime.jsx(Divider, {}),
      /* @__PURE__ */ jsxRuntime.jsx(
        RailBtn,
        {
          icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.BoxSelect, { size: 15 }),
          title: !hasClipBox ? t.drawClipBox : clipSelected ? t.deselectClipBox : t.editClipBox,
          active: clipSelected,
          onClick: toggleClipBox
        }
      ),
      hasClipBox && /* @__PURE__ */ jsxRuntime.jsx(
        RailBtn,
        {
          icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { size: 13 }),
          title: t.removeClipBox,
          onClick: clearClipBox,
          compact: true
        }
      )
    ] })
  ] });
}

// src/components/sidebar/sidebar.tsx
init_locale_context();
init_viewer_provider();
init_data_provider();

// src/components/sidebar/layers-panel.tsx
init_utils();
init_viewer_provider();
init_data_provider();

// src/components/sidebar/classification-panel.tsx
init_viewer_provider();
init_locale_context();
var CLASS_DEFS = [
  { code: 0, color: "#aaaaaa" },
  { code: 1, color: "#888888" },
  { code: 2, color: "#c8a46e" },
  { code: 3, color: "#5ec45e" },
  { code: 4, color: "#2ea02e" },
  { code: 5, color: "#006600" },
  { code: 6, color: "#e07070" },
  { code: 7, color: "#ff4444" },
  { code: 9, color: "#4488ff" },
  { code: 17, color: "#cc88ff" },
  { code: 18, color: "#ff8800" }
];
function ClassificationPanel() {
  const { loader } = useViewer();
  const t = useLocale().classificationPanel;
  const [visible, setVisible] = React30.useState(
    Object.fromEntries(CLASS_DEFS.map((c) => [c.code, true]))
  );
  const toggle = (code) => {
    setVisible((prev) => {
      const next = { ...prev, [code]: !prev[code] };
      const cloud = loader?.getPointCloud();
      if (cloud?.material) {
        const mat = cloud.material;
        if (mat.classification) {
          const THREE5 = window.THREE;
          const hexColor = CLASS_DEFS.find((c) => c.code === code)?.color ?? "#ffffff";
          mat.classification[code] = { visible: next[code], color: THREE5 ? new THREE5.Color(hexColor) : hexColor };
        }
      }
      return next;
    });
  };
  const toggleAll = (on) => {
    const next = Object.fromEntries(CLASS_DEFS.map((c) => [c.code, on]));
    setVisible(next);
  };
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-col h-full overflow-y-auto p-2", children: [
    /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center justify-between mb-2", children: [
      /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs font-bold text-muted-foreground uppercase tracking-wide", children: t.title }),
      /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex gap-1", children: [
        /* @__PURE__ */ jsxRuntime.jsx("button", { onClick: () => toggleAll(true), className: "text-xs text-muted-foreground hover:text-foreground transition-colors", children: t.all }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-muted-foreground text-xs", children: "/" }),
        /* @__PURE__ */ jsxRuntime.jsx("button", { onClick: () => toggleAll(false), className: "text-xs text-muted-foreground hover:text-foreground transition-colors", children: t.none })
      ] })
    ] }),
    CLASS_DEFS.map((cls) => /* @__PURE__ */ jsxRuntime.jsxs("label", { className: "flex items-center gap-2 py-1 cursor-pointer group", children: [
      /* @__PURE__ */ jsxRuntime.jsx(
        "input",
        {
          type: "checkbox",
          checked: visible[cls.code] ?? true,
          onChange: () => toggle(cls.code),
          className: "accent-[hsl(var(--brand))] w-3 h-3 shrink-0"
        }
      ),
      /* @__PURE__ */ jsxRuntime.jsx("span", { className: "w-2.5 h-2.5 rounded-sm shrink-0", style: { background: cls.color } }),
      /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-xs font-mono text-foreground", children: cls.code }),
      /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-xs text-muted-foreground truncate", children: t.classLabels[cls.code] ?? String(cls.code) })
    ] }, cls.code))
  ] });
}

// src/ui/toggle-row.tsx
init_utils();
function ToggleRow({ icon, label, active, onToggle, disabled, hint }) {
  const on = active && !disabled;
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "button",
    {
      onClick: disabled ? void 0 : onToggle,
      disabled,
      "aria-pressed": on,
      title: hint ?? label,
      className: cn(
        "flex items-center gap-2.5 w-full px-2 py-2 rounded-lg transition-colors text-left",
        disabled ? "opacity-40 cursor-not-allowed" : "hover:bg-muted"
      ),
      children: [
        /* @__PURE__ */ jsxRuntime.jsx("span", { className: cn("text-muted-foreground", on && "text-[hsl(var(--brand))]"), children: icon }),
        /* @__PURE__ */ jsxRuntime.jsxs("span", { className: "flex-1 min-w-0", children: [
          /* @__PURE__ */ jsxRuntime.jsx("span", { className: "block text-xs text-foreground truncate", children: label }),
          hint && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "block text-xs text-muted-foreground/60 truncate", children: hint })
        ] }),
        /* @__PURE__ */ jsxRuntime.jsx(
          "div",
          {
            className: cn(
              "w-7 h-4 rounded-full transition-colors flex items-center px-0.5 shrink-0",
              on ? "bg-[hsl(var(--brand)/0.6)]" : "bg-muted"
            ),
            children: /* @__PURE__ */ jsxRuntime.jsx(
              "div",
              {
                className: cn(
                  "w-3 h-3 rounded-full bg-foreground transition-transform",
                  on && "translate-x-3"
                )
              }
            )
          }
        )
      ]
    }
  );
}

// src/components/sidebar/layers-panel.tsx
init_locale_context();
function LayersPanel() {
  const {
    showMarkers,
    setShowMarkers,
    showMeasurements,
    setShowMeasurements
  } = useViewer();
  const { cameras } = useData();
  const hasPanoramas = cameras.length > 0;
  const t = useLocale().sidebar;
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "p-3 space-y-1 overflow-y-auto h-full", children: [
    /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs font-mono uppercase tracking-widest text-muted-foreground/60 px-1 mb-1", children: t.tabLayers }),
    hasPanoramas && /* @__PURE__ */ jsxRuntime.jsx(
      ToggleRow,
      {
        icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Camera, { size: 15 }),
        label: t.tabPanoramas,
        active: showMarkers,
        onToggle: () => setShowMarkers(!showMarkers)
      }
    ),
    /* @__PURE__ */ jsxRuntime.jsx(
      ToggleRow,
      {
        icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Ruler, { size: 15 }),
        label: t.tabMeasurements,
        active: showMeasurements,
        onToggle: () => setShowMeasurements(!showMeasurements)
      }
    ),
    /* @__PURE__ */ jsxRuntime.jsx(ClassificationSection, {})
  ] });
}
function ClassificationSection() {
  const [open, setOpen] = React30__default.default.useState(false);
  const t = useLocale().sidebar;
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "mt-1 border-t border-border pt-1", children: [
    /* @__PURE__ */ jsxRuntime.jsxs(
      "button",
      {
        onClick: () => setOpen((o) => !o),
        className: "flex items-center gap-2.5 w-full px-2 py-2 rounded-lg hover:bg-muted transition-colors text-left",
        children: [
          /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-muted-foreground", children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Tag, { size: 15 }) }),
          /* @__PURE__ */ jsxRuntime.jsx("span", { className: "flex-1 text-xs text-foreground", children: t.tabClassification }),
          /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ChevronRight, { size: 14, className: cn("text-muted-foreground/60 transition-transform", open && "rotate-90") })
        ]
      }
    ),
    open && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "max-h-64 overflow-y-auto", children: /* @__PURE__ */ jsxRuntime.jsx(ClassificationPanel, {}) })
  ] });
}

// src/components/sidebar/pano-panel.tsx
init_utils();
init_viewer_provider();
init_data_provider();
init_locale_context();
function PanoPanel() {
  const { cameraAnimator, markerManager, setSelectedCamera, showMarkers, setShowMarkers } = useViewer();
  const { cameras } = useData();
  const t = useLocale().panoPanel;
  const tToolbar = useLocale().toolbar;
  const lang = useLocale().numberLocale;
  const [query, setQuery] = React30.useState("");
  const [selected, setSelected] = React30.useState(null);
  const filtered = React30.useMemo(() => {
    const q = query.toLowerCase();
    return cameras.filter((c) => !q || c.name.toLowerCase().includes(q) || String(c.index).includes(q));
  }, [cameras, query]);
  const flyTo = (idx) => {
    const cam = cameras[idx];
    if (!cam || !cameraAnimator) return;
    setSelected(idx);
    markerManager?.setSelected(idx);
    if (cam.position) {
      cameraAnimator.flyToCamera([cam.position.x, cam.position.y, cam.position.z], cam.yaw_deg ?? 0);
    }
  };
  const openPano = (idx) => {
    const cam = cameras[idx];
    if (!cam) return;
    setSelected(idx);
    setSelectedCamera(cam);
    markerManager?.setSelected(idx);
  };
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-col h-full", children: [
    /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "p-2 border-b border-[hsl(var(--border))] shrink-0", children: [
      /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-1.5 bg-muted rounded px-2 py-1", children: [
        /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Search, { size: 11, className: "text-muted-foreground shrink-0" }),
        /* @__PURE__ */ jsxRuntime.jsx(
          "input",
          {
            value: query,
            onChange: (e) => setQuery(e.target.value),
            placeholder: t.searchPlaceholder,
            className: "flex-1 bg-transparent text-xs outline-none text-foreground placeholder:text-muted-foreground"
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center justify-between mt-1.5", children: [
        /* @__PURE__ */ jsxRuntime.jsxs("p", { className: "text-xs text-muted-foreground font-mono", children: [
          filtered.length,
          " / ",
          cameras.length
        ] }),
        /* @__PURE__ */ jsxRuntime.jsxs(
          "button",
          {
            onClick: () => setShowMarkers(!showMarkers),
            title: tToolbar.togglePanoramas,
            "aria-label": tToolbar.togglePanoramas,
            className: cn(
              "flex items-center gap-1 px-1.5 py-0.5 rounded text-xs transition-colors",
              showMarkers ? "text-[hsl(var(--brand))] bg-[hsl(var(--brand)/0.12)] hover:bg-[hsl(var(--brand)/0.2)]" : "text-muted-foreground hover:text-foreground hover:bg-muted"
            ),
            children: [
              showMarkers ? /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Eye, { size: 11 }) : /* @__PURE__ */ jsxRuntime.jsx(lucideReact.EyeOff, { size: 11 }),
              /* @__PURE__ */ jsxRuntime.jsx("span", { children: tToolbar.panoramas })
            ]
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex-1 overflow-y-auto", children: filtered.length === 0 ? /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs text-muted-foreground text-center mt-8 px-4", children: t.noResults }) : filtered.map((cam) => /* @__PURE__ */ jsxRuntime.jsxs(
      "div",
      {
        className: `flex items-center gap-2 px-2 py-1.5 cursor-pointer border-b border-[hsl(var(--border)/0.4)] hover:bg-muted transition-colors
                ${selected === cam.index ? "bg-[hsl(var(--brand)/0.12)] border-l-2 border-l-[hsl(var(--brand))]" : ""}`,
        onClick: () => openPano(cam.index),
        children: [
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "w-10 h-7 rounded shrink-0 bg-muted overflow-hidden", children: cam.thumbnail || cam.image ? /* @__PURE__ */ jsxRuntime.jsx(
            "img",
            {
              src: cam.thumbnail ?? cam.image ?? void 0,
              alt: cam.name,
              className: "w-full h-full object-cover",
              loading: "lazy",
              onError: (e) => {
                e.target.style.display = "none";
              }
            }
          ) : /* @__PURE__ */ jsxRuntime.jsx("div", { className: "w-full h-full flex items-center justify-center", children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Navigation, { size: 10, className: "text-muted-foreground" }) }) }),
          /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex-1 min-w-0", children: [
            /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs font-mono truncate text-foreground", children: cam.name }),
            cam.position && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs text-muted-foreground font-mono", children: formatCoord(cam.position.x, cam.position.y, cam.position.z, 1, lang) })
          ] }),
          /* @__PURE__ */ jsxRuntime.jsx(
            IconButton,
            {
              onClick: (e) => {
                e.stopPropagation();
                flyTo(cam.index);
              },
              label: t.flyTo,
              className: "shrink-0 text-muted-foreground hover:text-[hsl(var(--brand))] transition-colors",
              children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Navigation, { size: 11 })
            }
          )
        ]
      },
      cam.index
    )) })
  ] });
}

// src/components/sidebar/scene-panel.tsx
init_viewer_provider();
init_locale_context();
init_data_provider();
init_utils();

// src/components/toolbar/clip-toolbar.tsx
init_utils();

// src/hooks/use-clip-actions.ts
init_viewer_provider();
function useClipActions() {
  const { clipManager, loader, clipBoxEntries, selectedClipBoxId, activeTool, setActiveTool } = useViewer();
  const boxes = clipBoxEntries;
  const hasClipBox = boxes.length > 0;
  const clipMode = boxes.find((b) => b.visible)?.mode ?? "outside";
  const addBox = React30.useCallback(() => {
    if (!clipManager || !loader) return;
    if (loader.worldBox.isEmpty()) return;
    const entry = clipManager.addDefaultBox(loader.worldBox);
    clipManager.selectBox(entry.id);
  }, [clipManager, loader]);
  const clearAll = React30.useCallback(() => {
    clipManager?.clear();
    if (activeTool === "section-box") setActiveTool("none");
  }, [clipManager, activeTool, setActiveTool]);
  const toggleMode = React30.useCallback(() => {
    const next = clipMode === "outside" ? "inside" : "outside";
    clipManager?.setModeAll(next);
  }, [clipManager, clipMode]);
  const setEnabled = React30.useCallback((enabled) => {
    clipManager?.setEnabled(enabled);
  }, [clipManager]);
  const isEnabled = clipManager?.isEnabled() ?? true;
  const outlinesVisible = clipManager?.areOutlinesVisible() ?? true;
  const setOutlinesVisible = React30.useCallback((visible) => {
    clipManager?.setOutlinesVisible(visible);
  }, [clipManager]);
  const selectBox = React30.useCallback((id) => {
    clipManager?.selectBox(id);
  }, [clipManager]);
  const resetRotation = React30.useCallback((id) => {
    clipManager?.resetRotation(id);
  }, [clipManager]);
  const setTransformMode = React30.useCallback((_mode) => {
    if (!clipManager) return;
    if (!clipManager.getSelectedId() && boxes[0]) clipManager.selectBox(boxes[0].id);
  }, [clipManager, boxes]);
  const removeBox = React30.useCallback((id) => {
    clipManager?.removeBox(id);
  }, [clipManager]);
  const setBoxVisible = React30.useCallback((id, visible) => {
    clipManager?.setBoxVisible(id, visible);
  }, [clipManager]);
  const setModeAll = React30.useCallback((mode) => {
    clipManager?.setModeAll(mode);
  }, [clipManager]);
  return {
    boxes,
    selectedBoxId: selectedClipBoxId,
    hasClipBox,
    clipMode,
    isEnabled,
    outlinesVisible,
    addBox,
    clearAll,
    toggleMode,
    setEnabled,
    setOutlinesVisible,
    selectBox,
    resetRotation,
    setTransformMode,
    removeBox,
    setBoxVisible,
    setModeAll
  };
}

// src/components/toolbar/clip-toolbar.tsx
init_locale_context();
function ClipToolbar() {
  const { boxes, selectedBoxId: selectedClipBoxId, addBox, clearAll, setModeAll, selectBox, removeBox, setBoxVisible, isEnabled, setEnabled, outlinesVisible, setOutlinesVisible, resetRotation } = useClipActions();
  const t = useLocale().clipToolbar;
  const [enabled, setEnabledLocal] = React30__default.default.useState(isEnabled);
  const [outlines, setOutlinesLocal] = React30__default.default.useState(outlinesVisible);
  React30__default.default.useEffect(() => {
    setEnabledLocal(isEnabled);
    setOutlinesLocal(outlinesVisible);
  }, [isEnabled, outlinesVisible, boxes]);
  const firstVisible = boxes.find((b) => b.visible);
  const isInside = (firstVisible?.mode ?? "outside") === "inside";
  const hasBoxes = boxes.length > 0;
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-col w-full py-2 px-1 select-none", children: [
    /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center justify-between px-1 mb-1.5", children: [
      /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-1.5 text-xs font-bold text-foreground", children: [
        /* @__PURE__ */ jsxRuntime.jsx(lucideReact.BoxSelect, { size: 13, className: "text-[hsl(var(--brand))]" }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { children: t.title })
      ] }),
      /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-0.5", children: [
        /* @__PURE__ */ jsxRuntime.jsxs(
          "button",
          {
            title: t.addBox,
            onClick: addBox,
            className: "flex items-center gap-1 px-1.5 py-0.5 rounded text-xs text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors",
            children: [
              /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Plus, { size: 12 }),
              /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-xs", children: t.addBox })
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntime.jsx(
          IconButton,
          {
            label: t.clearAll,
            onClick: clearAll,
            className: "flex items-center gap-1 px-1.5 py-0.5 rounded text-xs text-muted-foreground hover:text-foreground hover:bg-destructive/20 hover:text-destructive transition-colors",
            children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Trash2, { size: 12 })
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntime.jsx("div", { className: "h-px bg-muted mx-1 mb-1.5" }),
    !hasBoxes && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "px-1 text-xs text-muted-foreground", children: t.empty }),
    hasBoxes && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
      /* @__PURE__ */ jsxRuntime.jsx("div", { className: "px-1 mb-1.5", children: /* @__PURE__ */ jsxRuntime.jsxs(
        "button",
        {
          onClick: () => {
            const next = !enabled;
            setEnabledLocal(next);
            setEnabled(next);
          },
          title: enabled ? t.clippingOn : t.clippingOff,
          className: cn(
            "w-full flex items-center gap-1.5 px-2 py-1 rounded text-xs transition-colors border",
            enabled ? "bg-[hsl(var(--brand)/0.15)] border-[hsl(var(--brand)/0.4)] text-[hsl(var(--brand))]" : "border-border text-muted-foreground hover:text-foreground hover:bg-muted/60"
          ),
          children: [
            enabled ? /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Scissors, { size: 12 }) : /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ScissorsLineDashed, { size: 12 }),
            /* @__PURE__ */ jsxRuntime.jsx("span", { className: "flex-1 text-left", children: enabled ? t.clippingOn : t.clippingOff }),
            /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Power, { size: 12, className: enabled ? "text-[hsl(var(--brand))]" : "text-muted-foreground" })
          ]
        }
      ) }),
      /* @__PURE__ */ jsxRuntime.jsx("div", { className: "px-1 mb-1.5", children: /* @__PURE__ */ jsxRuntime.jsxs(
        "button",
        {
          onClick: () => {
            const next = !outlines;
            setOutlinesLocal(next);
            setOutlinesVisible(next);
          },
          title: outlines ? t.outlinesOn : t.outlinesOff,
          className: cn(
            "w-full flex items-center gap-1.5 px-2 py-1 rounded text-xs transition-colors border",
            outlines ? "bg-[hsl(var(--brand)/0.15)] border-[hsl(var(--brand)/0.4)] text-[hsl(var(--brand))]" : "border-border text-muted-foreground hover:text-foreground hover:bg-muted/60"
          ),
          children: [
            outlines ? /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Eye, { size: 12 }) : /* @__PURE__ */ jsxRuntime.jsx(lucideReact.EyeOff, { size: 12 }),
            /* @__PURE__ */ jsxRuntime.jsx("span", { className: "flex-1 text-left", children: outlines ? t.outlinesOn : t.outlinesOff })
          ]
        }
      ) }),
      /* @__PURE__ */ jsxRuntime.jsx("div", { className: "px-1 mb-1.5", children: /* @__PURE__ */ jsxRuntime.jsxs(
        "button",
        {
          onClick: () => setModeAll(isInside ? "outside" : "inside"),
          className: cn(
            "w-full flex items-center gap-1.5 px-2 py-1 rounded text-xs transition-colors",
            "border",
            isInside ? "bg-[hsl(var(--brand)/0.15)] border-[hsl(var(--brand)/0.4)] text-[hsl(var(--brand))]" : "border-border text-muted-foreground hover:text-foreground hover:bg-muted/60"
          ),
          children: [
            /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Scissors, { size: 12 }),
            /* @__PURE__ */ jsxRuntime.jsx("span", { children: isInside ? t.keepInside : t.keepOutside })
          ]
        }
      ) }),
      /* @__PURE__ */ jsxRuntime.jsx("div", { className: "max-h-40 overflow-y-auto flex flex-col gap-0.5 px-1", children: boxes.map((box) => {
        const isSelected = box.id === selectedClipBoxId;
        return /* @__PURE__ */ jsxRuntime.jsxs(
          "div",
          {
            className: cn(
              "flex items-center gap-1 rounded px-1 py-0.5 transition-colors",
              isSelected ? "bg-[hsl(var(--brand)/0.15)]" : "hover:bg-muted/40"
            ),
            children: [
              /* @__PURE__ */ jsxRuntime.jsx(
                IconButton,
                {
                  label: box.visible ? t.hide : t.show,
                  onClick: () => setBoxVisible(box.id, !box.visible),
                  className: "flex-shrink-0 p-0.5 rounded text-muted-foreground hover:text-foreground transition-colors",
                  children: box.visible ? /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Eye, { size: 12 }) : /* @__PURE__ */ jsxRuntime.jsx(lucideReact.EyeOff, { size: 12 })
                }
              ),
              /* @__PURE__ */ jsxRuntime.jsx(
                "button",
                {
                  title: box.name,
                  onClick: () => selectBox(isSelected ? null : box.id),
                  className: cn(
                    "flex-1 text-left text-xs truncate rounded transition-colors",
                    isSelected ? "text-[hsl(var(--brand))]" : "text-muted-foreground hover:text-foreground"
                  ),
                  children: box.name
                }
              ),
              /* @__PURE__ */ jsxRuntime.jsx(
                IconButton,
                {
                  label: t.delete,
                  onClick: () => removeBox(box.id),
                  className: "flex-shrink-0 p-0.5 rounded text-muted-foreground hover:text-destructive transition-colors",
                  children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Trash2, { size: 12 })
                }
              )
            ]
          },
          box.id
        );
      }) }),
      selectedClipBoxId && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
        /* @__PURE__ */ jsxRuntime.jsx("div", { className: "h-px bg-muted mx-1 mt-1.5 mb-1.5" }),
        /* @__PURE__ */ jsxRuntime.jsx("div", { className: "px-1", children: /* @__PURE__ */ jsxRuntime.jsxs(
          "button",
          {
            onClick: () => resetRotation(),
            title: t.resetRotation,
            className: "w-full flex items-center justify-center gap-1.5 px-2 py-1 rounded text-xs border border-border text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors",
            children: [
              /* @__PURE__ */ jsxRuntime.jsx(lucideReact.RotateCcw, { size: 12 }),
              /* @__PURE__ */ jsxRuntime.jsx("span", { children: t.resetRotation })
            ]
          }
        ) })
      ] })
    ] })
  ] });
}
function ScenePanel() {
  const { measurementList, measurementManager, setMeasurementList, loader, uiMode } = useViewer();
  const t = useLocale().scenePanel;
  const tm = useLocale().measurementsPanel;
  const confirmQuestion = tm.confirmClearAll;
  const lang = useLocale().numberLocale;
  const deleteLabel = useLocale().clipToolbar.delete;
  const { metadata } = useData();
  const typeLabel = {
    point: tm.typePoint,
    distance: tm.typeDistance,
    height: tm.typeHeight,
    area: tm.typeArea,
    volume: tm.typeVolume,
    angle: tm.typeAngle,
    profile: tm.typeProfile
  };
  const isPro = uiMode === "professional";
  const deleteMeasurement = (id) => {
    measurementManager?.remove(id);
    setMeasurementList((prev) => prev.filter((m) => m.id !== id));
  };
  const clearAll = () => {
    if (!confirmClearAll(measurementManager, confirmQuestion)) return;
    measurementManager?.clearAll();
    setMeasurementList([]);
  };
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-col h-full overflow-y-auto text-xs", children: [
    /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "p-2 border-b border-[hsl(var(--border))]", children: [
      /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs font-bold text-muted-foreground uppercase tracking-wide mb-1.5", children: t.pointClouds }),
      loader?.getPointCloud() ? /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-2 py-1", children: [
        /* @__PURE__ */ jsxRuntime.jsx(lucideReact.CloudCog, { size: 12, className: "text-[hsl(var(--brand))] shrink-0" }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { className: "flex-1 truncate font-mono text-foreground", children: metadata?.name || t.pointClouds })
      ] }) : /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-muted-foreground text-xs", children: t.noCloudLoaded })
    ] }),
    /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "p-2 border-b border-[hsl(var(--border))]", children: [
      /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center justify-between mb-1.5", children: [
        /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs font-bold text-muted-foreground uppercase tracking-wide", children: t.measurements }),
        measurementList.length > 0 && /* @__PURE__ */ jsxRuntime.jsx(IconButton, { onClick: clearAll, label: t.clearAll, className: "text-muted-foreground hover:text-destructive transition-colors", children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Trash2, { size: 11 }) })
      ] }),
      measurementList.length === 0 ? /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs text-muted-foreground", children: t.none }) : measurementList.map((m) => /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-1.5 py-0.5 group", children: [
        /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Ruler, { size: 11, className: "text-muted-foreground shrink-0" }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { className: "flex-1 truncate text-foreground", children: typeLabel[m.type] ?? m.label }),
        m.value !== void 0 && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-mono text-xs text-[hsl(var(--brand))]", children: formatNumber(m.value, 2, lang) }),
        /* @__PURE__ */ jsxRuntime.jsx(
          IconButton,
          {
            onClick: () => deleteMeasurement(m.id),
            label: deleteLabel,
            className: "opacity-0 group-hover:opacity-100 focus-visible:opacity-100 text-muted-foreground hover:text-destructive transition-all",
            children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Trash2, { size: 10 })
          }
        )
      ] }, m.id))
    ] }),
    isPro && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "border-t border-[hsl(var(--border))]", children: [
      /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs font-bold text-muted-foreground uppercase tracking-wide px-2 pt-2", children: t.sections }),
      /* @__PURE__ */ jsxRuntime.jsx(ClipToolbar, {})
    ] })
  ] });
}

// src/components/sidebar/measurements-panel.tsx
init_viewer_provider();
init_locale_context();
init_utils();
function InlineEdit({
  value,
  onSave,
  activateOn = "click",
  displayClassName,
  inputClassName,
  title
}) {
  const [editing, setEditing] = React30.useState(false);
  const [draft, setDraft] = React30.useState(value);
  const inputRef = React30.useRef(null);
  React30.useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);
  const begin = () => {
    setDraft(value);
    setEditing(true);
  };
  const save = () => {
    const trimmed = draft.trim();
    if (trimmed && trimmed !== value) onSave(trimmed);
    setEditing(false);
  };
  if (!editing) {
    return /* @__PURE__ */ jsxRuntime.jsx(
      "p",
      {
        className: displayClassName,
        onClick: activateOn === "click" ? begin : void 0,
        onDoubleClick: activateOn === "dblclick" ? begin : void 0,
        title,
        children: value
      }
    );
  }
  return /* @__PURE__ */ jsxRuntime.jsx(
    "input",
    {
      ref: inputRef,
      type: "text",
      value: draft,
      onChange: (e) => setDraft(e.target.value),
      onKeyDown: (e) => {
        if (e.key === "Enter") save();
        if (e.key === "Escape") setEditing(false);
      },
      onBlur: save,
      className: inputClassName
    }
  );
}
function formatValue(m, lang) {
  if (m.value === void 0) return "\u2014";
  switch (m.type) {
    case "distance":
    case "height":
    case "profile":
      return formatLength(m.value, lang);
    case "area":
      return formatArea(m.value, lang);
    case "volume":
      return formatVolume(m.value, lang);
    case "angle":
      return formatAngle(m.value, lang);
    case "point":
      if (m.points[0]) return formatCoord(m.points[0].x, m.points[0].y, m.points[0].z, 2, lang);
      return "\u2014";
    default:
      return formatNumber(m.value, 3, lang);
  }
}
function MeasurementsPanel() {
  const { measurementList, measurementManager, setMeasurementList } = useViewer();
  const t = useLocale().measurementsPanel;
  const lang = useLocale().numberLocale;
  ({
    point: t.typePoint,
    distance: t.typeDistance,
    height: t.typeHeight,
    area: t.typeArea,
    volume: t.typeVolume,
    angle: t.typeAngle,
    profile: t.typeProfile
  });
  const del = (id) => {
    measurementManager?.remove(id);
    setMeasurementList((prev) => prev.filter((m) => m.id !== id));
  };
  const clearAll = () => {
    if (!confirmClearAll(measurementManager, t.confirmClearAll)) return;
    measurementManager?.clearAll();
    setMeasurementList([]);
  };
  const downloadCSV = () => {
    const csv = exportMeasurementsCSV(measurementList);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `measurements_${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };
  const handleRename = (id, name) => {
    measurementManager?.rename(id, name);
    setMeasurementList((prev) => prev.map((m) => m.id === id ? { ...m, label: name } : m));
  };
  if (measurementList.length === 0) {
    return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-col items-center justify-center h-full text-center px-4 gap-2", children: [
      /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs text-muted-foreground", children: t.noMeasurements }),
      /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs text-muted-foreground", children: t.useMeasureToolHint })
    ] });
  }
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-col h-full", children: [
    /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center justify-between px-2 py-1.5 border-b border-[hsl(var(--border))] shrink-0", children: [
      /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-xs font-mono text-muted-foreground", children: t.measurementCount(measurementList.length) }),
      /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntime.jsxs("button", { onClick: downloadCSV, title: t.downloadCsv, className: "text-muted-foreground hover:text-[hsl(var(--brand))] text-xs flex items-center gap-1 transition-colors", children: [
          /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Download, { size: 10 }),
          " ",
          t.csv
        ] }),
        /* @__PURE__ */ jsxRuntime.jsxs("button", { onClick: clearAll, title: t.clearAll, className: "text-muted-foreground hover:text-destructive text-xs flex items-center gap-1 transition-colors", children: [
          /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Trash2, { size: 10 }),
          " ",
          t.clearAll
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex-1 overflow-y-auto", children: measurementList.map((m) => /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-2 px-2 py-2 border-b border-[hsl(var(--border)/0.4)] hover:bg-muted group transition-colors", children: [
      /* @__PURE__ */ jsxRuntime.jsx("div", { className: "w-1.5 h-1.5 rounded-full shrink-0", style: { background: m.color ?? "hsl(var(--brand))" } }),
      /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex-1 min-w-0", children: [
        /* @__PURE__ */ jsxRuntime.jsx(
          InlineEdit,
          {
            value: m.label,
            onSave: (name) => handleRename(m.id, name),
            activateOn: "click",
            title: t.clickToRename,
            displayClassName: "text-xs font-medium text-foreground cursor-pointer hover:text-[hsl(var(--brand))] transition-colors truncate",
            inputClassName: "text-xs font-medium text-foreground bg-muted/60 border border-[hsl(var(--border))] rounded px-1 py-0 w-full outline-none focus:ring-1 focus:ring-[hsl(var(--brand))]"
          }
        ),
        /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs font-mono text-[hsl(var(--brand))]", children: formatValue(m, lang) })
      ] }),
      /* @__PURE__ */ jsxRuntime.jsx(
        IconButton,
        {
          onClick: () => del(m.id),
          label: t.delete,
          className: "opacity-0 group-hover:opacity-100 focus-visible:opacity-100 text-muted-foreground hover:text-destructive transition-all",
          children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Trash2, { size: 11 })
        }
      )
    ] }, m.id)) })
  ] });
}

// src/components/sidebar/scenes-panel.tsx
init_utils();
init_viewer_provider();
init_locale_context();
init_dist();
function flyToScene({ sceneManager, cameraAnimator }, camera, duration, easing) {
  if (!sceneManager) return Promise.resolve();
  const position = new THREE6__namespace.Vector3(...camera.position);
  const target = new THREE6__namespace.Vector3(...camera.target);
  const up = camera.up ? new THREE6__namespace.Vector3(...camera.up) : new THREE6__namespace.Vector3(0, 0, 1);
  if (cameraAnimator) return cameraAnimator.flyTo({ position, target, up, duration, easing });
  sceneManager.camera.position.copy(position);
  sceneManager.controls.target.copy(target);
  sceneManager.camera.up.copy(up);
  sceneManager.controls.update();
  return Promise.resolve();
}
async function applyScene(viewer, scene) {
  const { sceneManager, clipManager, loader } = viewer;
  if (!sceneManager) return;
  await flyToScene(viewer, scene.camera, 600, "smooth");
  if (clipManager) {
    clipManager.clear();
    for (const cb of scene.clipBoxes) {
      const entry = clipManager.addBox(new THREE6__namespace.Box3(new THREE6__namespace.Vector3(...cb.min), new THREE6__namespace.Vector3(...cb.max)), cb.name);
      if (cb.mode !== entry.mode) clipManager.setBoxMode(entry.id, cb.mode);
      if (!cb.visible) clipManager.setBoxVisible(entry.id, false);
    }
  }
  if (scene.colorMode && loader) {
    const mode = scene.colorMode;
    await loader.setColorMode(mode);
    viewer.setColorMode(mode);
  }
  if (scene.pointSize) {
    loader?.setPointSize(scene.pointSize);
    viewer.setPointSize(scene.pointSize);
  }
  if (scene.pointBudget) {
    loader?.setPointBudget(scene.pointBudget);
    viewer.setPointBudget(scene.pointBudget);
  }
}
function ScenesPanel() {
  const viewer = useViewer();
  const {
    sceneManager,
    cameraAnimator,
    exporter,
    clipBoxEntries,
    colorMode,
    pointSize,
    pointBudget,
    config
  } = viewer;
  const t = useLocale().scenesPanel;
  const lang = useLocale().numberLocale;
  const [scenes, setScenes] = React30.useState([]);
  const [newName, setNewName] = React30.useState("");
  const pmRef = React30.useRef(null);
  const fileInputRef = React30.useRef(null);
  const [showAnim, setShowAnim] = React30.useState(false);
  const [flySec, setFlySec] = React30.useState(2);
  const [staySec, setStaySec] = React30.useState(1);
  const [easing, setEasing] = React30.useState("smooth");
  const [recBg, setRecBg] = React30.useState("current");
  const [loop, setLoop] = React30.useState(false);
  const [playing, setPlaying] = React30.useState(false);
  const [recording, setRecording] = React30.useState(false);
  const [recPct, setRecPct] = React30.useState(0);
  const stopRef = React30.useRef(false);
  const dwellTimer = React30.useRef(null);
  React30.useEffect(() => {
    const key = config.source.type === "s3" ? config.source.baseUrl : config.source.type === "electron" ? config.source.basePath : "local";
    const pm = new exports.PresentationManager(key);
    pm.onChange = (s) => setScenes(s);
    pmRef.current = pm;
    setScenes(pm.getScenes());
  }, [config.source]);
  React30.useEffect(() => () => {
    stopRef.current = true;
    if (dwellTimer.current != null) clearTimeout(dwellTimer.current);
    cameraAnimator?.cancel();
  }, [cameraAnimator]);
  const handleSave = () => {
    if (!sceneManager || !pmRef.current) return;
    const name = newName.trim() || t.defaultName(scenes.length + 1);
    const scene = captureScene(
      name,
      sceneManager.camera.position,
      sceneManager.controls.target,
      clipBoxEntries,
      colorMode,
      pointSize,
      pointBudget,
      sceneManager.camera.up
    );
    pmRef.current.addScene(scene);
    setNewName("");
  };
  const handleRestore = (scene) => applyScene(viewer, scene);
  const handleExport = () => {
    if (!pmRef.current) return;
    const json = pmRef.current.exportJSON();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `scenes_${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };
  const handleImport = (e) => {
    const file = e.target.files?.[0];
    if (!file || !pmRef.current) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = reader.result;
      pmRef.current?.importJSON(text);
    };
    reader.readAsText(file);
    e.target.value = "";
  };
  const sleep = (ms) => new Promise((res) => {
    dwellTimer.current = window.setTimeout(() => {
      dwellTimer.current = null;
      res();
    }, ms);
  });
  const runOnce = async () => {
    for (const s of scenes) {
      if (stopRef.current) return;
      await flyToScene(viewer, s.camera, flySec * 1e3, easing);
      if (stopRef.current) return;
      if (staySec > 0) await sleep(staySec * 1e3);
    }
  };
  const play = async () => {
    if (scenes.length < 2 || playing) return;
    stopRef.current = false;
    setPlaying(true);
    try {
      do {
        await runOnce();
      } while (loop && !stopRef.current);
    } finally {
      setPlaying(false);
    }
  };
  const stop = () => {
    stopRef.current = true;
    if (dwellTimer.current != null) {
      clearTimeout(dwellTimer.current);
      dwellTimer.current = null;
    }
    cameraAnimator?.cancel();
    setPlaying(false);
  };
  const EASE = {
    smooth: (t2) => 1 - Math.pow(1 - t2, 4),
    linear: (t2) => t2,
    easeInOut: (t2) => t2 < 0.5 ? 2 * t2 * t2 : 1 - Math.pow(-2 * t2 + 2, 2) / 2
  };
  const buildSampler = () => {
    const order = scenes;
    const fly = Math.max(flySec, 0.05);
    const stay = staySec;
    const ease = EASE[easing];
    const poseOf = (s) => ({
      pos: new THREE6__namespace.Vector3(...s.camera.position),
      tgt: new THREE6__namespace.Vector3(...s.camera.target),
      up: s.camera.up ? new THREE6__namespace.Vector3(...s.camera.up) : new THREE6__namespace.Vector3(0, 0, 1)
    });
    const apply = (pos, tgt, up) => {
      if (!sceneManager) return;
      sceneManager.camera.position.copy(pos);
      sceneManager.camera.up.copy(up).normalize();
      sceneManager.camera.lookAt(tgt);
      sceneManager.camera.updateMatrixWorld();
      sceneManager.controls.target.copy(tgt);
    };
    const total = stay + (fly + stay) * (order.length - 1);
    const sample = (t2) => {
      if (order.length === 0) return;
      if (t2 <= stay) {
        const p2 = poseOf(order[0]);
        apply(p2.pos, p2.tgt, p2.up);
        return;
      }
      let acc = stay;
      for (let i = 1; i < order.length; i++) {
        if (t2 <= acc + fly) {
          const f = ease(Math.min(1, (t2 - acc) / fly));
          const a = poseOf(order[i - 1]);
          const b = poseOf(order[i]);
          apply(
            a.pos.clone().lerp(b.pos, f),
            a.tgt.clone().lerp(b.tgt, f),
            a.up.clone().lerp(b.up, f).normalize()
          );
          return;
        }
        acc += fly;
        if (t2 <= acc + stay) {
          const p2 = poseOf(order[i]);
          apply(p2.pos, p2.tgt, p2.up);
          return;
        }
        acc += stay;
      }
      const p = poseOf(order[order.length - 1]);
      apply(p.pos, p.tgt, p.up);
    };
    return { sample, total };
  };
  const record = async () => {
    if (!exporter || scenes.length < 2 || recording || playing) return;
    const { sample, total } = buildSampler();
    setRecording(true);
    setRecPct(0);
    try {
      const blob = await exporter.recordAnimation({
        sampleCamera: sample,
        durationSec: total,
        fps: 30,
        width: 1920,
        height: 1080,
        background: recBg,
        onProgress: (p) => setRecPct(Math.round(p * 100))
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `scene_animation_${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.mp4`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error(e);
      alert(t.recordingFailed);
    } finally {
      setRecording(false);
      setRecPct(0);
    }
  };
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-col h-full overflow-y-auto text-xs", children: [
    /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "p-2 border-b border-[hsl(var(--border))]", children: [
      /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs font-bold text-muted-foreground uppercase tracking-wide mb-1.5", children: t.saveScene }),
      /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex gap-1", children: [
        /* @__PURE__ */ jsxRuntime.jsx(
          "input",
          {
            type: "text",
            value: newName,
            onChange: (e) => setNewName(e.target.value),
            onKeyDown: (e) => e.key === "Enter" && handleSave(),
            placeholder: t.namePlaceholder,
            className: "flex-1 bg-muted/40 border border-[hsl(var(--border))] rounded px-1.5 py-0.5 text-xs font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-[hsl(var(--brand))]"
          }
        ),
        /* @__PURE__ */ jsxRuntime.jsx(
          IconButton,
          {
            onClick: handleSave,
            label: t.save,
            className: "px-2 py-0.5 rounded bg-[hsl(var(--brand)/0.2)] text-[hsl(var(--brand))] hover:bg-[hsl(var(--brand)/0.3)] transition-colors",
            children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Plus, { size: 13 })
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "p-2 flex-1", children: [
      /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center justify-between mb-1.5", children: [
        /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs font-bold text-muted-foreground uppercase tracking-wide", children: t.savedScenes }),
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex gap-1", children: [
          /* @__PURE__ */ jsxRuntime.jsx(IconButton, { onClick: handleExport, label: t.exportJson, className: "text-muted-foreground hover:text-foreground transition-colors", children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Download, { size: 11 }) }),
          /* @__PURE__ */ jsxRuntime.jsx(IconButton, { onClick: () => fileInputRef.current?.click(), label: t.importJson, className: "text-muted-foreground hover:text-foreground transition-colors", children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Upload, { size: 11 }) }),
          /* @__PURE__ */ jsxRuntime.jsx("input", { ref: fileInputRef, type: "file", accept: ".json", onChange: handleImport, className: "hidden" })
        ] })
      ] }),
      scenes.length === 0 ? /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs text-muted-foreground", children: t.noScenes }) : scenes.map((scene) => /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-1.5 py-1 group border-b border-[hsl(var(--border)/0.3)] last:border-0", children: [
        /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Bookmark, { size: 11, className: "text-[hsl(var(--brand))] shrink-0" }),
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex-1 min-w-0", children: [
          /* @__PURE__ */ jsxRuntime.jsx(
            InlineEdit,
            {
              value: scene.name,
              onSave: (name) => pmRef.current?.renameScene(scene.id, name),
              activateOn: "dblclick",
              title: t.doubleClickToRename,
              displayClassName: "font-mono text-foreground truncate text-xs cursor-pointer hover:text-[hsl(var(--brand))] transition-colors",
              inputClassName: "font-mono text-foreground text-xs bg-muted/60 border border-[hsl(var(--border))] rounded px-1 py-0 w-full outline-none focus:ring-1 focus:ring-[hsl(var(--brand))]"
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsxs("p", { className: "text-xs text-muted-foreground font-mono", children: [
            new Date(scene.createdAt).toLocaleDateString(lang),
            scene.clipBoxes.length > 0 && ` \xB7 ${t.clipCount(scene.clipBoxes.length)}`
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntime.jsx(
          IconButton,
          {
            onClick: () => handleRestore(scene),
            label: t.restore,
            className: "text-[hsl(var(--brand))] hover:text-foreground transition-colors shrink-0",
            children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Play, { size: 12 })
          }
        ),
        /* @__PURE__ */ jsxRuntime.jsx(
          IconButton,
          {
            onClick: () => pmRef.current?.removeScene(scene.id),
            label: t.deleteScene,
            className: "opacity-0 group-hover:opacity-100 focus-visible:opacity-100 text-muted-foreground hover:text-destructive transition-all shrink-0",
            children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Trash2, { size: 10 })
          }
        )
      ] }, scene.id))
    ] }),
    /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "p-2 border-t border-[hsl(var(--border))]", children: [
      /* @__PURE__ */ jsxRuntime.jsxs(
        "button",
        {
          onClick: () => setShowAnim((o) => !o),
          className: "flex items-center justify-between w-full text-xs font-bold text-muted-foreground uppercase tracking-wide hover:text-foreground transition-colors",
          children: [
            /* @__PURE__ */ jsxRuntime.jsx("span", { children: t.animation }),
            /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ChevronRight, { size: 12, className: cn("transition-transform", showAnim && "rotate-90") })
          ]
        }
      ),
      showAnim && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "mt-2 space-y-2", children: [
        /* @__PURE__ */ jsxRuntime.jsxs(AnimRow, { label: t.flyTime, children: [
          /* @__PURE__ */ jsxRuntime.jsx(
            "input",
            {
              type: "range",
              min: 0.3,
              max: 8,
              step: 0.1,
              value: flySec,
              onChange: (e) => setFlySec(Number(e.target.value)),
              className: "flex-1 accent-[hsl(var(--brand))] h-1"
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx("span", { className: "w-9 text-right font-mono text-xs", children: t.seconds(flySec) })
        ] }),
        /* @__PURE__ */ jsxRuntime.jsxs(AnimRow, { label: t.stay, children: [
          /* @__PURE__ */ jsxRuntime.jsx(
            "input",
            {
              type: "range",
              min: 0,
              max: 8,
              step: 0.1,
              value: staySec,
              onChange: (e) => setStaySec(Number(e.target.value)),
              className: "flex-1 accent-[hsl(var(--brand))] h-1"
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx("span", { className: "w-9 text-right font-mono text-xs", children: t.seconds(staySec) })
        ] }),
        /* @__PURE__ */ jsxRuntime.jsx(AnimRow, { label: t.easing, children: /* @__PURE__ */ jsxRuntime.jsxs(
          "select",
          {
            value: easing,
            onChange: (e) => setEasing(e.target.value),
            className: "flex-1 bg-muted/40 border border-[hsl(var(--border))] rounded px-1 py-0.5 text-xs text-foreground",
            children: [
              /* @__PURE__ */ jsxRuntime.jsx("option", { value: "smooth", children: t.easeSmooth }),
              /* @__PURE__ */ jsxRuntime.jsx("option", { value: "linear", children: t.easeLinear }),
              /* @__PURE__ */ jsxRuntime.jsx("option", { value: "easeInOut", children: t.easeInOut })
            ]
          }
        ) }),
        /* @__PURE__ */ jsxRuntime.jsx(AnimRow, { label: t.videoBackground, children: /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex gap-1 flex-1", children: [["current", t.bgCurrent], ["white", t.bgWhite], ["black", t.bgBlack], ["transparent", t.bgTransparent]].map(([b, label]) => /* @__PURE__ */ jsxRuntime.jsx(
          "button",
          {
            onClick: () => setRecBg(b),
            title: label,
            className: cn(
              "flex-1 py-0.5 rounded text-xs border transition-colors truncate",
              recBg === b ? "border-[hsl(var(--brand))] text-[hsl(var(--brand))] bg-[hsl(var(--brand)/0.15)]" : "border-[hsl(var(--border))] text-muted-foreground hover:text-foreground"
            ),
            children: label
          },
          b
        )) }) }),
        /* @__PURE__ */ jsxRuntime.jsxs("label", { className: "flex items-center gap-2 text-xs text-muted-foreground cursor-pointer", children: [
          /* @__PURE__ */ jsxRuntime.jsx(
            "input",
            {
              type: "checkbox",
              checked: loop,
              onChange: (e) => setLoop(e.target.checked),
              className: "accent-[hsl(var(--brand))] w-3 h-3"
            }
          ),
          t.loop
        ] }),
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex gap-1 pt-0.5", children: [
          !playing ? /* @__PURE__ */ jsxRuntime.jsxs(
            "button",
            {
              onClick: play,
              disabled: scenes.length < 2 || recording,
              className: "flex-1 flex items-center justify-center gap-1 py-1 rounded bg-[hsl(var(--brand)/0.2)] text-[hsl(var(--brand))] hover:bg-[hsl(var(--brand)/0.3)] disabled:opacity-40 transition-colors text-xs",
              children: [
                /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Play, { size: 12 }),
                " ",
                t.play
              ]
            }
          ) : /* @__PURE__ */ jsxRuntime.jsxs(
            "button",
            {
              onClick: stop,
              className: "flex-1 flex items-center justify-center gap-1 py-1 rounded bg-destructive/20 text-destructive hover:bg-destructive/30 transition-colors text-xs",
              children: [
                /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Square, { size: 11 }),
                " ",
                t.stop
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsxs(
            "button",
            {
              onClick: record,
              disabled: playing || recording || scenes.length < 2,
              title: t.videoTitle,
              className: "flex items-center justify-center gap-1 px-2 py-1 rounded border border-[hsl(var(--border))] text-muted-foreground hover:text-foreground hover:bg-muted/60 disabled:opacity-40 transition-colors text-xs",
              children: [
                /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Film, { size: 12 }),
                " ",
                recording ? t.percent(recPct) : t.video
              ]
            }
          )
        ] }),
        recording && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs text-[hsl(var(--brand))]", children: t.rendering(recPct) }),
        scenes.length < 2 && !recording && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs text-muted-foreground/70", children: t.needTwoScenes })
      ] })
    ] })
  ] });
}
function AnimRow({ label, children }) {
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-2", children: [
    /* @__PURE__ */ jsxRuntime.jsx("span", { className: "w-14 text-xs text-muted-foreground shrink-0", children: label }),
    children
  ] });
}
function Sidebar() {
  const [tab, setTab] = React30.useState("layers");
  const t = useLocale().sidebar;
  const { uiMode, activeTool } = useViewer();
  const { cameras } = useData();
  React30.useEffect(() => {
    if (activeTool.startsWith("measure-")) setTab("measurements");
  }, [activeTool]);
  const isPro = uiMode === "professional";
  const hasPanoramas = cameras.length > 0;
  const ALL_TABS = [
    { id: "layers", icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Layers, { size: 14 }), label: t.tabLayers },
    { id: "panoramas", icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Camera, { size: 14 }), label: t.tabPanoramas, panoOnly: true },
    { id: "scene", icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Box, { size: 14 }), label: t.tabScene },
    { id: "measurements", icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Ruler, { size: 14 }), label: t.tabMeasurements },
    { id: "scenes", icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Bookmark, { size: 14 }), label: t.tabScenes, proOnly: true }
  ];
  const TABS = ALL_TABS.filter(
    (entry) => (isPro || !entry.proOnly) && (!entry.panoOnly || hasPanoramas)
  );
  const activeTab = TABS.some((tb) => tb.id === tab) ? tab : "layers";
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-col h-full", children: [
    /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex border-b border-border shrink-0", children: TABS.map((tb) => /* @__PURE__ */ jsxRuntime.jsxs(
      IconButton,
      {
        onClick: () => setTab(tb.id),
        label: tb.label,
        className: `flex-1 flex flex-col items-center gap-0.5 py-2 text-xs transition-colors
              ${activeTab === tb.id ? "text-[hsl(var(--brand))] border-b-2 border-[hsl(var(--brand))] -mb-px" : "text-muted-foreground hover:text-foreground"}`,
        children: [
          tb.icon,
          /* @__PURE__ */ jsxRuntime.jsx("span", { className: "hidden xl:block max-w-full truncate px-0.5", children: tb.label })
        ]
      },
      tb.id
    )) }),
    /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex-1 overflow-hidden", children: [
      activeTab === "layers" && /* @__PURE__ */ jsxRuntime.jsx(LayersPanel, {}),
      activeTab === "panoramas" && /* @__PURE__ */ jsxRuntime.jsx(PanoPanel, {}),
      activeTab === "scene" && /* @__PURE__ */ jsxRuntime.jsx(ScenePanel, {}),
      activeTab === "measurements" && /* @__PURE__ */ jsxRuntime.jsx(MeasurementsPanel, {}),
      activeTab === "scenes" && /* @__PURE__ */ jsxRuntime.jsx(ScenesPanel, {})
    ] })
  ] });
}

// src/components/overlays/pano-viewer.tsx
init_viewer_provider();
init_locale_context();
init_utils();

// src/components/overlays/pano-engines/pannellum.ts
init_dist();
var pannellumPromise = null;
function loadPannellum() {
  const w = window;
  if (w.pannellum) return Promise.resolve(w.pannellum);
  if (pannellumPromise) return pannellumPromise;
  pannellumPromise = new Promise((resolve, reject) => {
    if (!document.getElementById("pannellum-css")) {
      const link = document.createElement("link");
      link.id = "pannellum-css";
      link.rel = "stylesheet";
      link.href = assetUrl("pannellumCss");
      document.head.appendChild(link);
    }
    const onLoad = () => resolve(window.pannellum);
    const onError = () => {
      pannellumPromise = null;
      reject(new Error(`Failed to load Pannellum from ${assetUrl("pannellumJs")}`));
    };
    const existing = document.getElementById("pannellum-js");
    if (existing) {
      if (window.pannellum) {
        onLoad();
        return;
      }
      existing.addEventListener("load", onLoad);
      existing.addEventListener("error", onError);
      return;
    }
    const script = document.createElement("script");
    script.id = "pannellum-js";
    script.src = assetUrl("pannellumJs");
    script.onload = onLoad;
    script.onerror = onError;
    document.head.appendChild(script);
  });
  return pannellumPromise;
}
var initPannellum = async (container, camera) => {
  if (!camera.image) return { destroy() {
  } };
  const pannellum = await loadPannellum();
  const viewer = pannellum.viewer(container, {
    type: "equirectangular",
    panorama: camera.image,
    autoLoad: true,
    showZoomCtrl: false,
    showFullscreenCtrl: false,
    compass: false,
    yaw: camera.yaw_deg ?? 0,
    hfov: 100,
    minHfov: 30,
    maxHfov: 150
  });
  return {
    destroy() {
      try {
        viewer.destroy();
      } catch {
      }
    }
  };
};

// src/components/overlays/pano-engines/photo-sphere.ts
init_dist();
var runtimeImport = new Function("u", "return import(u)");
var psvModulePromise = null;
function loadPsv() {
  if (!psvModulePromise) psvModulePromise = runtimeImport(assetUrl("psvEsm"));
  return psvModulePromise;
}
var initPhotoSphere = async (container, camera) => {
  if (!camera.image) return { destroy() {
  } };
  if (!document.getElementById("psv-core-css")) {
    const link = document.createElement("link");
    link.id = "psv-core-css";
    link.rel = "stylesheet";
    link.href = assetUrl("psvCss");
    document.head.appendChild(link);
  }
  const mod = await loadPsv();
  const Viewer = mod.Viewer;
  if (!Viewer) throw new Error("Photo Sphere Viewer: `Viewer` export not found on CDN module");
  const viewer = new Viewer({
    container,
    panorama: camera.image,
    // PSV accepts an angle string; convert the camera's yaw (degrees) directly.
    defaultYaw: `${camera.yaw_deg ?? 0}deg`,
    // Built-in controls: zoom in/out, pan/move, and fullscreen. Mouse-wheel zoom
    // and drag-to-look are on by default; these add the on-screen buttons.
    navbar: ["zoom", "move", "fullscreen"],
    mousewheel: true,
    loadingTxt: ""
  });
  return {
    destroy() {
      try {
        viewer.destroy();
      } catch {
      }
    }
  };
};

// src/components/overlays/pano-engines/index.ts
var ENGINES = {
  pannellum: initPannellum,
  "photo-sphere-viewer": initPhotoSphere
};
function getPanoEngine(engine) {
  return ENGINES[engine] ?? initPhotoSphere;
}
function PanoViewer() {
  const { selectedCamera, setSelectedCamera, panoEngine, setPanoEngine, config } = useViewer();
  const tPano = useLocale().panoViewer;
  const lang = useLocale().numberLocale;
  const containerRef = React30.useRef(null);
  const instanceRef = React30.useRef(null);
  React30.useEffect(() => {
    const container = containerRef.current;
    if (!selectedCamera?.image || !container) return;
    let cancelled = false;
    const init = getPanoEngine(panoEngine);
    instanceRef.current?.destroy();
    instanceRef.current = null;
    init(container, selectedCamera).then((instance) => {
      if (cancelled) {
        instance.destroy();
        return;
      }
      instanceRef.current = instance;
    }).catch(console.error);
    return () => {
      cancelled = true;
      instanceRef.current?.destroy();
      instanceRef.current = null;
    };
  }, [selectedCamera, panoEngine]);
  if (!selectedCamera) return null;
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "absolute inset-0 z-40 bg-black flex flex-col", children: [
    /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center justify-between px-3 py-2 bg-black/80 backdrop-blur shrink-0", children: [
      /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Navigation, { size: 14, className: "text-[hsl(var(--brand))]" }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-sm font-mono text-white", children: selectedCamera.name }),
        selectedCamera.position && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-xs text-white/50 font-mono hidden sm:block", children: formatCoord(selectedCamera.position.x, selectedCamera.position.y, selectedCamera.position.z, 2, lang) })
      ] }),
      /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-2", children: [
        config.showPanoEngineSwitch && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex items-center rounded-md border border-white/15 overflow-hidden text-xs font-mono", children: ["pannellum", "photo-sphere-viewer"].map((eng) => /* @__PURE__ */ jsxRuntime.jsx(
          "button",
          {
            onClick: () => setPanoEngine(eng),
            className: panoEngine === eng ? "px-2 py-0.5 bg-[hsl(var(--brand))] text-black" : "px-2 py-0.5 text-white/60 hover:text-white hover:bg-white/10",
            title: eng === "pannellum" ? "Pannellum" : "Photo Sphere Viewer",
            children: eng === "pannellum" ? "Pannellum" : "PSV"
          },
          eng
        )) }),
        /* @__PURE__ */ jsxRuntime.jsx(
          IconButton,
          {
            onClick: () => setSelectedCamera(null),
            className: "text-white/70 hover:text-white transition-colors p-1",
            label: tPano.close,
            children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { size: 18 })
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntime.jsx("div", { ref: containerRef, className: "flex-1" }, panoEngine)
  ] });
}

// src/components/overlays/rendering-settings.tsx
init_viewer_provider();
init_data_provider();

// src/hooks/use-display-actions.ts
init_viewer_provider();
function useDisplayActions() {
  const { loader, colorMode, setColorMode, pointBudget, setPointBudget, pointSize, setPointSize } = useViewer();
  const setQualityPreset = React30.useCallback((preset) => {
    if (!loader) return;
    switch (preset) {
      case "performance":
        loader.setPointShape(0);
        loader.setPointSizeType(0);
        break;
      case "balanced":
        loader.setPointShape(1);
        loader.setPointSizeType(2);
        break;
      case "high":
        loader.setPointShape(2);
        loader.setPointSizeType(2);
        break;
    }
  }, [loader]);
  return {
    colorMode,
    setColorMode,
    pointBudget,
    setPointBudget,
    pointSize,
    setPointSize,
    setQualityPreset
  };
}

// src/hooks/use-display-settings.ts
init_viewer_provider();
init_dist();
function useDisplaySettings() {
  const { displaySettings: settings, setDisplaySettings } = useViewer();
  const applyPreset = React30.useCallback((preset) => {
    setDisplaySettings({ ...exports.DISPLAY_PRESETS[preset] });
  }, [setDisplaySettings]);
  const updateSetting = React30.useCallback((key, value) => {
    setDisplaySettings({ ...settings, preset: "custom", [key]: value });
  }, [settings, setDisplaySettings]);
  return {
    settings,
    presets: exports.DISPLAY_PRESETS,
    applyPreset,
    updateSetting
  };
}

// src/components/overlays/rendering-settings.tsx
init_locale_context();
function useDraggable(options) {
  const [position, setPosition] = React30.useState({ x: 0, y: 0 });
  const positionRef = React30.useRef({ x: 0, y: 0 });
  const boundsRef = React30.useRef(options?.bounds);
  boundsRef.current = options?.bounds;
  const moveRef = React30.useRef(null);
  const upRef = React30.useRef(null);
  const endDrag = React30.useCallback(() => {
    if (moveRef.current) window.removeEventListener("mousemove", moveRef.current);
    if (upRef.current) window.removeEventListener("mouseup", upRef.current);
    moveRef.current = null;
    upRef.current = null;
  }, []);
  React30.useEffect(() => endDrag, [endDrag]);
  const reset = React30.useCallback(() => {
    positionRef.current = { x: 0, y: 0 };
    setPosition({ x: 0, y: 0 });
  }, []);
  const onDragStart = React30.useCallback(
    (e) => {
      e.preventDefault();
      const startX = e.clientX;
      const startY = e.clientY;
      const baseX = positionRef.current.x;
      const baseY = positionRef.current.y;
      const rect = boundsRef.current?.current?.getBoundingClientRect() ?? null;
      const onMove = (ev) => {
        let dx = ev.clientX - startX;
        let dy = ev.clientY - startY;
        if (rect) {
          const cx = Math.min(rect.right, Math.max(rect.left, ev.clientX));
          const cy = Math.min(rect.bottom, Math.max(rect.top, ev.clientY));
          dx = cx - startX;
          dy = cy - startY;
        }
        const next = { x: baseX + dx, y: baseY + dy };
        positionRef.current = next;
        setPosition(next);
      };
      moveRef.current = onMove;
      upRef.current = endDrag;
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", endDrag);
    },
    [endDrag]
  );
  return { position, onDragStart, reset };
}

// src/components/overlays/rendering-settings.tsx
init_utils();
var COLOR_MODES2 = [
  { value: "rgb", key: "colorRgb" },
  { value: "height", key: "colorElevation" },
  { value: "intensity", key: "colorIntensity" },
  { value: "classification", key: "colorClassification" }
];
var QUALITY = [
  { value: "performance", key: "qualityPerformance" },
  { value: "balanced", key: "qualityBalanced" },
  { value: "high", key: "qualityHigh" }
];
function RenderingSettings({ open, onClose }) {
  const { loader, colorMode, setColorMode, pointSize, setPointSize, pointBudget, setPointBudget } = useViewer();
  const { metadata } = useData();
  const budgetRange = budgetSliderRange(metadata?.points);
  const { setQualityPreset } = useDisplayActions();
  const { settings: display, updateSetting: updateDisplay } = useDisplaySettings();
  const { resolvedTheme, toggleTheme } = useTheme();
  const t = useLocale().renderingSettings;
  const tb = useLocale().toolbar;
  const td = useLocale().displaySettings;
  const pcvRoot = usePcvRoot();
  const { position, onDragStart, reset } = useDraggable({ bounds: pcvRoot ?? void 0 });
  React30.useEffect(() => {
    if (!open) reset();
  }, [open, reset]);
  const [rgbGamma, setRgbGamma] = React30.useState(1);
  const [rgbBrightness, setRgbBrightness] = React30.useState(0);
  const [rgbContrast, setRgbContrast] = React30.useState(0);
  const [intensityGamma, setIntensityGamma] = React30.useState(1);
  const [intensityBrightness, setIntensityBrightness] = React30.useState(0);
  const [intensityContrast, setIntensityContrast] = React30.useState(0);
  const [intensityRange, setIntensityRange] = React30.useState([0, 65535]);
  const [heightMin, setHeightMin] = React30.useState(0);
  const [heightMax, setHeightMax] = React30.useState(100);
  const [opacity, setOpacity] = React30.useState(1);
  const mat = () => loader?.getPointCloud() ? loader.getPointCloud().material : null;
  React30.useEffect(() => {
    if (!open) return;
    const m = mat();
    if (!m) return;
    const u = m.uniforms ?? {};
    setRgbGamma(u.rgbGamma?.value ?? 1);
    setRgbBrightness(u.rgbBrightness?.value ?? 0);
    setRgbContrast(u.rgbContrast?.value ?? 0);
    setIntensityGamma(u.intensityGamma?.value ?? 1);
    setIntensityBrightness(u.intensityBrightness?.value ?? 0);
    setIntensityContrast(u.intensityContrast?.value ?? 0);
    setOpacity(m.opacity ?? 1);
    const ir = u.intensityRange?.value;
    if (ir) setIntensityRange([ir[0] ?? 0, ir[1] ?? 65535]);
    const er = u.elevationRange?.value;
    const wb2 = loader?.worldBox;
    if (er) setHeightMin(er[0]), setHeightMax(er[1]);
    else if (wb2 && !wb2.isEmpty()) setHeightMin(wb2.min.z), setHeightMax(wb2.max.z);
  }, [open, loader]);
  const setUniform = (setter, name, value) => {
    setter(value);
    const m = mat();
    if (!m) return;
    const group = name.startsWith("rgb") ? ["rgbGamma", "rgbBrightness", "rgbContrast"] : ["intensityGamma", "intensityBrightness", "intensityContrast"];
    const def = (n3) => n3.endsWith("Gamma") ? 1 : 0;
    const isActive = () => group.some((n3) => (m[n3] ?? def(n3)) !== def(n3));
    const wasActive = isActive();
    m[name] = value;
    if (m.uniforms?.[name]) m.uniforms[name].value = value;
    if (wasActive !== isActive()) m.needsUpdate = true;
  };
  const setElevation = (min, max) => {
    setHeightMin(min);
    setHeightMax(max);
    const m = mat();
    if (m) m.elevationRange = [min, max];
  };
  const setIntensity = (min, max) => {
    setIntensityRange([min, max]);
    const m = mat();
    if (m?.uniforms?.intensityRange) m.uniforms.intensityRange.value = [min, max];
  };
  const setOpacityVal = (v) => {
    setOpacity(v);
    const m = mat();
    if (m) {
      m.opacity = v;
      m.transparent = v < 1;
      m.needsUpdate = true;
    }
  };
  if (!open) return null;
  const wb = loader?.worldBox;
  const zMin = wb && !wb.isEmpty() ? wb.min.z : -100;
  const zMax = wb && !wb.isEmpty() ? wb.max.z : 100;
  const zRange = Math.max(1, zMax - zMin);
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      className: "absolute top-[calc(0.75rem+env(safe-area-inset-top))] left-[calc(0.75rem+env(safe-area-inset-left))] z-50 w-[calc(100vw-1.5rem)] max-w-xs md:w-72 max-h-[calc(100dvh-4rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] overflow-y-auto bg-[hsl(var(--card))] border border-[hsl(var(--border))] rounded-lg shadow-xl",
      style: { transform: `translate(${position.x}px, ${position.y}px)` },
      children: [
        /* @__PURE__ */ jsxRuntime.jsxs(
          "div",
          {
            className: "flex items-center justify-between px-3 py-2 border-b border-[hsl(var(--border))] cursor-move select-none",
            onMouseDown: onDragStart,
            children: [
              /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-2", children: [
                /* @__PURE__ */ jsxRuntime.jsx(lucideReact.SlidersHorizontal, { size: 14, className: "text-[hsl(var(--brand))]" }),
                /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-xs font-bold", children: tb.settings })
              ] }),
              /* @__PURE__ */ jsxRuntime.jsx(
                IconButton,
                {
                  onClick: onClose,
                  onMouseDown: (e) => e.stopPropagation(),
                  label: t.close,
                  className: "text-muted-foreground hover:text-foreground transition-colors p-0.5",
                  children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { size: 14 })
                }
              )
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "p-3 space-y-4 text-xs", children: [
          /* @__PURE__ */ jsxRuntime.jsxs(Section, { title: t.display, children: [
            /* @__PURE__ */ jsxRuntime.jsx("div", { className: "grid grid-cols-2 gap-1", children: COLOR_MODES2.map((cm) => /* @__PURE__ */ jsxRuntime.jsx(
              "button",
              {
                onClick: () => {
                  setColorMode(cm.value);
                  loader?.setColorMode(cm.value);
                },
                className: colorMode === cm.value ? "text-xs py-1 px-2 rounded bg-[hsl(var(--brand)/0.2)] text-[hsl(var(--brand))]" : "text-xs py-1 px-2 rounded text-muted-foreground hover:text-foreground hover:bg-muted/60",
                children: tb[cm.key]
              },
              cm.value
            )) }),
            /* @__PURE__ */ jsxRuntime.jsx(
              Slider,
              {
                label: tb.size,
                value: pointSize,
                min: 0.1,
                max: 5,
                step: 0.1,
                decimals: 1,
                onChange: (v) => {
                  setPointSize(v);
                  loader?.setPointSize(v);
                }
              }
            ),
            /* @__PURE__ */ jsxRuntime.jsx(
              Slider,
              {
                label: tb.budget,
                value: pointBudget,
                min: budgetRange.min,
                max: budgetRange.max,
                step: budgetRange.step,
                scale: 1e6,
                unit: tb.millionUnit,
                decimals: 1,
                onChange: (v) => {
                  setPointBudget(v);
                  loader?.setPointBudget(v);
                }
              }
            ),
            /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex items-center gap-1 pt-0.5", children: QUALITY.map((q) => /* @__PURE__ */ jsxRuntime.jsx(
              "button",
              {
                onClick: () => setQualityPreset(q.value),
                className: "flex-1 text-xs py-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted/60",
                children: tb[q.key]
              },
              q.value
            )) })
          ] }),
          /* @__PURE__ */ jsxRuntime.jsxs(Section, { title: t.rgbSection, children: [
            /* @__PURE__ */ jsxRuntime.jsx(
              Slider,
              {
                label: t.gamma,
                value: rgbGamma,
                min: 0.1,
                max: 4,
                step: 0.05,
                onChange: (v) => setUniform(setRgbGamma, "rgbGamma", v)
              }
            ),
            /* @__PURE__ */ jsxRuntime.jsx(
              Slider,
              {
                label: t.brightness,
                value: rgbBrightness,
                min: -1,
                max: 1,
                step: 0.02,
                onChange: (v) => setUniform(setRgbBrightness, "rgbBrightness", v)
              }
            ),
            /* @__PURE__ */ jsxRuntime.jsx(
              Slider,
              {
                label: t.contrast,
                value: rgbContrast,
                min: -1,
                max: 1,
                step: 0.02,
                onChange: (v) => setUniform(setRgbContrast, "rgbContrast", v)
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntime.jsxs(Section, { title: t.intensitySection, children: [
            /* @__PURE__ */ jsxRuntime.jsx(
              Slider,
              {
                label: t.gamma,
                value: intensityGamma,
                min: 0.1,
                max: 4,
                step: 0.05,
                onChange: (v) => setUniform(setIntensityGamma, "intensityGamma", v)
              }
            ),
            /* @__PURE__ */ jsxRuntime.jsx(
              Slider,
              {
                label: t.brightness,
                value: intensityBrightness,
                min: -1,
                max: 1,
                step: 0.02,
                onChange: (v) => setUniform(setIntensityBrightness, "intensityBrightness", v)
              }
            ),
            /* @__PURE__ */ jsxRuntime.jsx(
              Slider,
              {
                label: t.contrast,
                value: intensityContrast,
                min: -1,
                max: 1,
                step: 0.02,
                onChange: (v) => setUniform(setIntensityContrast, "intensityContrast", v)
              }
            ),
            /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-2", children: [
              /* @__PURE__ */ jsxRuntime.jsx("span", { className: "w-16 text-muted-foreground", children: t.range }),
              /* @__PURE__ */ jsxRuntime.jsx(
                "input",
                {
                  type: "number",
                  value: intensityRange[0],
                  min: 0,
                  max: 65535,
                  "aria-label": t.rangeFrom,
                  onChange: (e) => setIntensity(Number(e.target.value), intensityRange[1]),
                  className: "w-16 bg-muted/40 border border-[hsl(var(--border))] rounded px-1 py-0.5 text-xs font-mono"
                }
              ),
              /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-muted-foreground", children: "\u2013" }),
              /* @__PURE__ */ jsxRuntime.jsx(
                "input",
                {
                  type: "number",
                  value: intensityRange[1],
                  min: 0,
                  max: 65535,
                  "aria-label": t.rangeTo,
                  onChange: (e) => setIntensity(intensityRange[0], Number(e.target.value)),
                  className: "w-16 bg-muted/40 border border-[hsl(var(--border))] rounded px-1 py-0.5 text-xs font-mono"
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntime.jsxs(Section, { title: t.elevationSection, children: [
            /* @__PURE__ */ jsxRuntime.jsx(
              Slider,
              {
                label: t.elevMin,
                value: heightMin,
                min: zMin - zRange * 0.1,
                max: zMax + zRange * 0.1,
                step: zRange / 200,
                unit: "m",
                decimals: 1,
                onChange: (v) => setElevation(v, heightMax)
              }
            ),
            /* @__PURE__ */ jsxRuntime.jsx(
              Slider,
              {
                label: t.elevMax,
                value: heightMax,
                min: zMin - zRange * 0.1,
                max: zMax + zRange * 0.1,
                step: zRange / 200,
                unit: "m",
                decimals: 1,
                onChange: (v) => setElevation(heightMin, v)
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntime.jsx(Section, { title: t.generalSection, children: /* @__PURE__ */ jsxRuntime.jsx(
            Slider,
            {
              label: t.opacity,
              value: opacity,
              min: 0,
              max: 1,
              step: 0.02,
              onChange: setOpacityVal
            }
          ) }),
          /* @__PURE__ */ jsxRuntime.jsxs(Section, { title: t.measurementsAndMarkers, children: [
            /* @__PURE__ */ jsxRuntime.jsx(
              Slider,
              {
                label: td.labelScale,
                value: display.measurementLabelScale,
                min: 0.3,
                max: 2.5,
                step: 0.1,
                unit: "\xD7",
                decimals: 1,
                onChange: (v) => updateDisplay("measurementLabelScale", v)
              }
            ),
            /* @__PURE__ */ jsxRuntime.jsx(
              Slider,
              {
                label: tb.size,
                value: display.measurementSphereRadius,
                min: 0.05,
                max: 0.4,
                step: 0.01,
                scale: 0.15,
                unit: "\xD7",
                decimals: 1,
                onChange: (v) => updateDisplay("measurementSphereRadius", v)
              }
            ),
            /* @__PURE__ */ jsxRuntime.jsx(
              Slider,
              {
                label: td.markerScale,
                value: display.markerSphereScale,
                min: 0.4,
                max: 2,
                step: 0.1,
                unit: "\xD7",
                decimals: 1,
                onChange: (v) => updateDisplay("markerSphereScale", v)
              }
            ),
            /* @__PURE__ */ jsxRuntime.jsx(
              Slider,
              {
                label: td.markerOpacity,
                value: display.markerSphereOpacity,
                min: 0.2,
                max: 1,
                step: 0.05,
                onChange: (v) => updateDisplay("markerSphereOpacity", v)
              }
            ),
            /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-2", children: [
              /* @__PURE__ */ jsxRuntime.jsx("span", { className: "w-16 text-muted-foreground shrink-0", children: td.markerLabels }),
              /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex-1 flex items-center gap-1", children: [["hover", td.markerLabelHover], ["always", td.markerLabelAlways], ["hidden", td.markerLabelHidden]].map(([mode, label]) => /* @__PURE__ */ jsxRuntime.jsx(
                "button",
                {
                  onClick: () => updateDisplay("markerLabelMode", mode),
                  className: (display.markerLabelMode ?? "hover") === mode ? "flex-1 text-xs py-1 rounded bg-[hsl(var(--brand)/0.2)] text-[hsl(var(--brand))]" : "flex-1 text-xs py-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted/60",
                  children: label
                },
                mode
              )) })
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntime.jsx(Section, { title: tb.theme, children: /* @__PURE__ */ jsxRuntime.jsxs(
            "button",
            {
              onClick: toggleTheme,
              className: "w-full flex items-center gap-2 px-2 py-1.5 rounded bg-muted/40 text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors",
              children: [
                resolvedTheme === "dark" ? /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Sun, { size: 13 }) : /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Moon, { size: 13 }),
                /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-xs", children: resolvedTheme === "dark" ? tb.switchToLight : tb.switchToDark })
              ]
            }
          ) })
        ] })
      ]
    }
  );
}
function Section({ title, children }) {
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { children: [
    /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs font-bold text-muted-foreground uppercase tracking-wide mb-1.5", children: title }),
    /* @__PURE__ */ jsxRuntime.jsx("div", { className: "space-y-1.5", children })
  ] });
}
function Slider({ label, value, min, max, step, onChange, scale = 1, unit, decimals = 2 }) {
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-2", children: [
    /* @__PURE__ */ jsxRuntime.jsx("span", { className: "w-16 text-muted-foreground shrink-0", children: label }),
    /* @__PURE__ */ jsxRuntime.jsx(
      "input",
      {
        type: "range",
        "aria-label": label,
        min,
        max,
        step,
        value,
        onChange: (e) => onChange(Number(e.target.value)),
        className: "flex-1 accent-[hsl(var(--brand))] h-1"
      }
    ),
    /* @__PURE__ */ jsxRuntime.jsx(
      ValueBox,
      {
        label,
        value,
        min,
        max,
        step,
        scale,
        unit,
        decimals,
        onCommit: onChange
      }
    )
  ] });
}
function ValueBox({ label, value, min, max, step, scale, unit, decimals, onCommit }) {
  const lang = useLocale().numberLocale;
  const fmt = (v) => new Intl.NumberFormat(lang, { maximumFractionDigits: decimals, useGrouping: false }).format(v / scale);
  const [text, setText] = React30__default.default.useState(() => fmt(value));
  const [editing, setEditing] = React30__default.default.useState(false);
  React30__default.default.useEffect(() => {
    if (!editing) setText(fmt(value));
  }, [value, editing, lang]);
  const clamp = (v) => Math.min(max, Math.max(min, v));
  const commit = (s) => {
    const n3 = parseNumber(s, lang);
    if (Number.isFinite(n3)) onCommit(clamp(n3 * scale));
  };
  const stepBy = (dir) => {
    const next = clamp(value + dir * step);
    onCommit(next);
    setText(fmt(next));
  };
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-0.5 shrink-0", children: [
    /* @__PURE__ */ jsxRuntime.jsx(
      "input",
      {
        type: "text",
        inputMode: "decimal",
        role: "spinbutton",
        "aria-label": label,
        "aria-valuenow": value / scale,
        "aria-valuemin": min / scale,
        "aria-valuemax": max / scale,
        "aria-valuetext": unit ? `${fmt(value)} ${unit}` : fmt(value),
        value: text,
        onFocus: () => setEditing(true),
        onChange: (e) => {
          setText(e.target.value);
          commit(e.target.value);
        },
        onKeyDown: (e) => {
          if (e.key === "ArrowUp") {
            e.preventDefault();
            stepBy(1);
          }
          if (e.key === "ArrowDown") {
            e.preventDefault();
            stepBy(-1);
          }
        },
        onBlur: () => {
          setEditing(false);
          setText(fmt(value));
        },
        className: "w-11 text-right font-mono text-xs tabular-nums bg-muted/40 border border-[hsl(var(--border))] rounded px-1 py-0.5 outline-none focus:border-[hsl(var(--brand))]"
      }
    ),
    unit && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-xs text-muted-foreground/70 min-w-[0.75rem] whitespace-nowrap", children: unit })
  ] });
}

// src/components/status-fps.tsx
init_viewer_provider();
init_locale_context();
function StatusFps() {
  const fps = useFps();
  const t = useLocale().viewport;
  return /* @__PURE__ */ jsxRuntime.jsx("span", { children: t.statusFps(fps) });
}

// src/components/storey-rail.tsx
init_dist();
init_utils();
init_viewer_provider();
init_locale_context();
var StoreyActionsContext = React30.createContext(null);
var StoreyActionsProvider = StoreyActionsContext.Provider;
function StoreyRail({ className }) {
  const { config, clipManager, loader, loaded, clipBoxEntries } = useViewer();
  const t = useLocale().storeys;
  const [picked, setPicked] = React30.useState(null);
  const active = clipManager?.getBoxes().some((e) => e.name === exports.STOREY_CUT_NAME) ? picked : null;
  const key = JSON.stringify(config.storeys ?? null);
  const parsed = React30.useMemo(() => config.storeys ? validateStoreys(config.storeys) : null, [key]);
  const doc = parsed?.ok ? parsed.value : null;
  React30.useEffect(() => {
    if (parsed && !parsed.ok) console.warn("[pano-cloud-viewer] storeys ignored:", parsed.issues);
  }, [parsed]);
  const cut = (index) => {
    if (!clipManager || !loader || !doc) return;
    const storey = index === null ? void 0 : doc.storeys.find((s) => s.index === index);
    cutToStorey(clipManager, loader.worldBox, storey ? storey.elevation : null, doc.offsetAbove);
    setPicked(storey ? storey.index : null);
  };
  React30.useEffect(() => {
    if (active !== null) cut(active);
  }, [doc]);
  const actions = React30.useContext(StoreyActionsContext);
  if (!doc && !actions || !clipManager || !loader || !loaded) return null;
  const ordered = doc ? [...doc.storeys].sort((a, b) => b.elevation - a.elevation) : [];
  const round = cn(
    "flex items-center justify-center size-11 rounded-full text-xs font-mono transition-colors",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))]"
  );
  const chosen = "bg-[hsl(var(--brand))] text-[hsl(var(--brand-foreground))]";
  const idle = "text-foreground hover:bg-muted";
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      role: "group",
      "aria-label": t.group,
      "data-pcv-storeys": true,
      className: cn(
        "flex flex-col items-center gap-1 p-1.5 rounded-2xl border border-border shadow-2xl shadow-black/20",
        "backdrop-blur-xl bg-[hsl(var(--card)/0.72)]",
        className
      ),
      children: [
        ordered.map((s) => /* @__PURE__ */ jsxRuntime.jsx(
          IconButton,
          {
            className: cn(round, active === s.index ? chosen : idle),
            label: t.jump(s.index, s.name),
            "aria-pressed": active === s.index,
            onClick: () => cut(s.index),
            children: s.index
          },
          s.index
        )),
        doc && /* @__PURE__ */ jsxRuntime.jsx(
          IconButton,
          {
            className: cn(round, active === null ? chosen : idle),
            label: t.whole,
            "aria-pressed": active === null,
            onClick: () => cut(null),
            children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Layers, { size: 16, "aria-hidden": true })
          }
        ),
        actions
      ]
    }
  );
}
var Viewport2 = React30.lazy(() => Promise.resolve().then(() => (init_viewport(), viewport_exports)).then((m) => ({ default: m.Viewport })));
function ViewportFallback() {
  const t = useLocale().viewport;
  return /* @__PURE__ */ jsxRuntime.jsx("div", { className: "w-full h-full flex items-center justify-center bg-[hsl(var(--background))]", children: /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-col items-center gap-3", children: [
    /* @__PURE__ */ jsxRuntime.jsx("div", { className: "w-8 h-8 border-2 border-[hsl(var(--brand))] border-t-transparent rounded-full animate-spin" }),
    /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs text-muted-foreground font-mono", children: t.initialisingRenderer })
  ] }) });
}
function GlassCard({ children, className }) {
  return /* @__PURE__ */ jsxRuntime.jsx(
    "div",
    {
      className: cn(
        "backdrop-blur-xl bg-[hsl(var(--card)/0.72)]",
        "border border-border",
        "rounded-2xl shadow-2xl shadow-black/20",
        className
      ),
      children
    }
  );
}
function WorkspaceLayout({ className }) {
  const isMobile = useIsMobile();
  const [sidebarOpen, setSidebarOpen] = React30.useState(
    () => typeof window === "undefined" || window.innerWidth >= 768
  );
  const [renderSettingsOpen, setRenderSettingsOpen] = React30.useState(false);
  const { pointBudget, activeTool, selectedCamera, uiMode } = useViewer();
  const { metadata } = useData();
  const t = useLocale().viewport;
  const tSidebar = useLocale().sidebar;
  const isPro = uiMode === "professional";
  React30.useEffect(() => {
    if (activeTool.startsWith("measure-") && !isMobile) setSidebarOpen(true);
  }, [activeTool, isMobile]);
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      className: cn(
        "relative h-full w-full bg-[hsl(var(--background))] text-foreground overflow-hidden",
        className
      ),
      children: [
        /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute inset-0", children: /* @__PURE__ */ jsxRuntime.jsx(React30.Suspense, { fallback: /* @__PURE__ */ jsxRuntime.jsx(ViewportFallback, {}), children: /* @__PURE__ */ jsxRuntime.jsx(Viewport2, {}) }) }),
        selectedCamera && /* @__PURE__ */ jsxRuntime.jsx(PanoViewer, {}),
        /* @__PURE__ */ jsxRuntime.jsx(RenderingSettings, { open: renderSettingsOpen, onClose: () => setRenderSettingsOpen(false) }),
        /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute top-[calc(0.75rem+env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-30 pointer-events-none max-w-[calc(100vw-1.5rem)]", style: pcvChromeScaleStyle, children: /* @__PURE__ */ jsxRuntime.jsx(GlassCard, { className: "pointer-events-auto max-w-full overflow-hidden", children: /* @__PURE__ */ jsxRuntime.jsx(
          MainToolbar,
          {
            onToggleRenderSettings: isPro ? () => setRenderSettingsOpen((o) => !o) : void 0,
            renderSettingsOpen
          }
        ) }) }),
        /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute bottom-[calc(0.75rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-30 pointer-events-none max-w-[calc(100vw-1.5rem)]", style: pcvChromeScaleStyle, children: /* @__PURE__ */ jsxRuntime.jsx(GlassCard, { className: "pointer-events-auto max-w-full overflow-x-auto", children: /* @__PURE__ */ jsxRuntime.jsx(ToolRail, {}) }) }),
        /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute left-[calc(0.75rem+env(safe-area-inset-left))] top-1/2 -translate-y-1/2 z-30", style: pcvChromeScaleStyle, children: /* @__PURE__ */ jsxRuntime.jsx(StoreyRail, {}) }),
        isMobile && sidebarOpen && /* @__PURE__ */ jsxRuntime.jsx(
          "div",
          {
            className: "absolute inset-0 z-20 bg-black/50 md:hidden",
            onClick: () => setSidebarOpen(false)
          }
        ),
        /* @__PURE__ */ jsxRuntime.jsxs(
          "div",
          {
            "data-pcv-sidebar": true,
            className: cn(
              "absolute z-30 transition-transform duration-200",
              // Mobile: full-bleed overlay inset from the notch / home indicator so
              // its scroll area isn't hidden by the OS status bar or browser nav bar.
              "top-[calc(3.5rem+env(safe-area-inset-top))] md:top-16",
              "bottom-[env(safe-area-inset-bottom)] md:bottom-10",
              "right-[env(safe-area-inset-right)] md:right-3",
              "w-full max-w-sm md:w-72 xl:w-80",
              sidebarOpen ? "translate-x-0" : "translate-x-[calc(100%+0.75rem)]"
            ),
            style: pcvChromeScaleStyle,
            children: [
              /* @__PURE__ */ jsxRuntime.jsx(
                IconButton,
                {
                  onClick: () => setSidebarOpen((o) => !o),
                  label: sidebarOpen ? tSidebar.collapse : tSidebar.expand,
                  className: cn(
                    "absolute top-1/2 -translate-y-1/2 -left-8 z-40",
                    "flex items-center justify-center w-8 h-16 rounded-l-lg",
                    "backdrop-blur-xl bg-[hsl(var(--card)/0.85)]",
                    "border border-r-0 border-border",
                    "shadow-2xl shadow-black/30",
                    "text-foreground hover:text-[hsl(var(--brand))] hover:bg-[hsl(var(--card))] transition-colors"
                  ),
                  children: sidebarOpen ? /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ChevronRight, { size: 18 }) : /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ChevronLeft, { size: 18 })
                }
              ),
              /* @__PURE__ */ jsxRuntime.jsx(GlassCard, { className: "h-full overflow-hidden", children: /* @__PURE__ */ jsxRuntime.jsx(Sidebar, {}) })
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute bottom-[calc(0.75rem+env(safe-area-inset-bottom))] left-[calc(0.75rem+env(safe-area-inset-left))] z-30 pointer-events-none hidden md:block", style: pcvChromeScaleStyle, children: /* @__PURE__ */ jsxRuntime.jsx(GlassCard, { className: "pointer-events-none", children: /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "px-3 h-6 flex items-center gap-4 text-xs font-mono text-muted-foreground select-none", children: [
          metadata && /* @__PURE__ */ jsxRuntime.jsx("span", { children: t.statusPts(metadata.points / 1e6) }),
          /* @__PURE__ */ jsxRuntime.jsx("span", { children: t.statusBudget(pointBudget / 1e6) }),
          /* @__PURE__ */ jsxRuntime.jsx(StatusFps, {})
        ] }) }) })
      ]
    }
  );
}

// src/layouts/view/view-layout.tsx
init_utils();
init_viewer_provider();
init_data_provider();
init_locale_context();
function CornerButton({ label, active, onClick, children }) {
  return /* @__PURE__ */ jsxRuntime.jsx(
    IconButton,
    {
      label,
      "aria-pressed": active,
      onClick,
      className: cn(
        "flex items-center justify-center size-11 rounded-xl border border-border shadow-2xl shadow-black/20",
        "backdrop-blur-xl bg-[hsl(var(--card)/0.72)] transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))]",
        active ? "text-[hsl(var(--brand))]" : "text-foreground hover:bg-muted"
      ),
      children
    }
  );
}
function ViewLayout({ viewport }) {
  const { showMarkers, setShowMarkers } = useViewer();
  const hasPanoramas = useData().cameras.length > 0;
  const t = useLocale();
  const fs = useFullscreen();
  const [settingsOpen, setSettingsOpen] = React30.useState(false);
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "relative w-full h-full overflow-hidden", children: [
    /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute inset-0", children: viewport }),
    /* @__PURE__ */ jsxRuntime.jsx(RenderingSettings, { open: settingsOpen, onClose: () => setSettingsOpen(false) }),
    /* @__PURE__ */ jsxRuntime.jsxs(
      "div",
      {
        "data-pcv-view-corner": true,
        className: "absolute top-[calc(0.75rem+env(safe-area-inset-top))] right-[calc(0.75rem+env(safe-area-inset-right))] z-30 flex gap-2",
        style: pcvChromeScaleStyle,
        children: [
          hasPanoramas && /* @__PURE__ */ jsxRuntime.jsx(CornerButton, { label: t.toolbar.togglePanoramas, active: showMarkers, onClick: () => setShowMarkers(!showMarkers), children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.MapPin, { size: 16, "aria-hidden": true }) }),
          /* @__PURE__ */ jsxRuntime.jsx(CornerButton, { label: t.toolbar.settings, active: settingsOpen, onClick: () => setSettingsOpen((o) => !o), children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.SlidersHorizontal, { size: 16, "aria-hidden": true }) }),
          fs?.show && /* @__PURE__ */ jsxRuntime.jsx(CornerButton, { label: fs.full ? t.viewport.exitFullscreen : t.viewport.fullscreen, active: fs.full, onClick: fs.toggle, children: /* @__PURE__ */ jsxRuntime.jsx(FullscreenIcon, { full: fs.full }) })
        ]
      }
    ),
    /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute left-[calc(0.75rem+env(safe-area-inset-left))] top-1/2 -translate-y-1/2 z-30", style: pcvChromeScaleStyle, children: /* @__PURE__ */ jsxRuntime.jsx(StoreyRail, {}) })
  ] });
}

// src/ui/index.ts
init_button();

// src/ui/slider.tsx
init_utils();
var Slider2 = React30__default.default.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsxRuntime.jsxs(
  SliderPrimitive__namespace.Root,
  {
    ref,
    className: cn(
      "relative flex w-full touch-none select-none items-center",
      className
    ),
    ...props,
    children: [
      /* @__PURE__ */ jsxRuntime.jsx(SliderPrimitive__namespace.Track, { className: "relative h-1.5 w-full grow overflow-hidden rounded-full bg-[hsl(var(--muted))]", children: /* @__PURE__ */ jsxRuntime.jsx(SliderPrimitive__namespace.Range, { className: "absolute h-full bg-[hsl(var(--primary))]" }) }),
      /* @__PURE__ */ jsxRuntime.jsx(SliderPrimitive__namespace.Thumb, { className: "block h-4 w-4 rounded-full border border-[hsl(var(--primary))] bg-[hsl(var(--background))] shadow transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))] focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50" })
    ]
  }
));
Slider2.displayName = "Slider";

// src/ui/dialog.tsx
init_utils();
var Dialog = DialogPrimitive__namespace.Root;
var DialogTrigger = DialogPrimitive__namespace.Trigger;
var DialogPortal = DialogPrimitive__namespace.Portal;
var DialogOverlay = React30__default.default.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsxRuntime.jsx(
  DialogPrimitive__namespace.Overlay,
  {
    ref,
    className: cn("fixed inset-0 z-50 bg-black/50", className),
    ...props
  }
));
DialogOverlay.displayName = "DialogOverlay";
var DialogContent = React30__default.default.forwardRef(({ className, children, container, dragOffset, style, ...props }, ref) => {
  const dx = dragOffset?.x ?? 0;
  const dy = dragOffset?.y ?? 0;
  return /* @__PURE__ */ jsxRuntime.jsxs(DialogPortal, { container: container ?? void 0, children: [
    /* @__PURE__ */ jsxRuntime.jsx(DialogOverlay, {}),
    /* @__PURE__ */ jsxRuntime.jsx(
      DialogPrimitive__namespace.Content,
      {
        ref,
        className: cn(
          "fixed left-1/2 top-1/2 z-50 max-h-[85vh] w-full max-w-md overflow-y-auto rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--card))] text-[hsl(var(--foreground))] shadow-xl",
          className
        ),
        style: {
          ...style,
          transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px)`
        },
        ...props,
        children
      }
    )
  ] });
});
DialogContent.displayName = "DialogContent";
var DialogHeader = ({
  className,
  ...props
}) => /* @__PURE__ */ jsxRuntime.jsx(
  "div",
  {
    className: cn(
      "flex items-center justify-between border-b border-[hsl(var(--border))] px-4 py-3",
      className
    ),
    ...props
  }
);
DialogHeader.displayName = "DialogHeader";
var DialogTitle = React30__default.default.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsxRuntime.jsx(
  DialogPrimitive__namespace.Title,
  {
    ref,
    className: cn("text-sm font-bold", className),
    ...props
  }
));
DialogTitle.displayName = "DialogTitle";
var DialogClose = React30__default.default.forwardRef(({ className, children, ...props }, ref) => /* @__PURE__ */ jsxRuntime.jsx(
  DialogPrimitive__namespace.Close,
  {
    ref,
    className: cn(
      "rounded p-1 text-muted-foreground hover:bg-[hsl(var(--muted)/.6)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))]",
      className
    ),
    ...props,
    children: children ?? /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { size: 14 })
  }
));
DialogClose.displayName = "DialogClose";

// src/ui/tabs.tsx
init_utils();
var Tabs = TabsPrimitive__namespace.Root;
var TabsList = React30__default.default.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsxRuntime.jsx(
  TabsPrimitive__namespace.List,
  {
    ref,
    className: cn(
      "flex gap-1 border-b border-[hsl(var(--border))]",
      className
    ),
    ...props
  }
));
TabsList.displayName = "TabsList";
var TabsTrigger = React30__default.default.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsxRuntime.jsx(
  TabsPrimitive__namespace.Trigger,
  {
    ref,
    className: cn(
      "px-3 py-1.5 text-xs font-medium text-muted-foreground -mb-px transition-colors",
      "data-[state=active]:text-[hsl(var(--foreground))] data-[state=active]:border-b-2 data-[state=active]:border-[hsl(var(--brand))]",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))]",
      "disabled:pointer-events-none disabled:opacity-50",
      className
    ),
    ...props
  }
));
TabsTrigger.displayName = "TabsTrigger";
var TabsContent = React30__default.default.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsxRuntime.jsx(
  TabsPrimitive__namespace.Content,
  {
    ref,
    className: cn(
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))]",
      className
    ),
    ...props
  }
));
TabsContent.displayName = "TabsContent";

// src/ui/popover.tsx
init_utils();
var Popover = PopoverPrimitive__namespace.Root;
var PopoverTrigger = PopoverPrimitive__namespace.Trigger;
var PopoverAnchor = PopoverPrimitive__namespace.Anchor;
var PopoverContent = React30__default.default.forwardRef(({ className, align = "center", sideOffset = 4, ...props }, ref) => /* @__PURE__ */ jsxRuntime.jsx(PopoverPrimitive__namespace.Portal, { children: /* @__PURE__ */ jsxRuntime.jsx(
  PopoverPrimitive__namespace.Content,
  {
    ref,
    align,
    sideOffset,
    className: cn(
      "z-50 w-72 rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--popover))] p-4 text-[hsl(var(--popover-foreground))] shadow-md outline-none",
      "data-[state=open]:animate-in data-[state=closed]:animate-out",
      "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
      "data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2",
      "data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
      className
    ),
    ...props
  }
) }));
PopoverContent.displayName = "PopoverContent";

// src/ui/toggle.tsx
init_utils();
var toggleVariants = classVarianceAuthority.cva(
  "inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))] focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-transparent hover:bg-[hsl(var(--muted))] hover:text-[hsl(var(--muted-foreground))] data-[state=on]:bg-[hsl(var(--accent))] data-[state=on]:text-[hsl(var(--accent-foreground))]",
        outline: "border border-[hsl(var(--border))] bg-transparent hover:bg-[hsl(var(--accent))] hover:text-[hsl(var(--accent-foreground))] data-[state=on]:bg-[hsl(var(--accent))] data-[state=on]:text-[hsl(var(--accent-foreground))]"
      },
      size: {
        sm: "h-7 px-2 text-xs",
        md: "h-9 px-3",
        icon: "h-8 w-8 p-0"
      }
    },
    defaultVariants: {
      variant: "default",
      size: "md"
    }
  }
);
var Toggle = React30__default.default.forwardRef(({ className, variant, size, ...props }, ref) => /* @__PURE__ */ jsxRuntime.jsx(
  TogglePrimitive__namespace.Root,
  {
    ref,
    className: cn(toggleVariants({ variant, size }), className),
    ...props
  }
));
Toggle.displayName = "Toggle";

// src/ui/select.tsx
init_utils();
var Select = SelectPrimitive__namespace.Root;
var SelectGroup = SelectPrimitive__namespace.Group;
var SelectValue = SelectPrimitive__namespace.Value;
var SelectTrigger = React30__default.default.forwardRef(({ className, children, ...props }, ref) => /* @__PURE__ */ jsxRuntime.jsxs(
  SelectPrimitive__namespace.Trigger,
  {
    ref,
    className: cn(
      "flex h-9 w-full items-center justify-between rounded-md border border-[hsl(var(--border))] bg-transparent px-3 py-2 text-sm text-[hsl(var(--foreground))] shadow-sm",
      "placeholder:text-muted-foreground",
      "focus:outline-none focus:ring-2 focus:ring-[hsl(var(--ring))]",
      "disabled:cursor-not-allowed disabled:opacity-50",
      "[&>span]:line-clamp-1",
      className
    ),
    ...props,
    children: [
      children,
      /* @__PURE__ */ jsxRuntime.jsx(SelectPrimitive__namespace.Icon, { asChild: true, children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ChevronDown, { className: "h-4 w-4 opacity-50 shrink-0" }) })
    ]
  }
));
SelectTrigger.displayName = "SelectTrigger";
var SelectScrollUpButton = React30__default.default.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsxRuntime.jsx(
  SelectPrimitive__namespace.ScrollUpButton,
  {
    ref,
    className: cn(
      "flex cursor-default items-center justify-center py-1",
      className
    ),
    ...props,
    children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ChevronUp, { className: "h-4 w-4" })
  }
));
SelectScrollUpButton.displayName = "SelectScrollUpButton";
var SelectScrollDownButton = React30__default.default.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsxRuntime.jsx(
  SelectPrimitive__namespace.ScrollDownButton,
  {
    ref,
    className: cn(
      "flex cursor-default items-center justify-center py-1",
      className
    ),
    ...props,
    children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ChevronDown, { className: "h-4 w-4" })
  }
));
SelectScrollDownButton.displayName = "SelectScrollDownButton";
var SelectContent = React30__default.default.forwardRef(({ className, children, position = "popper", ...props }, ref) => /* @__PURE__ */ jsxRuntime.jsx(SelectPrimitive__namespace.Portal, { children: /* @__PURE__ */ jsxRuntime.jsxs(
  SelectPrimitive__namespace.Content,
  {
    ref,
    className: cn(
      "relative z-50 max-h-96 min-w-32 overflow-hidden rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--popover))] text-[hsl(var(--popover-foreground))] shadow-md",
      "data-[state=open]:animate-in data-[state=closed]:animate-out",
      "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
      "data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2",
      "data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
      position === "popper" && "data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1",
      className
    ),
    position,
    ...props,
    children: [
      /* @__PURE__ */ jsxRuntime.jsx(SelectScrollUpButton, {}),
      /* @__PURE__ */ jsxRuntime.jsx(
        SelectPrimitive__namespace.Viewport,
        {
          className: cn(
            "p-1",
            position === "popper" && "h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)]"
          ),
          children
        }
      ),
      /* @__PURE__ */ jsxRuntime.jsx(SelectScrollDownButton, {})
    ]
  }
) }));
SelectContent.displayName = "SelectContent";
var SelectLabel = React30__default.default.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsxRuntime.jsx(
  SelectPrimitive__namespace.Label,
  {
    ref,
    className: cn(
      "px-2 py-1.5 text-xs font-bold text-muted-foreground",
      className
    ),
    ...props
  }
));
SelectLabel.displayName = "SelectLabel";
var SelectItem = React30__default.default.forwardRef(({ className, children, ...props }, ref) => /* @__PURE__ */ jsxRuntime.jsxs(
  SelectPrimitive__namespace.Item,
  {
    ref,
    className: cn(
      "relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none",
      "focus:bg-[hsl(var(--accent))] focus:text-[hsl(var(--accent-foreground))]",
      "data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      className
    ),
    ...props,
    children: [
      /* @__PURE__ */ jsxRuntime.jsx("span", { className: "absolute left-2 flex h-3.5 w-3.5 items-center justify-center", children: /* @__PURE__ */ jsxRuntime.jsx(SelectPrimitive__namespace.ItemIndicator, { children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Check, { className: "h-4 w-4" }) }) }),
      /* @__PURE__ */ jsxRuntime.jsx(SelectPrimitive__namespace.ItemText, { children })
    ]
  }
));
SelectItem.displayName = "SelectItem";
var SelectSeparator = React30__default.default.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsxRuntime.jsx(
  SelectPrimitive__namespace.Separator,
  {
    ref,
    className: cn("-mx-1 my-1 h-px bg-[hsl(var(--border))]", className),
    ...props
  }
));
SelectSeparator.displayName = "SelectSeparator";
var defaultComponents = {
  Button: exports.Button,
  Slider: Slider2,
  Toggle,
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogClose,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  Popover,
  PopoverTrigger,
  PopoverContent,
  TooltipProvider,
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  Select,
  SelectGroup,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectLabel,
  SelectItem,
  SelectSeparator
};
var ComponentsContext = React30.createContext(defaultComponents);
function ComponentsProvider({
  components,
  children
}) {
  const merged = React30.useMemo(
    () => components ? { ...defaultComponents, ...components } : defaultComponents,
    [components]
  );
  return /* @__PURE__ */ jsxRuntime.jsx(ComponentsContext.Provider, { value: merged, children });
}
function useComponents() {
  return React30.useContext(ComponentsContext);
}

// src/components/pano-cloud-viewer.tsx
init_dist();
init_utils();
init_utils();
var Viewport4 = React30.lazy(() => Promise.resolve().then(() => (init_viewport(), viewport_exports)).then((m) => ({ default: m.Viewport })));
var PcvRootContext = React30.createContext(null);
function usePcvRoot() {
  return React30.useContext(PcvRootContext);
}
var UiScaleContext = React30.createContext(1);
function ViewportFallback2() {
  const t = useLocale().viewport;
  return /* @__PURE__ */ jsxRuntime.jsx("div", { className: "w-full h-full flex items-center justify-center bg-[hsl(var(--background))]", children: /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex flex-col items-center gap-3", children: [
    /* @__PURE__ */ jsxRuntime.jsx("div", { className: "w-8 h-8 border-2 border-[hsl(var(--brand))] border-t-transparent rounded-full animate-spin" }),
    /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs text-muted-foreground font-mono", children: t.initialisingRenderer })
  ] }) });
}
function PanoOverlayBridge() {
  const { selectedCamera } = useViewer();
  if (!selectedCamera) return null;
  return /* @__PURE__ */ jsxRuntime.jsx(PanoViewer, {});
}
function PcvRoot({ className, uiScale = 1, fullscreenTarget = "viewer", onFullscreenChange, showFullscreen = true, children }) {
  const { resolvedTheme } = useTheme();
  const rootRef = React30.useRef(null);
  const fullscreen = useFullscreenState(rootRef, fullscreenTarget, onFullscreenChange, showFullscreen);
  const rootStyle = { "--pcv-scale": uiScale };
  return /* @__PURE__ */ jsxRuntime.jsx(PcvRootContext.Provider, { value: rootRef, children: /* @__PURE__ */ jsxRuntime.jsx(UiScaleContext.Provider, { value: uiScale, children: /* @__PURE__ */ jsxRuntime.jsx(FullscreenProvider, { value: fullscreen, children: /* @__PURE__ */ jsxRuntime.jsx(
    "div",
    {
      ref: rootRef,
      className: cn("pcv", resolvedTheme, "w-full h-full", className, fullscreen.full && "fixed inset-0 z-50"),
      "data-theme": resolvedTheme,
      "data-pcv-fullscreen": fullscreen.full || void 0,
      style: rootStyle,
      children: /* @__PURE__ */ jsxRuntime.jsx(TooltipProvider, { delayDuration: 300, children })
    }
  ) }) }) });
}
function PanoCloudViewer({ source, theme, className, locale, uiMode, panoEngine, showPanoEngineSwitch = false, uiScale = 1, initialView, storeys, children, components, fullscreenTarget, onFullscreenChange, onLoadError, assetBase, onMeasurementChange, showFullscreen, storeyActions, panoramas = true }) {
  if (assetBase !== void 0) setAssetBase(assetBase);
  const storeysKey = JSON.stringify(storeys ?? null);
  const stableStoreys = React30.useMemo(() => storeys, [storeysKey]);
  const onLoadErrorRef = React30.useRef(onLoadError);
  onLoadErrorRef.current = onLoadError;
  const onMeasurementChangeRef = React30.useRef(onMeasurementChange);
  onMeasurementChangeRef.current = onMeasurementChange;
  const adapter = React30.useMemo(() => createAdapter(source), [source]);
  const config = React30.useMemo(
    () => ({
      source,
      uiMode,
      panoEngine,
      showPanoEngineSwitch,
      initialView,
      storeys: stableStoreys,
      enablePanoramas: panoramas,
      onLoadError: (e) => onLoadErrorRef.current?.(e),
      onMeasurementChange: (list) => onMeasurementChangeRef.current?.(list)
    }),
    // initialView is read once, at mount: a new literal each render must not
    // rebuild the config.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [source, uiMode, panoEngine, showPanoEngineSwitch, stableStoreys, panoramas]
  );
  return /* @__PURE__ */ jsxRuntime.jsx(LocaleProvider, { locale, children: /* @__PURE__ */ jsxRuntime.jsx(ThemeProvider, { theme, children: /* @__PURE__ */ jsxRuntime.jsx(DataProvider, { adapter, enablePanoramas: panoramas, children: /* @__PURE__ */ jsxRuntime.jsx(ViewerProvider, { config, children: /* @__PURE__ */ jsxRuntime.jsx(ComponentsProvider, { components, children: /* @__PURE__ */ jsxRuntime.jsx(StoreyActionsProvider, { value: storeyActions, children: /* @__PURE__ */ jsxRuntime.jsx(PcvRoot, { className, uiScale, fullscreenTarget, onFullscreenChange, showFullscreen, children: children || uiMode === "view" ? /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
    (children ?? ((vp) => /* @__PURE__ */ jsxRuntime.jsx(ViewLayout, { viewport: vp })))(
      /* @__PURE__ */ jsxRuntime.jsx(React30.Suspense, { fallback: /* @__PURE__ */ jsxRuntime.jsx(ViewportFallback2, {}), children: /* @__PURE__ */ jsxRuntime.jsx(Viewport4, {}) })
    ),
    /* @__PURE__ */ jsxRuntime.jsx(PanoOverlayBridge, {})
  ] }) : /* @__PURE__ */ jsxRuntime.jsx(WorkspaceLayout, {}) }) }) }) }) }) }) });
}

// src/version.ts
var PCV_VERSION = "0.5.0" ;
var PCV_BUILD = "e6b0054 \xB7 2026-12-02 21:11Z" ;
var PCV_VERSION_STRING = `v${PCV_VERSION} \xB7 ${PCV_BUILD}`;

// src/index.ts
init_viewer_provider();
init_data_provider();

// src/layouts/minimal/minimal-layout.tsx
init_utils();

// src/layouts/minimal/minimal-toolbar.tsx
init_utils();
init_viewer_provider();
init_locale_context();

// src/layouts/minimal/minimal-settings-popover.tsx
init_utils();
init_viewer_provider();
init_data_provider();
init_locale_context();
var COLOR_MODES3 = [
  { value: "rgb", label: "colorRgb" },
  { value: "height", label: "colorElevation" },
  { value: "intensity", label: "colorIntensity" },
  { value: "classification", label: "colorClassification" }
];
function MinimalSettingsPopover({ onClose }) {
  const hasPanoramas = useData().cameras.length > 0;
  const {
    showMarkers,
    setShowMarkers,
    showMeasurements,
    setShowMeasurements,
    colorMode,
    setColorMode,
    pointSize,
    setPointSize,
    loader
  } = useViewer();
  const locale = useLocale();
  const t = locale.toolbar;
  return /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute bottom-20 right-8 z-30", children: /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      className: cn(
        "w-56 p-3 space-y-3",
        "backdrop-blur-xl bg-[hsl(var(--card)/0.72)]",
        "border border-border",
        "rounded-xl shadow-2xl shadow-black/20"
      ),
      children: [
        /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs font-mono uppercase tracking-widest text-muted-foreground/60 px-1", children: locale.sidebar.tabLayers }),
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "space-y-0.5", children: [
          hasPanoramas && /* @__PURE__ */ jsxRuntime.jsx(
            ToggleRow,
            {
              icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Camera, { size: 14 }),
              label: t.panoramas,
              active: showMarkers,
              onToggle: () => setShowMarkers(!showMarkers)
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx(
            ToggleRow,
            {
              icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Ruler, { size: 14 }),
              label: locale.sidebar.tabMeasurements,
              active: showMeasurements,
              onToggle: () => setShowMeasurements(!showMeasurements)
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "space-y-1.5", children: [
          /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs font-mono uppercase tracking-widest text-muted-foreground/60 px-1", children: t.colorMode }),
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "grid grid-cols-2 gap-1", children: COLOR_MODES3.map((cm) => /* @__PURE__ */ jsxRuntime.jsx(
            "button",
            {
              onClick: () => {
                setColorMode(cm.value);
                loader?.setColorMode(cm.value);
              },
              className: cn(
                "text-xs py-1 px-2 rounded-lg transition-colors",
                colorMode === cm.value ? "bg-[hsl(var(--brand)/0.25)] text-[hsl(var(--brand))]" : "text-muted-foreground hover:text-foreground hover:bg-muted"
              ),
              children: t[cm.label]
            },
            cm.value
          )) })
        ] }),
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "space-y-1.5", children: [
          /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs font-mono uppercase tracking-widest text-muted-foreground/60 px-1", children: t.size }),
          /* @__PURE__ */ jsxRuntime.jsx("div", { className: "px-1", children: /* @__PURE__ */ jsxRuntime.jsx(
            "input",
            {
              type: "range",
              min: 0.1,
              max: 5,
              step: 0.1,
              value: pointSize,
              onChange: (e) => {
                const v = parseFloat(e.target.value);
                setPointSize(v);
                loader?.setPointSize(v);
              },
              className: "pcv-slider w-full"
            }
          ) })
        ] }),
        /* @__PURE__ */ jsxRuntime.jsx("div", { className: "border-t border-border pt-2 px-1", children: /* @__PURE__ */ jsxRuntime.jsxs("p", { className: "text-xs font-mono text-muted-foreground/60 leading-tight", title: locale.about.versionTitle, children: [
          "v",
          PCV_VERSION,
          " \xB7 ",
          PCV_BUILD
        ] }) })
      ]
    }
  ) });
}
function GlassButton({
  icon,
  active,
  onClick,
  title,
  className
}) {
  return /* @__PURE__ */ jsxRuntime.jsx(
    IconButton,
    {
      label: title,
      onClick,
      className: cn(
        "flex items-center justify-center w-9 h-9 rounded-xl transition-all duration-200",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))]",
        active ? "bg-[hsl(var(--brand)/0.25)] text-[hsl(var(--brand))] shadow-[0_0_12px_hsl(var(--brand)/0.3)]" : "text-muted-foreground hover:text-foreground hover:bg-muted",
        className
      ),
      children: icon
    }
  );
}
function Separator2() {
  return /* @__PURE__ */ jsxRuntime.jsx("div", { className: "w-px h-6 bg-muted mx-0.5" });
}
function MinimalToolbar() {
  const {
    activeTool,
    setActiveTool,
    navigationMode,
    setNavigationMode,
    sceneManager,
    loader,
    showMagnifier,
    setShowMagnifier
  } = useViewer();
  const t = useLocale().toolbar;
  const tRail = useLocale().toolRail;
  const tv = useLocale().viewport;
  const fs = useFullscreen();
  const [settingsOpen, setSettingsOpen] = React30.useState(false);
  const toggleMeasure = React30.useCallback(
    (tool) => {
      setActiveTool(activeTool === tool ? "none" : tool);
    },
    [activeTool, setActiveTool]
  );
  const fitToView = React30.useCallback(() => {
    if (!sceneManager || !loader) return;
    const box = loader.frameBox;
    if (!box.isEmpty()) sceneManager.fitToBox(box);
  }, [sceneManager, loader]);
  const isMeasuring = activeTool.startsWith("measure-");
  return /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
    /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute bottom-4 left-1/2 -translate-x-1/2 z-30", children: /* @__PURE__ */ jsxRuntime.jsxs(
      "div",
      {
        className: cn(
          "flex items-center gap-0.5 px-2 py-1.5",
          "backdrop-blur-xl bg-[hsl(var(--card)/0.72)]",
          "border border-border",
          "rounded-2xl shadow-2xl shadow-black/20"
        ),
        children: [
          /* @__PURE__ */ jsxRuntime.jsx(
            GlassButton,
            {
              icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Orbit, { size: 16 }),
              title: t.navOrbitTitle,
              active: navigationMode === "orbit",
              onClick: () => setNavigationMode("orbit")
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx(
            GlassButton,
            {
              icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Rotate3d, { size: 16 }),
              title: t.navFreeTitle,
              active: navigationMode === "free",
              onClick: () => setNavigationMode("free")
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx(
            GlassButton,
            {
              icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Map, { size: 16 }),
              title: t.navPanTitle,
              active: navigationMode === "pan",
              onClick: () => setNavigationMode("pan")
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx(Separator2, {}),
          /* @__PURE__ */ jsxRuntime.jsx(
            GlassButton,
            {
              icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Maximize, { size: 16 }),
              title: t.viewFit,
              onClick: fitToView
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx(Separator2, {}),
          /* @__PURE__ */ jsxRuntime.jsx(
            GlassButton,
            {
              icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Ruler, { size: 16 }),
              title: tRail.measureDistance,
              active: activeTool === "measure-distance",
              onClick: () => toggleMeasure("measure-distance")
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx(
            GlassButton,
            {
              icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowUpDown, { size: 16 }),
              title: tRail.measureHeight,
              active: activeTool === "measure-height",
              onClick: () => toggleMeasure("measure-height")
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx(
            GlassButton,
            {
              icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Pentagon, { size: 16 }),
              title: tRail.measureArea,
              active: activeTool === "measure-area",
              onClick: () => toggleMeasure("measure-area")
            }
          ),
          isMeasuring && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
            /* @__PURE__ */ jsxRuntime.jsx(Separator2, {}),
            /* @__PURE__ */ jsxRuntime.jsx(
              GlassButton,
              {
                icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ZoomIn, { size: 16 }),
                title: tRail.magnifier,
                active: showMagnifier,
                onClick: () => setShowMagnifier(!showMagnifier)
              }
            ),
            /* @__PURE__ */ jsxRuntime.jsx(
              GlassButton,
              {
                icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { size: 16 }),
                title: tRail.cancelMeasurement,
                onClick: () => setActiveTool("none"),
                className: "text-red-400/80 hover:text-red-400 hover:bg-red-500/10"
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntime.jsx(Separator2, {}),
          fs?.show && /* @__PURE__ */ jsxRuntime.jsx(
            GlassButton,
            {
              icon: /* @__PURE__ */ jsxRuntime.jsx(FullscreenIcon, { full: fs.full }),
              title: fs.full ? tv.exitFullscreen : tv.fullscreen,
              active: fs.full,
              onClick: fs.toggle
            }
          ),
          /* @__PURE__ */ jsxRuntime.jsx(
            GlassButton,
            {
              icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Settings, { size: 16 }),
              title: t.settings,
              active: settingsOpen,
              onClick: () => setSettingsOpen(!settingsOpen)
            }
          )
        ]
      }
    ) }),
    settingsOpen && /* @__PURE__ */ jsxRuntime.jsx(MinimalSettingsPopover, { onClose: () => setSettingsOpen(false) })
  ] });
}
function MinimalLayout({ viewport }) {
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "relative w-full h-full overflow-hidden", children: [
    /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute inset-0", children: viewport }),
    /* @__PURE__ */ jsxRuntime.jsxs("div", { style: pcvChromeScaleStyle, children: [
      /* @__PURE__ */ jsxRuntime.jsx(MinimalToolbar, {}),
      /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute left-3 top-1/2 -translate-y-1/2 z-30", children: /* @__PURE__ */ jsxRuntime.jsx(StoreyRail, {}) })
    ] })
  ] });
}

// src/layouts/workstation/workstation-layout.tsx
init_utils();
init_viewer_provider();
init_data_provider();
init_locale_context();

// src/layouts/workstation/collapsible-sidebar.tsx
init_utils();
init_locale_context();
function CollapsibleSidebar({ side, children, defaultOpen = true, width = "w-60" }) {
  const [open, setOpen] = React30.useState(defaultOpen);
  const t = useLocale().sidebar;
  const isLeft = side === "left";
  const ChevronIcon = open ? isLeft ? lucideReact.ChevronLeft : lucideReact.ChevronRight : isLeft ? lucideReact.ChevronRight : lucideReact.ChevronLeft;
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: cn(
    "absolute top-0 bottom-0 z-20 flex",
    isLeft ? "left-0" : "right-0",
    isLeft ? "flex-row" : "flex-row-reverse"
  ), children: [
    /* @__PURE__ */ jsxRuntime.jsx("div", { className: cn(
      "h-full overflow-y-auto overflow-x-hidden transition-all duration-200 bg-[hsl(var(--background)/0.95)] backdrop-blur-sm",
      isLeft ? "border-r" : "border-l",
      "border-[hsl(var(--border))]",
      open ? width : "w-0"
    ), children: open && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "p-2 space-y-2 min-w-[230px]", children }) }),
    /* @__PURE__ */ jsxRuntime.jsx(
      IconButton,
      {
        onClick: () => setOpen(!open),
        label: open ? t.collapse : t.expand,
        className: cn(
          "self-center -mx-px z-10",
          "flex items-center justify-center w-5 h-10 rounded-md",
          "bg-[hsl(var(--card))] border border-[hsl(var(--border))]",
          "text-muted-foreground hover:text-foreground transition-colors",
          "shadow-md"
        ),
        children: /* @__PURE__ */ jsxRuntime.jsx(ChevronIcon, { size: 14 })
      }
    )
  ] });
}

// src/layouts/workstation/tools-palette.tsx
init_utils();
init_viewer_provider();
init_locale_context();

// src/layouts/workstation/floating-palette.tsx
init_utils();
function FloatingPalette({ title, icon, children, defaultCollapsed = false, className }) {
  const [collapsed, setCollapsed] = React30.useState(defaultCollapsed);
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: cn(
    "rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--card))] shadow-lg overflow-hidden",
    "min-w-[220px]",
    className
  ), children: [
    /* @__PURE__ */ jsxRuntime.jsxs(
      "button",
      {
        onClick: () => setCollapsed(!collapsed),
        className: "flex items-center gap-2 w-full px-3 py-2 text-xs font-bold text-[hsl(var(--foreground))] hover:bg-muted/40 transition-colors",
        children: [
          icon && /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-muted-foreground", children: icon }),
          /* @__PURE__ */ jsxRuntime.jsx("span", { className: "flex-1 text-left", children: title }),
          collapsed ? /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ChevronDown, { size: 12 }) : /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ChevronUp, { size: 12 })
        ]
      }
    ),
    !collapsed && /* @__PURE__ */ jsxRuntime.jsx("div", { className: "px-3 pb-3 pt-1 space-y-2 border-t border-[hsl(var(--border))]", children })
  ] });
}
function ToolBtn({ icon, label, active, onClick, disabled }) {
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "button",
    {
      title: label,
      onClick,
      disabled,
      className: cn(
        "flex items-center gap-2 w-full px-2 py-1.5 rounded text-xs transition-colors",
        active ? "bg-[hsl(var(--brand)/0.15)] text-[hsl(var(--brand))]" : "text-muted-foreground hover:text-foreground hover:bg-muted/40",
        disabled && "opacity-30 cursor-not-allowed"
      ),
      children: [
        icon,
        /* @__PURE__ */ jsxRuntime.jsx("span", { children: label })
      ]
    }
  );
}
var MEASURE_TOOLS = [
  { tool: "measure-point", icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.MapPin, { size: 14 }), label: "measurePoint" },
  { tool: "measure-distance", icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Ruler, { size: 14 }), label: "measureDistance" },
  { tool: "measure-height", icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowUpDown, { size: 14 }), label: "measureHeight" },
  { tool: "measure-area", icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Pentagon, { size: 14 }), label: "measureArea" },
  { tool: "measure-volume", icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Package, { size: 14 }), label: "measureVolume" },
  { tool: "measure-angle", icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Triangle, { size: 14 }), label: "measureAngle" },
  { tool: "measure-profile", icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Waypoints, { size: 14 }), label: "measureProfile" }
];
function ToolsPalette() {
  const { activeTool, setActiveTool, clipManager, loader, measurementManager, setMeasurementList, clipBoxEntries } = useViewer();
  const confirmQuestion = useLocale().measurementsPanel.confirmClearAll;
  const locale = useLocale();
  const tRail = locale.toolRail;
  const tp = locale.palettes;
  const toggle = React30.useCallback((tool) => {
    setActiveTool(activeTool === tool ? "none" : tool);
  }, [activeTool, setActiveTool]);
  const hasClipBox = clipBoxEntries.length > 0;
  const clipMode = clipBoxEntries[0]?.mode ?? "outside";
  const addClipBox = React30.useCallback(() => {
    if (!clipManager || !loader) return;
    if (loader.worldBox.isEmpty()) return;
    const entry = clipManager.addDefaultBox(loader.worldBox);
    clipManager.selectBox(entry.id);
  }, [clipManager, loader]);
  const clearClipBox = React30.useCallback(() => {
    clipManager?.clear();
    if (activeTool === "section-box") setActiveTool("none");
  }, [clipManager, activeTool, setActiveTool]);
  const toggleClipMode = React30.useCallback(() => {
    const next = clipMode === "outside" ? "inside" : "outside";
    for (const b of clipBoxEntries) clipManager?.setBoxMode(b.id, next);
  }, [clipManager, clipBoxEntries, clipMode]);
  return /* @__PURE__ */ jsxRuntime.jsxs(FloatingPalette, { title: tp.tools, icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Ruler, { size: 12 }), children: [
    /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs font-mono uppercase tracking-widest text-muted-foreground/50 mb-1", children: tp.measure }),
    /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "space-y-0.5", children: [
      MEASURE_TOOLS.map((def) => /* @__PURE__ */ jsxRuntime.jsx(ToolBtn, { icon: def.icon, label: tRail[def.label], active: activeTool === def.tool, onClick: () => toggle(def.tool) }, def.tool)),
      /* @__PURE__ */ jsxRuntime.jsx(ToolBtn, { icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { size: 14 }), label: locale.measurementsPanel.clearAll, onClick: () => {
        if (!confirmClearAll(measurementManager, confirmQuestion)) return;
        measurementManager?.clearAll();
        setMeasurementList([]);
      } })
    ] }),
    /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs font-mono uppercase tracking-widest text-muted-foreground/50 mt-3 mb-1", children: tp.clipping }),
    /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "space-y-0.5", children: [
      /* @__PURE__ */ jsxRuntime.jsx(ToolBtn, { icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.BoxSelect, { size: 14 }), label: hasClipBox ? tRail.removeClipBox : locale.clipToolbar.addBox, active: hasClipBox, onClick: hasClipBox ? clearClipBox : addClipBox }),
      hasClipBox && /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
        /* @__PURE__ */ jsxRuntime.jsx(ToolBtn, { icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Scissors, { size: 14 }), label: clipMode === "outside" ? tRail.clipModeKeepInside : tRail.clipModeKeepOutside, onClick: toggleClipMode }),
        /* @__PURE__ */ jsxRuntime.jsx(ToolBtn, { icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.RotateCcw, { size: 14 }), label: locale.clipToolbar.clearAll, onClick: clearClipBox })
      ] })
    ] })
  ] });
}

// src/layouts/workstation/display-palette.tsx
init_utils();
init_viewer_provider();
init_data_provider();
init_locale_context();
var COLOR_MODES4 = [
  { value: "rgb", label: "colorRgb" },
  { value: "height", label: "colorElevation" },
  { value: "intensity", label: "colorIntensity" },
  { value: "intensity_gradient", label: "colorIntensityGradient" },
  { value: "classification", label: "colorClassification" },
  { value: "return_number", label: "colorReturnNumber" },
  { value: "source", label: "colorSource" }
];
var QUALITY_PRESETS2 = [
  { label: "qualityPerformance", shape: 0, sizeType: 0 },
  { label: "qualityBalanced", shape: 1, sizeType: 2 },
  { label: "qualityHigh", shape: 2, sizeType: 2 }
];
function DisplayPalette() {
  const { loader, colorMode, setColorMode, pointBudget, setPointBudget, pointSize, setPointSize } = useViewer();
  const { metadata } = useData();
  const t = useLocale().toolbar;
  const tr = useLocale().renderingSettings;
  const lang = useLocale().numberLocale;
  const budgetRange = budgetSliderRange(metadata?.points);
  return /* @__PURE__ */ jsxRuntime.jsxs(FloatingPalette, { title: tr.display, icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Palette, { size: 12 }), children: [
    /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs font-mono uppercase tracking-widest text-muted-foreground/50 mb-1", children: t.colorMode }),
    /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex flex-wrap gap-1", children: COLOR_MODES4.map((cm) => /* @__PURE__ */ jsxRuntime.jsx(
      "button",
      {
        onClick: () => {
          setColorMode(cm.value);
          loader?.setColorMode(cm.value);
        },
        className: cn(
          "text-xs px-2 py-0.5 rounded transition-colors",
          colorMode === cm.value ? "bg-[hsl(var(--brand)/0.2)] text-[hsl(var(--brand))]" : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
        ),
        children: t[cm.label]
      },
      cm.value
    )) }),
    /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs font-mono uppercase tracking-widest text-muted-foreground/50 mt-3 mb-1", children: t.quality }),
    /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex gap-1", children: QUALITY_PRESETS2.map((q) => /* @__PURE__ */ jsxRuntime.jsx(
      "button",
      {
        onClick: () => {
          loader?.setPointShape(q.shape);
          loader?.setPointSizeType(q.sizeType);
        },
        className: "text-xs px-2 py-0.5 rounded text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors",
        children: t[q.label]
      },
      q.label
    )) }),
    /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "space-y-2 mt-2", children: [
      /* @__PURE__ */ jsxRuntime.jsxs("div", { children: [
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex justify-between text-xs text-muted-foreground mb-0.5", children: [
          /* @__PURE__ */ jsxRuntime.jsx("span", { children: t.budget }),
          /* @__PURE__ */ jsxRuntime.jsxs("span", { children: [
            formatNumber(pointBudget / 1e6, 1, lang),
            " ",
            t.millionUnit
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntime.jsx(
          "input",
          {
            type: "range",
            min: budgetRange.min,
            max: budgetRange.max,
            step: budgetRange.step,
            value: pointBudget,
            onChange: (e) => {
              const v = parseInt(e.target.value);
              setPointBudget(v);
              loader?.setPointBudget(v);
            },
            className: "pcv-slider w-full"
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntime.jsxs("div", { children: [
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex justify-between text-xs text-muted-foreground mb-0.5", children: [
          /* @__PURE__ */ jsxRuntime.jsx("span", { children: t.size }),
          /* @__PURE__ */ jsxRuntime.jsx("span", { children: formatNumber(pointSize, 1, lang) })
        ] }),
        /* @__PURE__ */ jsxRuntime.jsx(
          "input",
          {
            type: "range",
            min: 0.1,
            max: 5,
            step: 0.1,
            value: pointSize,
            onChange: (e) => {
              const v = parseFloat(e.target.value);
              setPointSize(v);
              loader?.setPointSize(v);
            },
            className: "pcv-slider w-full"
          }
        )
      ] })
    ] })
  ] });
}

// src/layouts/workstation/view-settings-palette.tsx
init_utils();
init_viewer_provider();
init_data_provider();
init_locale_context();
function ToggleRow2({ icon, label, active, onClick }) {
  return /* @__PURE__ */ jsxRuntime.jsxs("button", { onClick, className: "flex items-center gap-2 w-full px-1 py-1 rounded text-xs hover:bg-muted/40 transition-colors", children: [
    /* @__PURE__ */ jsxRuntime.jsx("span", { className: cn("text-muted-foreground", active && "text-[hsl(var(--brand))]"), children: icon }),
    /* @__PURE__ */ jsxRuntime.jsx("span", { className: "flex-1 text-left text-muted-foreground", children: label }),
    /* @__PURE__ */ jsxRuntime.jsx("div", { className: cn("w-6 h-3.5 rounded-full transition-colors flex items-center px-0.5", active ? "bg-[hsl(var(--brand)/0.5)]" : "bg-muted/60"), children: /* @__PURE__ */ jsxRuntime.jsx("div", { className: cn("w-2.5 h-2.5 rounded-full bg-foreground/80 transition-transform", active && "translate-x-2.5") }) })
  ] });
}
function ModeBtn({ icon, label, active, onClick }) {
  return /* @__PURE__ */ jsxRuntime.jsxs("button", { onClick, className: cn(
    "flex flex-col items-center gap-0.5 px-2 py-1 rounded text-xs transition-colors",
    active ? "bg-[hsl(var(--brand)/0.15)] text-[hsl(var(--brand))]" : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
  ), children: [
    icon,
    /* @__PURE__ */ jsxRuntime.jsx("span", { children: label })
  ] });
}
function ViewSettingsPalette() {
  const { showMarkers, setShowMarkers, navigationMode, setNavigationMode, projection, setProjection } = useViewer();
  const hasPanoramas = useData().cameras.length > 0;
  const t = useLocale().toolbar;
  const tp = useLocale().palettes;
  return /* @__PURE__ */ jsxRuntime.jsxs(FloatingPalette, { title: tp.view, icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Eye, { size: 12 }), defaultCollapsed: true, children: [
    hasPanoramas && /* @__PURE__ */ jsxRuntime.jsx(ToggleRow2, { icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Camera, { size: 13 }), label: t.panoramas, active: showMarkers, onClick: () => setShowMarkers(!showMarkers) }),
    /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs font-mono uppercase tracking-widest text-muted-foreground/50 mt-2 mb-1", children: tp.navigation }),
    /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex gap-1", children: [
      /* @__PURE__ */ jsxRuntime.jsx(ModeBtn, { icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Orbit, { size: 14 }), label: t.navOrbit, active: navigationMode === "orbit", onClick: () => setNavigationMode("orbit") }),
      /* @__PURE__ */ jsxRuntime.jsx(ModeBtn, { icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Rotate3d, { size: 14 }), label: t.navFree, active: navigationMode === "free", onClick: () => setNavigationMode("free") }),
      /* @__PURE__ */ jsxRuntime.jsx(ModeBtn, { icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Map, { size: 14 }), label: t.navPan, active: navigationMode === "pan", onClick: () => setNavigationMode("pan") })
    ] }),
    /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs font-mono uppercase tracking-widest text-muted-foreground/50 mt-2 mb-1", children: tp.projection }),
    /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex gap-1", children: [
      /* @__PURE__ */ jsxRuntime.jsx(ModeBtn, { icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Box, { size: 14 }), label: t.camPerspective, active: projection === "perspective", onClick: () => setProjection("perspective") }),
      /* @__PURE__ */ jsxRuntime.jsx(ModeBtn, { icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Square, { size: 14 }), label: t.camOrthographic, active: projection === "orthographic", onClick: () => setProjection("orthographic") })
    ] })
  ] });
}

// src/layouts/workstation/export-palette.tsx
init_utils();
init_viewer_provider();
init_locale_context();
init_dist();
var VIEWS = [
  { value: "top", label: "viewTop" },
  { value: "front", label: "viewFront" },
  { value: "side", label: "viewSide" },
  { value: "back", label: "viewBack" }
];
function ExportPalette() {
  const { exporter } = useViewer();
  const t = useLocale().exportPanel;
  const [view, setView] = React30.useState("top");
  const [scale, setScale] = React30.useState(2);
  const [format, setFormat] = React30.useState("png");
  const [bg, setBg] = React30.useState("white");
  const [exporting, setExporting] = React30.useState(false);
  const doExport = React30.useCallback(async () => {
    if (!exporter) return;
    setExporting(true);
    try {
      const url = await exporter.capture({ view, scale, background: bg, format, showScaleBar: false });
      exports.ExportManager.download(url, `export-${view}-${scale}x.${format}`);
    } finally {
      setExporting(false);
    }
  }, [exporter, view, scale, bg, format]);
  return /* @__PURE__ */ jsxRuntime.jsxs(FloatingPalette, { title: t.title, icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Image, { size: 12 }), defaultCollapsed: true, children: [
    /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex gap-1", children: VIEWS.map((v) => /* @__PURE__ */ jsxRuntime.jsx("button", { onClick: () => setView(v.value), className: cn(
      "text-xs px-2 py-0.5 rounded transition-colors",
      view === v.value ? "bg-[hsl(var(--brand)/0.2)] text-[hsl(var(--brand))]" : "text-muted-foreground hover:bg-muted/40"
    ), children: t[v.label] }, v.value)) }),
    /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex gap-2 mt-1", children: [
      /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex gap-1", children: [1, 2, 4].map((s) => /* @__PURE__ */ jsxRuntime.jsxs("button", { onClick: () => setScale(s), className: cn(
        "text-xs px-1.5 py-0.5 rounded transition-colors",
        scale === s ? "bg-[hsl(var(--brand)/0.2)] text-[hsl(var(--brand))]" : "text-muted-foreground hover:bg-muted/40"
      ), children: [
        s,
        "x"
      ] }, s)) }),
      /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex gap-1", children: ["png", "jpeg"].map((f) => /* @__PURE__ */ jsxRuntime.jsx("button", { onClick: () => setFormat(f), className: cn(
        "text-xs px-1.5 py-0.5 rounded transition-colors",
        format === f ? "bg-[hsl(var(--brand)/0.2)] text-[hsl(var(--brand))]" : "text-muted-foreground hover:bg-muted/40"
      ), children: f.toUpperCase() }, f)) })
    ] }),
    /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex gap-1 mt-1", children: ["white", "black", "transparent"].map((b) => /* @__PURE__ */ jsxRuntime.jsx("button", { onClick: () => setBg(b), className: cn(
      "text-xs px-1.5 py-0.5 rounded transition-colors",
      bg === b ? "bg-[hsl(var(--brand)/0.2)] text-[hsl(var(--brand))]" : "text-muted-foreground hover:bg-muted/40"
    ), children: b === "transparent" ? t.bgTransparent : b === "white" ? t.bgWhite : t.bgBlack }, b)) }),
    /* @__PURE__ */ jsxRuntime.jsxs(
      "button",
      {
        onClick: doExport,
        disabled: !exporter || exporting,
        className: cn(
          "flex items-center justify-center gap-1.5 w-full mt-2 py-1.5 rounded text-xs font-medium transition-colors",
          "bg-[hsl(var(--brand)/0.2)] text-[hsl(var(--brand))] hover:bg-[hsl(var(--brand)/0.3)]",
          (!exporter || exporting) && "opacity-40 cursor-not-allowed"
        ),
        children: [
          /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Download, { size: 12 }),
          exporting ? t.exporting : t.download
        ]
      }
    )
  ] });
}
function WorkstationLayout({ viewport, sidebarSide = "left" }) {
  const { pointBudget } = useViewer();
  const { metadata } = useData();
  const t = useLocale().viewport;
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "relative w-full h-full overflow-hidden bg-[hsl(var(--background))]", children: [
    /* @__PURE__ */ jsxRuntime.jsx("div", { className: "absolute inset-0", children: viewport }),
    /* @__PURE__ */ jsxRuntime.jsx("div", { style: pcvChromeScaleStyle, children: /* @__PURE__ */ jsxRuntime.jsxs(CollapsibleSidebar, { side: sidebarSide, children: [
      /* @__PURE__ */ jsxRuntime.jsx(ToolsPalette, {}),
      /* @__PURE__ */ jsxRuntime.jsx(DisplayPalette, {}),
      /* @__PURE__ */ jsxRuntime.jsx(ViewSettingsPalette, {}),
      /* @__PURE__ */ jsxRuntime.jsx(ExportPalette, {})
    ] }) }),
    /* @__PURE__ */ jsxRuntime.jsxs(
      "div",
      {
        className: "absolute bottom-0 left-0 right-0 z-10 px-3 h-6 flex items-center gap-4 text-xs font-mono text-muted-foreground/70 bg-[hsl(var(--card)/0.8)] backdrop-blur-sm border-t border-[hsl(var(--border)/0.5)]",
        style: pcvChromeScaleStyle,
        children: [
          metadata && /* @__PURE__ */ jsxRuntime.jsx("span", { children: t.statusPts(metadata.points / 1e6) }),
          /* @__PURE__ */ jsxRuntime.jsx("span", { children: t.statusBudget(pointBudget / 1e6) }),
          /* @__PURE__ */ jsxRuntime.jsx(StatusFps, {})
        ]
      }
    )
  ] });
}

// src/index.ts
init_viewport();

// src/components/toolbar/measure-tools.tsx
init_viewer_provider();
init_locale_context();
var TOOLS = [
  { type: "point", tool: "measure-point", icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.MapPin, { size: 14 }), title: "measurePoint" },
  { type: "distance", tool: "measure-distance", icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Ruler, { size: 14 }), title: "measureDistance" },
  { type: "height", tool: "measure-height", icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.ArrowUpDown, { size: 14 }), title: "measureHeight" },
  { type: "area", tool: "measure-area", icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Pentagon, { size: 14 }), title: "measureArea" },
  { type: "volume", tool: "measure-volume", icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Package, { size: 14 }), title: "measureVolume" },
  { type: "angle", tool: "measure-angle", icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Triangle, { size: 14 }), title: "measureAngle" },
  { type: "profile", tool: "measure-profile", icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Waypoints, { size: 14 }), title: "measureProfile" }
];
function MeasureTools() {
  const { activeTool, setActiveTool } = useViewer();
  const tRail = useLocale().toolRail;
  const toggle = (tool) => {
    setActiveTool(activeTool === tool ? "none" : tool);
  };
  return /* @__PURE__ */ jsxRuntime.jsx(jsxRuntime.Fragment, { children: TOOLS.map((t) => /* @__PURE__ */ jsxRuntime.jsx(
    ToolbarIconBtn,
    {
      icon: t.icon,
      title: tRail[t.title],
      active: activeTool === t.tool,
      onClick: () => toggle(t.tool)
    },
    t.tool
  )) });
}

// src/components/toolbar/section-tools.tsx
init_viewer_provider();
init_locale_context();
function SectionTools() {
  const { activeTool, setActiveTool, clipManager, loader } = useViewer();
  const t = useLocale().toolRail;
  const addClipBox = () => {
    if (!clipManager || !loader) return;
    const boxes = clipManager.getBoxes();
    if (boxes.length > 0) {
      clipManager.clear();
      return;
    }
    if (loader.worldBox.isEmpty()) return;
    const entry = clipManager.addDefaultBox(loader.worldBox);
    clipManager.selectBox(entry.id);
  };
  const hasClipBox = (clipManager?.getBoxes().length ?? 0) > 0;
  return /* @__PURE__ */ jsxRuntime.jsxs(jsxRuntime.Fragment, { children: [
    /* @__PURE__ */ jsxRuntime.jsx(
      ToolbarIconBtn,
      {
        icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.BoxSelect, { size: 14 }),
        title: t.clipBox,
        active: hasClipBox,
        onClick: addClipBox
      }
    ),
    /* @__PURE__ */ jsxRuntime.jsx(
      ToolbarIconBtn,
      {
        icon: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Slice, { size: 14 }),
        title: t.clipPlane,
        active: activeTool === "section-plane",
        onClick: () => setActiveTool(activeTool === "section-plane" ? "none" : "section-plane")
      }
    )
  ] });
}

// src/components/overlays/about-dialog.tsx
init_locale_context();
init_viewer_provider();
function AboutDialog({ onClose }) {
  const t = useLocale().about;
  const { loader } = useViewer();
  const geo = loader?.getGeoInfo();
  return /* @__PURE__ */ jsxRuntime.jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm", onClick: onClose, children: /* @__PURE__ */ jsxRuntime.jsxs(
    "div",
    {
      className: "bg-[hsl(var(--card))] border border-[hsl(var(--border))] rounded-xl shadow-2xl p-6 w-80 text-sm",
      onClick: (e) => e.stopPropagation(),
      children: [
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center justify-between mb-4", children: [
          /* @__PURE__ */ jsxRuntime.jsx("span", { className: "font-bold text-[hsl(var(--brand))] font-mono text-xs uppercase tracking-widest", children: t.title }),
          /* @__PURE__ */ jsxRuntime.jsx(IconButton, { onClick: onClose, label: t.close, className: "text-muted-foreground hover:text-foreground transition-colors", children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { size: 16 }) })
        ] }),
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "mb-4", children: [
          /* @__PURE__ */ jsxRuntime.jsx("p", { className: "font-bold text-foreground text-base", children: t.productName }),
          /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-muted-foreground text-xs mt-0.5", children: "@der-ort/pano-cloud-viewer" }),
          /* @__PURE__ */ jsxRuntime.jsxs("p", { className: "text-xs font-mono text-muted-foreground/70 mt-1", title: t.versionTitle, children: [
            "v",
            PCV_VERSION,
            " \xB7 ",
            PCV_BUILD
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntime.jsx("p", { className: "text-xs text-muted-foreground leading-relaxed mb-4", children: t.description }),
        /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "space-y-1 text-xs text-muted-foreground border-t border-[hsl(var(--border))] pt-3", children: [
          /* @__PURE__ */ jsxRuntime.jsx("p", { children: t.engineLabel }),
          /* @__PURE__ */ jsxRuntime.jsx("p", { children: t.panoramasLabel }),
          /* @__PURE__ */ jsxRuntime.jsx("p", { children: t.uiLabel })
        ] }),
        geo && /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "text-xs text-muted-foreground border-t border-[hsl(var(--border))] pt-3 mt-3", children: [
          /* @__PURE__ */ jsxRuntime.jsxs("p", { children: [
            /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-foreground", children: t.georeference }),
            " ",
            geo.georeferenced ? t.georeferenced : t.notGeoreferenced
          ] }),
          geo.georeferenced && /* @__PURE__ */ jsxRuntime.jsx("p", { className: "font-mono text-xs mt-0.5 break-all", title: geo.projection, children: geo.projection.length > 80 ? geo.projection.slice(0, 80) + "\u2026" : geo.projection })
        ] })
      ]
    }
  ) });
}

// src/components/overlays/display-settings-dialog.tsx
init_utils();
init_viewer_provider();
init_locale_context();
init_dist();
var PRESET_ICONS = {
  compact: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Minus, { size: 18 }),
  standard: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Circle, { size: 18 }),
  prominent: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.Plus, { size: 18 })
};
function PresetCard({
  preset,
  label,
  description,
  active,
  onClick
}) {
  return /* @__PURE__ */ jsxRuntime.jsxs(
    "button",
    {
      type: "button",
      onClick,
      className: cn(
        "flex flex-col items-center gap-2 rounded-md border p-3 text-center transition-colors",
        "hover:bg-[hsl(var(--muted)/.4)]",
        active ? "border-[hsl(var(--brand))] bg-[hsl(var(--brand)/.08)]" : "border-[hsl(var(--border))]"
      ),
      children: [
        /* @__PURE__ */ jsxRuntime.jsx(
          "span",
          {
            className: cn(
              "text-muted-foreground",
              active && "text-[hsl(var(--brand))]"
            ),
            children: PRESET_ICONS[preset]
          }
        ),
        /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-xs font-medium", children: label }),
        /* @__PURE__ */ jsxRuntime.jsx("span", { className: "text-xs leading-tight text-muted-foreground", children: description })
      ]
    }
  );
}
function SettingsSection({
  title,
  children
}) {
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { children: [
    /* @__PURE__ */ jsxRuntime.jsx("h4", { className: "mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground", children: title }),
    /* @__PURE__ */ jsxRuntime.jsx("div", { className: "space-y-3", children })
  ] });
}
function SliderRow({
  label,
  min,
  max,
  step,
  value,
  onChange
}) {
  const lang = useLocale().numberLocale;
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-3", children: [
    /* @__PURE__ */ jsxRuntime.jsx("span", { className: "w-24 shrink-0 text-xs text-muted-foreground", children: label }),
    /* @__PURE__ */ jsxRuntime.jsx(
      "input",
      {
        type: "range",
        className: "pcv-slider flex-1",
        min,
        max,
        step,
        value,
        onChange: (e) => onChange(parseFloat(e.target.value))
      }
    ),
    /* @__PURE__ */ jsxRuntime.jsx("span", { className: "w-10 text-right text-xs tabular-nums text-muted-foreground", children: formatNumber(value, step < 0.1 ? 2 : 1, lang) })
  ] });
}
function SegmentedRow({
  label,
  value,
  options,
  onChange
}) {
  return /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "flex items-center gap-3", children: [
    /* @__PURE__ */ jsxRuntime.jsx("span", { className: "w-24 shrink-0 text-xs text-muted-foreground", children: label }),
    /* @__PURE__ */ jsxRuntime.jsx("div", { className: "flex flex-1 overflow-hidden rounded-md border border-[hsl(var(--border))]", children: options.map((opt, i) => /* @__PURE__ */ jsxRuntime.jsx(
      "button",
      {
        type: "button",
        onClick: () => onChange(opt.value),
        className: cn(
          "flex-1 px-2 py-1 text-xs transition-colors",
          i > 0 && "border-l border-[hsl(var(--border))]",
          value === opt.value ? "bg-[hsl(var(--brand)/.15)] font-medium text-[hsl(var(--brand))]" : "text-muted-foreground hover:bg-[hsl(var(--muted)/.4)]"
        ),
        children: opt.label
      },
      opt.value
    )) })
  ] });
}
function DisplaySettingsDialog({
  open,
  onOpenChange
}) {
  const viewer = useViewer();
  const {
    Dialog: Dialog2,
    DialogContent: DialogContent2,
    DialogHeader: DialogHeader2,
    DialogTitle: DialogTitle2,
    DialogClose: DialogClose2,
    Tabs: Tabs2,
    TabsList: TabsList2,
    TabsTrigger: TabsTrigger2,
    TabsContent: TabsContent2
  } = useComponents();
  const settings = viewer.displaySettings;
  const setSettings = viewer.setDisplaySettings;
  const t = useLocale().displaySettings;
  const pcvRoot = usePcvRoot();
  const { position, onDragStart, reset } = useDraggable();
  React30.useEffect(() => {
    if (!open) reset();
  }, [open, reset]);
  const applyPreset = (preset) => {
    setSettings({ ...exports.DISPLAY_PRESETS[preset] });
  };
  const updateField = (key, value) => {
    setSettings({ ...settings, [key]: value, preset: "custom" });
  };
  return /* @__PURE__ */ jsxRuntime.jsx(Dialog2, { open, onOpenChange, children: /* @__PURE__ */ jsxRuntime.jsxs(
    DialogContent2,
    {
      className: "w-[420px]",
      container: pcvRoot?.current ?? void 0,
      dragOffset: position,
      children: [
        /* @__PURE__ */ jsxRuntime.jsxs(
          DialogHeader2,
          {
            className: "cursor-move select-none",
            onMouseDown: onDragStart,
            children: [
              /* @__PURE__ */ jsxRuntime.jsx(DialogTitle2, { children: t.title }),
              /* @__PURE__ */ jsxRuntime.jsx(DialogClose2, { asChild: true, onMouseDown: (e) => e.stopPropagation(), children: /* @__PURE__ */ jsxRuntime.jsx(IconButton, { label: t.close, children: /* @__PURE__ */ jsxRuntime.jsx(lucideReact.X, { size: 14 }) }) })
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntime.jsxs(Tabs2, { defaultValue: "presets", className: "px-4 py-3", children: [
          /* @__PURE__ */ jsxRuntime.jsxs(TabsList2, { className: "mb-4", children: [
            /* @__PURE__ */ jsxRuntime.jsx(TabsTrigger2, { value: "presets", children: t.presetsTab }),
            /* @__PURE__ */ jsxRuntime.jsx(TabsTrigger2, { value: "advanced", children: t.advancedTab })
          ] }),
          /* @__PURE__ */ jsxRuntime.jsx(TabsContent2, { value: "presets", children: /* @__PURE__ */ jsxRuntime.jsx("div", { className: "grid grid-cols-3 gap-3", children: ["compact", "standard", "prominent"].map(
            (preset) => /* @__PURE__ */ jsxRuntime.jsx(
              PresetCard,
              {
                preset,
                label: t[`preset_${preset}`] ?? preset,
                description: t[`preset_${preset}_desc`] ?? "",
                active: settings.preset === preset,
                onClick: () => applyPreset(preset)
              },
              preset
            )
          ) }) }),
          /* @__PURE__ */ jsxRuntime.jsx(TabsContent2, { value: "advanced", children: /* @__PURE__ */ jsxRuntime.jsxs("div", { className: "space-y-4", children: [
            /* @__PURE__ */ jsxRuntime.jsxs(SettingsSection, { title: t.measurementsSection, children: [
              /* @__PURE__ */ jsxRuntime.jsx(
                SliderRow,
                {
                  label: t.labelScale,
                  min: 0.3,
                  max: 2.5,
                  step: 0.1,
                  value: settings.measurementLabelScale,
                  onChange: (v) => updateField("measurementLabelScale", v)
                }
              ),
              /* @__PURE__ */ jsxRuntime.jsx(
                SliderRow,
                {
                  label: t.sphereRadius,
                  min: 0.02,
                  max: 0.5,
                  step: 0.01,
                  value: settings.measurementSphereRadius,
                  onChange: (v) => updateField("measurementSphereRadius", v)
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntime.jsxs(SettingsSection, { title: t.markersSection, children: [
              /* @__PURE__ */ jsxRuntime.jsx(
                SliderRow,
                {
                  label: t.markerScale,
                  min: 0.2,
                  max: 3,
                  step: 0.1,
                  value: settings.markerSphereScale,
                  onChange: (v) => updateField("markerSphereScale", v)
                }
              ),
              /* @__PURE__ */ jsxRuntime.jsx(
                SliderRow,
                {
                  label: t.markerOpacity,
                  min: 0.1,
                  max: 1,
                  step: 0.05,
                  value: settings.markerSphereOpacity,
                  onChange: (v) => updateField("markerSphereOpacity", v)
                }
              ),
              /* @__PURE__ */ jsxRuntime.jsx(
                SliderRow,
                {
                  label: t.markerLabelScale,
                  min: 0.3,
                  max: 2.5,
                  step: 0.1,
                  value: settings.markerLabelScale,
                  onChange: (v) => updateField("markerLabelScale", v)
                }
              ),
              /* @__PURE__ */ jsxRuntime.jsx(
                SegmentedRow,
                {
                  label: t.markerLabels,
                  value: settings.markerLabelMode ?? "hover",
                  options: [
                    { value: "hover", label: t.markerLabelHover },
                    { value: "always", label: t.markerLabelAlways },
                    { value: "hidden", label: t.markerLabelHidden }
                  ],
                  onChange: (v) => updateField("markerLabelMode", v)
                }
              )
            ] })
          ] }) })
        ] })
      ]
    }
  ) });
}

// src/hooks/use-measurement-actions.ts
init_viewer_provider();
init_utils();
init_locale_context();
function useMeasurementActions() {
  const { activeTool, setActiveTool, measurementManager, measurementList, setMeasurementList } = useViewer();
  const confirmQuestion = useLocale().measurementsPanel.confirmClearAll;
  const startTool = React30.useCallback((type) => {
    const tool = `measure-${type}`;
    setActiveTool(activeTool === tool ? "none" : tool);
  }, [activeTool, setActiveTool]);
  const cancelTool = React30.useCallback(() => {
    setActiveTool("none");
  }, [setActiveTool]);
  const clearAll = React30.useCallback(() => {
    if (!confirmClearAll(measurementManager, confirmQuestion)) return;
    measurementManager?.clearAll();
    setMeasurementList([]);
  }, [measurementManager, setMeasurementList, confirmQuestion]);
  const remove = React30.useCallback((id) => {
    measurementManager?.remove(id);
  }, [measurementManager]);
  const rename = React30.useCallback((id, name) => {
    measurementManager?.rename(id, name);
  }, [measurementManager]);
  const exportCSV = React30.useCallback(() => {
    exportMeasurementsCSV(measurementList);
  }, [measurementList]);
  return {
    activeTool,
    startTool,
    cancelTool,
    measurements: measurementList,
    clearAll,
    remove,
    rename,
    exportCSV
  };
}

// src/hooks/use-export-actions.ts
init_viewer_provider();
init_dist();
function useExportActions() {
  const { exporter } = useViewer();
  const capture = React30.useCallback(async (options) => {
    if (!exporter) return null;
    return exporter.capture(options);
  }, [exporter]);
  const download = React30.useCallback((dataUrl, filename) => {
    exports.ExportManager.download(dataUrl, filename);
  }, []);
  return { capture, download };
}

// src/hooks/use-visibility-actions.ts
init_viewer_provider();
function useVisibilityActions() {
  const { showMarkers, setShowMarkers } = useViewer();
  const toggleMarkers = React30.useCallback(() => {
    setShowMarkers(!showMarkers);
  }, [showMarkers, setShowMarkers]);
  return {
    showMarkers,
    toggleMarkers
  };
}

// src/index.ts
init_utils();
init_locale_context();
init_en();
init_de();
init_types();

exports.AboutDialog = AboutDialog;
exports.ClassificationPanel = ClassificationPanel;
exports.ClipToolbar = ClipToolbar;
exports.CollapsibleSidebar = CollapsibleSidebar;
exports.ComponentsProvider = ComponentsProvider;
exports.DataProvider = DataProvider;
exports.Dialog = Dialog;
exports.DialogClose = DialogClose;
exports.DialogContent = DialogContent;
exports.DialogHeader = DialogHeader;
exports.DialogOverlay = DialogOverlay;
exports.DialogPortal = DialogPortal;
exports.DialogTitle = DialogTitle;
exports.DialogTrigger = DialogTrigger;
exports.DisplayControls = DisplayControls;
exports.DisplaySettingsDialog = DisplaySettingsDialog;
exports.ExportTools = ExportTools;
exports.FloatingPalette = FloatingPalette;
exports.IconButton = IconButton;
exports.LocaleProvider = LocaleProvider;
exports.MainToolbar = MainToolbar;
exports.MeasureTools = MeasureTools;
exports.MeasurementsPanel = MeasurementsPanel;
exports.MinimalLayout = MinimalLayout;
exports.PCV_BUILD = PCV_BUILD;
exports.PCV_VERSION = PCV_VERSION;
exports.PCV_VERSION_STRING = PCV_VERSION_STRING;
exports.PanoCloudViewer = PanoCloudViewer;
exports.PanoPanel = PanoPanel;
exports.PanoViewer = PanoViewer;
exports.Popover = Popover;
exports.PopoverAnchor = PopoverAnchor;
exports.PopoverContent = PopoverContent;
exports.PopoverTrigger = PopoverTrigger;
exports.RenderingSettings = RenderingSettings;
exports.ScenePanel = ScenePanel;
exports.ScenesPanel = ScenesPanel;
exports.SectionTools = SectionTools;
exports.Select = Select;
exports.SelectContent = SelectContent;
exports.SelectGroup = SelectGroup;
exports.SelectItem = SelectItem;
exports.SelectLabel = SelectLabel;
exports.SelectScrollDownButton = SelectScrollDownButton;
exports.SelectScrollUpButton = SelectScrollUpButton;
exports.SelectSeparator = SelectSeparator;
exports.SelectTrigger = SelectTrigger;
exports.SelectValue = SelectValue;
exports.Sidebar = Sidebar;
exports.Slider = Slider2;
exports.StoreyRail = StoreyRail;
exports.Tabs = Tabs;
exports.TabsContent = TabsContent;
exports.TabsList = TabsList;
exports.TabsTrigger = TabsTrigger;
exports.ThemeProvider = ThemeProvider;
exports.Tip = Tip;
exports.Toggle = Toggle;
exports.ToolRail = ToolRail;
exports.ToolbarIconBtn = ToolbarIconBtn;
exports.ToolbarSection = ToolbarSection;
exports.Tooltip = Tooltip;
exports.TooltipContent = TooltipContent;
exports.TooltipProvider = TooltipProvider;
exports.TooltipTrigger = TooltipTrigger;
exports.ViewControls = ViewControls;
exports.ViewLayout = ViewLayout;
exports.ViewerProvider = ViewerProvider;
exports.Viewport = Viewport;
exports.WorkspaceLayout = WorkspaceLayout;
exports.WorkstationLayout = WorkstationLayout;
exports.applyScene = applyScene;
exports.assetUrl = assetUrl;
exports.captureScene = captureScene;
exports.cn = cn;
exports.createAdapter = createAdapter;
exports.createLocale = createLocale;
exports.cutRange = cutRange;
exports.cutToStorey = cutToStorey;
exports.defaultComponents = defaultComponents;
exports.exportMeasurementsCSV = exportMeasurementsCSV;
exports.formatAngle = formatAngle;
exports.formatArea = formatArea;
exports.formatCoord = formatCoord;
exports.formatLength = formatLength;
exports.formatNumber = formatNumber;
exports.formatVolume = formatVolume;
exports.insetRect = insetRect;
exports.magnifierCrop = magnifierCrop;
exports.parseNumber = parseNumber;
exports.pickWindowSize = pickWindowSize;
exports.projectToInset = projectToInset;
exports.setAssetBase = setAssetBase;
exports.toggleVariants = toggleVariants;
exports.useClipActions = useClipActions;
exports.useComponents = useComponents;
exports.useData = useData;
exports.useDisplayActions = useDisplayActions;
exports.useDisplaySettings = useDisplaySettings;
exports.useDraggable = useDraggable;
exports.useExportActions = useExportActions;
exports.useFps = useFps;
exports.useFullscreen = useFullscreen;
exports.useLocale = useLocale;
exports.useMeasurementActions = useMeasurementActions;
exports.useNavigationActions = useNavigationActions;
exports.usePcvRoot = usePcvRoot;
exports.useTheme = useTheme;
exports.useViewer = useViewer;
exports.useVisibilityActions = useVisibilityActions;
exports.validateStoreys = validateStoreys;
//# sourceMappingURL=index.cjs.map
//# sourceMappingURL=index.cjs.map