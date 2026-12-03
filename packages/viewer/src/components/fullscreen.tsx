"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2 } from "lucide-react";

/**
 * What goes fullscreen.
 * - `"viewer"` (default): the `.pcv` root. The viewer's dialogs portal into it
 *   (`usePcvRoot`), so they stay visible.
 * - `"document"`: the whole page, for a host whose own dialogs portal to
 *   `<body>` (outside a fullscreened element they are not drawn).
 *
 * Either way the root also fills the window while fullscreen is on, so where
 * the browser has no fullscreen (iPhone) or refuses it (a frame without
 * `allowfullscreen`), filling the window — or the frame — remains.
 */
export type FullscreenTarget = "viewer" | "document";

export interface FullscreenState {
  full: boolean;
  toggle: () => void;
  /** Whether the packaged layouts draw their toggle (`showFullscreen`). */
  show: boolean;
}

const FullscreenContext = createContext<FullscreenState | null>(null);
export const FullscreenProvider = FullscreenContext.Provider;

/** The viewer's fullscreen state and toggle; null outside `<PanoCloudViewer>`. */
export function useFullscreen(): FullscreenState | null {
  return useContext(FullscreenContext);
}

/** For PcvRoot: the state, following Esc (which ends fullscreen without asking us). */
export function useFullscreenState(
  root: React.RefObject<HTMLElement | null>,
  target: FullscreenTarget,
  onChange?: (full: boolean) => void,
  show = true,
): FullscreenState {
  const [full, setFull] = useState(false);

  useEffect(() => {
    const follow = () => {
      if (!document.fullscreenElement) setFull(false);
    };
    document.addEventListener("fullscreenchange", follow);
    return () => document.removeEventListener("fullscreenchange", follow);
  }, []);

  // Only filling the window (no fullscreen API, or it refused): the browser
  // does not hear Esc for us then.
  useEffect(() => {
    if (!full) return;
    const esc = (e: KeyboardEvent) => {
      // defaultPrevented: a tooltip or dialog took this Esc to close itself.
      if (e.key === "Escape" && !e.defaultPrevented && !document.fullscreenElement) setFull(false);
    };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [full]);

  // The page stays fullscreen after the viewer is gone unless we leave it; a
  // fullscreened root leaves by itself when it is removed.
  const fullRef = useRef(full);
  fullRef.current = full;
  useEffect(() => () => {
    if (target === "document" && fullRef.current && document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    }
  }, [target]);

  const changed = useRef(onChange);
  changed.current = onChange;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    changed.current?.(full);
  }, [full]);

  const toggle = useCallback(() => {
    if (full) {
      setFull(false);
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    } else {
      setFull(true);
      const el = target === "document" ? document.documentElement : root.current;
      void el?.requestFullscreen?.()?.catch(() => {});
    }
  }, [full, target, root]);

  return { full, toggle, show };
}

export function FullscreenIcon({ full, size = 16 }: { full: boolean; size?: number }) {
  return full ? <Minimize2 size={size} aria-hidden /> : <Maximize2 size={size} aria-hidden />;
}
