// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { h, nextTick, ref } from "vue";
import {
  KozmosRouteOptionCard,
  KozmosWayfindingCard,
  KozmosWayfindingInputRow,
} from "../../test/bridged-parts";
import {
  $,
  $$,
  eventually,
  mount,
  settle,
  type,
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
// exports none, and Listeners.spec.ts mounts every export alone. The compound
// here is the specs' own since its port (Vue SDK S6): the wayfinding card,
// its input row and a route option, through the bridge's adapter
// (test/bridged-parts.ts).

/** A button, mounted as the bridge mounted it until its port (Vue SDK S6). */
const desk = (id: string) => ({
  option: {
    id,
    label: `Desk ${id}`,
    durationSeconds: 60,
    durationLabel: "1 min",
    distanceMetres: 50,
    distanceLabel: "50 m",
    preference: "quickest",
    selected: false,
    available: true,
  },
  onSelect: () => {},
});

describe("a compound is one React tree", () => {
  // A wayfinding card's React tree, its slot holding bridged parts: each is
  // drawn in that tree, and Vue's own state still drives it. A map overlay
  // holding map controls was the example until their port (Vue SDK S2).
  it("v-model of a part in another's tree: the part's own model", async () => {
    const origin = ref("Gat");
    mount(() =>
      h(KozmosWayfindingCard, null, () => [
        h(KozmosWayfindingInputRow, {
          originValue: origin.value,
          "onUpdate:originValue": (value: string) => (origin.value = value),
        }),
      ]),
    );
    const field = await until(() =>
      $<HTMLInputElement>('input[aria-label="Origin"]'),
    );
    expect(field.value).toBe("Gat");
    type(field, "Gate");
    await eventually(() => expect(origin.value).toBe("Gate"));
    await eventually(() =>
      expect($<HTMLInputElement>('input[aria-label="Origin"]')!.value).toBe(
        "Gate",
      ),
    );
  });

  it("a listener on a part of a compound runs once, given the native event", async () => {
    const click = vi.fn();
    mount(() =>
      h(KozmosWayfindingCard, null, () => [
        h(KozmosRouteOptionCard, { ...desk("4"), onClick: click }),
      ]),
    );
    const pin = await until(() => $('[data-route-id="4"]'));
    pin.click();
    await settle();
    expect(click).toHaveBeenCalledTimes(1);
    expect(click.mock.calls[0][0]).toBeInstanceOf(MouseEvent);
  });

  it("a part leaves its compound's tree when Vue takes it away", async () => {
    const shown = ref(true);
    const pin = (value: string) => h(KozmosRouteOptionCard, desk(value));
    mount(() =>
      h(KozmosWayfindingCard, null, () => [
        pin("1"),
        shown.value ? pin("2") : null,
        pin("3"),
      ]),
    );
    const pins = () => $$("button[data-route-id]");
    const third = await until(() => pins()[2]);
    shown.value = false;
    await nextTick();
    await eventually(() =>
      expect(pins().map((pin) => pin.getAttribute("data-route-id"))).toEqual([
        "1",
        "3",
      ]),
    );
    // The pin after it is the one it was: not drawn again.
    expect(pins()[1]).toBe(third);
  });
});
