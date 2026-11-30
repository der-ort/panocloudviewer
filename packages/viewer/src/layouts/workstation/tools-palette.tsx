"use client";

import React, { useCallback } from "react";
import {
  MapPin, Ruler, ArrowUpDown, Pentagon, Package, Triangle, Waypoints,
  BoxSelect, Scissors, X, RotateCcw,
} from "lucide-react";
import { cn } from "../../lib/utils";
import { useViewer } from "../../providers/viewer-provider";
import { useLocale } from "../../i18n/locale-context";
import { confirmClearAll } from "../../lib/confirm-clear";
import { FloatingPalette } from "./floating-palette";
import type { ActiveTool } from "@der-ort/pano-cloud-viewer-core";
import type { ClipMode } from "@der-ort/pano-cloud-viewer-core";

function ToolBtn({ icon, label, active, onClick, disabled }: {
  icon: React.ReactNode; label: string; active?: boolean; onClick: () => void; disabled?: boolean;
}) {
  return (
    <button
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex items-center gap-2 w-full px-2 py-1.5 rounded text-xs transition-colors",
        active
          ? "bg-[hsl(var(--brand)/0.15)] text-[hsl(var(--brand))]"
          : "text-muted-foreground hover:text-foreground hover:bg-muted/40",
        disabled && "opacity-30 cursor-not-allowed",
      )}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

const MEASURE_TOOLS: { tool: ActiveTool; icon: React.ReactNode; label: "measurePoint" | "measureDistance" | "measureHeight" | "measureArea" | "measureVolume" | "measureAngle" | "measureProfile" }[] = [
  { tool: "measure-point",    icon: <MapPin size={14} />,      label: "measurePoint" },
  { tool: "measure-distance", icon: <Ruler size={14} />,       label: "measureDistance" },
  { tool: "measure-height",   icon: <ArrowUpDown size={14} />, label: "measureHeight" },
  { tool: "measure-area",     icon: <Pentagon size={14} />,    label: "measureArea" },
  { tool: "measure-volume",   icon: <Package size={14} />,     label: "measureVolume" },
  { tool: "measure-angle",    icon: <Triangle size={14} />,    label: "measureAngle" },
  { tool: "measure-profile",  icon: <Waypoints size={14} />,   label: "measureProfile" },
];

export function ToolsPalette() {
  const { activeTool, setActiveTool, clipManager, loader, measurementManager, setMeasurementList, clipBoxEntries } = useViewer();
  const confirmQuestion = useLocale().measurementsPanel.confirmClearAll;
  const locale = useLocale();
  const tRail = locale.toolRail;
  const tp = locale.palettes;

  const toggle = useCallback((tool: ActiveTool) => {
    setActiveTool(activeTool === tool ? "none" : tool);
  }, [activeTool, setActiveTool]);

  const hasClipBox = clipBoxEntries.length > 0;
  const clipMode: ClipMode = clipBoxEntries[0]?.mode ?? "outside";

  const addClipBox = useCallback(() => {
    if (!clipManager || !loader) return;
    if (loader.worldBox.isEmpty()) return;
    const entry = clipManager.addDefaultBox(loader.worldBox);
    clipManager.selectBox(entry.id);
  }, [clipManager, loader]);

  const clearClipBox = useCallback(() => {
    clipManager?.clear();
    if (activeTool === "section-box") setActiveTool("none");
  }, [clipManager, activeTool, setActiveTool]);

  const toggleClipMode = useCallback(() => {
    const next: ClipMode = clipMode === "outside" ? "inside" : "outside";
    for (const b of clipBoxEntries) clipManager?.setBoxMode(b.id, next);
  }, [clipManager, clipBoxEntries, clipMode]);

  return (
    <FloatingPalette title={tp.tools} icon={<Ruler size={12} />}>
      <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground/50 mb-1">{tp.measure}</p>
      <div className="space-y-0.5">
        {MEASURE_TOOLS.map(def => (
          <ToolBtn key={def.tool} icon={def.icon} label={tRail[def.label]} active={activeTool === def.tool} onClick={() => toggle(def.tool)} />
        ))}
        <ToolBtn icon={<X size={14} />} label={locale.measurementsPanel.clearAll} onClick={() => { if (!confirmClearAll(measurementManager, confirmQuestion)) return; measurementManager?.clearAll(); setMeasurementList([]); }} />
      </div>

      <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground/50 mt-3 mb-1">{tp.clipping}</p>
      <div className="space-y-0.5">
        <ToolBtn icon={<BoxSelect size={14} />} label={hasClipBox ? tRail.removeClipBox : locale.clipToolbar.addBox} active={hasClipBox} onClick={hasClipBox ? clearClipBox : addClipBox} />
        {hasClipBox && (
          <>
            <ToolBtn icon={<Scissors size={14} />} label={clipMode === "outside" ? tRail.clipModeKeepInside : tRail.clipModeKeepOutside} onClick={toggleClipMode} />
            <ToolBtn icon={<RotateCcw size={14} />} label={locale.clipToolbar.clearAll} onClick={clearClipBox} />
          </>
        )}
      </div>
    </FloatingPalette>
  );
}
