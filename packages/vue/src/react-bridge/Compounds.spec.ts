// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { h, nextTick, ref } from "vue";
import * as Bridge from "./index";
import {
  $,
  $$,
  eventually,
  mount,
  settle,
  until,
} from "../../test/react-bridge-harness";

// The parts made of parts, through the bridge (GAP-230, decision 172). A
// wrapper in another wrapper's slot is drawn in that one's React tree, by a
// portal into its own box, where the React part draws the slot: so it finds
// the context its compound gives it, as a React child does. Before, each
// wrapper was a React root of its own, and an item inside its group (a
// KozmosRadioGroupItem in its KozmosRadioGroup, since ported to Vue) threw:
// it could not find its group. Every part that drew only inside its
// compound (Accordion's, Tabs' and Toast's) is native now: the bridge
// exports none, and Listeners.spec.ts mounts every export alone.

describe("a compound is one React tree", () => {
  // A map overlay's React tree, its slot holding bridged parts: each is
  // drawn in that tree, and Vue's own state still drives it.
  it("v-model of a part in another's tree: the part's own model", async () => {
    const stepFree = ref(false);
    mount(() =>
      h(Bridge.KozmosMapOverlay, null, () => [
        h(Bridge.KozmosMapControlsGroup, {
          label: "Map controls",
          stepFree: stepFree.value,
          "onUpdate:stepFree": (value: boolean) => (stepFree.value = value),
        }),
      ]),
    );
    const toggle = await until(() => $("button[aria-pressed]"));
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    toggle.click();
    await eventually(() => expect(stepFree.value).toBe(true));
    await eventually(() =>
      expect($("button[aria-pressed]")!.getAttribute("aria-pressed")).toBe(
        "true",
      ),
    );
  });

  it("a listener on a part of a compound runs once, given the native event", async () => {
    const click = vi.fn();
    mount(() =>
      h(Bridge.KozmosMapOverlay, null, () => [
        h(
          Bridge.KozmosMapControlButton,
          { label: "Desk 4", onClick: click },
          { icon: () => "B" },
        ),
      ]),
    );
    const pin = await until(() => $('[aria-label="Desk 4"]'));
    pin.click();
    await settle();
    expect(click).toHaveBeenCalledTimes(1);
    expect(click.mock.calls[0][0]).toBeInstanceOf(MouseEvent);
  });

  it("a part leaves its compound's tree when Vue takes it away", async () => {
    const shown = ref(true);
    const pin = (value: string) =>
      h(
        Bridge.KozmosMapControlButton,
        { label: `Desk ${value}` },
        { icon: () => "B" },
      );
    mount(() =>
      h(Bridge.KozmosMapOverlay, null, () => [
        pin("1"),
        shown.value ? pin("2") : null,
        pin("3"),
      ]),
    );
    const pins = () => $$("button[aria-label^='Desk']");
    const third = await until(() => pins()[2]);
    shown.value = false;
    await nextTick();
    await eventually(() =>
      expect(pins().map((pin) => pin.getAttribute("aria-label"))).toEqual([
        "Desk 1",
        "Desk 3",
      ]),
    );
    // The pin after it is the one it was: not drawn again.
    expect(pins()[1]).toBe(third);
  });
});
