import type { Component, VNode } from "vue";

/**
 * A product's own mark for a location state, in `location-icons`: a VNode
 * (`h(Walking)`), or a component (an icon from `@kozmos-ds/icons/vue`),
 * drawn in the control's colour, where React's takes a ReactNode.
 */
export type KozmosLocationIcon = VNode | Component;
