import React from "react";
import { Bell01 as Bell } from "@kozmos-ds/icons";
import { NavigationItem } from "../src/components/NavigationItem";
import { ThemeProvider } from "../src/components/ThemeProvider";

/** A 96 rail whose badges stand on the icons (GAP-504). */
export function BadgedRail({
  dir = "ltr",
  theme = "light",
  fontFamily,
}: {
  dir?: "ltr" | "rtl";
  theme?: "light" | "dark";
  fontFamily?: string;
}) {
  const item = (
    id: string,
    badge: string | undefined,
    props?: Partial<React.ComponentProps<typeof NavigationItem>>,
  ) => (
    <NavigationItem
      badge={badge}
      badgeVariant="count"
      data-testid={id}
      icon={<Bell className="h-6 w-6" />}
      placement="rail"
      {...props}
    >
      Alerts
    </NavigationItem>
  );
  return (
    <ThemeProvider dir={dir} theme={theme}>
      <nav
        aria-label="Main"
        className="flex w-24 flex-col border-e bg-surface-0"
        style={{ fontFamily }}
      >
        {item("none", undefined)}
        {item("one", "3")}
        {item("two", "12", { selected: true })}
        {item("three", "99+")}
        {item("dot", "New reply", { badgeVariant: "dot" })}
        {item("disabled", "3", { disabled: true })}
      </nav>
    </ThemeProvider>
  );
}
