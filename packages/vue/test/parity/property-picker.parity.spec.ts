// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import * as KozmosReactDashboard from "@kozmos-ds/react/dashboard";
import { h, nextTick, shallowRef } from "vue";
import * as ReactStories from "../../../react/src/dashboard/PropertyPicker/PropertyPicker.stories";
import {
  KozmosPropertyPicker,
  type KozmosPropertyPickerProperty,
} from "../../src/dashboard/index";
import * as VueStories from "../../src/dashboard/PropertyPicker/PropertyPicker.stories";
import {
  all,
  inBoth,
  keyboard,
  nameOf,
  one,
  storyIn,
  storyNames,
  withText,
  type Page,
  type Pair,
  type Stories,
} from "./dashboard";
import { typeInto } from "./mounted-both";
import {
  mountReact,
  mountVue,
  press,
  serverBoth,
  STEPS_TIMEOUT,
  useOverlayPage,
} from "./overlays";

/**
 * PropertyPicker's stories drawn in both, on the server and mounted, and
 * React's own tests (PropertyPicker.test.tsx), run on both over the stories'
 * 58 properties: the search and what it finds, the suggested apart from the
 * others, the empty result said by a status region that is there before its
 * words, the keyboard between the search and the list, focus back on the
 * button, and the custom field action.
 */
const PAIR: Pair = {
  react: KozmosReactDashboard.PropertyPicker,
  vue: KozmosPropertyPicker,
};
const PROPERTIES = VueStories.default.args!
  .properties as KozmosPropertyPickerProperty[];
// A Booth's: the same, five of them suggested.
const BOOTH = VueStories.Suggested.args!
  .properties as KozmosPropertyPickerProperty[];
const SUGGESTED = BOOTH.filter((each) => each.suggested).map(
  (each) => each.name,
);
const LABEL = "Add additional field";

const trigger = () => one("button", LABEL);
const search = () => document.querySelector<HTMLInputElement>("[type=search]")!;
const status = () => one("status");
const options = (within: ParentNode = document) =>
  all("option", undefined, within);
/** The options' names, without their types and descriptions. */
const found = (within?: ParentNode) =>
  options(within).map(
    (option) => option.querySelector(".kozmos-option-label")!.textContent,
  );
const type = (text: string) => typeInto(search(), text);

/** The picker, opened by its button, as a person opens it. */
async function open(page: Page, props: Record<string, unknown> = {}) {
  const onSelect = vi.fn();
  await page.mount({ properties: PROPERTIES, onSelect, ...props });
  await page.step(() => press(trigger()));
  return { onSelect };
}

