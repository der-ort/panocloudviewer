"use client";

import React, { useState, useEffect } from "react";
import { X, SlidersHorizontal, Sun, Moon } from "lucide-react";
import { useViewer } from "../../providers/viewer-provider";
import { useData } from "../../providers/data-provider";
import { useTheme } from "../../providers/theme-provider";
import { useDisplayActions } from "../../hooks/use-display-actions";
import { useDisplaySettings } from "../../hooks/use-display-settings";
import { useLocale } from "../../i18n/locale-context";
import { IconButton } from "../../ui/icon-button";
import { usePcvRoot } from "../pano-cloud-viewer";
import { useDraggable } from "../../hooks/use-draggable";
import { budgetSliderRange, parseNumber } from "../../lib/utils";
import type { ColorMode } from "@der-ort/pano-cloud-viewer-core";

interface RenderingSettingsProps {
  open: boolean;
  onClose: () => void;
}

// Labels from the toolbar's locale: the same words the toolbar's own selects use.
const COLOR_MODES: { value: ColorMode; key: "colorRgb" | "colorElevation" | "colorIntensity" | "colorClassification" }[] = [
  { value: "rgb", key: "colorRgb" },
  { value: "height", key: "colorElevation" },
  { value: "intensity", key: "colorIntensity" },
  { value: "classification", key: "colorClassification" },
];

const QUALITY = [
  { value: "performance" as const, key: "qualityPerformance" as const },
  { value: "balanced" as const, key: "qualityBalanced" as const },
  { value: "high" as const, key: "qualityHigh" as const },
];

/**
 * Unified Settings panel (top-left) — display + appearance + theme in one place.
 * Replaces the separate quick-settings popover and rendering-settings modal.
 * Appearance sliders write to the potree-core material **uniforms** (the shader
 * reads `uniforms.*.value`; writing `mat.rgbGamma` was a no-op).
 */
