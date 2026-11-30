"use client";

import React from "react";
import { Palette } from "lucide-react";
import { cn, budgetSliderRange, formatNumber } from "../../lib/utils";
import type { ViewerLocale } from "../../i18n/types";
import { useViewer } from "../../providers/viewer-provider";
import { useData } from "../../providers/data-provider";
import { useLocale } from "../../i18n/locale-context";
import { FloatingPalette } from "./floating-palette";
import type { ColorMode } from "@der-ort/pano-cloud-viewer-core";

type ToolbarText = { [K in keyof ViewerLocale["toolbar"]]: ViewerLocale["toolbar"][K] extends string ? K : never }[keyof ViewerLocale["toolbar"]];

const COLOR_MODES: { value: ColorMode; label: ToolbarText }[] = [
  { value: "rgb", label: "colorRgb" },
  { value: "height", label: "colorElevation" },
  { value: "intensity", label: "colorIntensity" },
  { value: "intensity_gradient", label: "colorIntensityGradient" },
  { value: "classification", label: "colorClassification" },
  { value: "return_number", label: "colorReturnNumber" },
  { value: "source", label: "colorSource" },
];

const QUALITY_PRESETS: { label: ToolbarText; shape: number; sizeType: number }[] = [
  { label: "qualityPerformance", shape: 0, sizeType: 0 },
  { label: "qualityBalanced", shape: 1, sizeType: 2 },
  { label: "qualityHigh", shape: 2, sizeType: 2 },
];

export function DisplayPalette() {
  const { loader, colorMode, setColorMode, pointBudget, setPointBudget, pointSize, setPointSize } = useViewer();
  const { metadata } = useData();
  const t = useLocale().toolbar;
  const tr = useLocale().renderingSettings;
  const lang = useLocale().numberLocale;
  // Budget slider scales with the loaded cloud — no fixed 10M cap.
  const budgetRange = budgetSliderRange(metadata?.points);

  return (
    <FloatingPalette title={tr.display} icon={<Palette size={12} />}>
      <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground/50 mb-1">{t.colorMode}</p>
      <div className="flex flex-wrap gap-1">
        {COLOR_MODES.map(cm => (
          <button
            key={cm.value}
            onClick={() => { setColorMode(cm.value); loader?.setColorMode(cm.value); }}
            className={cn(
              "text-xs px-2 py-0.5 rounded transition-colors",
              colorMode === cm.value
                ? "bg-[hsl(var(--brand)/0.2)] text-[hsl(var(--brand))]"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/40",
            )}
          >
            {t[cm.label]}
          </button>
        ))}
      </div>

      <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground/50 mt-3 mb-1">{t.quality}</p>
      <div className="flex gap-1">
        {QUALITY_PRESETS.map(q => (
          <button
            key={q.label}
            onClick={() => { loader?.setPointShape(q.shape); loader?.setPointSizeType(q.sizeType); }}
            className="text-xs px-2 py-0.5 rounded text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
          >
            {t[q.label]}
          </button>
        ))}
      </div>

      <div className="space-y-2 mt-2">
        <div>
          <div className="flex justify-between text-xs text-muted-foreground mb-0.5">
            <span>{t.budget}</span>
            <span>{formatNumber(pointBudget / 1e6, 1, lang)} {t.millionUnit}</span>
          </div>
          <input type="range" min={budgetRange.min} max={budgetRange.max} step={budgetRange.step} value={pointBudget}
            onChange={e => { const v = parseInt(e.target.value); setPointBudget(v); loader?.setPointBudget(v); }}
            className="pcv-slider w-full" />
        </div>
        <div>
          <div className="flex justify-between text-xs text-muted-foreground mb-0.5">
            <span>{t.size}</span>
            <span>{formatNumber(pointSize, 1, lang)}</span>
          </div>
          <input type="range" min={0.1} max={5} step={0.1} value={pointSize}
            onChange={e => { const v = parseFloat(e.target.value); setPointSize(v); loader?.setPointSize(v); }}
            className="pcv-slider w-full" />
        </div>
      </div>
    </FloatingPalette>
  );
}
