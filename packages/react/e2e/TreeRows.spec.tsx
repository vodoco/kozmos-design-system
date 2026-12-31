import { test, expect } from "@playwright/experimental-ct-react";
import React from "react";
import { boxOf } from "./drawn";
import {
  CheckDisabledTree,
  MetaBelowTree,
  RowActionsTree,
} from "./TreeRows.fixture";

// A Tree's rows as a browser lays them out: what jsdom cannot measure.

for (const [density, words] of [
  ["default", 52],
  ["compact", 48],
] as const) {
  test(`a meta line stands one step, 4, under its name, ${density} (GAP-505)`, async ({
    mount,
  }) => {
    const look = await mount(<MetaBelowTree density={density} />);
    for (const id of ["tag", "words"]) {
      const column = look.locator(
        `[data-tree-id=${id}] [data-tree-meta-placement=below]`,
      );
      const name = await boxOf(column.locator("> :first-child"));
      const meta = await boxOf(column.locator("> :last-child"));
      expect(meta.top - name.bottom, id).toBe(4);
      // The name keeps its own line of 20, and what is under it starts there.
      expect(name.bottom - name.top, id).toBe(20);
      expect(meta.left, id).toBe(name.left);
    }
    // A row with no meta is as tall as it was.
    const plain = await boxOf(look.locator("[data-tree-id=none]"));
    expect(plain.bottom - plain.top).toBe(density === "compact" ? 32 : 40);
    // What a virtualised tree reckons a row is before it is drawn
    // (treeVirtualOffsets, held to the same two figures in Tree's tests).
    const row = await boxOf(look.locator("[data-tree-id=words]"));
    expect(row.bottom - row.top).toBe(words);
  });
}

for (const virtualized of [false, true]) {
  test(`a row whose check is off is reached and opened from the keyboard, and never checked, ${virtualized ? "virtualized" : "plain"} (GAP-533)`, async ({
    mount,
    page,
  }) => {
    const look = await mount(<CheckDisabledTree virtualized={virtualized} />);
    const row = (id: string) => look.locator(`[data-tree-id="${id}"]`);
    // The checked row is the tab stop.
    await row("off-checked").focus();
    await page.keyboard.press("ArrowUp");
    await expect(row("off")).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(row("off")).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("ArrowRight");
    await expect(row("a1")).toBeFocused();
    await page.keyboard.press("Space");
    await expect(row("a1")).toHaveAttribute("aria-checked", "true");
    await page.keyboard.press("ArrowLeft");
    await expect(row("off")).toBeFocused();
    await page.keyboard.press("Space");
    await expect(row("off")).toHaveAttribute("aria-expanded", "false");
    await expect(row("off")).toHaveAttribute("aria-checked", "false");
    // By a press anywhere on the row, not the chevron alone.
    await row("off").getByText("Acme").click();
    await expect(row("off")).toHaveAttribute("aria-expanded", "true");
    await expect(row("off")).toHaveAttribute("aria-checked", "false");
    // A typed letter finds it too.
    await page.keyboard.press("Home");
    await page.keyboard.press("a");
    await expect(row("off")).toBeFocused();
  });
}

for (const theme of ["light", "dark"] as const) {
  test(`a check that is off is drawn as a disabled row's, its name as any row's, ${theme} (GAP-533)`, async ({
    mount,
  }) => {
    const look = await mount(<CheckDisabledTree theme={theme} />);
    const drawn = (id: string) =>
      look.locator(`[data-tree-id="${id}"]`).evaluate((row) => {
        const box = getComputedStyle(row.querySelector("[data-tree-check]")!);
        return {
          box: [box.borderTopColor, box.backgroundColor, box.color],
          name: getComputedStyle(row).color,
        };
      });
    const on = await drawn("on");
    const off = await drawn("off");
    const offChecked = await drawn("off-checked");
    const disabled = await drawn("disabled");
    expect(offChecked.box).toEqual(disabled.box);
    expect(off.box[0]).toBe(disabled.box[0]);
    expect(off.box[0]).not.toBe(on.box[0]);
    expect([off.name, offChecked.name]).toEqual([on.name, on.name]);
    expect(disabled.name).not.toBe(on.name);
  });
}

for (const [actionsVisibility, atRest] of [
  [undefined, ["0", "0", "0"]],
  ["always", ["1", "1", "1"]],
] as const) {
  test(`every row's actions at rest, actionsVisibility ${actionsVisibility} (GAP-608)`, async ({
    mount,
    page,
  }) => {
    const look = await mount(
      <RowActionsTree actionsVisibility={actionsVisibility} />,
    );
    await page.mouse.move(0, 0);
    const actions = look.locator(".kozmos-tree-actions");
    await expect(actions).toHaveCount(3);
    const drawn = () =>
      actions.evaluateAll((all) =>
        all.map((element) => getComputedStyle(element).opacity),
      );
    await expect.poll(drawn).toEqual(atRest);
    // Under a pointer a row shows them either way.
    await look.getByText("Terminal B").hover();
    await expect.poll(async () => (await drawn())[1]).toBe("1");
  });
}
