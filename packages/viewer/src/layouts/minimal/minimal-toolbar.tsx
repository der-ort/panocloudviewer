"use client";

import React, { useState, useCallback } from "react";
import {
  Orbit,
  Rotate3d,
  Map,
  Maximize,
  Ruler,
  ArrowUpDown,
  Pentagon,
  Settings,
  X,
  ZoomIn,
} from "lucide-react";
import { cn } from "../../lib/utils";
import { IconButton } from "../../ui/icon-button";
import { useViewer } from "../../providers/viewer-provider";
import { useLocale } from "../../i18n/locale-context";
import { MinimalSettingsPopover } from "./minimal-settings-popover";
import { FullscreenIcon, useFullscreen } from "../../components/fullscreen";
import type { ActiveTool } from "@der-ort/pano-cloud-viewer-core";

function GlassButton({
  icon,
  active,
  onClick,
  title,
  className,
}: {
  icon: React.ReactNode;
  active?: boolean;
  onClick: () => void;
  title: string;
  className?: string;
}) {
  return (
    <IconButton
      label={title}
      onClick={onClick}
      className={cn(
        "flex items-center justify-center w-9 h-9 rounded-xl transition-all duration-200",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))]",
        active
          ? "bg-[hsl(var(--brand)/0.25)] text-[hsl(var(--brand))] shadow-[0_0_12px_hsl(var(--brand)/0.3)]"
          : "text-muted-foreground hover:text-foreground hover:bg-muted",
        className,
      )}
    >
      {icon}
    </IconButton>
  );
}

function Separator() {
  return <div className="w-px h-6 bg-muted mx-0.5" />;
}

export function MinimalToolbar() {
  const {
    activeTool,
    setActiveTool,
    navigationMode,
    setNavigationMode,
    sceneManager,
    loader,
    showMagnifier,
    setShowMagnifier,
  } = useViewer();
  const t = useLocale().toolbar;
  const tRail = useLocale().toolRail;
  const tv = useLocale().viewport;
  const fs = useFullscreen();

  const [settingsOpen, setSettingsOpen] = useState(false);

  const toggleMeasure = useCallback(
    (tool: ActiveTool) => {
      setActiveTool(activeTool === tool ? "none" : tool);
    },
    [activeTool, setActiveTool],
  );

  const fitToView = useCallback(() => {
    if (!sceneManager || !loader) return;
    const box = loader.frameBox;
    if (!box.isEmpty()) sceneManager.fitToBox(box);
  }, [sceneManager, loader]);

  const isMeasuring = activeTool.startsWith("measure-");

  return (
    <>
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30">
        <div
          className={cn(
            "flex items-center gap-0.5 px-2 py-1.5",
            "backdrop-blur-xl bg-[hsl(var(--card)/0.72)]",
            "border border-border",
            "rounded-2xl shadow-2xl shadow-black/20",
          )}
        >
          <GlassButton
            icon={<Orbit size={16} />}
            title={t.navOrbitTitle}
            active={navigationMode === "orbit"}
            onClick={() => setNavigationMode("orbit")}
          />
          <GlassButton
            icon={<Rotate3d size={16} />}
            title={t.navFreeTitle}
            active={navigationMode === "free"}
            onClick={() => setNavigationMode("free")}
          />
          <GlassButton
            icon={<Map size={16} />}
            title={t.navPanTitle}
            active={navigationMode === "pan"}
            onClick={() => setNavigationMode("pan")}
          />

          <Separator />

          <GlassButton
            icon={<Maximize size={16} />}
            title={t.viewFit}
            onClick={fitToView}
          />

          <Separator />

          <GlassButton
            icon={<Ruler size={16} />}
            title={tRail.measureDistance}
            active={activeTool === "measure-distance"}
            onClick={() => toggleMeasure("measure-distance")}
          />
          <GlassButton
            icon={<ArrowUpDown size={16} />}
            title={tRail.measureHeight}
            active={activeTool === "measure-height"}
            onClick={() => toggleMeasure("measure-height")}
          />
          <GlassButton
            icon={<Pentagon size={16} />}
            title={tRail.measureArea}
            active={activeTool === "measure-area"}
            onClick={() => toggleMeasure("measure-area")}
          />

          {isMeasuring && (
            <>
              <Separator />
              {/* Picking magnifier — the crosshair zoom inset. Same feature as
                  the professional tool rail's toggle; lite gets it while a
                  measurement tool is active (its only useful moment). */}
              <GlassButton
                icon={<ZoomIn size={16} />}
                title={tRail.magnifier}
                active={showMagnifier}
                onClick={() => setShowMagnifier(!showMagnifier)}
              />
              <GlassButton
                icon={<X size={16} />}
                title={tRail.cancelMeasurement}
                onClick={() => setActiveTool("none")}
                className="text-red-400/80 hover:text-red-400 hover:bg-red-500/10"
              />
            </>
          )}

          <Separator />

          {fs?.show && (
            <GlassButton
              icon={<FullscreenIcon full={fs.full} />}
              title={fs.full ? tv.exitFullscreen : tv.fullscreen}
              active={fs.full}
              onClick={fs.toggle}
            />
          )}
          <GlassButton
            icon={<Settings size={16} />}
            title={t.settings}
            active={settingsOpen}
            onClick={() => setSettingsOpen(!settingsOpen)}
          />
        </div>
      </div>

      {settingsOpen && (
        <MinimalSettingsPopover onClose={() => setSettingsOpen(false)} />
      )}
    </>
  );
}
