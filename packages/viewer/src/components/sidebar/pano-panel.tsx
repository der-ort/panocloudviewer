"use client";

import React, { useState, useMemo } from "react";
import { Search, Navigation, Eye, EyeOff } from "lucide-react";
import { cn, formatCoord } from "../../lib/utils";
import { useViewer } from "../../providers/viewer-provider";
import { useData } from "../../providers/data-provider";
import { useLocale } from "../../i18n/locale-context";
import { IconButton } from "../../ui/icon-button";

export function PanoPanel() {
  const { cameraAnimator, markerManager, setSelectedCamera, showMarkers, setShowMarkers } = useViewer();
  const { cameras } = useData();
  const t = useLocale().panoPanel;
  const tToolbar = useLocale().toolbar;
  const lang = useLocale().numberLocale;
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<number | null>(null);

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return cameras.filter(c => !q || c.name.toLowerCase().includes(q) || String(c.index).includes(q));
  }, [cameras, query]);

  const flyTo = (idx: number) => {
    const cam = cameras[idx];
    if (!cam || !cameraAnimator) return;
    setSelected(idx);
    markerManager?.setSelected(idx);
    if (cam.position) {
      cameraAnimator.flyToCamera([cam.position.x, cam.position.y, cam.position.z], cam.yaw_deg ?? 0);
    }
  };

  const openPano = (idx: number) => {
    const cam = cameras[idx];
    if (!cam) return;
    setSelected(idx);
    setSelectedCamera(cam);
    markerManager?.setSelected(idx);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Search + markers toggle */}
      <div className="p-2 border-b border-[hsl(var(--border))] shrink-0">
        <div className="flex items-center gap-1.5 bg-muted rounded px-2 py-1">
          <Search size={11} className="text-muted-foreground shrink-0" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="flex-1 bg-transparent text-xs outline-none text-foreground placeholder:text-muted-foreground"
          />
        </div>
        <div className="flex items-center justify-between mt-1.5">
          <p className="text-xs text-muted-foreground font-mono">{filtered.length} / {cameras.length}</p>
          <button
            onClick={() => setShowMarkers(!showMarkers)}
            title={tToolbar.togglePanoramas}
            aria-label={tToolbar.togglePanoramas}
            className={cn(
              "flex items-center gap-1 px-1.5 py-0.5 rounded text-xs transition-colors",
              showMarkers
                ? "text-[hsl(var(--brand))] bg-[hsl(var(--brand)/0.12)] hover:bg-[hsl(var(--brand)/0.2)]"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
          >
            {showMarkers ? <Eye size={11} /> : <EyeOff size={11} />}
            <span>{tToolbar.panoramas}</span>
          </button>
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center mt-8 px-4">{t.noResults}</p>
        ) : (
          filtered.map(cam => (
            <div
              key={cam.index}
              className={`flex items-center gap-2 px-2 py-1.5 cursor-pointer border-b border-[hsl(var(--border)/0.4)] hover:bg-muted transition-colors
                ${selected === cam.index ? "bg-[hsl(var(--brand)/0.12)] border-l-2 border-l-[hsl(var(--brand))]" : ""}`}
              onClick={() => openPano(cam.index)}
            >
              {/* Thumbnail or placeholder */}
              <div className="w-10 h-7 rounded shrink-0 bg-muted overflow-hidden">
                {(cam.thumbnail || cam.image) ? (
                  <img
                    src={cam.thumbnail ?? cam.image ?? undefined}
                    alt={cam.name}
                    className="w-full h-full object-cover"
                    loading="lazy"
                    onError={e => { (e.target as HTMLImageElement).style.display = "none"; }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Navigation size={10} className="text-muted-foreground" />
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-xs font-mono truncate text-foreground">{cam.name}</p>
                {cam.position && (
                  <p className="text-xs text-muted-foreground font-mono">
                    {formatCoord(cam.position.x, cam.position.y, cam.position.z, 1, lang)}
                  </p>
                )}
              </div>

              <IconButton
                onClick={e => { e.stopPropagation(); flyTo(cam.index); }}
                label={t.flyTo}
                className="shrink-0 text-muted-foreground hover:text-[hsl(var(--brand))] transition-colors"
              >
                <Navigation size={11} />
              </IconButton>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
