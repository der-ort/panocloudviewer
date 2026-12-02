"use client";

import React from "react";
import { Camera, Ruler } from "lucide-react";
import { cn } from "../../lib/utils";
import { useViewer } from "../../providers/viewer-provider";
import { useData } from "../../providers/data-provider";
import { useLocale } from "../../i18n/locale-context";
import { ToggleRow } from "../../ui/toggle-row";
import { PCV_VERSION, PCV_BUILD } from "../../version";
import type { ColorMode } from "@der-ort/pano-cloud-viewer-core";

interface MinimalSettingsPopoverProps {
  onClose?: () => void;
}

const COLOR_MODES: { value: ColorMode; label: "colorRgb" | "colorElevation" | "colorIntensity" | "colorClassification" }[] = [
  { value: "rgb", label: "colorRgb" },
  { value: "height", label: "colorElevation" },
  { value: "intensity", label: "colorIntensity" },
  { value: "classification", label: "colorClassification" },
];

export function MinimalSettingsPopover({ onClose }: MinimalSettingsPopoverProps) {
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
    loader,
  } = useViewer();
  const locale = useLocale();
  const t = locale.toolbar;

  return (
    <div className="absolute bottom-20 right-8 z-30">
      <div
        className={cn(
          "w-56 p-3 space-y-3",
          "backdrop-blur-xl bg-[hsl(var(--card)/0.72)]",
          "border border-border",
          "rounded-xl shadow-2xl shadow-black/20",
        )}
      >
        <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground/60 px-1">
          {locale.sidebar.tabLayers}
        </p>

        <div className="space-y-0.5">
          {hasPanoramas && (
            <ToggleRow
              icon={<Camera size={14} />}
              label={t.panoramas}
              active={showMarkers}
              onToggle={() => setShowMarkers(!showMarkers)}
            />
          )}
          <ToggleRow
            icon={<Ruler size={14} />}
            label={locale.sidebar.tabMeasurements}
            active={showMeasurements}
            onToggle={() => setShowMeasurements(!showMeasurements)}
          />
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground/60 px-1">
            {t.colorMode}
          </p>
          <div className="grid grid-cols-2 gap-1">
            {COLOR_MODES.map((cm) => (
              <button
                key={cm.value}
                onClick={() => {
                  setColorMode(cm.value);
                  loader?.setColorMode(cm.value);
                }}
                className={cn(
                  "text-xs py-1 px-2 rounded-lg transition-colors",
                  colorMode === cm.value
                    ? "bg-[hsl(var(--brand)/0.25)] text-[hsl(var(--brand))]"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted",
                )}
              >
                {t[cm.label]}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground/60 px-1">
            {t.size}
          </p>
          <div className="px-1">
            <input
              type="range"
              min={0.1}
              max={5}
              step={0.1}
              value={pointSize}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                setPointSize(v);
                loader?.setPointSize(v);
              }}
              className="pcv-slider w-full"
            />
          </div>
        </div>

        {/* Build/version — confirm the deployed viewer build */}
        <div className="border-t border-border pt-2 px-1">
          <p className="text-xs font-mono text-muted-foreground/60 leading-tight" title={locale.about.versionTitle}>
            v{PCV_VERSION} · {PCV_BUILD}
          </p>
        </div>
      </div>
    </div>
  );
}
