import { describe, expect, it } from "vitest";
import { ref } from "vue";
import { cutoutTarget } from "./Backdrop";

/** What the shared cut-out reads from a target: an item, or `{ current }`. */
const read = (item: unknown) =>
  item && typeof item === "object" && "current" in item
    ? (item as { current: unknown }).current
    : item;

// GAP-189: `target` is read as the element it names, each time the cut-out
// is drawn, so a template ref filled later is lit.
describe("KozmosBackdrop's target", () => {
  const element = { nodeType: 1, getBoundingClientRect: () => ({}) };

  it("passes an element, a React ref object, a rect, a virtual element and nothing on", () => {
    const reactRef = { current: element };
    const rect = { top: 1, left: 2, width: 3, height: 4 };
    const virtual = { getBoundingClientRect: () => rect };
    for (const target of [element, reactRef, rect, virtual, null, undefined])
      expect(cutoutTarget(target)).toBe(target);
  });

  it("lights a component by its element: a template ref on one is its instance", () => {
    expect(read(cutoutTarget({ $el: element, $props: {} }))).toBe(element);
    expect(read(cutoutTarget({ $el: null }))).toBeNull();
    // A component whose first node is no element (a fragment's text) has none.
    expect(read(cutoutTarget({ $el: { nodeType: 3 } }))).toBeNull();
  });

  it("reads a ref() as it stands, and every item of a list", () => {
    const later = ref<unknown>(null);
    const target = cutoutTarget(later);
    expect(read(target)).toBeNull();
    later.value = { $el: element };
    expect(read(target)).toBe(element);
    const list = cutoutTarget([ref({ $el: element }), element, null]);
    expect((list as unknown[]).map(read)).toEqual([element, element, null]);
  });
});
