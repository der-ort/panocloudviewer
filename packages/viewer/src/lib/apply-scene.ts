import * as THREE from "three";
import type { ColorMode, Easing, ViewerScene } from "@der-ort/pano-cloud-viewer-core";
import type { useViewer } from "../providers/viewer-provider";

type Viewer = ReturnType<typeof useViewer>;

/** What a scene restore touches: `useViewer()` hands all of it. */
export type SceneTarget = Pick<
  Viewer,
  "sceneManager" | "cameraAnimator" | "clipManager" | "loader" | "setColorMode" | "setPointSize" | "setPointBudget"
>;

/** A saved scene without its list bookkeeping (id, name, date). */
export type SceneState = Pick<ViewerScene, "camera" | "clipBoxes" | "colorMode" | "pointSize" | "pointBudget">;

/** Fly to a scene's camera, its `up` included (a preset changed it; without it the view tilts). */
export function flyToScene(
  { sceneManager, cameraAnimator }: Pick<SceneTarget, "sceneManager" | "cameraAnimator">,
  camera: SceneState["camera"],
  duration: number,
  easing: Easing,
): Promise<void> {
  if (!sceneManager) return Promise.resolve();
  const position = new THREE.Vector3(...camera.position);
  const target = new THREE.Vector3(...camera.target);
  const up = camera.up ? new THREE.Vector3(...camera.up) : new THREE.Vector3(0, 0, 1);
  if (cameraAnimator) return cameraAnimator.flyTo({ position, target, up, duration, easing });
  sceneManager.camera.position.copy(position);
  sceneManager.controls.target.copy(target);
  sceneManager.camera.up.copy(up);
  sceneManager.controls.update();
  return Promise.resolve();
}

/**
 * Restore a scene — the inverse of `captureScene`, and what the Scenes panel's
 * restore button runs: fly the camera there, replace the clip boxes with the
 * scene's, then set colour mode, point size and budget on the loader (which
 * draws) and in the viewer state (which keeps the sliders honest).
 *
 * Call it once `useViewer().loaded` is true, or the load's defaults overwrite
 * the display state.
 *
 * @example
 * const viewer = useViewer();
 * await applyScene(viewer, savedScene);
 */
export async function applyScene(viewer: SceneTarget, scene: SceneState): Promise<void> {
  const { sceneManager, clipManager, loader } = viewer;
  if (!sceneManager) return;

  await flyToScene(viewer, scene.camera, 600, "smooth");

  if (clipManager) {
    clipManager.clear();
    for (const cb of scene.clipBoxes) {
      const entry = clipManager.addBox(new THREE.Box3(new THREE.Vector3(...cb.min), new THREE.Vector3(...cb.max)), cb.name);
      if (cb.mode !== entry.mode) clipManager.setBoxMode(entry.id, cb.mode);
      if (!cb.visible) clipManager.setBoxVisible(entry.id, false);
    }
  }

  if (scene.colorMode && loader) {
    const mode = scene.colorMode as ColorMode;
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
