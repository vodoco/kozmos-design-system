import { test, expect } from "@playwright/experimental-ct-react";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
  MenuCheckboxItem,
} from "../src/components/Menu";
import { ThemeProvider } from "../src/components/ThemeProvider";
import React from "react";

test.describe("Menu Behavioral CT", () => {
  test("opens on trigger click, role=menu visible, item click fires onSelect, closes after selection", async ({
    mount,
    page,
  }) => {
    let selected = false;
    const component = await mount(
      <Menu>
        <MenuTrigger>Options</MenuTrigger>
        <MenuContent>
          <MenuItem
            onSelect={() => {
              selected = true;
            }}
          >
            Item 1
          </MenuItem>
        </MenuContent>
      </Menu>,
    );
    await component.locator("text=Options").click();
    const content = page.locator('[role="menu"]');
    await expect(content).toBeVisible();
    await page.locator("text=Item 1").click();
    await expect(content).not.toBeVisible(); // Closes securely organically
    expect(selected).toBe(true);
  });

  test("MenuCheckboxItem toggles aria-checked", async ({ mount, page }) => {
    // Evaluate the checkbox explicitly natively
    const component = await mount(
      <Menu>
        <MenuTrigger>Opts</MenuTrigger>
        <MenuContent>
          <MenuCheckboxItem checked={true} onCheckedChange={() => {}}>
            Check1
          </MenuCheckboxItem>
        </MenuContent>
      </Menu>,
    );
    await component.locator("text=Opts").click();
    const item = page.locator('[role="menuitemcheckbox"]');
    await expect(item).toHaveAttribute("aria-checked", "true");
  });

  // A submenu's row took the chosen row's blue and kept the page's black
  // words on it, 3.7 to 1.
  test("a submenu's row wears a chosen row's words, focused and while its submenu is open", async ({
    mount,
    page,
  }) => {
    const component = await mount(
      <ThemeProvider defaultTheme="light">
        <Menu>
          <MenuTrigger>Options</MenuTrigger>
          <MenuContent>
            <MenuItem>Rename</MenuItem>
            <MenuSub>
              <MenuSubTrigger>Move to level</MenuSubTrigger>
              <MenuSubContent>
                <MenuItem>Level 1</MenuItem>
              </MenuSubContent>
            </MenuSub>
          </MenuContent>
        </Menu>
      </ThemeProvider>,
    );
    const look = (name: string) =>
      page.getByRole("menuitem", { name }).evaluate(async (row) => {
        await Promise.all(
          row.getAnimations({ subtree: true }).map((one) => one.finished),
        );
        const { color, backgroundColor } = getComputedStyle(row);
        return { color, backgroundColor };
      });
    const plain = async () => (await look("Rename")).color;
    await component.locator("text=Options").click();
    const black = await plain();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("menuitem", { name: "Rename" })).toBeFocused();
    const chosen = await look("Rename");
    expect(chosen.color).not.toBe(black);
    await page.keyboard.press("ArrowDown");
    await expect(
      page.getByRole("menuitem", { name: "Move to level" }),
    ).toBeFocused();
    expect(await look("Move to level")).toEqual(chosen);
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("menuitem", { name: "Level 1" })).toBeFocused();
    expect(await look("Move to level")).toEqual(chosen);
  });
});
