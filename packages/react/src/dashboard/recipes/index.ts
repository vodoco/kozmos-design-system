/**
 * What the Dashboard modules (decision 183) do that needs no framework: how
 * a page is covered, a rating checked, a value converted and a week's hours
 * read, with what each says of it. React's modules import them by path;
 * `@kozmos-ds/vue/dashboard` builds them in through its
 * `#kozmos-dashboard-recipes` alias, so both do one thing from one source. A
 * default a prop is written with stays in the part, where the docs read it.
 *
 * Beside the modules, not in `src/recipes`: that folder is the main entry's.
 * A Dashboard module's import that leaves `src/dashboard` becomes an import
 * of `@kozmos-ds/react` (vite.dashboard.config.mts), so the main entry would
 * have to export these, and an SDK or Core product would ship them.
 *
 * Nothing here imports React or renders (`recipes.framework-free.test.ts`).
 */
export * from "./brand-loader";
export * from "./image-field";
export * from "./key-value-list";
export * from "./map-edit-toolbar";
export * from "./opening-hours-editor";
export * from "./property-field";
export * from "./property-picker";
export * from "./rating-editor";
