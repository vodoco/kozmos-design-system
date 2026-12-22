---
"@kozmos-ds/react": patch
---

AdaptiveMapShell's framework-free rules move into the package's shared `recipes` module (`recipes/adaptive-map-shell.ts`), which `@kozmos-ds/vue` builds its own map shell from, so the two run one implementation (Vue SDK S9): the detents and their heights, what the shell measures and when, where everything it places goes and what gives way, the insets and occlusions it reports, the sheet's drag, flick and keys, how it follows the on-screen keyboard, and each part's classes, attributes and styles. Nothing changes for a product: every export is as before, `dist/index.d.ts`, `index.d.mts` and `index.d.cts` are byte-identical to the base's (cmp), and the shell's tests pass unchanged. The published files gain `dist/esm/recipes/adaptive-map-shell.mjs`.
