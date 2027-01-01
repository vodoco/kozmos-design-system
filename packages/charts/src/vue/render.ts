import { h, type VNodeArrayChildren } from "vue";
import type { Child, Element } from "../draw";

/** What the component ties to an element of the chart. */
export type Parts = Partial<
  Record<NonNullable<Element["part"]>, Record<string, unknown>>
>;

/** A chart's elements as Vue's. */
export function toVue(
  child: Child,
  parts: Parts = {},
  slots: Record<string, (() => VNodeArrayChildren) | undefined> = {},
): VNodeArrayChildren[number] {
  if (child === undefined || typeof child === "string") return child;
  if ("slot" in child) return slots[child.slot]?.();
  const { tag, class: name, style, attrs, part, children = [] } = child;
  return h(
    tag,
    {
      ...attrs,
      ...(name ? { class: name } : {}),
      ...(style ? { style } : {}),
      ...(part ? parts[part] : {}),
    },
    children.map((one) => toVue(one, parts, slots)),
  );
}
