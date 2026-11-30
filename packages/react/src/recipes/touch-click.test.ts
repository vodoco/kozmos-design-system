import { afterEach, describe, expect, it, vi } from "vitest";
import { holdTouchClicks, touchClicksHeld } from "./touch-click";

/**
 * GAP-315: while any layer is open, the page's root element holds one click
 * listener, which makes mobile WebKit fire the click a tap outside a layer
 * is dismissed on. Counted across layers; each release counts once.
 */
describe("holdTouchClicks", () => {
  afterEach(() => vi.restoreAllMocks());

  it("holds one listener on the root element while any hold is open", () => {
    const add = vi.spyOn(document.documentElement, "addEventListener");
    const remove = vi.spyOn(document.documentElement, "removeEventListener");
    const first = holdTouchClicks(document);
    const second = holdTouchClicks(document);
    expect(touchClicksHeld(document)).toBe(true);
    expect(add).toHaveBeenCalledTimes(1);
    expect(add.mock.calls[0][0]).toBe("click");
    first();
    first();
    expect(touchClicksHeld(document)).toBe(true);
    expect(remove).not.toHaveBeenCalled();
    second();
    expect(touchClicksHeld(document)).toBe(false);
    expect(remove).toHaveBeenCalledTimes(1);
    expect(remove.mock.calls[0][1]).toBe(add.mock.calls[0][1]);
  });

  it("holds nothing without a document", () => {
    expect(() => holdTouchClicks(undefined)()).not.toThrow();
  });
});
