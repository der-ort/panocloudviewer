"use client";

import { formatLength, MAGNIFIER_SIZE, type SnapKind } from "@der-ort/pano-cloud-viewer-core";
import type { ViewerLocale } from "../i18n/types";

/** What the loupe's readout shows: where the inset is and what a click would place. */
export interface LoupeReadout {
  /** The inset's top-left corner, canvas-relative CSS px (`insetRect`). */
  left: number;
  top: number;
  kind: SnapKind;
  /** Height of the point a click places; null when it places nothing. */
  z: number | null;
  /** Distance from the last placed point of the measurement in progress. */
  distance: number | null;
  precise: boolean;
}

type Texts = ViewerLocale["viewport"];

export function readoutText(r: LoupeReadout, t: Texts, lang: string) {
  return {
    height: r.z === null ? null : formatLength(r.z, lang),
    distance: r.distance === null ? null : formatLength(r.distance, lang),
    status: r.kind === "none" ? t.loupeNoPoint
      : r.kind === "plane" ? t.loupePlane
      : r.precise ? t.loupePrecise : t.loupePreciseHint,
  };
}

/**
 * Crisp DOM text over the bottom of the loupe inset (the inset itself is drawn
 * in WebGL by `MagnifierRenderer`).
 */
export function MagnifierReadout({ readout, t, lang }: { readout: LoupeReadout | null; t: Texts; lang: string }) {
  if (!readout) return null;
  const { height, distance, status } = readoutText(readout, t, lang);
  const warn = readout.kind !== "point";
  return (
    <div
      data-pcv-loupe-readout
      className="absolute flex flex-col justify-end pointer-events-none"
      style={{ left: readout.left, top: readout.top, width: MAGNIFIER_SIZE, height: MAGNIFIER_SIZE }}
    >
      <div className="m-[1px] flex flex-wrap items-baseline gap-x-3 bg-black/70 px-2 py-1 font-mono text-xs leading-tight text-white">
        {height !== null && <span>{t.loupeHeight} {height}</span>}
        {distance !== null && <span>{t.loupeDistance} {distance}</span>}
        <span className={warn ? (readout.kind === "plane" ? "text-orange-300" : "text-red-300") : "text-white/70"}>{status}</span>
      </div>
    </div>
  );
}
