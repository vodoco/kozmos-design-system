/**
 * `@kozmos-ds/vue/dashboard`: Pointr Cloud's Dashboard modules for Vue
 * (decision 183), an entry of their own, so an app that imports only
 * `@kozmos-ds/vue` carries none of them. Each draws the element React's
 * module of `@kozmos-ds/react/dashboard` draws, and the core parts it uses
 * are the main entry's own modules, never copies.
 *
 * Their stylesheet is `@kozmos-ds/styles/dashboard.css`, React's too, loaded
 * after `@kozmos-ds/styles/style.css`:
 *
 *   import "@kozmos-ds/styles/style.css";
 *   import "@kozmos-ds/styles/dashboard.css";
 *
 * PORTING.md says what a module brings with it.
 */
export { KozmosBrandLoader } from "./BrandLoader/BrandLoader";
