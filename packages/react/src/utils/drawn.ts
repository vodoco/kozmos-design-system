import * as React from "react";

/**
 * Whether a node prop draws anything at all, however deep: `null`,
 * `undefined`, a boolean (what `condition && …` leaves), an empty string and
 * a fragment of nothing else draw nothing. `React.Children.count` counts
 * some of them. Vue's parts ask the same of a slot (its `drawsSomething`).
 */
export const drawsSomething = (node: React.ReactNode): boolean =>
  React.Children.toArray(node).some((child) =>
    React.isValidElement<{ children?: React.ReactNode }>(child) &&
    child.type === React.Fragment
      ? drawsSomething(child.props.children)
      : child !== "",
  );
