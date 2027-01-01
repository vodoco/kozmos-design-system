import * as React from "react";
import { Portal } from "@radix-ui/react-portal";
import { createThemePortal } from "../../theme/ThemePortal";

/**
 * The theme's portal, holding the element it is given and adding none: a
 * product's styles and attributes stay on the element it renders. Backdrop's
 * and Hotspot's.
 */
export const BackdropPortal = createThemePortal(function BackdropPortalRoot({
  children,
  container,
}: {
  children?: React.ReactNode;
  container?: Element | DocumentFragment | null;
}) {
  return (
    <Portal asChild container={container}>
      {children}
    </Portal>
  );
});
