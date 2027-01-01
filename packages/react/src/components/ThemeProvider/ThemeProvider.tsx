"use client";
import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { DirectionProvider } from "@radix-ui/react-direction";
import { densityWithin } from "../../recipes/kiosk";
import { DensityContext } from "../../theme/density-context";
import { MotionContext } from "../../theme/motion-context";
import {
  ThemeProviderContext,
  type ThemeState,
} from "../../theme/theme-context";

export type Theme = "dark" | "light" | "system";
export type ResolvedTheme = Exclude<Theme, "system">;
export type ThemeTokens = Record<`--${string}`, string | number>;
/**
 * How large the controls are (decision 82). `touch`, the default, keeps
 * today's sizes, as products and the SDK want: buttons, icon buttons and
 * fields 44, the large icon button 48. `compact` is for pointer-first desktop
 * tools such as Pointr Cloud: 32, 40 and 48 buttons, 28, 32 and 40 icon
 * buttons, and 40 fields, each button's corner with its size. Parts with a smaller size of their own keep it at
 * both: the small Chip is 28. `kiosk` is touch drawn 1.8 times as large, for a
 * public screen read from a step away: text, controls, spaces and corners
 * together. All three are web only; SwiftUI and Compose stay touch.
 */
export type ThemeDensity = "touch" | "compact" | "kiosk";
/**
 * Overrides per theme. Each provider applies the set for its own resolved
 * theme, so a provider that forces the other theme inside yours (DynamicIsland's
 * island is always dark) takes the matching set rather than yours.
 */
export interface ThemeTokenSets {
  light?: ThemeTokens;
  dark?: ThemeTokens;
}

export interface ThemeProviderProps {
  children: React.ReactNode;
  defaultTheme?: Theme;
  /** Controlled preference. In this mode the caller owns persistence. */
  theme?: Theme;
  onThemeChange?: (theme: Theme) => void;
  /** Persistence is opt-in. Use a key owned by your product/module. */
  storageKey?: string;
  /** Deterministic system fallback for SSR and the first hydration render. */
  defaultSystemTheme?: ResolvedTheme;
  dir?: "ltr" | "rtl";
  /**
   * The control sizes inside this provider and its portals; a nested provider
   * inherits it, or a DensityScope's around it, unless it names its own.
   * Defaults to `touch`.
   */
  density?: ThemeDensity;
  /**
   * Explicit overrides, inherited by nested providers and owned portals: one
   * set for both themes, or `{ light, dark }`, of which every provider applies
   * the set for its own resolved theme.
   */
  tokens?: ThemeTokens | ThemeTokenSets;
}

function isTokenSets(
  tokens: ThemeTokens | ThemeTokenSets,
): tokens is ThemeTokenSets {
  return Object.keys(tokens).every((key) => key === "light" || key === "dark");
}

function isTheme(value: unknown): value is Theme {
  return value === "light" || value === "dark" || value === "system";
}

/** A module boundary, never a document-global theme switch. */
export function ThemeProvider({
  children,
  defaultTheme = "system",
  theme: controlledTheme,
  onThemeChange,
  storageKey,
  defaultSystemTheme = "light",
  dir,
  density,
  tokens,
}: ThemeProviderProps) {
  const parent = useContext(ThemeProviderContext);
  const inheritedDensity = useContext(DensityContext);
  const motion = useContext(MotionContext);
  const root = useRef<HTMLDivElement>(null);
  const [preference, setPreference] = useState<Theme>(defaultTheme);
  const [systemTheme, setSystemTheme] =
    useState<ResolvedTheme>(defaultSystemTheme);
  const [portalHost, setPortalHost] = useState<HTMLElement | null>(null);
  const [portalContainer, setPortalContainer] = useState<HTMLDivElement | null>(
    null,
  );
  const theme = controlledTheme ?? preference;
  const resolvedTheme = theme === "system" ? systemTheme : theme;
  const direction = dir ?? parent?.dir ?? "ltr";
  const resolvedDensity = densityWithin(
    inheritedDensity,
    density ?? inheritedDensity ?? "touch",
  );
  // Both themes' sets are inherited, so a nested provider that resolves to
  // the other theme applies that theme's set, not this one's.
  const tokenSets = useMemo(() => {
    const own: ThemeTokenSets = !tokens
      ? {}
      : isTokenSets(tokens)
        ? tokens
        : { light: tokens, dark: tokens };
    return {
      light: { ...parent?.tokenSets.light, ...own.light },
      dark: { ...parent?.tokenSets.dark, ...own.dark },
    };
  }, [parent?.tokenSets, tokens]);
  const inheritedTokens = tokenSets[resolvedTheme];

  useEffect(() => {
    setPortalHost(root.current?.ownerDocument.body ?? null);
  }, []);

  useEffect(() => {
    if (controlledTheme !== undefined || !storageKey) return;
    try {
      const stored =
        root.current?.ownerDocument.defaultView?.localStorage.getItem(
          storageKey,
        );
      if (isTheme(stored)) setPreference(stored);
    } catch {
      // Storage can be unavailable in sandboxed or privacy-restricted hosts.
    }
  }, [controlledTheme, storageKey]);

  useEffect(() => {
    if (theme !== "system") return;
    const view = root.current?.ownerDocument.defaultView;
    if (!view?.matchMedia) return;
    const query = view.matchMedia("(prefers-color-scheme: dark)");
    const update = () => setSystemTheme(query.matches ? "dark" : "light");
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, [theme]);

  const value: ThemeState = {
    theme,
    resolvedTheme,
    dir: direction,
    tokens: inheritedTokens,
    tokenSets,
    portalContainer,
    setTheme(next) {
      if (!isTheme(next)) return;
      if (controlledTheme === undefined) {
        setPreference(next);
        if (storageKey) {
          try {
            root.current?.ownerDocument.defaultView?.localStorage.setItem(
              storageKey,
              next,
            );
          } catch {
            // An unavailable persistence layer must not disable the UI.
          }
        }
      }
      onThemeChange?.(next);
    },
  };
  const attributes = {
    "data-kozmos-root": "",
    "data-theme": resolvedTheme,
    "data-kozmos-density": resolvedDensity,
    dir: direction,
    style: { ...inheritedTokens, display: "contents" } as React.CSSProperties,
  };

  return (
    <ThemeProviderContext.Provider value={value}>
      <DensityContext.Provider value={resolvedDensity}>
        <DirectionProvider dir={direction}>
          <div ref={root} {...attributes}>
            {children}
          </div>
          {portalHost &&
            createPortal(
              <div
                ref={setPortalContainer}
                data-kozmos-portal=""
                // The config's reduced motion, which its provider marks on
                // its own scope: the portal is outside it (MotionContext).
                data-kozmos-motion={motion}
                {...attributes}
              />,
              portalHost,
            )}
        </DirectionProvider>
      </DensityContext.Provider>
    </ThemeProviderContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeProviderContext);
  if (!context) throw new Error("useTheme must be used within a ThemeProvider");
  return {
    theme: context.theme,
    resolvedTheme: context.resolvedTheme,
    setTheme: context.setTheme,
  };
}
