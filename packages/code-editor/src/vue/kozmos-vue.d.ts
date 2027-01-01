// The two parts the editor draws with, for the build alone: it may run before
// Kozmos for Vue's own, whose types are not there yet. `pnpm typecheck` leaves
// this file out (tsconfig.test.json) and holds the editor to the real ones.
declare module "@kozmos-ds/vue" {
  import type { Component } from "vue";
  export const KozmosButton: Component;
  export const KozmosFieldWrapper: Component;
}
