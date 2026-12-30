// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { version as reactVersion } from "react";
import * as KozmosReact from "@kozmos-ds/react";
import * as KozmosReactDashboard from "@kozmos-ds/react/dashboard";
import { h, ref, type VNode } from "vue";
import {
  KozmosInput,
  KozmosMultiSelect,
  KozmosNumberInput,
  KozmosSelect,
  KozmosSelectContent,
  KozmosSelectItem,
  KozmosSelectTrigger,
  KozmosSelectValue,
  KozmosStack,
} from "../../src/index";
import {
  DEFAULT_OPENING_HOURS,
  KozmosKeyValueList,
  KozmosOpeningHoursEditor,
  KozmosPropertyField,
  KozmosRatingEditor,
  type KozmosKeyValueRow,
} from "../../src/dashboard/index";
import {
  all,
  inBoth,
  input,
  keyboard,
  nameOf,
  one,
  tabStops,
  withText,
  type Inside,
  type Pair,
} from "./dashboard";
import {
  body,
  e,
  mountReact,
  mountVue,
  press,
  settle,
  useOverlayPage,
} from "./overlays";

/**
 * PropertyField's stories, which React draws by hand, drawn in both, and
 * React's own tests (PropertyField.test.tsx), run on both: a group named by
 * its caption, a red trash button by keyboard, an info button that opens
 * what the property is, neither drawn unless asked for, and both named in
 * the product's words.
 */
const PAIR: Pair = {
  react: KozmosReactDashboard.PropertyField,
  vue: KozmosPropertyField,
  nodes: ["info"],
};
const INFO = "How many people the space holds.";
const FIELD: Inside = {
  react: () => e(KozmosReact.Input, { "aria-label": "Capacity value" }),
  vue: () => h(KozmosInput, { "aria-label": "Capacity value" }),
};

const occupancy = [
  { value: "available", label: "Available" },
  { value: "occupied", label: "Occupied" },
  { value: "underConstruction", label: "Under construction" },
  { value: "temporarilyClosed", label: "Temporarily closed" },
];
const restrictions = [
  { value: "invite-only", label: "Invite only" },
  { value: "membership-required", label: "Membership required" },
  { value: "booking-required", label: "Booking required" },
  { value: "ticket-required", label: "Ticket required" },
];
const nothing = () => {};

const reactSelect = (props: Record<string, unknown>) =>
  e(
    KozmosReact.Select,
    props,
    e(
      KozmosReact.SelectTrigger,
      { "aria-label": "Occupancy Status" },
      e(KozmosReact.SelectValue),
    ),
    e(
      KozmosReact.SelectContent,
      null,
      occupancy.map((option) =>
        e(
          KozmosReact.SelectItem,
          { key: option.value, value: option.value },
          option.label,
        ),
      ),
    ),
  );
const vueSelect = (props: Record<string, unknown>) =>
  h(KozmosSelect, props, () => [
    h(KozmosSelectTrigger, { "aria-label": "Occupancy Status" }, () =>
      h(KozmosSelectValue),
    ),
    h(KozmosSelectContent, null, () =>
      occupancy.map((option) =>
        h(
          KozmosSelectItem,
          { key: option.value, value: option.value },
          () => option.label,
        ),
      ),
    ),
  ]);
const reactField = (
  name: string,
  props: Record<string, unknown>,
  child: React.ReactNode,
) =>
  e(KozmosReactDashboard.PropertyField, { key: name, name, ...props }, child);
const vueField = (
  name: string,
  props: Record<string, unknown>,
  child: () => VNode,
  info?: string,
) =>
  h(
    KozmosPropertyField,
    { name, ...props },
    { default: child, ...(info ? { info: () => info } : {}) },
  );
const ROWS: KozmosKeyValueRow[] = [
  { id: "a", name: "vendor", type: "text", value: "", mixed: true },
  { id: "b", name: "floors", type: "number", value: null, mixed: true },
];

