import * as React from "react";
import type { Child, Element } from "../draw";

/** What the framework ties to an element of the chart. */
export type Parts = Partial<
  Record<NonNullable<Element["part"]>, Record<string, unknown>>
>;

const named = (attrs: Element["attrs"] = {}) => {
  const { tabindex, "stroke-width": strokeWidth, ...rest } = attrs;
  return {
    ...rest,
    ...(tabindex === undefined ? {} : { tabIndex: tabindex }),
    ...(strokeWidth === undefined ? {} : { strokeWidth }),
  };
};

/** `inset-inline-start` as React writes it; a custom property as it is. */
const styled = (style: Element["style"]) =>
  style &&
  (Object.fromEntries(
    Object.entries(style).map(([name, value]) => [
      name.startsWith("--")
        ? name
        : name.replace(/-([a-z])/g, (_, letter: string) =>
            letter.toUpperCase(),
          ),
      value,
    ]),
  ) as React.CSSProperties);

/** A chart's elements as React's. */
export function toReact(
  child: Child,
  parts: Parts = {},
  slots: Record<string, React.ReactNode> = {},
): React.ReactNode {
  if (child === undefined || typeof child === "string") return child;
  if ("slot" in child) return slots[child.slot];
  const { tag, class: className, style, attrs, part, children = [] } = child;
  return React.createElement(
    tag,
    {
      ...named(attrs),
      ...(className ? { className } : {}),
      ...(style ? { style: styled(style) } : {}),
      ...(part ? parts[part] : {}),
    },
    ...children.map((one) => toReact(one, parts, slots)),
  );
}
