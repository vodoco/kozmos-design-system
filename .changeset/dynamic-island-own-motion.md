---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": patch
---

**Breaking for callers that pass framer-motion props to DynamicIsland.** `DynamicIslandProps` now extends React's `HTMLAttributes<HTMLDivElement>` instead of framer-motion's `HTMLMotionProps<"div">`, so DynamicIsland no longer accepts framer-motion's props: `animate`, `initial`, `exit`, `transition`, `variants`, `whileHover`, `whileTap`, `drag` and its options, `layout`, `onTap`, `onPan`, `onHoverStart`, `onAnimationComplete` and the rest of `motion.div`'s. Remove them; DOM attributes, `className` and `style` work as before. `@kozmos-ds/react` no longer depends on `framer-motion` or `@emotion/is-prop-valid`.

**Reduced motion is now respected.** Under `prefers-reduced-motion: reduce`, or the design config's `motion: "reduced"`, the island changes size and content at once. framer-motion's default ignored both, so it always animated.

DynamicIsland moves with Kozmos's own motion instead of framer-motion (GAP-293). Its states, sizes and look are as before: compact 240 × 44, minimal 56 × 56, expanded the window less 32 up to 360 × 160, the first state drawn still. The island's width, height and corner move by the stylesheet's `.kozmos-dynamic-island` transition in the standard duration (280 ms) on the emphasised easing, the nearest tokens to framer's spring (stiffness 400, damping 30); each state's content enters and leaves by owned keyframes, kept drawn while it leaves by Radix's Presence (compact and minimal grow from 80 % and 50 % in the quick duration, 150 ms for framer's 200; expanded rises 8 px for framer's 10, in the standard duration after a quick pause, 150 ms for framer's 100). `DynamicIsland` alone costs an app about 10.7 KB gzipped with its dependencies, down from 46.3. `@kozmos-ds/styles`' stylesheet gains the island's transition and keyframes.
