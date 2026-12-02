'use strict';

var THREE6 = require('three');
var OrbitControls_js = require('three/examples/jsm/controls/OrbitControls.js');
var ViewHelper_js = require('three/examples/jsm/helpers/ViewHelper.js');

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

// src/core/scene-manager.ts
var PICK_WINDOW = 63;
var PRECISE_PICK_WINDOW = 5;
function pickWindowSize(precise) {
  return precise ? PRECISE_PICK_WINDOW : PICK_WINDOW;
}
var MAGNIFIER_SIZE = 240;
function magnifierCrop(pickWindow) {
  return Math.round(pickWindow * 1.25);
}
var MAGNIFIER_CROP = magnifierCrop(PICK_WINDOW);
var MAGNIFIER_ZOOM = MAGNIFIER_SIZE / MAGNIFIER_CROP;
function insetRect(cx, cy, W, H, rightInset = 0, size = MAGNIFIER_SIZE) {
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
var _p = new THREE6__namespace.Vector3();
function projectToInset(world, camera, W, H, cx, cy, crop = MAGNIFIER_CROP, size = MAGNIFIER_SIZE) {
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
var MagnifierRenderer = class _MagnifierRenderer {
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
    -MAGNIFIER_SIZE / 2,
    MAGNIFIER_SIZE / 2,
    MAGNIFIER_SIZE / 2,
    -MAGNIFIER_SIZE / 2,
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
  static SIZE = MAGNIFIER_SIZE;
  static ZOOM = MAGNIFIER_ZOOM;
  /**
   * Point size factor in the inset. The crop spreads points ZOOM× apart; ×ZOOM
   * sizes made them a few big blobs, ×1 sparse specks. √ZOOM keeps neighbours
   * apart and surfaces closed.
   */
  static POINT_SCALE = Math.sqrt(MAGNIFIER_ZOOM);
  /**
   * Objects hidden ONLY during the magnifier's scene render (restored right
   * after). Used for the measurement snap crosshair, whose low-res sprite
   * looks pixelated when zoomed — the magnifier draws its own crisp ring.
   */
  hideProviders = [];
  constructor(sm) {
    this.sm = sm;
    const h = MAGNIFIER_SIZE / 2 - 0.5;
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
    const size = MAGNIFIER_SIZE;
    const { cx, cy } = this.cursor;
    const { left, top } = insetRect(cx, cy, W, H, this.rightInset, size);
    const bottom = H - top - size;
    const active = this.sm.getActiveCamera();
    const zoomCamera = active.isOrthographicCamera ? this.zoomOrtho.copy(active, false) : this.zoomPersp.copy(active, false);
    const sub = MAGNIFIER_CROP;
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

// src/core/scene-manager.ts
var SceneManager = class _SceneManager {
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
  pickPoint(normalizedX, normalizedY, windowPx = PICK_WINDOW) {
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
var PointCloudLoader = class _PointCloudLoader {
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
        const n = (a.name ?? "").toLowerCase();
        return n === "rgb" || n === "rgba" || n === "color";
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
    let n = 0;
    for (const cloud of this.currentClouds) {
      for (const node of cloud.visibleNodes ?? []) {
        n += node.sceneNode?.geometry?.getAttribute("position")?.count ?? 0;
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
  computeCoreBox(sample = 6e4, tail = 0.02) {
    const parts = [];
    for (const cloud of this.currentClouds) {
      for (const node of cloud.visibleNodes ?? []) {
        const points = node.sceneNode;
        const count = points?.geometry?.getAttribute("position")?.count ?? 0;
        if (points && count) parts.push({ points, count });
      }
    }
    const total = parts.reduce((n, p) => n + p.count, 0);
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
    for (const a of [xs, ys, zs]) a.sort((m, n) => m - n);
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
var EASINGS = {
  smooth: (t) => 1 - Math.pow(1 - t, 4),
  // quartic ease-out (default)
  linear: (t) => t,
  easeInOut: (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
};
var CameraAnimator = class {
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

// src/types.ts
var DISPLAY_PRESETS = {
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

// src/core/marker-manager.ts
var MARKER_COLOR_DEFAULT = 14472518;
var MARKER_COLOR_HOVER = 16777215;
var MARKER_COLOR_SELECTED = 16737860;
var PIN_SCREEN_FRACTION = 0.019;
var GHOST_OPACITY_FACTOR = 0.2;
var MAX_LABELS = 24;
var MIN_PICK_RADIUS_PX = 8;
var MarkerManager = class {
  scene;
  group;
  hoveredIdx = -1;
  selectedIdx = -1;
  labelMode = "hover";
  _displaySettings = DISPLAY_PRESETS.standard;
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

// src/format.ts
var DEFAULT_NUMBER_LOCALE = "de-DE";
var formatters = /* @__PURE__ */ new Map();
function formatNumber(value, digits = 2, lang = DEFAULT_NUMBER_LOCALE) {
  const key = `${lang}|${digits}`;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat(lang, { minimumFractionDigits: digits, maximumFractionDigits: digits });
    formatters.set(key, f);
  }
  return f.format(value);
}
function parseNumber(text, lang = DEFAULT_NUMBER_LOCALE) {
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
function formatLength(meters, lang = DEFAULT_NUMBER_LOCALE) {
  return `${formatNumber(meters, 2, lang)} m`;
}
function formatArea(m2, lang = DEFAULT_NUMBER_LOCALE) {
  return `${formatNumber(m2, 2, lang)} m\xB2`;
}
function formatVolume(m3, lang = DEFAULT_NUMBER_LOCALE) {
  return `${formatNumber(m3, 2, lang)} m\xB3`;
}
function formatAngle(radians, lang = DEFAULT_NUMBER_LOCALE) {
  return `${formatNumber(radians * 180 / Math.PI, 1, lang)}\xB0`;
}
function formatCoord(x, y, z, decimals = 2, lang = DEFAULT_NUMBER_LOCALE) {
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

// src/core/measurement-manager.ts
var _idCounter = 0;
function nextId() {
  return `m-${++_idCounter}`;
}
var COLORS = {
  point: "#DCD546",
  distance: "#DCD546",
  height: "#9B94FF",
  area: "#4ADE80",
  volume: "#F97316",
  angle: "#EC4899",
  profile: "#22D3EE"
};
var FLOOR_NZ = 0.7;
function newellVector(pts) {
  const o = pts[0];
  const n = new THREE6__namespace.Vector3();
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
var MeasurementManager = class {
  scene;
  group;
  measurements = /* @__PURE__ */ new Map();
  _displaySettings = DISPLAY_PRESETS.standard;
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
  numberLocale = DEFAULT_NUMBER_LOCALE;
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
    const n = (v) => formatNumber(v, 2, this.numberLocale);
    const dims = `${n(size.x)} \xD7 ${n(size.y)} \xD7 ${n(size.z)} m \xB7 ${formatVolume(size.x * size.y * size.z, this.numberLocale)}`;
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
    const n = newellVector(pts);
    const len = n.length();
    if (len === 0) return 0;
    return (Math.abs(n.z) / len > FLOOR_NZ ? Math.abs(n.z) : len) / 2;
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
          const n = (v) => formatNumber(v, 2, this.numberLocale);
          text = `${n(p.x)}; ${n(p.y)}; ${n(p.z)}`;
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
    const n = newellVector(pts);
    if (n.lengthSq() < 1e-12) return [];
    n.normalize();
    const floor = Math.abs(n.z) > FLOOR_NZ;
    if (floor && n.z < 0) n.negate();
    const u = (floor ? new THREE6__namespace.Vector3(1, 0, 0).addScaledVector(n, -n.x) : new THREE6__namespace.Vector3(0, 0, 1).cross(n)).normalize();
    const v = n.clone().cross(u);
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

// src/assets.ts
var PANNELLUM = "https://cdn.jsdelivr.net/npm/pannellum@2.5.6/build";
var PSV = "https://cdn.jsdelivr.net/npm/@photo-sphere-viewer/core@5";
var CDN = {
  pannellumJs: `${PANNELLUM}/pannellum.js`,
  pannellumCss: `${PANNELLUM}/pannellum.css`,
  /** jsDelivr's `+esm` build inlines PSV's own three, so it never meets the viewer's. */
  psvEsm: `${PSV}/+esm`,
  psvCss: `${PSV}/index.css`,
  mp4Muxer: "https://cdn.jsdelivr.net/npm/mp4-muxer@5/+esm"
};
var ASSET_PATHS = {
  pannellumJs: "pannellum/pannellum.js",
  pannellumCss: "pannellum/pannellum.css",
  psvEsm: "psv/core.mjs",
  psvCss: "psv/core.css",
  mp4Muxer: "mp4-muxer.mjs"
};
var base = null;
var warnedEmpty = false;
function setAssetBase(next) {
  if (next === "" && !warnedEmpty) {
    warnedEmpty = true;
    console.warn("[pano-cloud-viewer] assetBase is empty: loading the panorama engines from the CDN");
  }
  base = next ? next.replace(/\/+$/, "") : null;
}
function assetUrl(name) {
  return base === null ? CDN[name] : `${base}/${ASSET_PATHS[name]}`;
}

// src/core/export-manager.ts
var VIEW_DIRECTIONS = {
  top: { pos: new THREE6__namespace.Vector3(0, 0, 1), up: new THREE6__namespace.Vector3(0, 1, 0) },
  front: { pos: new THREE6__namespace.Vector3(0, -1, 0), up: new THREE6__namespace.Vector3(0, 0, 1) },
  side: { pos: new THREE6__namespace.Vector3(1, 0, 0), up: new THREE6__namespace.Vector3(0, 0, 1) },
  back: { pos: new THREE6__namespace.Vector3(0, 1, 0), up: new THREE6__namespace.Vector3(0, 0, 1) },
  custom: { pos: new THREE6__namespace.Vector3(0, 0, 1), up: new THREE6__namespace.Vector3(0, 1, 0) }
};
var _muxerPromise = null;
function loadMp4Muxer() {
  if (!_muxerPromise) {
    const runtimeImport = new Function("u", "return import(u)");
    _muxerPromise = runtimeImport(assetUrl("mp4Muxer"));
  }
  return _muxerPromise;
}
var ExportManager = class _ExportManager {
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

// src/core/face-handles.ts
var ARROW_PX = 52;
var AXIS_COLOR = {
  x: 15680580,
  y: 2278750,
  z: 3900150
};
var HANDLE_HOVER_COLOR = 16777215;
var HANDLE_DRAG_COLOR = 16347926;
var FaceHandleController = class {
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
var RING_RADIUS_PX = 130;
var RING_COLOR = {
  x: 15680580,
  y: 2278750,
  z: 3900150
};
var RING_HOVER_COLOR = 16777215;
var RING_DRAG_COLOR = 16347926;
var RotationRingController = class {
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

// src/core/clip-manager.ts
var _nextId = 1;
function genId() {
  return `clip_${_nextId++}`;
}
var ClipManager = class {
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
var AxisGizmo = class {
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
var AXIS_DIR = {
  posX: new THREE6__namespace.Vector3(1, 0, 0),
  negX: new THREE6__namespace.Vector3(-1, 0, 0),
  posY: new THREE6__namespace.Vector3(0, 1, 0),
  negY: new THREE6__namespace.Vector3(0, -1, 0),
  posZ: new THREE6__namespace.Vector3(0, -0.035, 1).normalize(),
  negZ: new THREE6__namespace.Vector3(0, -0.035, -1).normalize()
};

// src/core/presentation-manager.ts
var MAX_SCENES = 50;
var _nextId2 = 1;
function genSceneId() {
  return `scene_${Date.now()}_${_nextId2++}`;
}
var PresentationManager = class {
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

// src/data/file-source-adapter.ts
var S3SourceAdapter = class {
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
var ElectronSourceAdapter = class {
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
function createAdapter(source) {
  switch (source.type) {
    case "s3":
      return new S3SourceAdapter(source.baseUrl, source.headers);
    case "electron":
      return new ElectronSourceAdapter(source.basePath);
    case "local":
      return new S3SourceAdapter(source.basePath);
  }
}
var DEFAULT_OFFSET_ABOVE = 1;
var CUT_BELOW = 0.3;
var STOREY_CUT_NAME = "storey-cut";
function cutRange(elevation, offsetAbove) {
  return [elevation - CUT_BELOW, elevation + Math.max(0, offsetAbove)];
}
function cutToStorey(clipManager, worldBox, elevation, offsetAbove = DEFAULT_OFFSET_ABOVE) {
  for (const entry of clipManager.getBoxes()) if (entry.name === STOREY_CUT_NAME) clipManager.removeBox(entry.id);
  if (elevation === null) return;
  const [zMin, zMax] = cutRange(elevation, offsetAbove);
  clipManager.addBox(
    new THREE6__namespace.Box3(
      new THREE6__namespace.Vector3(worldBox.min.x - 1, worldBox.min.y - 1, zMin),
      new THREE6__namespace.Vector3(worldBox.max.x + 1, worldBox.max.y + 1, zMax)
    ),
    STOREY_CUT_NAME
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
  const offsetAbove = doc.offsetAbove === void 0 ? DEFAULT_OFFSET_ABOVE : doc.offsetAbove;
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

exports.ASSET_PATHS = ASSET_PATHS;
exports.AxisGizmo = AxisGizmo;
exports.CUT_BELOW = CUT_BELOW;
exports.CameraAnimator = CameraAnimator;
exports.ClipManager = ClipManager;
exports.DEFAULT_NUMBER_LOCALE = DEFAULT_NUMBER_LOCALE;
exports.DEFAULT_OFFSET_ABOVE = DEFAULT_OFFSET_ABOVE;
exports.DISPLAY_PRESETS = DISPLAY_PRESETS;
exports.ElectronSourceAdapter = ElectronSourceAdapter;
exports.ExportManager = ExportManager;
exports.MAGNIFIER_CROP = MAGNIFIER_CROP;
exports.MAGNIFIER_SIZE = MAGNIFIER_SIZE;
exports.MAGNIFIER_ZOOM = MAGNIFIER_ZOOM;
exports.MagnifierRenderer = MagnifierRenderer;
exports.MarkerManager = MarkerManager;
exports.MeasurementManager = MeasurementManager;
exports.PICK_WINDOW = PICK_WINDOW;
exports.PRECISE_PICK_WINDOW = PRECISE_PICK_WINDOW;
exports.PointCloudLoader = PointCloudLoader;
exports.PresentationManager = PresentationManager;
exports.S3SourceAdapter = S3SourceAdapter;
exports.STOREY_CUT_NAME = STOREY_CUT_NAME;
exports.SceneManager = SceneManager;
exports.assetUrl = assetUrl;
exports.captureScene = captureScene;
exports.createAdapter = createAdapter;
exports.cutRange = cutRange;
exports.cutToStorey = cutToStorey;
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
exports.validateStoreys = validateStoreys;
//# sourceMappingURL=index.cjs.map
//# sourceMappingURL=index.cjs.map