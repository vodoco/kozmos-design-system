import {
  cloneVNode,
  Comment,
  type Component,
  Fragment,
  h,
  isVNode,
  Text,
  type VNode,
} from "vue";

/**
 * A VNode an app keeps and gives a part in a prop, as one to mount now: a
 * copy no element is known for (GAP-586). Vue marks a VNode it has mounted
 * with its element, and on a page the server drew it takes a component's
 * marked VNode over (hydrates it) instead of drawing it: an icon kept in an
 * app's data was in a list the first time it opened, and never again. A
 * component that returns the kept VNode does the same; a copy does not.
 */
export function keptNode(node: VNode): VNode {
  const copy = cloneVNode(node);
  copy.el = null;
  return copy;
}

/** An icon an app gives in a prop: a Vue component, or a VNode it keeps. */
export const keptIcon = (icon: Component | VNode): VNode =>
  isVNode(icon) ? keptNode(icon) : h(icon);

/**
 * A slot's nodes, or undefined when it draws nothing but comments: where
 * React tests a node prop for truth (`actions ? … : children`), a Vue part
 * tests the slot for something drawn, as `v-if` leaves a comment behind.
 */
export function drawn(nodes: VNode[] | undefined): VNode[] | undefined {
  return nodes?.some((node) => !isVNode(node) || node.type !== Comment)
    ? nodes
    : undefined;
}

/**
 * Whether a slot draws anything at all, however deep: React's node prop that
 * is not `null`, `undefined` or a boolean. A comment (what `v-if` leaves), an
 * empty string and a fragment of nothing else draw nothing.
 */
export const drawsSomething = (nodes: VNode[] | undefined): boolean =>
  (nodes ?? []).some((node) =>
    !isVNode(node)
      ? node != null && (node as unknown) !== false
      : node.type === Comment
        ? false
        : node.type === Fragment
          ? drawsSomething(node.children as VNode[])
          : node.type === Text
            ? String(node.children) !== ""
            : true,
  );
