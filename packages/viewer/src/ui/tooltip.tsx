"use client";

import React from "react";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { cn } from "../lib/utils";
import { usePcvRoot } from "../components/pano-cloud-viewer";

// A tooltip opens on a mouse hover and on focus that came from the keyboard,
// never on a focus a script moved (a dialog's autofocus, focus coming back to
// a trigger when a menu closes: the first Esc would close the bubble, not the
// dialog) and never on touch or a pen. One-shot: a Tab or arrow keydown arms
// the flag and the next focus spends it. `focusin` at the document's capture
// phase runs before React's `onFocus`. (smaug decision 152.)
let armed = false;
let keyboard = false;
if (typeof document !== "undefined") {
  document.addEventListener("keydown", (e) => {
    const key = typeof e.key === "string" ? e.key : ""; // autofill sends keydowns without a key
    armed = key === "Tab" || key.startsWith("Arrow");
  }, true);
  document.addEventListener("pointerdown", () => (armed = false), true);
  document.addEventListener("focusin", () => {
    keyboard = armed;
    armed = false;
  }, true);
}

/** Set by TooltipProvider, so a Tip knows it is grouped. */
const Grouped = React.createContext(false);

/**
 * One at the root (PcvRoot has it): the tooltips share it, so once one is open
 * the next along a toolbar opens without waiting the delay again.
 */
export function TooltipProvider({ children, ...props }: React.ComponentProps<typeof TooltipPrimitive.Provider>) {
  return (
    <TooltipPrimitive.Provider {...props}>
      <Grouped.Provider value>{children}</Grouped.Provider>
    </TooltipPrimitive.Provider>
  );
}

export const Tooltip = TooltipPrimitive.Root;
export const TooltipTrigger = TooltipPrimitive.Trigger;

export const TooltipContent = React.forwardRef<
  React.ElementRef<typeof TooltipPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content>
>(({ className, sideOffset = 4, ...props }, ref) => {
  // Inside the .pcv root: the theme's tokens apply, and a fullscreened root
  // still shows it.
  const root = usePcvRoot();
  return (
    <TooltipPrimitive.Portal container={root?.current ?? undefined}>
      <TooltipPrimitive.Content
        ref={ref}
        sideOffset={sideOffset}
        className={cn(
          "z-50 overflow-hidden rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--popover))] px-3 py-1.5 text-xs text-[hsl(var(--popover-foreground))] shadow-md",
          "animate-in fade-in-0 zoom-in-95",
          "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
          "data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2",
          "data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
          className,
        )}
        {...props}
      />
    </TooltipPrimitive.Portal>
  );
});
TooltipContent.displayName = "TooltipContent";

/**
 * `<Tip label={name}><button aria-label={name}>…`: its one child is the
 * trigger. A parent `asChild` trigger's props pass through to it. Outside a
 * TooltipProvider it brings its own.
 */
export function Tip({ label, children, onFocus, onPointerMove, ...props }: { label: React.ReactNode } & React.ComponentProps<typeof TooltipPrimitive.Trigger>) {
  const grouped = React.useContext(Grouped);
  // The tooltip repeats the name: describing the trigger by it as well makes a
  // screen reader read the name twice.
  const repeatsName = React.isValidElement<{ "aria-label"?: unknown }>(children) && children.props["aria-label"] === label;
  const tip = (
    <TooltipPrimitive.Root>
      {/* Radix skips its own handler when ours called preventDefault. */}
      <TooltipPrimitive.Trigger
        asChild
        {...props}
        {...(repeatsName ? { "aria-describedby": undefined } : {})}
        onFocus={(e) => {
          onFocus?.(e);
          if (!keyboard) e.preventDefault();
        }}
        onPointerMove={(e) => {
          onPointerMove?.(e);
          if (e.pointerType !== "mouse") e.preventDefault();
        }}
      >
        {children}
      </TooltipPrimitive.Trigger>
      <TooltipContent>{label}</TooltipContent>
    </TooltipPrimitive.Root>
  );
  return grouped ? tip : <TooltipPrimitive.Provider>{tip}</TooltipPrimitive.Provider>;
}
