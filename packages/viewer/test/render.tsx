// Mounts React trees into happy-dom for the component tests. The data fetch
// never leaves the process: fetch is stubbed to fail, as with no scan behind it.
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, vi } from "vitest";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// Node 22+ has a localStorage of its own (undefined without --localstorage-file)
// that shadows happy-dom's, so the tests bring a plain one.
const store = new Map<string, string>();
const memoryStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, String(v)),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
};
Object.defineProperty(globalThis, "localStorage", { value: memoryStorage, configurable: true });

let mounted: { root: Root; el: HTMLElement }[] = [];

/** A scan with one panorama, for `render(ui, { files: WITH_PANORAMA })`. */
export const WITH_PANORAMA = { "cameras.json": [{ name: "P1", index: 0, image: "p1.jpg", position: { x: 1, y: 1, z: 1 } }] };

/** `files`: what fetch answers, by the end of the URL; everything else fails. */
export async function render(node: React.ReactNode, { files = {} as Record<string, unknown> } = {}): Promise<HTMLElement> {
  const fetch = vi.fn(async (url: string) => {
    const hit = Object.keys(files).find((f) => String(url).endsWith(f));
    if (!hit) throw new Error("offline");
    return new Response(JSON.stringify(files[hit]), { status: 200 });
  });
  vi.stubGlobal("fetch", fetch);
  const el = document.createElement("div");
  document.body.appendChild(el);
  const root = createRoot(el);
  await act(async () => root.render(node));
  mounted.push({ root, el });
  return el;
}

/** Renders `node` into the last mounted root (a parent re-render). */
export async function rerender(node: React.ReactNode): Promise<void> {
  const { root } = mounted[mounted.length - 1];
  await act(async () => root.render(node));
}

/** Unmounts the last mounted root. */
export async function unmount(): Promise<void> {
  const { root, el } = mounted.pop()!;
  await act(async () => root.unmount());
  el.remove();
}

export async function click(el: Element | null): Promise<void> {
  if (!el) throw new Error("nothing to click");
  await act(async () => (el as HTMLElement).click());
}

afterEach(async () => {
  for (const { root, el } of mounted) {
    await act(async () => root.unmount());
    el.remove();
  }
  mounted = [];
  localStorage.clear();
  vi.unstubAllGlobals();
});

export const SOURCE = { type: "s3", baseUrl: "https://scan.invalid/" } as const;
