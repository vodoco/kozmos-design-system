import type { Preview } from "@storybook/vue3";
import "../../../packages/styles/dist/style.css"; // The shared stylesheet (@kozmos-ds/styles), as Vue parts import it
// The charts' own sheet, which reads style.css's tokens: a package of its own.
import "../../../packages/charts/src/style.css";
// The code editor's, a package of its own too.
import "../../../packages/code-editor/src/style.css";
// The Dashboard modules' own sheet (@kozmos-ds/vue/dashboard, decision 183),
// after style.css as a consumer imports it.
import "../../../packages/styles/dist/dashboard.css";
// The story surface React's Storybook draws each story on, so a Vue story sits
// on the same themed canvas and the same padding as React's.
import "../.storybook/preview.css";
// From source, as the stories import @kozmos-ds/vue: one copy of the module,
// so the parts in a story find the provider this decorator gives them.
import { KozmosDesignConfigProvider } from "../../../packages/vue/src/index";

/**
 * React's toolbar, for Vue: every story is drawn inside a
 * KozmosDesignConfigProvider at the toolbar's theme and density, on the story
 * surface React's preview draws, as React's decorator draws each inside a
 * DesignConfigProvider with the same arguments: the same glass, shadow and
 * motion properties, glass filters and spotlight (GAP-291). A story gives no
 * provider of its own: a nested provider follows the system's theme, not the
 * toolbar's. The browser suites (scripts/check-vue-*.mjs) and the visual
 * review choose the theme and the density through these globals.
 */
const preview: Preview = {
  globalTypes: {
    theme: {
      description: "Kozmos component theme (tokens and canvas)",
      toolbar: {
        title: "Theme",
        icon: "paintbrush",
        dynamicTitle: true,
        items: [
          { value: "light", title: "Light" },
          { value: "dark", title: "Dark" },
        ],
      },
    },
    // Decision 82: compact is for pointer-first desktop tools such as Pointr
    // Cloud; touch, the default, is what products and the SDK draw. A kiosk
    // is touch drawn 1.8 times as large (decision 279).
    density: {
      description: "Kozmos control sizes",
      toolbar: {
        title: "Density",
        icon: "component",
        dynamicTitle: true,
        items: [
          { value: "touch", title: "Touch" },
          { value: "compact", title: "Compact" },
          { value: "kiosk", title: "Kiosk" },
        ],
      },
    },
  },
  initialGlobals: { theme: "light", density: "touch" },
  decorators: [
    (story, context) => ({
      components: { story, KozmosDesignConfigProvider },
      setup: () => ({
        theme: context.globals.theme === "dark" ? "dark" : "light",
        density: ["compact", "kiosk"].includes(context.globals.density)
          ? context.globals.density
          : "touch",
        layout: context.parameters.layout ?? "padded",
        viewMode: context.viewMode,
      }),
      template: `
        <KozmosDesignConfigProvider :theme="theme" :density="density">
          <main class="kozmos-story-surface" :data-layout="layout" :data-view-mode="viewMode">
            <story />
          </main>
        </KozmosDesignConfigProvider>`,
    }),
  ],
  parameters: {
    // A canvas paint selector is not a component theme. The Theme toolbar
    // changes both together, the provider's portal included.
    backgrounds: { disable: true },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
};

export default preview;
