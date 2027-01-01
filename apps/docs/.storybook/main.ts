import type { StorybookConfig } from "@storybook/react-vite";
import { dirname, join, resolve } from "path";
import { resolvedReact, type PinsReact } from "./pinned-react";

function getAbsolutePath(value: string): any {
  return dirname(require.resolve(join(value, "package.json")));
}

const config: StorybookConfig & PinsReact = {
  // The stories draw with apps/docs's React, never the hoist's
  // (./pinned-react.ts).
  resolvedReact,
  stories: [
    "../src/**/*.mdx",
    "../stories/**/*.mdx",
    "../src/**/*.stories.@(js|jsx|mjs|ts|tsx)",
    "../stories/**/*.stories.@(js|jsx|mjs|ts|tsx)",
    "../../../packages/react/src/**/*.stories.@(js|jsx|mjs|ts|tsx)",
    "../../../packages/react/src/**/*.mdx",
  ],
  // SpriteIcon's story draws from a small atlas cut from Pointr's published
  // 10.17.0 light sprite (GAP-150), served beside the stories, so its
  // picture never waits on the network.
  staticDirs: [{ from: "../src/sprite-fixture", to: "/sprite-fixture" }],
  addons: [
    getAbsolutePath("@storybook/addon-links"),
    getAbsolutePath("@storybook/addon-essentials"),
    getAbsolutePath("@storybook/addon-interactions"),
    getAbsolutePath("@storybook/addon-a11y"),
    getAbsolutePath("storybook-addon-performance"),
  ],
  framework: {
    name: getAbsolutePath("@storybook/react-vite"),
    options: {},
  },
  docs: {
    autodocs: "tag",
  },
  typescript: {
    reactDocgen: "react-docgen-typescript",
    reactDocgenTypescriptOptions: {
      compilerOptions: {
        allowSyntheticDefaultImports: true,
        esModuleInterop: true,
      },
      // A part's own props. A part that takes every HTML attribute would list
      // some 270 of React's before its page goes on.
      propFilter: (prop) =>
        !prop.parent?.fileName.includes("node_modules/@types/react/"),
    },
  },
  // React's catalogue alone: Vue's stories are a Storybook of their own
  // (../.storybook-vue), published beside this one at storybook/vue/.
  async viteFinal(config) {
    // Component stories import source files directly. Public imports in the
    // decorator and composed examples must share those same React contexts.
    // Keep stylesheet subpaths built; installed-package fixtures independently
    // verify the published JS/declaration graph.
    config.resolve = config.resolve || {};
    const aliases = config.resolve.alias || [];
    config.resolve.alias = [
      {
        find: /^@kozmos-ds\/react$/,
        replacement: resolve(__dirname, "../../../packages/react/src/index.ts"),
      },
      // The Dashboard modules' entry (decision 183), from source as the main
      // entry is, so its parts share the stories' React contexts too.
      {
        find: /^@kozmos-ds\/react\/dashboard$/,
        replacement: resolve(
          __dirname,
          "../../../packages/react/src/dashboard/index.ts",
        ),
      },
      ...(Array.isArray(aliases)
        ? aliases
        : Object.entries(aliases).map(([find, replacement]) => ({
            find,
            replacement,
          }))),
    ];
    config.server = config.server || {};
    config.server.fs = config.server.fs || {};
    // Allow serving files from one level up to the project root
    // apps/docs -> apps -> root
    config.server.fs.allow = ["../.."];

    // Physically force Vite to pre-compile the entire dependency graph instantly
    // bypassing the 2-minute 5-10x esbuild cache thrashing sequence natively.
    config.optimizeDeps = config.optimizeDeps || {};
    config.optimizeDeps.include = [
      ...(config.optimizeDeps.include || []),
      "@mdx-js/react",
      "@storybook/blocks",
      "@storybook/react",
      "@storybook/test",
      "@storybook/components",
      "@storybook/theming",
      "@storybook/manager-api",
      "react",
      "react-dom",
      // @kozmos-ds/icons is a linked workspace package, and Vite excludes
      // linked packages from dependency pre-bundling. Left out, the dev server
      // transforms the package's single 769 KB module on demand before any
      // story can render. lucide-react is fast here for exactly this reason:
      // it arrives from node_modules and Vite pre-bundles it once with esbuild.
      "@kozmos-ds/icons",
    ];

    return config;
  },
};
export default config;