describe("KozmosPropertyField draws what React's PropertyField draws", () => {
  useOverlayPage();

  it("Default: an integer, an enum and an array in their frames", async () => {
    const drawn = await mountReact(() =>
      e(KozmosReact.Stack, { gap: 3 }, [
        reactField(
          "Capacity",
          { info: INFO, onRemove: nothing },
          e(KozmosReact.NumberInput, {
            "aria-label": "Capacity",
            defaultValue: 120,
            min: 0,
          }),
        ),
        reactField(
          "Occupancy Status",
          { onRemove: nothing },
          reactSelect({ defaultValue: "underConstruction" }),
        ),
        reactField(
          "Access Restrictions",
          { onRemove: nothing },
          e(KozmosReact.MultiSelect, {
            "aria-label": "Access Restrictions",
            options: restrictions,
            defaultValue: ["invite-only", "booking-required"],
          }),
        ),
      ]),
    );
    expect(drawn).toContain("Under construction");
    expect(
      await mountVue(() =>
        h(KozmosStack, { gap: 3 }, () => [
          vueField(
            "Capacity",
            { onRemove: nothing },
            () =>
              h(KozmosNumberInput, {
                "aria-label": "Capacity",
                defaultValue: 120,
                min: 0,
              }),
            INFO,
          ),
          vueField("Occupancy Status", { onRemove: nothing }, () =>
            vueSelect({ defaultValue: "underConstruction" }),
          ),
          vueField("Access Restrictions", { onRemove: nothing }, () =>
            h(KozmosMultiSelect, {
              "aria-label": "Access Restrictions",
              options: restrictions,
              defaultValue: ["invite-only", "booking-required"],
            }),
          ),
        ]),
      ),
    ).toBe(drawn);
  });

  it("MultiSelection: every editor holding several values", async () => {
    const rating = { rating: null, max: 5, count: null };
    const mixed = { rating: true, count: true };
    const drawn = await mountReact(() =>
      e(KozmosReact.Stack, { gap: 3 }, [
        reactField(
          "Description",
          {},
          e(KozmosReact.Input, { "aria-label": "Description", mixed: true }),
        ),
        reactField(
          "Capacity",
          {},
          e(KozmosReact.NumberInput, { "aria-label": "Capacity", mixed: true }),
        ),
        reactField("Occupancy Status", {}, reactSelect({ mixed: true })),
        reactField(
          "Opening Hours",
          {},
          e(KozmosReactDashboard.OpeningHoursEditor, {
            defaultValue: KozmosReactDashboard.DEFAULT_OPENING_HOURS,
            mixedDays: ["saturday", "sunday"],
          }),
        ),
        reactField(
          "Rating",
          {},
          e(KozmosReactDashboard.RatingEditor, { defaultValue: rating, mixed }),
        ),
        reactField(
          "Extra Data",
          {},
          e(KozmosReactDashboard.KeyValueList, { defaultValue: ROWS }),
        ),
      ]),
    );
    expect(drawn.match(/Multiple values/g)!.length).toBeGreaterThan(6);
    // React 18 writes a mixed field's undefined value as `value=""`, where
    // React 19 and Vue write nothing, and the field is empty either way: on
    // React 18 alone the two are read without it.
    const alike = (html: string) =>
      reactVersion.startsWith("18.")
        ? html.replace(/(<input\b[^>]* data-mixed[^>]*) value(?=[ >])/g, "$1")
        : html;
    const vue = alike(
      await mountVue(() =>
        h(KozmosStack, { gap: 3 }, () => [
          vueField("Description", {}, () =>
            h(KozmosInput, { "aria-label": "Description", mixed: true }),
          ),
          vueField("Capacity", {}, () =>
            h(KozmosNumberInput, { "aria-label": "Capacity", mixed: true }),
          ),
          vueField("Occupancy Status", {}, () => vueSelect({ mixed: true })),
          vueField("Opening Hours", {}, () =>
            h(KozmosOpeningHoursEditor, {
              defaultValue: DEFAULT_OPENING_HOURS,
              mixedDays: ["saturday", "sunday"],
            }),
          ),
          vueField("Rating", {}, () =>
            h(KozmosRatingEditor, { defaultValue: rating, mixed }),
          ),
          vueField("Extra Data", {}, () =>
            h(KozmosKeyValueList, { defaultValue: ROWS }),
          ),
        ]),
      ),
    );
    expect(vue).toBe(alike(drawn));
  });

  it("is a group named by the property's caption", () =>
    inBoth(PAIR, async (page) => {
      await page.mount({ name: "Capacity" }, FIELD);
      const group = one("group", "Capacity");
      expect(group.contains(input("Capacity value"))).toBe(true);
      expect(withText("Capacity")).toHaveLength(1);
      // The caption follows the name.
      await page.set({ name: "Kapazität" });
      expect(all("group").map(nameOf)).toEqual(["Kapazität"]);
    }));

  it("removes the property from a red trash button named for it, by keyboard", async () => {
    await inBoth(PAIR, async (page) => {
      const onRemove = vi.fn();
      await page.mount({ name: "Capacity", onRemove }, FIELD);
      const remove = one("button", "Remove Capacity");
      // Kozmos's destructive tone (decision 61).
      expect(remove.classList.contains("kozmos-button-ghost")).toBe(true);
      expect(remove.getAttribute("style") ?? "").toMatch(/danger/);
      expect(tabStops()).toEqual([input("Capacity value"), remove]);
      remove.focus();
      await page.step(() => keyboard("Enter"));
      expect(onRemove).toHaveBeenCalledTimes(1);
    });
    // As an app writes it. It hears no argument, as `onRemove`'s type says;
    // React's passes its button's click event along.
    const heard = vi.fn();
    await mountVue(() =>
      h(KozmosPropertyField, { name: "Capacity", onRemove: heard }),
    );
    await press(one("button", "Remove Capacity"));
    expect(heard.mock.calls).toEqual([[]]);
  });

  it("draws no remove or info button unless asked", async () => {
    await inBoth(PAIR, async (page) => {
      await page.mount({ name: "Capacity" });
      expect(all("button")).toEqual([]);
    });
    // A slot that draws nothing is none, and each button comes and goes with
    // what asks for it.
    const about = ref("");
    const removable = ref(false);
    await mountVue(() =>
      h(
        KozmosPropertyField,
        {
          name: "Capacity",
          ...(removable.value ? { onRemove: nothing } : {}),
        },
        { info: () => (about.value ? about.value : []) },
      ),
    );
    expect(all("button")).toEqual([]);
    about.value = INFO;
    removable.value = true;
    await settle();
    expect(all("button").map(nameOf)).toEqual([
      "About Capacity",
      "Remove Capacity",
    ]);
    about.value = "";
    removable.value = false;
    await settle();
    expect(all("button")).toEqual([]);
  });

  it("opens what the property is from a named info button, and closes it", () =>
    inBoth(PAIR, async (page) => {
      await page.mount({ name: "Capacity", info: INFO }, FIELD);
      const info = one("button", "About Capacity");
      expect(info.getAttribute("aria-expanded")).toBe("false");
      expect(withText(INFO)).toEqual([]);
      info.focus();
      await page.step(() => keyboard("Enter"));
      expect(withText(INFO)).toHaveLength(1);
      expect(info.getAttribute("aria-expanded")).toBe("true");
      await page.step(() => keyboard("Escape"));
      expect(withText(INFO)).toEqual([]);
      expect(document.activeElement).toBe(info);
    }));

  it("takes the buttons' names in the product's words", () =>
    inBoth(PAIR, async (page) => {
      await page.mount({
        name: "Kapazität",
        info: "…",
        infoLabel: "Über Kapazität",
        onRemove: nothing,
        removeLabel: "Kapazität entfernen",
      });
      expect(all("button").map(nameOf)).toEqual([
        "Über Kapazität",
        "Kapazität entfernen",
      ]);
    }));

  it("draws nothing but the frame around an empty field", async () => {
    const drawn = await mountReact(() =>
      e(KozmosReactDashboard.PropertyField, { name: "Capacity" }),
    );
    await mountVue(() => h(KozmosPropertyField, { name: "Capacity" }));
    expect(body()).toBe(drawn);
  });
});
