import React from "react";
import { BrowseCategoriesPanel } from "../src/components/BrowseCategoriesPanel";
import { ThemeProvider } from "../src/components/ThemeProvider";

/**
 * Eight tiles, as the prototype's aviation quick access shows, at the width
 * of its sheet, inside the ThemeProvider a product wraps the system in: the
 * package's CSS applies only under its `data-kozmos-root`. A wrapper, because
 * a component test cannot pass a render function across to the page.
 */
export function BrowseGrid() {
  return (
    <ThemeProvider theme="light">
      <div style={{ width: 402 }}>
        <BrowseCategoriesPanel
          categories={Array.from({ length: 8 }, (_, index) => ({
            id: `c${index}`,
            label: "Gates",
            selected: false,
          }))}
          onSelect={() => undefined}
          renderIcon={() => <svg aria-hidden="true" height={24} width={24} />}
        />
      </div>
    </ThemeProvider>
  );
}

/**
 * Browse in the map's side panel, on an upright tablet unless `width` says
 * otherwise: 350 wide, so a tile is 73.5. The first name is as wide as `wordWidth` says, whatever font the
 * machine has, and the last is a word no tile holds.
 */
export function BrowseBesideAMap({
  wordWidth,
  width = 350,
}: {
  wordWidth: number;
  width?: number;
}) {
  const root = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    const label = root.current?.querySelector<HTMLElement>(
      '[data-category-id="accessibility"] > :nth-child(2)',
    );
    if (!label) return;
    const words = document.createRange();
    words.selectNodeContents(label);
    label.style.whiteSpace = "nowrap";
    const natural = words.getBoundingClientRect().width;
    label.style.whiteSpace = "";
    const letters = label.textContent?.length ?? 1;
    label.style.letterSpacing = `${(wordWidth - natural) / letters}px`;
  }, [wordWidth]);
  return (
    <ThemeProvider theme="light">
      <div ref={root} style={{ width }}>
        <BrowseCategoriesPanel
          categories={[
            { id: "accessibility", label: "Accessibility", selected: false },
            { id: "gates", label: "Gates", selected: false },
            { id: "food", label: "Food & drink", selected: false },
            {
              id: "long",
              label: "Donaudampfschifffahrtsgesellschaft",
              selected: false,
            },
          ]}
          onSelect={() => undefined}
          renderIcon={() => <svg aria-hidden="true" height={24} width={24} />}
        />
      </div>
    </ThemeProvider>
  );
}
