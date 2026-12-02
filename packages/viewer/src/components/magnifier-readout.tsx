"use client";

import { formatLength, MAGNIFIER_SIZE, type SnapKind } from "@der-ort/pano-cloud-viewer-core";
import type { ViewerLocale } from "../i18n/types";

/** What the loupe's readout shows: where the inset is and what a click would place. */
export interface LoupeReadout {
  /** The inset's top-left corner, canvas-relative CSS px (`insetRect`). */
  left: number;
  top: number;
  /** The readout goes under the inset (`readoutBelow`), else above it. */
  below: boolean;
  kind: SnapKind;
  /** Height of the point a click places; null when it places nothing. */
  z: number | null;
  /** Distance from the last placed point of the measurement in progress. */
  distance: number | null;
  /** `distance` is a height difference (the height tool). */
  vertical: boolean;
  precise: boolean;
}

/** CSS px kept free under the inset for the readout (up to three lines of text-xs). */
export const READOUT_ROOM = 64;

/** Under the inset when it fits on the canvas (height `H`), else above it. */
export function readoutBelow(insetTop: number, H: number): boolean {
  return insetTop + MAGNIFIER_SIZE + READOUT_ROOM <= H;
}

type Texts = ViewerLocale["viewport"];

export function readoutText(r: LoupeReadout, t: Texts, lang: string) {
  return {
    height: r.z === null ? null : formatLength(r.z, lang),
    distance: r.distance === null ? null : formatLength(r.distance, lang),
    distanceLabel: r.vertical ? t.loupeHeightDiff : t.loupeDistance,
    status: r.kind === "none" ? t.loupeNoPoint
      : r.kind === "plane" ? t.loupePlane
      : r.precise ? t.loupePrecise : t.loupePreciseHint,
  };
}

/**
 * Crisp DOM text just outside the loupe inset (the inset itself is drawn in
 * WebGL by `MagnifierRenderer`), so it never covers the pick window.
 */
export function MagnifierReadout({ readout, t, lang }: { readout: LoupeReadout | null; t: Texts; lang: string }) {
  if (!readout) return null;
  const { height, distance, distanceLabel, status } = readoutText(readout, t, lang);
  const warn = readout.kind !== "point";
  return (
    <div
      data-pcv-loupe-readout
      className="absolute pointer-events-none flex flex-wrap items-baseline gap-x-3 bg-black/75 px-2 py-1 font-mono text-xs leading-tight text-white"
      style={readout.below
        ? { left: readout.left, top: readout.top + MAGNIFIER_SIZE + 2, width: MAGNIFIER_SIZE }
        : { left: readout.left, top: readout.top - 2, width: MAGNIFIER_SIZE, transform: "translateY(-100%)" }}
    >
      {height !== null && <span>{t.loupeHeight} {height}</span>}
      {distance !== null && <span>{distanceLabel} {distance}</span>}
      <span className={warn ? (readout.kind === "plane" ? "text-orange-300" : "text-red-300") : "text-white/70"}>{status}</span>
    </div>
  );
}