export function RenderingSettings({ open, onClose }: RenderingSettingsProps) {
  const { loader, colorMode, setColorMode, pointSize, setPointSize, pointBudget, setPointBudget } = useViewer();
  const { metadata } = useData();
  // Budget slider scales with the loaded cloud — no fixed 10M cap.
  const budgetRange = budgetSliderRange(metadata?.points);
  const { setQualityPreset } = useDisplayActions();
  const { settings: display, updateSetting: updateDisplay } = useDisplaySettings();
  const { resolvedTheme, toggleTheme } = useTheme();
  const t = useLocale().renderingSettings;
  const tb = useLocale().toolbar;
  const td = useLocale().displaySettings;
  const pcvRoot = usePcvRoot();
  const { position, onDragStart, reset } = useDraggable({ bounds: pcvRoot ?? undefined });

  useEffect(() => { if (!open) reset(); }, [open, reset]);

  const [rgbGamma, setRgbGamma] = useState(1.0);
  const [rgbBrightness, setRgbBrightness] = useState(0);
  const [rgbContrast, setRgbContrast] = useState(0);
  const [intensityGamma, setIntensityGamma] = useState(1.0);
  const [intensityBrightness, setIntensityBrightness] = useState(0);
  const [intensityContrast, setIntensityContrast] = useState(0);
  const [intensityRange, setIntensityRange] = useState<[number, number]>([0, 65535]);
  const [heightMin, setHeightMin] = useState(0);
  const [heightMax, setHeightMax] = useState(100);
  const [opacity, setOpacity] = useState(1.0);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mat = (): any => loader?.getPointCloud() ? (loader.getPointCloud() as any).material : null;

  // Load current values from the material uniforms on open.
  useEffect(() => {
    if (!open) return;
    const m = mat();
    if (!m) return;
    const u = m.uniforms ?? {};
    setRgbGamma(u.rgbGamma?.value ?? 1.0);
    setRgbBrightness(u.rgbBrightness?.value ?? 0);
    setRgbContrast(u.rgbContrast?.value ?? 0);
    setIntensityGamma(u.intensityGamma?.value ?? 1.0);
    setIntensityBrightness(u.intensityBrightness?.value ?? 0);
    setIntensityContrast(u.intensityContrast?.value ?? 0);
    setOpacity(m.opacity ?? 1.0);
    const ir = u.intensityRange?.value;
    if (ir) setIntensityRange([ir[0] ?? 0, ir[1] ?? 65535]);
    const er = u.elevationRange?.value;
    const wb = loader?.worldBox;
    if (er) setHeightMin(er[0]), setHeightMax(er[1]);
    else if (wb && !wb.isEmpty()) setHeightMin(wb.min.z), setHeightMax(wb.max.z);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, loader]);

  /**
   * Apply an RGB/intensity adjustment. potree-core's `getDefines()` reads the
   * material PROPERTY (e.g. `mat.rgbGamma`) to decide whether to compile the
   * adjustment into the shader (`use_rgb_gamma_contrast_brightness`); the shader
   * then reads the matching UNIFORM. So we must set BOTH, and force a recompile
   * (`needsUpdate`) only when this group crosses the default↔active boundary
   * (setting it every tick would needlessly rebuild the program).
   */
  const setUniform = (setter: (v: number) => void, name: string, value: number) => {
    setter(value);
    const m = mat();
    if (!m) return;
    const group = name.startsWith("rgb")
      ? ["rgbGamma", "rgbBrightness", "rgbContrast"]
      : ["intensityGamma", "intensityBrightness", "intensityContrast"];
    const def = (n: string) => (n.endsWith("Gamma") ? 1 : 0);
    const isActive = () => group.some(n => (m[n] ?? def(n)) !== def(n));
    const wasActive = isActive();
    m[name] = value;
    if (m.uniforms?.[name]) m.uniforms[name].value = value;
    if (wasActive !== isActive()) m.needsUpdate = true;
  };
  const setElevation = (min: number, max: number) => {
    setHeightMin(min); setHeightMax(max);
    const m = mat();
    if (m) m.elevationRange = [min, max]; // potree-core setter → updates the uniform
  };
  const setIntensity = (min: number, max: number) => {
    setIntensityRange([min, max]);
    const m = mat();
    if (m?.uniforms?.intensityRange) m.uniforms.intensityRange.value = [min, max];
  };
  const setOpacityVal = (v: number) => {
    setOpacity(v);
    const m = mat();
    if (m) { m.opacity = v; m.transparent = v < 1; m.needsUpdate = true; }
  };

  if (!open) return null;

  const wb = loader?.worldBox;
  const zMin = wb && !wb.isEmpty() ? wb.min.z : -100;
  const zMax = wb && !wb.isEmpty() ? wb.max.z : 100;
  const zRange = Math.max(1, zMax - zMin);

  return (
    <div
      className="absolute top-[calc(0.75rem+env(safe-area-inset-top))] left-[calc(0.75rem+env(safe-area-inset-left))] z-50 w-[calc(100vw-1.5rem)] max-w-xs md:w-72 max-h-[calc(100dvh-4rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] overflow-y-auto bg-[hsl(var(--card))] border border-[hsl(var(--border))] rounded-lg shadow-xl"
      style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
    >
      {/* Header — drag handle */}
      <div
        className="flex items-center justify-between px-3 py-2 border-b border-[hsl(var(--border))] cursor-move select-none"
        onMouseDown={onDragStart}
      >
        <div className="flex items-center gap-2">
          <SlidersHorizontal size={14} className="text-[hsl(var(--brand))]" />
          <span className="text-xs font-bold">{tb.settings}</span>
        </div>
        <IconButton
          onClick={onClose}
          onMouseDown={(e) => e.stopPropagation()}
          label={t.close}
          className="text-muted-foreground hover:text-foreground transition-colors p-0.5"
        >
          <X size={14} />
        </IconButton>
      </div>

      <div className="p-3 space-y-4 text-xs">
        {/* ── Display ────────────────────────────────────────────── */}
        <Section title={t.display}>
          <div className="grid grid-cols-2 gap-1">
            {COLOR_MODES.map(cm => (
              <button
                key={cm.value}
                onClick={() => { setColorMode(cm.value); loader?.setColorMode(cm.value); }}
                className={
                  colorMode === cm.value
                    ? "text-xs py-1 px-2 rounded bg-[hsl(var(--brand)/0.2)] text-[hsl(var(--brand))]"
                    : "text-xs py-1 px-2 rounded text-muted-foreground hover:text-foreground hover:bg-muted/60"
                }
              >
                {tb[cm.key]}
              </button>
            ))}
          </div>
          <Slider label={tb.size} value={pointSize} min={0.1} max={5} step={0.1}
            decimals={1}
            onChange={v => { setPointSize(v); loader?.setPointSize(v); }} />
          <Slider label={tb.budget} value={pointBudget} min={budgetRange.min} max={budgetRange.max} step={budgetRange.step}
            scale={1e6} unit={tb.millionUnit} decimals={1}
            onChange={v => { setPointBudget(v); loader?.setPointBudget(v); }} />
          <div className="flex items-center gap-1 pt-0.5">
            {QUALITY.map(q => (
              <button key={q.value} onClick={() => setQualityPreset(q.value)}
                className="flex-1 text-xs py-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted/60">
                {tb[q.key]}
              </button>
            ))}
          </div>
        </Section>

        {/* ── RGB ────────────────────────────────────────────────── */}
        <Section title={t.rgbSection}>
          <Slider label={t.gamma} value={rgbGamma} min={0.1} max={4} step={0.05}
            onChange={v => setUniform(setRgbGamma, "rgbGamma", v)} />
          <Slider label={t.brightness} value={rgbBrightness} min={-1} max={1} step={0.02}
            onChange={v => setUniform(setRgbBrightness, "rgbBrightness", v)} />
          <Slider label={t.contrast} value={rgbContrast} min={-1} max={1} step={0.02}
            onChange={v => setUniform(setRgbContrast, "rgbContrast", v)} />
        </Section>

        {/* ── Intensity ──────────────────────────────────────────── */}
        <Section title={t.intensitySection}>
          <Slider label={t.gamma} value={intensityGamma} min={0.1} max={4} step={0.05}
            onChange={v => setUniform(setIntensityGamma, "intensityGamma", v)} />
          <Slider label={t.brightness} value={intensityBrightness} min={-1} max={1} step={0.02}
            onChange={v => setUniform(setIntensityBrightness, "intensityBrightness", v)} />
          <Slider label={t.contrast} value={intensityContrast} min={-1} max={1} step={0.02}
            onChange={v => setUniform(setIntensityContrast, "intensityContrast", v)} />
          <div className="flex items-center gap-2">
            <span className="w-16 text-muted-foreground">{t.range}</span>
            <input type="number" value={intensityRange[0]} min={0} max={65535} aria-label={t.rangeFrom}
              onChange={e => setIntensity(Number(e.target.value), intensityRange[1])}
              className="w-16 bg-muted/40 border border-[hsl(var(--border))] rounded px-1 py-0.5 text-xs font-mono" />
            <span className="text-muted-foreground">–</span>
            <input type="number" value={intensityRange[1]} min={0} max={65535} aria-label={t.rangeTo}
              onChange={e => setIntensity(intensityRange[0], Number(e.target.value))}
              className="w-16 bg-muted/40 border border-[hsl(var(--border))] rounded px-1 py-0.5 text-xs font-mono" />
          </div>
        </Section>

        {/* ── Elevation ──────────────────────────────────────────── */}
        <Section title={t.elevationSection}>
          <Slider label={t.elevMin} value={heightMin} min={zMin - zRange * 0.1} max={zMax + zRange * 0.1} step={zRange / 200}
            unit="m" decimals={1} onChange={v => setElevation(v, heightMax)} />
          <Slider label={t.elevMax} value={heightMax} min={zMin - zRange * 0.1} max={zMax + zRange * 0.1} step={zRange / 200}
            unit="m" decimals={1} onChange={v => setElevation(heightMin, v)} />
        </Section>

        {/* ── General ────────────────────────────────────────────── */}
        <Section title={t.generalSection}>
          <Slider label={t.opacity} value={opacity} min={0} max={1} step={0.02}
            onChange={setOpacityVal} />
        </Section>

        {/* ── Measurements & markers ─────────────────────────────── */}
        {/* Live writes to viewer.displaySettings — the viewport syncs the
            managers on every change, so these apply in real time. */}
        <Section title={t.measurementsAndMarkers}>
          <Slider label={td.labelScale} value={display.measurementLabelScale} min={0.3} max={2.5} step={0.1}
            unit="×" decimals={1} onChange={v => updateDisplay("measurementLabelScale", v)} />
          <Slider label={tb.size} value={display.measurementSphereRadius} min={0.05} max={0.4} step={0.01}
            scale={0.15} unit="×" decimals={1} onChange={v => updateDisplay("measurementSphereRadius", v)} />
          <Slider label={td.markerScale} value={display.markerSphereScale} min={0.4} max={2} step={0.1}
            unit="×" decimals={1} onChange={v => updateDisplay("markerSphereScale", v)} />
          <Slider label={td.markerOpacity} value={display.markerSphereOpacity} min={0.2} max={1} step={0.05}
            onChange={v => updateDisplay("markerSphereOpacity", v)} />
          <div className="flex items-center gap-2">
            <span className="w-16 text-muted-foreground shrink-0">{td.markerLabels}</span>
            <div className="flex-1 flex items-center gap-1">
              {([["hover", td.markerLabelHover], ["always", td.markerLabelAlways], ["hidden", td.markerLabelHidden]] as const).map(([mode, label]) => (
                <button key={mode}
                  onClick={() => updateDisplay("markerLabelMode", mode)}
                  className={
                    (display.markerLabelMode ?? "hover") === mode
                      ? "flex-1 text-xs py-1 rounded bg-[hsl(var(--brand)/0.2)] text-[hsl(var(--brand))]"
                      : "flex-1 text-xs py-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted/60"
                  }
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </Section>

        {/* ── Theme ──────────────────────────────────────────────── */}
        <Section title={tb.theme}>
          <button onClick={toggleTheme}
            className="w-full flex items-center gap-2 px-2 py-1.5 rounded bg-muted/40 text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors">
            {resolvedTheme === "dark" ? <Sun size={13} /> : <Moon size={13} />}
            <span className="text-xs">{resolvedTheme === "dark" ? tb.switchToLight : tb.switchToDark}</span>
          </button>
        </Section>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide mb-1.5">{title}</p>
      <div className="space-y-1.5">{children}</div>
    </div>
  );
}

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  /** Divisor between the raw value and the number shown/typed (e.g. 1e6 → millions). Default 1. */
  scale?: number;
  /** Unit suffix after the editable box (e.g. "M", "m", "×"). */
  unit?: string;
  /** Decimals in the editable box. Default 2. */
  decimals?: number;
}

function Slider({ label, value, min, max, step, onChange, scale = 1, unit, decimals = 2 }: SliderProps) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-16 text-muted-foreground shrink-0">{label}</span>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="flex-1 accent-[hsl(var(--brand))] h-1"
      />
      <ValueBox label={label} value={value} min={min} max={max} step={step}
        scale={scale} unit={unit} decimals={decimals} onCommit={onChange} />
    </div>
  );
}

