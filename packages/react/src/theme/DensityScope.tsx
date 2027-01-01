"use client";
import * as React from "react";
import type { ThemeDensity } from "../components/ThemeProvider/ThemeProvider";
import { densityWithin } from "../recipes/kiosk";
import { DensityContext } from "./density-context";

export interface DensityScopeProps {
  /** The control sizes inside the scope, its nested providers and its popovers. */
  density: ThemeDensity;
  /**
   * Mark the one child element instead of adding an element: the child must
   * pass a `data-*` attribute on to the element it renders. Anything but one
   * element, a fragment included, gets an element of its own, as without
   * `asChild`.
   */
  asChild?: boolean;
  children: React.ReactNode;
}

/**
 * One region at another density inside a provider (decision 82), such as a
 * compact editor's toolbar on a touch page. Its controls, the providers nested
 * in it and the popovers it opens take `density`, and the theme, its tokens
 * and the design configuration around it carry on unchanged. Every SDK part's
 * root is a touch scope, so it keeps the SDK's geometry on a compact page
 * (decision 89), the assistant's too unless a product asks it for the page's
 * (GAP-500). All of a kiosk scope is a kiosk's, a scope inside it at another
 * density included.
 */
export function DensityScope({
  density: asked,
  asChild = false,
  children,
}: DensityScopeProps) {
  const density = densityWithin(React.useContext(DensityContext), asked);
  // One attribute needs no Slot: the child keeps its own props and its ref.
  return (
    <DensityContext.Provider value={density}>
      {asChild &&
      React.isValidElement(children) &&
      children.type !== React.Fragment ? (
        React.cloneElement(
          children as React.ReactElement<{
            "data-kozmos-density"?: ThemeDensity;
          }>,
          { "data-kozmos-density": density },
        )
      ) : (
        <div data-kozmos-density={density} style={{ display: "contents" }}>
          {children}
        </div>
      )}
    </DensityContext.Provider>
  );
}
