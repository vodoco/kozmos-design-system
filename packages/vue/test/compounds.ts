import { h, type Component, type VNode } from "vue";
import * as Bridge from "../src/react-bridge/index";

/**
 * The bridge's exports that draw only inside their compound, as their React
 * parts do (GAP-230): each with the compound it is drawn in, whole, and
 * the element it draws there. `src/react-bridge/Compounds.spec.ts` draws
 * each, and `Listeners.spec.ts` lists them beside the parts that draw
 * alone, so no export is left out of either.
 */
export interface InACompound {
  /** The compound, drawn whole and open. */
  render: () => VNode;
  /** The element the part draws in it. */
  drawn: string;
}

const B = Bridge as unknown as Record<string, Component>;
/** A bridged part, by its name after `Kozmos`, with its props and slot. */
const part = (
  name: string,
  props: Record<string, unknown> = {},
  ...children: (VNode | string)[]
) => h(B[`Kozmos${name}`], props, children.length ? () => children : undefined);

export const IN_A_COMPOUND: Record<string, InACompound> = {};
