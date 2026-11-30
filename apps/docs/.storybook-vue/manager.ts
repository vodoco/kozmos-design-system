import { addons } from "storybook/internal/manager-api";
import { create, themes } from "storybook/internal/theming";

/**
 * Vue's Storybook is published inside React's, at storybook/vue/
 * (.github/workflows/pages.yml), so its brand names it and links back up to
 * React's Storybook, the component reference. "../" is relative to this
 * manager's page, so it lands under any prefix, /kozmos-design-system/ on
 * Pages included; a local Storybook on 6007 has nothing there.
 *
 * Everything else is Storybook's default, as React's Storybook (which has no
 * manager config) draws it: the light or dark theme the system prefers, and
 * Storybook's favicon.
 */
addons.setConfig({
  theme: create({
    base: themes.normal.base,
    // Storybook draws a brand title as HTML: the second line says where the
    // link goes, so the brand is not mistaken for this Storybook's own root.
    brandTitle: "Kozmos for Vue<br><small>Back to React’s Storybook</small>",
    brandUrl: "../",
    brandTarget: "_self",
  }),
});
