import { test, expect } from "@playwright/experimental-ct-react";
import React from "react";
import { LongList } from "./ListEnds.fixture";

// A row the keys bring into view keeps the list's own room, 12, from the
// panel's edge, over it as under it, as it has at the sides (GAP-599).
// Listbox and MultiSelect scroll with their room inside, so the browser put
// the last row on the panel's edge.
test.use({ viewport: { width: 402, height: 780 } });

for (const [part, room] of [
  ["Listbox", 12],
  ["Listbox embedded", 0],
  ["MultiSelect", 12],
  ["Combobox", 12],
] as const) {
  test(`${part}: the last and the first row keep ${room} from the panel's edge`, async ({
    mount,
    page,
  }) => {
    await mount(<LongList of={part} />);
    const list = page.getByRole("listbox", { name: "Gates" });
    if (part.startsWith("Listbox")) await list.focus();
    else await page.getByRole("combobox").click();
    /** The active row's distances from the panel's inner edge. */
    const active = () =>
      page.evaluate(() => {
        const row = document.querySelector<HTMLElement>(
          '.kozmos-option[data-active="true"]',
        );
        if (!row) return null;
        // The panel: the box with the list's edge, or the list with none.
        let panel = row.closest<HTMLElement>("[role=listbox]")!;
        while (
          !parseFloat(getComputedStyle(panel).borderTopWidth) &&
          panel.parentElement?.closest("[data-combobox-popup]")
        )
          panel = panel.parentElement;
        const edge = parseFloat(getComputedStyle(panel).borderTopWidth);
        const at = row.getBoundingClientRect();
        const box = panel.getBoundingClientRect();
        return {
          name: row.textContent,
          over: Math.round(at.top - box.top - edge),
          under: Math.round(box.bottom - edge - at.bottom),
          side: Math.round(at.left - box.left - edge),
        };
      });
    const fields = part === "MultiSelect" || part === "Combobox";
    await page.keyboard.press(fields ? "ArrowUp" : "End");
    await expect
      .poll(active)
      .toMatchObject({ name: "Gate 12", under: room, side: room });
    await page.keyboard.press(fields ? "ArrowDown" : "Home");
    await expect
      .poll(active)
      .toMatchObject({ name: "Gate 1", over: room, side: room });
  });
}
