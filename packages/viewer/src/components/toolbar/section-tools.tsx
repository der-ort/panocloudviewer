"use client";

import React from "react";
import { BoxSelect, Slice } from "lucide-react";
import { useViewer } from "../../providers/viewer-provider";
import { useLocale } from "../../i18n/locale-context";
import { ToolbarIconBtn } from "./main-toolbar";

export function SectionTools() {
  const { activeTool, setActiveTool, clipManager, loader } = useViewer();
  const t = useLocale().toolRail;

  const addClipBox = () => {
    if (!clipManager || !loader) return;
    const boxes = clipManager.getBoxes();
    if (boxes.length > 0) {
      // Already have a clip box — clear it instead (toggle off)
      clipManager.clear();
      return;
    }
    if (loader.worldBox.isEmpty()) return;
    const entry = clipManager.addDefaultBox(loader.worldBox);
    clipManager.selectBox(entry.id);
  };

  const hasClipBox = (clipManager?.getBoxes().length ?? 0) > 0;

  return (
    <>
      <ToolbarIconBtn
        icon={<BoxSelect size={14} />}
        title={t.clipBox}
        active={hasClipBox}
        onClick={addClipBox}
      />
      <ToolbarIconBtn
        icon={<Slice size={14} />}
        title={t.clipPlane}
        active={activeTool === "section-plane"}
        onClick={() => setActiveTool(activeTool === "section-plane" ? "none" : "section-plane")}
      />
    </>
  );
}
