import * as React from "react";
import { SearchMatchList } from "../src/components/SearchMatchList/SearchMatchList";
import { ThemeProvider } from "../src/components/ThemeProvider/ThemeProvider";

/** Matches by their names, in a card `width` wide, with a line under them. */
export function Matches({
  width,
  names,
  query = "",
  columns,
  dir = "ltr",
  onPress,
}: {
  width: number | string;
  /** Left out while the search runs. */
  names?: string[];
  query?: string;
  columns?: 1 | 2 | 3;
  dir?: "ltr" | "rtl";
  onPress?: (id: string) => void;
}) {
  return (
    <ThemeProvider defaultTheme="light" dir={dir}>
      {/* A font every machine has, its letters as wide as each other, so
          where a name breaks is the same everywhere. */}
      <style>{`.kozmos-match { font-family: monospace; }`}</style>
      <div data-testid="card" style={{ width, padding: 16 }}>
        <SearchMatchList
          items={names?.map((name, index) => ({
            poi: {
              id: String(index),
              name,
              floorLabel: "Level 2",
              media: [],
              actions: [],
            },
            result: {
              poiId: String(index),
              resultIndex: index + 1,
              selected: false,
              featured: false,
              travelEstimate: {
                durationSeconds: 60,
                durationLabel: `${index + 2} min`,
              },
            },
          }))}
          query={query}
          columns={columns}
          onSelect={(id) => onPress?.(id)}
        />
        <div data-testid="under">Under the matches</div>
      </div>
    </ThemeProvider>
  );
}
