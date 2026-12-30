import { SearchMd } from "@kozmos-ds/icons";
import React from "react";

import { NavigationItem } from "../src/components/NavigationItem";
import { ThemeProvider } from "../src/components/ThemeProvider";

/** A side list's items, read left to right or right to left (GAP-602). */
export function SideItems({ dir }: { dir: "ltr" | "rtl" }) {
  return (
    <ThemeProvider density="touch" theme="light">
      <nav dir={dir} style={{ width: 280 }}>
        <NavigationItem placement="side" icon={<SearchMd />} label="Search" />
        <NavigationItem
          placement="side"
          icon={<SearchMd />}
          label="Messages"
          badge="3"
        />
      </nav>
    </ThemeProvider>
  );
}
