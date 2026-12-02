"use client";

import React, { useState } from "react";
import { MapPin, SlidersHorizontal } from "lucide-react";
import { cn, pcvChromeScaleStyle as chromeScale } from "../../lib/utils";
import { IconButton } from "../../ui/icon-button";
import { useViewer } from "../../providers/viewer-provider";
import { useData } from "../../providers/data-provider";
import { useLocale } from "../../i18n/locale-context";
import { RenderingSettings } from "../../components/overlays/rendering-settings";
import { FullscreenIcon, useFullscreen } from "../../components/fullscreen";
import { StoreyRail } from "../../components/storey-rail";

/** 44 px: on a touch device these are the primary controls. */
function CornerButton({ label, active, onClick, children }: { label: string; active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <IconButton
      label={label}
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "flex items-center justify-center size-11 rounded-xl border border-border shadow-2xl shadow-black/20",
        "backdrop-blur-xl bg-[hsl(var(--card)/0.72)] transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))]",
        active ? "text-[hsl(var(--brand))]" : "text-foreground hover:bg-muted",
      )}
    >
      {children}
    </IconButton>
  );
}

/**
 * `uiMode: "view"` — look and adjust, don't measure: the bare viewport with a
 * cluster at the top end (panorama markers, the display settings panel,
 * fullscreen) and the storey rail. No measure, clip or export tools.
 * `PanoCloudViewer` renders it for `uiMode="view"` when no `children` are given.
 */
export function ViewLayout({ viewport }: { viewport: React.ReactNode }) {
  const { showMarkers, setShowMarkers } = useViewer();
  const hasPanoramas = useData().cameras.length > 0;
  const t = useLocale();
  const fs = useFullscreen();
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className="relative w-full h-full overflow-hidden">
      <div className="absolute inset-0">{viewport}</div>
      <RenderingSettings open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <div
        data-pcv-view-corner
        className="absolute top-[calc(0.75rem+env(safe-area-inset-top))] right-[calc(0.75rem+env(safe-area-inset-right))] z-30 flex gap-2"
        style={chromeScale}
      >
        {hasPanoramas && (
          <CornerButton label={t.toolbar.togglePanoramas} active={showMarkers} onClick={() => setShowMarkers(!showMarkers)}>
            <MapPin size={16} aria-hidden />
          </CornerButton>
        )}
        <CornerButton label={t.toolbar.settings} active={settingsOpen} onClick={() => setSettingsOpen((o) => !o)}>
          <SlidersHorizontal size={16} aria-hidden />
        </CornerButton>
        {fs?.show && (
          <CornerButton label={fs.full ? t.viewport.exitFullscreen : t.viewport.fullscreen} active={fs.full} onClick={fs.toggle}>
            <FullscreenIcon full={fs.full} />
          </CornerButton>
        )}
      </div>
      <div className="absolute left-[calc(0.75rem+env(safe-area-inset-left))] top-1/2 -translate-y-1/2 z-30" style={chromeScale}>
        <StoreyRail />
      </div>
    </div>
  );
}
