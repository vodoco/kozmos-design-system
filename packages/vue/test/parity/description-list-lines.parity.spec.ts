// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import { h, ref } from "vue";
import { KozmosDescriptionListItem } from "../../src/index";
import {
  button,
  e,
  mountReact,
  mountVue,
  press,
  settle,
  useOverlayPage,
} from "./overlays";

/**
 * A DescriptionListItem's long value, mounted in both (GAP-331): the link
 * under it shows the rest and folds it again, in the app's words. jsdom has
 * no layout, so the value's box says here whether its words run past it;
 * packages/react/e2e/DescriptionListLines.spec.tsx reads it in a browser.
 */
useOverlayPage();
afterEach(() => vi.restoreAllMocks());

const sized = (scrollHeight: number) => {
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(
    scrollHeight,
  );
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(60);
};
const WORDS = { readMoreLabel: "Devamı", readLessLabel: "Daha az" };
const value = () => document.querySelector("dd > span > span")!;
const read = () => {
  const link = document.querySelector("dd button");
  return {
    held: value().hasAttribute("data-clamped"),
    link: link?.textContent ?? null,
    expanded: link?.getAttribute("aria-expanded") ?? null,
    controls: link
      ? link.getAttribute("aria-controls") === value().id
      : undefined,
  };
};
const steps = async () => {
  const seen = [read()];
  await press(button("Devamı")!);
  await settle();
  seen.push(read());
  await press(button("Daha az")!);
  await settle();
  seen.push(read());
  return seen;
};

describe("KozmosDescriptionListItem's Read more, beside React's", () => {
  it("shows the rest and folds it again", async () => {
    sized(120);
    await mountReact(
      e(KozmosReact.DescriptionListItem, {
        label: "Notes",
        value: "A long value",
        maxLines: 3,
        ...WORDS,
      }),
    );
    const react = await steps();
    await mountVue(() =>
      h(
        KozmosDescriptionListItem,
        { maxLines: 3, ...WORDS },
        { label: () => "Notes", value: () => "A long value" },
      ),
    );
    const vue = await steps();
    expect(vue).toEqual([
      { held: true, link: "Devamı", expanded: "false", controls: true },
      { held: false, link: "Daha az", expanded: "true", controls: true },
      { held: true, link: "Devamı", expanded: "false", controls: true },
    ]);
    expect(vue).toEqual(react);
  });

  it("has no link where the value fits, and reads a new value again", async () => {
    sized(60);
    const words = ref("Short");
    await mountVue(() =>
      h(
        KozmosDescriptionListItem,
        { maxLines: 3 },
        { label: () => "Notes", value: () => words.value },
      ),
    );
    await settle();
    expect(read()).toMatchObject({ held: false, link: null });
    sized(120);
    words.value = "Long";
    await settle();
    await settle();
    expect(read()).toMatchObject({ held: true, link: "Read more" });
  });
});
