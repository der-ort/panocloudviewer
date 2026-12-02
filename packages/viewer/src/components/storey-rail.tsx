"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Layers } from "lucide-react";
import { STOREY_CUT_NAME, cutToStorey, validateStoreys } from "@der-ort/pano-cloud-viewer-core";
import { cn } from "../lib/utils";
import { useViewer } from "../providers/viewer-provider";
import { useLocale } from "../i18n/locale-context";

/** The host's extra rail actions (`storeyActions`), drawn at the rail's end. */
const StoreyActionsContext = createContext<React.ReactNode>(null);
export const StoreyActionsProvider = StoreyActionsContext.Provider;

/**
 * The storey rail: one round button per storey of `config.storeys`, top storey
 * on top, and one for the whole building. A storey cuts the cloud horizontally
 * (`cutToStorey`: a little under its floor, `offsetAbove` over it) with a clip
 * box of its own; the camera stays, so paging through the storeys compares
 * them from one view. Renders nothing without valid storeys or before the scan
 * has loaded. The packaged layouts place it at the start edge, centred.
 */
export function StoreyRail({ className }: { className?: string }) {
  // clipBoxEntries: re-render when the boxes change, so the pressed storey
  // follows the clip manager (a scene restore clears the cut).
  const { config, clipManager, loader, loaded, clipBoxEntries } = useViewer();
  void clipBoxEntries;
  const t = useLocale().storeys;
  const [picked, setPicked] = useState<number | null>(null);
  // Pressed only while the cut box is really there.
  const active = clipManager?.getBoxes().some((e) => e.name === STOREY_CUT_NAME) ? picked : null;

  // Keyed on the values, not the object: a host passing an inline literal
  // re-renders with a new object every time, and must not re-cut each time.
  const key = JSON.stringify(config.storeys ?? null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const parsed = useMemo(() => (config.storeys ? validateStoreys(config.storeys) : null), [key]);
  const doc = parsed?.ok ? parsed.value : null;

  useEffect(() => {
    if (parsed && !parsed.ok) console.warn("[pano-cloud-viewer] storeys ignored:", parsed.issues);
  }, [parsed]);

  const cut = (index: number | null) => {
    if (!clipManager || !loader || !doc) return;
    const storey = index === null ? undefined : doc.storeys.find((s) => s.index === index);
    cutToStorey(clipManager, loader.worldBox, storey ? storey.elevation : null, doc.offsetAbove);
    setPicked(storey ? storey.index : null);
  };

  // New storeys or a new cut height re-cut the storey on show (or drop the cut
  // when that storey is gone).
  useEffect(() => {
    if (active !== null) cut(active);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc]);

  const actions = useContext(StoreyActionsContext);
  if ((!doc && !actions) || !clipManager || !loader || !loaded) return null;
  const ordered = doc ? [...doc.storeys].sort((a, b) => b.elevation - a.elevation) : [];
  // 44 px targets (WCAG 2.5.5) and a visible keyboard focus.
  const round = cn(
    "flex items-center justify-center size-11 rounded-full text-xs font-mono transition-colors",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))]",
  );
  const chosen = "bg-[hsl(var(--brand))] text-[hsl(var(--brand-foreground))]";
  const idle = "text-foreground hover:bg-muted";

  return (
    <div
      role="group"
      aria-label={t.group}
      data-pcv-storeys
      className={cn(
        "flex flex-col items-center gap-1 p-1.5 rounded-2xl border border-border shadow-2xl shadow-black/20",
        "backdrop-blur-xl bg-[hsl(var(--card)/0.72)]",
        className,
      )}
    >
      {ordered.map((s) => (
        <button
          key={s.index}
          type="button"
          className={cn(round, active === s.index ? chosen : idle)}
          aria-label={t.jump(s.index, s.name)}
          aria-pressed={active === s.index}
          title={s.name ?? t.jump(s.index)}
          onClick={() => cut(s.index)}
        >
          {s.index}
        </button>
      ))}
      {doc && (
        <button
          type="button"
          className={cn(round, active === null ? chosen : idle)}
          aria-label={t.whole}
          aria-pressed={active === null}
          title={t.whole}
          onClick={() => cut(null)}
        >
          <Layers size={16} aria-hidden />
        </button>
      )}
      {actions}
    </div>
  );
}
