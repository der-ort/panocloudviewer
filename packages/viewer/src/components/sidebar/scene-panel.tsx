"use client";

import React from "react";
import { CloudCog, Ruler, Trash2 } from "lucide-react";
import { useViewer } from "../../providers/viewer-provider";
import { useLocale } from "../../i18n/locale-context";
import { IconButton } from "../../ui/icon-button";
import { useData } from "../../providers/data-provider";
import { formatNumber } from "../../lib/utils";
import { ClipToolbar } from "../toolbar/clip-toolbar";
import { confirmClearAll } from "../../lib/confirm-clear";

export function ScenePanel() {
  const { measurementList, measurementManager, setMeasurementList, loader, uiMode } = useViewer();
  const t = useLocale().scenePanel;
  const tm = useLocale().measurementsPanel;
  const confirmQuestion = tm.confirmClearAll;
  const lang = useLocale().numberLocale;
  const deleteLabel = useLocale().clipToolbar.delete;
  const { metadata } = useData();
  const typeLabel: Record<string, string> = {
    point: tm.typePoint, distance: tm.typeDistance, height: tm.typeHeight,
    area: tm.typeArea, volume: tm.typeVolume, angle: tm.typeAngle, profile: tm.typeProfile,
  };

  // The section (clipping) tool is Professional-only — it's gated the same way
  // in the tool rail — so don't advertise "Sections" in the sidebar in Lite mode.
  const isPro = uiMode === "professional";

  const deleteMeasurement = (id: string) => {
    measurementManager?.remove(id);
    setMeasurementList(prev => prev.filter(m => m.id !== id));
  };

  const clearAll = () => {
    if (!confirmClearAll(measurementManager, confirmQuestion)) return;
    measurementManager?.clearAll();
    setMeasurementList([]);
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto text-xs">
      {/* Point Clouds */}
      <div className="p-2 border-b border-[hsl(var(--border))]">
        <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide mb-1.5">{t.pointClouds}</p>
        {loader?.getPointCloud() ? (
          <div className="flex items-center gap-2 py-1">
            <CloudCog size={12} className="text-[hsl(var(--brand))] shrink-0" />
            <span className="flex-1 truncate font-mono text-foreground">{metadata?.name || t.pointClouds}</span>
          </div>
        ) : (
          <p className="text-muted-foreground text-xs">{t.noCloudLoaded}</p>
        )}
      </div>

      {/* Measurements */}
      <div className="p-2 border-b border-[hsl(var(--border))]">
        <div className="flex items-center justify-between mb-1.5">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide">{t.measurements}</p>
          {measurementList.length > 0 && (
            <IconButton onClick={clearAll} label={t.clearAll} className="text-muted-foreground hover:text-destructive transition-colors">
              <Trash2 size={11} />
            </IconButton>
          )}
        </div>
        {measurementList.length === 0 ? (
          <p className="text-xs text-muted-foreground">{t.none}</p>
        ) : (
          measurementList.map(m => (
            <div key={m.id} className="flex items-center gap-1.5 py-0.5 group">
              <Ruler size={11} className="text-muted-foreground shrink-0" />
              <span className="flex-1 truncate text-foreground">{typeLabel[m.type] ?? m.label}</span>
              {m.value !== undefined && (
                <span className="font-mono text-xs text-[hsl(var(--brand))]">{formatNumber(m.value, 2, lang)}</span>
              )}
              <IconButton
                onClick={() => deleteMeasurement(m.id)}
                label={deleteLabel}
                className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 text-muted-foreground hover:text-destructive transition-all"
              >
                <Trash2 size={10} />
              </IconButton>
            </div>
          ))
        )}
      </div>

      {/* Sections (clipping) — Professional only; full controls live here now
          (the floating clip toolbar was removed). */}
      {isPro && (
        <div className="border-t border-[hsl(var(--border))]">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide px-2 pt-2">{t.sections}</p>
          <ClipToolbar />
        </div>
      )}
    </div>
  );
}
