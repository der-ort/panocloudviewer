"use client";

import React from "react";
import { MapPin, Ruler, ArrowUpDown, Pentagon, Package, Triangle, Waypoints } from "lucide-react";
import { useViewer } from "../../providers/viewer-provider";
import { useLocale } from "../../i18n/locale-context";
import type { ViewerLocale } from "../../i18n/types";
import { ToolbarIconBtn } from "./main-toolbar";
import type { ActiveTool, MeasurementType } from "@der-ort/pano-cloud-viewer-core";

const TOOLS: { type: MeasurementType; tool: ActiveTool; icon: React.ReactNode; title: keyof ViewerLocale["toolRail"] }[] = [
  { type: "point",    tool: "measure-point",    icon: <MapPin size={14} />,       title: "measurePoint" },
  { type: "distance", tool: "measure-distance", icon: <Ruler size={14} />,        title: "measureDistance" },
  { type: "height",   tool: "measure-height",   icon: <ArrowUpDown size={14} />,  title: "measureHeight" },
  { type: "area",     tool: "measure-area",     icon: <Pentagon size={14} />,     title: "measureArea" },
  { type: "volume",   tool: "measure-volume",   icon: <Package size={14} />,      title: "measureVolume" },
  { type: "angle",    tool: "measure-angle",    icon: <Triangle size={14} />,     title: "measureAngle" },
  { type: "profile",  tool: "measure-profile",  icon: <Waypoints size={14} />,   title: "measureProfile" },
];

export function MeasureTools() {
  const { activeTool, setActiveTool } = useViewer();
  const tRail = useLocale().toolRail;

  const toggle = (tool: ActiveTool) => {
    setActiveTool(activeTool === tool ? "none" : tool);
  };

  return (
    <>
      {TOOLS.map(t => (
        <ToolbarIconBtn
          key={t.tool}
          icon={t.icon}
          title={tRail[t.title]}
          active={activeTool === t.tool}
          onClick={() => toggle(t.tool)}
        />
      ))}
    </>
  );
}