describe("KozmosPropertyPicker draws what React's PropertyPicker draws", () => {
  useOverlayPage();

  for (const name of storyNames(ReactStories as unknown as Stories))
    it(`${name}: with React's args, on the server and mounted`, async () => {
      const story = storyIn(
        PAIR,
        ReactStories as unknown as Stories,
        VueStories as unknown as Stories,
        name,
      );
      expect(JSON.stringify(story.args.vue)).toBe(
        JSON.stringify(story.args.react),
      );
      expect(Object.keys(story.args.vue)).toEqual(
        Object.keys(story.args.react),
      );
      // Reka's trigger writes an id of its own on a server and names its
      // panel only once mounted, where Vue's takes the one off and writes
      // the other (popover.parity.spec.ts): the mounted drawing compares
      // both.
      const server = await serverBoth(story.react(), story.vue, (html) =>
        html.replace(
          /<button [^>]*kozmos-property-picker-trigger[^>]*>/g,
          (tag) => tag.replace(/ (id|aria-controls)="[^"]*"/g, ""),
        ),
      );
      expect(server.react).toContain("kozmos-property-picker-trigger");
      expect(server.vue).toBe(server.react);
      const drawn = await mountReact(story.react);
      expect(await mountVue(story.vue)).toBe(drawn);
    });

  it("is a subtle button that opens a named popup with the search focused", () =>
    inBoth(PAIR, async (page) => {
      await page.mount({ properties: PROPERTIES, onSelect: () => {} });
      expect(trigger().classList).toContain("kozmos-property-picker-trigger");
      expect(trigger().getAttribute("aria-expanded")).toBe("false");
      expect(all("dialog")).toEqual([]);
      await page.step(() => press(trigger()));
      expect(trigger().getAttribute("aria-expanded")).toBe("true");
      expect(nameOf(one("dialog"))).toBe(LABEL);
      expect(nameOf(search())).toBe("Search properties");
      expect(document.activeElement).toBe(search());
    }));

  it("lists every one of the 58 properties, each with its type and description", () =>
    inBoth(PAIR, async (page) => {
      await open(page);
      const list = one("listbox", "Properties");
      expect(options(list)).toHaveLength(58);
      expect(options(list)[0].textContent).toContain(
        "Access ProgramsArray · Named access program accepted",
      );
      expect(one("option", /^Amenities/, list).textContent).toContain("Array");
      // The search names the list it filters.
      expect(search().getAttribute("aria-controls")).toBe(list.id);
      // Nothing suggested: no tabs, no group labels.
      expect(document.querySelector('[role="tablist"]')).toBeNull();
      expect(all("group", undefined, list)).toEqual([]);
    }));

  it(
    "finds each of the 58 properties by its name, in any case, and hands it over",
    () =>
      inBoth(PAIR, async (page) => {
        const onSelect = vi.fn();
        // Held open, so each is found in the same popup.
        await page.mount({ properties: PROPERTIES, onSelect, open: true });
        for (const property of PROPERTIES) {
          await page.step(() => type(property.name.toUpperCase()));
          const row = options().find((option) =>
            option.textContent!.includes(`${property.name}${property.type}`),
          )!;
          await page.step(() => row.click());
          expect(onSelect).toHaveBeenLastCalledWith(property);
          // Handed over, not kept: the list has nothing chosen in it.
          expect(document.querySelector('[aria-selected="true"]')).toBeNull();
        }
        expect(onSelect).toHaveBeenCalledTimes(58);
      }),
    60_000,
  );

  it("searches the name only, never the description or type", () =>
    inBoth(PAIR, async (page) => {
      await open(page);
      await page.step(() => type(" url "));
      expect(found()).toEqual([
        "Booking Url",
        "Facebook Url",
        "Instagram Url",
        "Menu Url",
        "Order Url",
        "Twitter Url",
        "Website Url",
      ]);
      await page.step(() => type("named"));
      expect(found()).toEqual([]);
      await page.step(() => type("hyperlink"));
      expect(found()).toEqual([]);
    }));

  it("has a status region before it has words, and says there that nothing matches", () =>
    inBoth(PAIR, async (page) => {
      await open(page, {
        onCustomField: vi.fn(),
        emptyDescription: "Try another word.",
      });
      // The region a reader is listening to before the words come.
      const region = status();
      expect(region.textContent).toBe("");
      expect(region.children).toHaveLength(0);
      await page.step(() => type("zzzz"));
      expect(status()).toBe(region);
      expect(region.textContent).toBe("No properties matchTry another word.");
      expect(all("listbox")).toEqual([]);
      // The search names no list that is not there; the custom field stays.
      expect(search().hasAttribute("aria-controls")).toBe(false);
      expect(all("button", "Custom field")).toHaveLength(1);
      await page.step(() => type(""));
      expect(status()).toBe(region);
      expect(region.textContent).toBe("");
      expect(options()).toHaveLength(58);
    }));

  it("says nothing of a match while nothing is searched, with no property left to add", () =>
    inBoth(PAIR, async (page) => {
      await open(page, { properties: [] });
      expect(all("listbox")).toEqual([]);
      expect(status().textContent).toBe("");
      await page.step(() => type("a"));
      expect(status().textContent).toBe("No properties match");
    }));

  it("puts the suggested under a tab of their own and every other under Others, never twice", () =>
    inBoth(PAIR, async (page) => {
      await open(page, { properties: BOOTH });
      expect(all("tab").map(nameOf)).toEqual(["Suggested", "Others"]);
      expect(one("tab", "Suggested").getAttribute("aria-selected")).toBe(
        "true",
      );
      expect(found(one("listbox", "Suggested"))).toEqual(SUGGESTED);
      expect(SUGGESTED).toHaveLength(5);
      await page.step(() => press(one("tab", "Others")));
      const others = found(one("listbox", "Others"));
      expect(others).toHaveLength(53);
      for (const name of SUGGESTED) expect(others).not.toContain(name);
    }));

  it("searches across both while typing, under their groups", () =>
    inBoth(PAIR, async (page) => {
      await open(page, { properties: BOOTH });
      await page.step(() => type("has"));
      expect(all("tab")).toEqual([]);
      const list = one("listbox", "Properties");
      expect(found(one("group", "Suggested", list))).toEqual([
        "Has Assistance",
        "Has Wifi",
      ]);
      expect(found(one("group", "Others", list))).toHaveLength(3);
    }));

  it("moves from the search into the list with ArrowDown, and back with ArrowUp", () =>
    inBoth(PAIR, async (page) => {
      await open(page);
      await page.step(() => keyboard("ArrowDown"));
      const list = one("listbox");
      const active = () => list.getAttribute("aria-activedescendant");
      expect(document.activeElement).toBe(list);
      expect(active()).toBe(`${list.id}-option-0`);
      await page.step(() => keyboard("ArrowDown"));
      expect(active()).toBe(`${list.id}-option-1`);
      await page.step(() => keyboard("ArrowUp"));
      expect(document.activeElement).toBe(list);
      let event!: KeyboardEvent;
      await page.step(() => void (event = keyboard("ArrowUp")));
      expect(document.activeElement).toBe(search());
      expect(event.defaultPrevented).toBe(true);
      // The list did not wrap to its last as it lost the focus.
      expect(active()).toBe(`${list.id}-option-0`);
    }));

  it("types into the search from the list, but not a shortcut or a space", () =>
    inBoth(PAIR, async (page) => {
      await open(page, { onSelect: () => {} });
      await page.step(() => keyboard("ArrowDown"));
      const list = one("listbox");
      await page.step(() => keyboard("c", { metaKey: true }));
      expect(document.activeElement).toBe(list);
      let event!: KeyboardEvent;
      await page.step(() => void (event = keyboard("w")));
      expect(document.activeElement).toBe(search());
      // Not taken: the letter is the search's to write.
      expect(event.defaultPrevented).toBe(false);
    }));

  it("chooses with Enter in the list, closes and gives the focus back to the button", async () => {
    await inBoth(PAIR, async (page) => {
      const { onSelect } = await open(page);
      await page.step(() => type("wheel"));
      await page.step(() => keyboard("ArrowDown"));
      await page.step(() => keyboard("Enter"));
      expect(onSelect.mock.calls).toEqual([
        [PROPERTIES.find(({ id }) => id === "is-wheelchair-accessible")],
      ]);
      expect(all("dialog")).toEqual([]);
      expect(document.activeElement).toBe(trigger());
    });
    // As an app writes it: the property chosen, then the picker closed.
    const heard: unknown[] = [];
    const isOpen = shallowRef(true);
    await mountVue(() =>
      h(KozmosPropertyPicker, {
        properties: PROPERTIES.slice(0, 3),
        open: isOpen.value,
        onSelect: (property) => heard.push(property.id),
        "onUpdate:open": (next) => {
          heard.push(next);
          isOpen.value = next;
        },
      }),
    );
    options()[1].click();
    await nextTick();
    expect(heard).toEqual([PROPERTIES[1].id, false]);
  });

  it("closes on Escape, one layer at a time, and gives the focus back to the button", () =>
    inBoth(PAIR, async (page) => {
      await open(page);
      await page.step(() => type("url"));
      // The first Escape empties the search, the next closes the picker.
      await page.step(() => keyboard("Escape"));
      expect(search().value).toBe("");
      expect(all("dialog")).toHaveLength(1);
      await page.step(() => keyboard("Escape"));
      expect(all("dialog")).toEqual([]);
      expect(document.activeElement).toBe(trigger());
    }));

  it(
    "starts afresh each time it opens",
    () =>
      inBoth(PAIR, async (page) => {
        await open(page, { properties: BOOTH });
        await page.step(() => press(one("tab", "Others")));
        await page.step(() => type("has"));
        await page.step(() => press(options()[0]));
        expect(all("dialog")).toEqual([]);
        await page.step(() => press(trigger()));
        expect(search().value).toBe("");
        expect(one("tab", "Suggested").getAttribute("aria-selected")).toBe(
          "true",
        );
      }),
    STEPS_TIMEOUT,
  );

  it("drops the tabs once nothing is suggested", () =>
    inBoth(PAIR, async (page) => {
      await open(page, { properties: BOOTH });
      expect(all("tab")).toHaveLength(2);
      await page.set({
        properties: BOOTH.filter((each) => !each.suggested),
        onSelect: () => {},
      });
      expect(all("tab")).toEqual([]);
      expect(options()).toHaveLength(53);
    }));

  it("draws the custom field action only while it is listened for, and closes on it", async () => {
    await inBoth(PAIR, async (page) => {
      const onCustomField = vi.fn();
      const props = { properties: PROPERTIES, onSelect: () => {} };
      await page.mount({ ...props, defaultOpen: true });
      expect(all("button", "Custom field")).toEqual([]);
      await page.set({ ...props, onCustomField });
      await page.step(() => press(one("button", "Custom field")));
      expect(onCustomField.mock.calls).toEqual([[]]);
      expect(all("dialog")).toEqual([]);
      // Nothing had the focus as it opened by itself; opened by its button,
      // the focus goes back there.
      await page.step(() => press(trigger()));
      await page.step(() => press(one("button", "Custom field")));
      expect(document.activeElement).toBe(trigger());
    });
    // As an app writes it: the action, then the picker closed.
    const heard: unknown[] = [];
    await mountVue(() =>
      h(KozmosPropertyPicker, {
        properties: PROPERTIES.slice(0, 3),
        defaultOpen: true,
        onCustomField: () => heard.push("custom"),
        "onUpdate:open": (next) => heard.push(next),
      }),
    );
    await press(one("button", "Custom field"));
    expect(heard).toEqual(["custom", false]);
  });

  it("takes the product's words", () =>
    inBoth(PAIR, async (page) => {
      await page.mount({
        properties: BOOTH,
        onSelect: () => {},
        onCustomField: () => {},
        defaultOpen: true,
        label: "Alan ekle",
        searchLabel: "Özellik ara",
        searchPlaceholder: "Ara",
        clearSearchLabel: "Temizle",
        suggestedLabel: "Önerilen",
        othersLabel: "Diğer",
        listLabel: "Özellikler",
        emptyTitle: "Eşleşen yok",
        customFieldLabel: "Özel alan",
      });
      expect(nameOf(one("dialog"))).toBe("Alan ekle");
      expect(nameOf(search())).toBe("Özellik ara");
      expect(search().placeholder).toBe("Ara");
      expect(all("tab").map(nameOf)).toEqual(["Önerilen", "Diğer"]);
      expect(all("button", "Özel alan")).toHaveLength(1);
      await page.step(() => type("has"));
      expect(all("listbox", "Özellikler")).toHaveLength(1);
      expect(all("group").map(nameOf)).toEqual(["Önerilen", "Diğer"]);
      expect(all("button", "Temizle")).toHaveLength(1);
      await page.step(() => type("zzz"));
      expect(withText("Eşleşen yok")).toHaveLength(1);
    }));

  it("is controlled through open", () =>
    inBoth(PAIR, async (page) => {
      const onOpenChange = vi.fn();
      const held = { properties: PROPERTIES, onSelect: () => {}, onOpenChange };
      await page.mount({ ...held, open: false });
      await page.step(() => press(trigger()));
      expect(onOpenChange.mock.calls).toEqual([[true]]);
      expect(all("dialog")).toEqual([]);
      await page.set({ ...held, open: true });
      expect(all("dialog")).toHaveLength(1);
      await page.step(() => keyboard("Escape"));
      expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
      expect(all("dialog")).toHaveLength(1);
    }));

  it("does not open while disabled", () =>
    inBoth(PAIR, async (page) => {
      await page.mount({
        properties: PROPERTIES,
        onSelect: () => {},
        disabled: true,
      });
      expect((trigger() as HTMLButtonElement).disabled).toBe(true);
      await page.step(() => trigger().click());
      expect(all("dialog")).toEqual([]);
    }));
});
