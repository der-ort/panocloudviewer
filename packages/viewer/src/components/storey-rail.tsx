"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Layers } from "lucide-react";
import { cutToStorey, validateStoreys } from "@der-ort/pano-cloud-viewer-core";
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
  const { config, clipManager, loader, loaded } = useViewer();
  const t = useLocale().storeys;
  const [active, setActive] = useState<number | null>(null);

  const parsed = useMemo(() => (config.storeys ? validateStoreys(config.storeys) : null), [config.storeys]);
  const doc = parsed?.ok ? parsed.value : null;

  useEffect(() => {
    if (parsed && !parsed.ok) console.warn("[pano-cloud-viewer] storeys ignored:", parsed.issues);
  }, [parsed]);

  const cut = (index: number | null) => {
    if (!clipManager || !loader || !doc) return;
    const storey = index === null ? undefined : doc.storeys.find((s) => s.index === index);
    cutToStorey(clipManager, loader.worldBox, storey ? storey.elevation : null, doc.offsetAbove);
    setActive(storey ? storey.index : null);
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
  const round = "flex items-center justify-center size-9 rounded-full text-xs font-mono transition-colors";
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
