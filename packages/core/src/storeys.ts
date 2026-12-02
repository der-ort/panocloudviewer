import * as THREE from "three";
import type { ClipManager } from "./core/clip-manager";

/**
 * Storeys: which height of a scan is which floor, and the horizontal cut that
 * shows one of them. Same rules as the platform's `storeys.ts` (its Zod schema
 * and `cutRange`), so a `storeys.json` from data-prep validates the same here.
 *
 * `elevation` is the finished-floor height in the cloud's OWN coordinates — the
 * z the camera and clip boxes speak. `index` is the label the rail shows.
 */
export interface Storey {
  index: number;
  elevation: number;
  name?: string;
}

export interface StoreysConfig {
  storeys: Storey[];
  /** Metres the cut reaches above a storey's floor, 0–10. Default {@link DEFAULT_OFFSET_ABOVE}. */
  offsetAbove?: number;
}

export const DEFAULT_OFFSET_ABOVE = 1;
/**
 * How far below a storey level the cut reaches, so the floor itself — the
 * points scanned on the slab — stays in view. Not a setting: the floor is the plan.
 */
export const CUT_BELOW = 0.3;
/** The clip box the storey cut owns, told apart from a person's own by this name. */
export const STOREY_CUT_NAME = "storey-cut";

/** The z-range kept for a storey: a little below the floor, `offsetAbove` over it. */
export function cutRange(elevation: number, offsetAbove: number): [number, number] {
  return [elevation - CUT_BELOW, elevation + Math.max(0, offsetAbove)];
}

/**
 * Cut the cloud to one storey, or take the cut away (`elevation` null). The
 * cut is an ordinary clip box named {@link STOREY_CUT_NAME} spanning the whole
 * plan (the world box padded 1 m in x/y); only that box is replaced, a box the
 * person drew stays. The camera does not move.
 *
 * Sets every box to "outside" (keep what is inside): potree-core has one clip
 * mode for all boxes, so a person's "inside" box follows. Visible boxes in
 * "outside" mode keep their union, so a person's own box shows through the cut.
 */
export function cutToStorey(clipManager: ClipManager, worldBox: THREE.Box3, elevation: number | null, offsetAbove = DEFAULT_OFFSET_ABOVE): void {
  for (const entry of clipManager.getBoxes()) if (entry.name === STOREY_CUT_NAME) clipManager.removeBox(entry.id);
  if (elevation === null) return;
  const [zMin, zMax] = cutRange(elevation, offsetAbove);
  clipManager.addBox(
    new THREE.Box3(
      new THREE.Vector3(worldBox.min.x - 1, worldBox.min.y - 1, zMin),
      new THREE.Vector3(worldBox.max.x + 1, worldBox.max.y + 1, zMax),
    ),
    STOREY_CUT_NAME,
  );
  clipManager.setModeAll("outside");
  clipManager.setEnabled(true);
}

export type StoreysResult =
  | { ok: true; value: Required<Pick<StoreysConfig, "offsetAbove">> & StoreysConfig }
  | { ok: false; issues: string[] };

/**
 * Check storeys the way the platform's `storeysSchema` does: 1–60 storeys,
 * integer index in −20…200 used once, finite elevation rising storey by
 * storey, optional name 1–80 characters after trimming, offsetAbove 0–10
 * (default 1). Returns the cleaned value (names trimmed) or the issues.
 */
export function validateStoreys(input: unknown): StoreysResult {
  const issues: string[] = [];
  const doc = input as Partial<StoreysConfig> | null;
  if (typeof doc !== "object" || doc === null || !Array.isArray(doc.storeys)) {
    return { ok: false, issues: ["storeys: expected an array"] };
  }
  // Only a missing value takes the default: null is an error, as in the zod schema.
  const offsetAbove = doc.offsetAbove === undefined ? DEFAULT_OFFSET_ABOVE : doc.offsetAbove;
  if (typeof offsetAbove !== "number" || !(offsetAbove >= 0 && offsetAbove <= 10)) issues.push("offsetAbove: 0 to 10");
  if (doc.storeys.length < 1 || doc.storeys.length > 60) issues.push("storeys: 1 to 60");
  const seen = new Set<number>();
  const storeys = doc.storeys.map((s, i): Storey => {
    const at = `storeys[${i}]`;
    if (!Number.isInteger(s?.index) || s.index < -20 || s.index > 200) issues.push(`${at}.index: an integer from -20 to 200`);
    else if (seen.has(s.index)) issues.push(`${at}.index: ${s.index} is used twice`);
    seen.add(s?.index);
    if (typeof s?.elevation !== "number" || !Number.isFinite(s.elevation)) issues.push(`${at}.elevation: a finite number`);
    else if (i > 0 && s.elevation <= doc.storeys![i - 1].elevation) issues.push(`${at}.elevation: storeys must rise with their elevation`);
    if (s?.name === undefined) return { index: s?.index, elevation: s?.elevation };
    const name = typeof s.name === "string" ? s.name.trim() : "";
    if (name.length < 1 || name.length > 80) issues.push(`${at}.name: 1 to 80 characters`);
    return { index: s.index, elevation: s.elevation, name };
  });
  return issues.length ? { ok: false, issues } : { ok: true, value: { storeys, offsetAbove } };
}
