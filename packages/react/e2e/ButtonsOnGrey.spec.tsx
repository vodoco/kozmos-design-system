import { test, expect } from "@playwright/experimental-ct-react";
import React from "react";
import { ButtonsOnGrey } from "./ButtonsOnGrey.fixture";

/** What a button fills, itself or in its `::before`, and what it stands on. */
const drawn = (button: HTMLElement) => {
  const clear = "rgba(0, 0, 0, 0)";
  const seen = (style: CSSStyleDeclaration) =>
    style.backgroundColor === clear ? undefined : style.backgroundColor;
  const field = button.parentElement!.querySelector("input, pre")!;
  const ground = field.matches("pre") ? field.parentElement! : field;
  const probe = document.createElement("i");
  button.append(probe);
  const [muted, ink] = ["400", "0"].map((step) => {
    probe.style.color = `var(--primitives-colors-foreground-${step})`;
    return getComputedStyle(probe).color;
  });
  probe.remove();
  return {
    fill:
      seen(getComputedStyle(button, "::before")) ??
      seen(getComputedStyle(button)),
    ground: getComputedStyle(ground).backgroundColor,
    mark: getComputedStyle(button.querySelector("svg")!).color,
    muted,
    ink,
  };
};

/** Once it stands still: a fill and an ink fade in. */
const still = (button: HTMLElement) =>
  Promise.all(
    button.getAnimations({ subtree: true }).map((motion) => motion.finished),
  );

// GAP-635: the hover's grey was the grey a read-only field is filled with, so
// in light a pointer over its button showed nothing. GAP-634: a code block's
// copy was blue where Figma and both phones draw it grey.
for (const theme of ["light", "dark"] as const)
  test(`a button on grey shows a pointer over it, ${theme}`, async ({
    mount,
    page,
  }) => {
    await mount(<ButtonsOnGrey theme={theme} />);
    const fills: Record<string, string | undefined> = {};
    for (const name of [
      "Copy link",
      "Not a favourite",
      "Show password",
      "Copy plain",
      "Copy",
      "A favourite",
    ]) {
      const button = page.getByRole("button", { name, exact: true });
      const rest = await button.evaluate(drawn);
      await button.hover();
      await button.evaluate(still);
      const under = await button.evaluate(drawn);
      if (name !== "A favourite") {
        expect.soft(rest.fill, `${name}, at rest`).toBeUndefined();
        expect.soft(rest.mark, `${name}'s mark`).toBe(rest.muted);
        expect.soft(under.mark, `${name}'s, pointed at`).toBe(under.ink);
      }
      // A block's copy is a ghost button: its ink alone changes.
      if (name !== "Copy") {
        expect.soft(under.fill, `${name}, pointed at`).toBeTruthy();
        expect.soft(under.fill, `${name}, on grey`).not.toBe(under.ground);
      }
      fills[name] = under.fill;
    }
    expect.soft(fills["Not a favourite"]).toBe(fills["Copy link"]);
    // One that is on keeps its own colour.
    expect.soft(fills["A favourite"]).not.toBe(fills["Copy link"]);
  });
