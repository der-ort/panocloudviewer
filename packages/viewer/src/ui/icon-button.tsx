"use client";

import React from "react";
import { Tip } from "./tooltip";

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** The button's name: its aria-label and its tooltip. */
  label: string;
}

/**
 * A button that shows an icon: it names itself in a tooltip on mouse hover and
 * on keyboard focus (not on touch, not on a focus a script moved), and carries
 * no native `title`, which a keyboard never sees and would draw a second bubble.
 */
export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(({ label, type = "button", ...props }, ref) => (
  <Tip label={label}>
    <button ref={ref} type={type} aria-label={label} {...props} />
  </Tip>
));
IconButton.displayName = "IconButton";