/**
 * Editable numeric box beside a slider — type an exact value instead of
 * fiddling the handle. Keeps local text state while focused so mid-edit input
 * (e.g. "1,") isn't clobbered; syncs to the external value otherwise; commits
 * clamped to [min,max]. `scale` lets the box show/accept a friendlier unit
 * (e.g. budget in millions).
 *
 * A text box in the locale's number format (`type="number"` takes only a
 * decimal point), with the spinbutton role and ArrowUp/ArrowDown stepping
 * that `type="number"` would give. Text that is not a number in the locale
 * ("12abc", "1.5" in German) is ignored.
 */
function ValueBox({ label, value, min, max, step, scale, unit, decimals, onCommit }: {
  label: string; value: number; min: number; max: number; step: number;
  scale: number; unit?: string; decimals: number; onCommit: (v: number) => void;
}) {
  const lang = useLocale().numberLocale;
  // Trailing zeros trimmed; no grouping, so a typed value parses back.
  const fmt = (v: number) =>
    new Intl.NumberFormat(lang, { maximumFractionDigits: decimals, useGrouping: false }).format(v / scale);
  const [text, setText] = React.useState(() => fmt(value));
  const [editing, setEditing] = React.useState(false);
  React.useEffect(() => { if (!editing) setText(fmt(value)); }, [value, editing, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  const clamp = (v: number) => Math.min(max, Math.max(min, v));
  const commit = (s: string) => {
    const n = parseNumber(s, lang);
    if (Number.isFinite(n)) onCommit(clamp(n * scale));
  };
  const stepBy = (dir: 1 | -1) => {
    const next = clamp(value + dir * step);
    onCommit(next);
    setText(fmt(next));
  };

  return (
    <div className="flex items-center gap-0.5 shrink-0">
      <input
        type="text"
        inputMode="decimal"
        role="spinbutton"
        aria-label={label}
        aria-valuenow={value / scale}
        aria-valuemin={min / scale}
        aria-valuemax={max / scale}
        aria-valuetext={unit ? `${fmt(value)} ${unit}` : fmt(value)}
        value={text}
        onFocus={() => setEditing(true)}
        onChange={e => { setText(e.target.value); commit(e.target.value); }}
        onKeyDown={e => {
          if (e.key === "ArrowUp") { e.preventDefault(); stepBy(1); }
          if (e.key === "ArrowDown") { e.preventDefault(); stepBy(-1); }
        }}
        onBlur={() => { setEditing(false); setText(fmt(value)); }}
        className="w-11 text-right font-mono text-xs tabular-nums bg-muted/40 border border-[hsl(var(--border))] rounded px-1 py-0.5 outline-none focus:border-[hsl(var(--brand))]"
      />
      {unit && <span className="text-xs text-muted-foreground/70 min-w-[0.75rem] whitespace-nowrap">{unit}</span>}
    </div>
  );
}
