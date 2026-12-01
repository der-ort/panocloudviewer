"use client";

import React, { createContext, useContext, type ReactNode } from "react";
import type { ViewerLocale } from "./types";
import { de } from "./de";

const LocaleContext = createContext<ViewerLocale>(de);

export function useLocale(): ViewerLocale {
  return useContext(LocaleContext);
}

interface LocaleProviderProps {
  locale?: ViewerLocale;
  children: ReactNode;
}

/** German unless the host passes another locale (`en`, or its own). */
export function LocaleProvider({ locale = de, children }: LocaleProviderProps) {
  return (
    <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
  );
}
