import { Comment, Fragment, isVNode, Text, type VNode } from "vue";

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
