"use client";

import React, { useState, useEffect, useRef } from "react";
import { Bookmark, Plus, Trash2, Download, Upload, Play, Square, Film, ChevronRight } from "lucide-react";
import { cn } from "../../lib/utils";
import { useViewer } from "../../providers/viewer-provider";
import { useLocale } from "../../i18n/locale-context";
import { PresentationManager, captureScene } from "@der-ort/pano-cloud-viewer-core";
import type { ViewerScene, Easing } from "@der-ort/pano-cloud-viewer-core";
import { InlineEdit } from "./inline-edit";
import * as THREE from "three";

export function ScenesPanel() {
  const {
    sceneManager, cameraAnimator, clipManager, loader, exporter,
    clipBoxEntries, colorMode, pointSize, pointBudget,
    setColorMode, setPointSize, setPointBudget, config,
  } = useViewer();
  const t = useLocale().scenesPanel;
  const lang = useLocale().numberLocale;

  const [scenes, setScenes] = useState<ViewerScene[]>([]);
  const [newName, setNewName] = useState("");
  const pmRef = useRef<PresentationManager | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Keyframe animation (scenes = keyframes) ──────────────────────────────
  const [showAnim, setShowAnim] = useState(false);
  const [flySec, setFlySec] = useState(2);
  const [staySec, setStaySec] = useState(1);
  const [easing, setEasing] = useState<Easing>("smooth");
  const [recBg, setRecBg] = useState<"current" | "white" | "black" | "transparent">("current");
  const [loop, setLoop] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recPct, setRecPct] = useState(0);
  const stopRef = useRef(false);
  const dwellTimer = useRef<number | null>(null);

  // Derive a storage key from the source config
  useEffect(() => {
    const key =
      config.source.type === "s3" ? config.source.baseUrl :
      config.source.type === "electron" ? config.source.basePath :
      "local";
    const pm = new PresentationManager(key);
    pm.onChange = (s) => setScenes(s);
    pmRef.current = pm;
    setScenes(pm.getScenes());
  }, [config.source]);

  // Stop any running playback if the panel unmounts (tab switch / close).
  useEffect(() => () => {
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
      sceneManager.camera.up,
    );
    pmRef.current.addScene(scene);
    setNewName("");
  };

  /** Fly the camera (position/target/up) to a scene — used by restore + playback. */
  const flyToScene = (scene: ViewerScene, durationMs: number, ease: Easing): Promise<void> => {
    if (!sceneManager) return Promise.resolve();
    const pos = new THREE.Vector3(...scene.camera.position);
    const target = new THREE.Vector3(...scene.camera.target);
    const up = scene.camera.up ? new THREE.Vector3(...scene.camera.up) : new THREE.Vector3(0, 0, 1);
    if (cameraAnimator) {
      return cameraAnimator.flyTo({ position: pos, target, up, duration: durationMs, easing: ease });
    }
    sceneManager.camera.position.copy(pos);
    sceneManager.controls.target.copy(target);
    sceneManager.camera.up.copy(up);
    sceneManager.controls.update();
    return Promise.resolve();
  };

  const handleRestore = async (scene: ViewerScene) => {
    if (!sceneManager) return;

    // Restore camera (incl. up, so presets that changed up don't tilt the view)
    await flyToScene(scene, 600, "smooth");

    // Restore clip boxes
    if (clipManager) {
      clipManager.clear();
      for (const cb of scene.clipBoxes) {
        const box = new THREE.Box3(
          new THREE.Vector3(...cb.min),
          new THREE.Vector3(...cb.max),
        );
        const entry = clipManager.addBox(box, cb.name);
        if (cb.mode !== entry.mode) clipManager.setBoxMode(entry.id, cb.mode);
        if (!cb.visible) clipManager.setBoxVisible(entry.id, false);
      }
    }

    // Restore color mode
    if (scene.colorMode && loader) {
      const cm = scene.colorMode as import("@der-ort/pano-cloud-viewer-core").ColorMode;
      await loader.setColorMode(cm);
      setColorMode(cm);
    }

    // Restore point size & budget
    if (scene.pointSize) {
      loader?.setPointSize(scene.pointSize);
      setPointSize(scene.pointSize);
    }
    if (scene.pointBudget) {
      loader?.setPointBudget(scene.pointBudget);
      setPointBudget(scene.pointBudget);
    }
  };

  const handleExport = () => {
    if (!pmRef.current) return;
    const json = pmRef.current.exportJSON();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `scenes_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !pmRef.current) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = reader.result as string;
      pmRef.current?.importJSON(text);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  // Cancellable dwell between keyframes.
  const sleep = (ms: number) => new Promise<void>(res => {
    dwellTimer.current = window.setTimeout(() => { dwellTimer.current = null; res(); }, ms);
  });

  /** Fly through every scene once, in the displayed order, dwelling at each. */
  const runOnce = async () => {
    for (const s of scenes) {
      if (stopRef.current) return;
      await flyToScene(s, flySec * 1000, easing);
      if (stopRef.current) return;
      if (staySec > 0) await sleep(staySec * 1000);
    }
  };

  const play = async () => {
    if (scenes.length < 2 || playing) return;
    stopRef.current = false;
    setPlaying(true);
    try {
      do { await runOnce(); } while (loop && !stopRef.current);
    } finally {
      setPlaying(false);
    }
  };

  const stop = () => {
    stopRef.current = true;
    if (dwellTimer.current != null) { clearTimeout(dwellTimer.current); dwellTimer.current = null; }
    cameraAnimator?.cancel();
    setPlaying(false);
  };

  // Easing curves for frame-accurate sampling (mirror CameraAnimator's).
  const EASE: Record<Easing, (t: number) => number> = {
    smooth: t => 1 - Math.pow(1 - t, 4),
    linear: t => t,
    easeInOut: t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  };

  /** Build a deterministic camera path over the scenes (for frame-by-frame video). */
  const buildSampler = () => {
    const order = scenes;
    const fly = Math.max(flySec, 0.05);
    const stay = staySec;
    const ease = EASE[easing];
    const poseOf = (s: ViewerScene) => ({
      pos: new THREE.Vector3(...s.camera.position),
      tgt: new THREE.Vector3(...s.camera.target),
      up: s.camera.up ? new THREE.Vector3(...s.camera.up) : new THREE.Vector3(0, 0, 1),
    });
    const apply = (pos: THREE.Vector3, tgt: THREE.Vector3, up: THREE.Vector3) => {
      if (!sceneManager) return;
      // Exact pose (lookAt) — no OrbitControls damping, so frames are deterministic.
      sceneManager.camera.position.copy(pos);
      sceneManager.camera.up.copy(up).normalize();
      sceneManager.camera.lookAt(tgt);
      sceneManager.camera.updateMatrixWorld();
      sceneManager.controls.target.copy(tgt);
    };
    // Timeline: dwell at scene 0, then (fly → dwell) for each subsequent scene.
    const total = stay + (fly + stay) * (order.length - 1);
    const sample = (t: number) => {
      if (order.length === 0) return;
      if (t <= stay) { const p = poseOf(order[0]); apply(p.pos, p.tgt, p.up); return; }
      let acc = stay;
      for (let i = 1; i < order.length; i++) {
        if (t <= acc + fly) {
          const f = ease(Math.min(1, (t - acc) / fly));
          const a = poseOf(order[i - 1]); const b = poseOf(order[i]);
          apply(
            a.pos.clone().lerp(b.pos, f),
            a.tgt.clone().lerp(b.tgt, f),
            a.up.clone().lerp(b.up, f).normalize(),
          );
          return;
        }
        acc += fly;
        if (t <= acc + stay) { const p = poseOf(order[i]); apply(p.pos, p.tgt, p.up); return; }
        acc += stay;
      }
      const p = poseOf(order[order.length - 1]); apply(p.pos, p.tgt, p.up);
    };
    return { sample, total };
  };

  /** Record the keyframe animation to a 1080p MP4, rendered frame by frame. */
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
        onProgress: (p) => setRecPct(Math.round(p * 100)),
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `scene_animation_${new Date().toISOString().slice(0, 10)}.mp4`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      // The engine's reason (e.g. no WebCodecs) is English: log it, show ours.
      console.error(e);
      alert(t.recordingFailed);
    } finally {
      setRecording(false);
      setRecPct(0);
    }
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto text-xs">
      {/* Save new scene */}
      <div className="p-2 border-b border-[hsl(var(--border))]">
        <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide mb-1.5">{t.saveScene}</p>
        <div className="flex gap-1">
          <input
            type="text"
            value={newName}
            onChange={e => setNewName(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleSave()}
            placeholder={t.namePlaceholder}
            className="flex-1 bg-muted/40 border border-[hsl(var(--border))] rounded px-1.5 py-0.5 text-xs font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-[hsl(var(--brand))]"
          />
          <button
            onClick={handleSave}
            title={t.save}
            aria-label={t.save}
            className="px-2 py-0.5 rounded bg-[hsl(var(--brand)/0.2)] text-[hsl(var(--brand))] hover:bg-[hsl(var(--brand)/0.3)] transition-colors"
          >
            <Plus size={13} />
          </button>
        </div>
      </div>

      {/* Scenes list */}
      <div className="p-2 flex-1">
        <div className="flex items-center justify-between mb-1.5">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide">{t.savedScenes}</p>
          <div className="flex gap-1">
            <button onClick={handleExport} title={t.exportJson} aria-label={t.exportJson} className="text-muted-foreground hover:text-foreground transition-colors">
              <Download size={11} />
            </button>
            <button onClick={() => fileInputRef.current?.click()} title={t.importJson} aria-label={t.importJson} className="text-muted-foreground hover:text-foreground transition-colors">
              <Upload size={11} />
            </button>
            <input ref={fileInputRef} type="file" accept=".json" onChange={handleImport} className="hidden" />
          </div>
        </div>

        {scenes.length === 0 ? (
          <p className="text-xs text-muted-foreground">{t.noScenes}</p>
        ) : (
          scenes.map(scene => (
            <div key={scene.id} className="flex items-center gap-1.5 py-1 group border-b border-[hsl(var(--border)/0.3)] last:border-0">
              <Bookmark size={11} className="text-[hsl(var(--brand))] shrink-0" />
              <div className="flex-1 min-w-0">
                <InlineEdit
                  value={scene.name}
                  onSave={(name) => pmRef.current?.renameScene(scene.id, name)}
                  activateOn="dblclick"
                  title={t.doubleClickToRename}
                  displayClassName="font-mono text-foreground truncate text-[11px] cursor-pointer hover:text-[hsl(var(--brand))] transition-colors"
                  inputClassName="font-mono text-foreground text-[11px] bg-muted/60 border border-[hsl(var(--border))] rounded px-1 py-0 w-full outline-none focus:ring-1 focus:ring-[hsl(var(--brand))]"
                />
                <p className="text-xs text-muted-foreground font-mono">
                  {new Date(scene.createdAt).toLocaleDateString(lang)}
                  {scene.clipBoxes.length > 0 && ` \u00b7 ${t.clipCount(scene.clipBoxes.length)}`}
                </p>
              </div>
              <button
                onClick={() => handleRestore(scene)}
                title={t.restore}
                aria-label={t.restore}
                className="text-[hsl(var(--brand))] hover:text-foreground transition-colors shrink-0"
              >
                <Play size={12} />
              </button>
              <button
                onClick={() => pmRef.current?.removeScene(scene.id)}
                title={t.deleteScene}
                aria-label={t.deleteScene}
                className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all shrink-0"
              >
                <Trash2 size={10} />
              </button>
            </div>
          ))
        )}
      </div>

      {/* ── Animation (scenes = keyframes) ─────────────────────────────── */}
      <div className="p-2 border-t border-[hsl(var(--border))]">
        <button
          onClick={() => setShowAnim(o => !o)}
          className="flex items-center justify-between w-full text-xs font-bold text-muted-foreground uppercase tracking-wide hover:text-foreground transition-colors"
        >
          <span>{t.animation}</span>
          <ChevronRight size={12} className={cn("transition-transform", showAnim && "rotate-90")} />
        </button>

        {showAnim && (
          <div className="mt-2 space-y-2">
            <AnimRow label={t.flyTime}>
              <input type="range" min={0.3} max={8} step={0.1} value={flySec}
                onChange={e => setFlySec(Number(e.target.value))}
                className="flex-1 accent-[hsl(var(--brand))] h-1" />
              <span className="w-9 text-right font-mono text-xs">{t.seconds(flySec)}</span>
            </AnimRow>
            <AnimRow label={t.stay}>
              <input type="range" min={0} max={8} step={0.1} value={staySec}
                onChange={e => setStaySec(Number(e.target.value))}
                className="flex-1 accent-[hsl(var(--brand))] h-1" />
              <span className="w-9 text-right font-mono text-xs">{t.seconds(staySec)}</span>
            </AnimRow>
            <AnimRow label={t.easing}>
              <select value={easing} onChange={e => setEasing(e.target.value as Easing)}
                className="flex-1 bg-muted/40 border border-[hsl(var(--border))] rounded px-1 py-0.5 text-xs text-foreground">
                <option value="smooth">{t.easeSmooth}</option>
                <option value="linear">{t.easeLinear}</option>
                <option value="easeInOut">{t.easeInOut}</option>
              </select>
            </AnimRow>
            <AnimRow label={t.videoBackground}>
              <div className="flex gap-1 flex-1">
                {([["current", t.bgCurrent], ["white", t.bgWhite], ["black", t.bgBlack], ["transparent", t.bgTransparent]] as const).map(([b, label]) => (
                  <button key={b} onClick={() => setRecBg(b)}
                    title={label}
                    className={cn(
                      "flex-1 py-0.5 rounded text-xs border transition-colors truncate",
                      recBg === b
                        ? "border-[hsl(var(--brand))] text-[hsl(var(--brand))] bg-[hsl(var(--brand)/0.15)]"
                        : "border-[hsl(var(--border))] text-muted-foreground hover:text-foreground",
                    )}>
                    {label}
                  </button>
                ))}
              </div>
            </AnimRow>

            <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
              <input type="checkbox" checked={loop} onChange={e => setLoop(e.target.checked)}
                className="accent-[hsl(var(--brand))] w-3 h-3" />
              {t.loop}
            </label>

            <div className="flex gap-1 pt-0.5">
              {!playing ? (
                <button onClick={play} disabled={scenes.length < 2 || recording}
                  className="flex-1 flex items-center justify-center gap-1 py-1 rounded bg-[hsl(var(--brand)/0.2)] text-[hsl(var(--brand))] hover:bg-[hsl(var(--brand)/0.3)] disabled:opacity-40 transition-colors text-xs">
                  <Play size={12} /> {t.play}
                </button>
              ) : (
                <button onClick={stop}
                  className="flex-1 flex items-center justify-center gap-1 py-1 rounded bg-destructive/20 text-destructive hover:bg-destructive/30 transition-colors text-xs">
                  <Square size={11} /> {t.stop}
                </button>
              )}
              <button onClick={record} disabled={playing || recording || scenes.length < 2}
                title={t.videoTitle}
                className="flex items-center justify-center gap-1 px-2 py-1 rounded border border-[hsl(var(--border))] text-muted-foreground hover:text-foreground hover:bg-muted/60 disabled:opacity-40 transition-colors text-xs">
                <Film size={12} /> {recording ? t.percent(recPct) : t.video}
              </button>
            </div>
            {recording && (
              <p className="text-xs text-[hsl(var(--brand))]">{t.rendering(recPct)}</p>
            )}
            {scenes.length < 2 && !recording && (
              <p className="text-xs text-muted-foreground/70">{t.needTwoScenes}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function AnimRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-14 text-xs text-muted-foreground shrink-0">{label}</span>
      {children}
    </div>
  );
}
