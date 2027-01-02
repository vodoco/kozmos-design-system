import type { StorybookConfig } from "@storybook/vue3-vite";
import { dirname, join } from "path";
import { resolvedReact, type PinsReact } from "../.storybook/pinned-react";

function getAbsolutePath(value: string): any {
  return dirname(require.resolve(join(value, "package.json")));
}

const config: StorybookConfig & PinsReact = {
  // A React part drawn through the bridge would draw with apps/docs's React,
  // never the hoist's (../.storybook/pinned-react.ts).
  resolvedReact,
  stories: [
    "../../../packages/vue/src/**/*.stories.@(js|jsx|mjs|ts|tsx)",
    // The charts' and the code editor's, each a package of its own.
    "../stories-vue/**/*.stories.@(js|jsx|mjs|ts|tsx)",
  ],
  // SpriteIcon's story draws from the small atlas React's Storybook serves
  // (../.storybook/main.ts), cut from Pointr's published 10.17.0 light
  // sprite, so its picture never waits on the network.
  staticDirs: [{ from: "../src/sprite-fixture", to: "/sprite-fixture" }],
  addons: [
    getAbsolutePath("@storybook/addon-links"),
    getAbsolutePath("@storybook/addon-essentials"),
    getAbsolutePath("@storybook/addon-a11y"),
    getAbsolutePath("storybook-addon-performance"),
  ],
  framework: {
    name: getAbsolutePath("@storybook/vue3-vite"),
    options: {},
  },
  docs: {
    autodocs: "tag",
  },
  async viteFinal(config) {
    config.server = config.server || {};
    config.server.fs = config.server.fs || {};
    config.server.fs.allow = ["../.."];

    config.plugins = config.plugins || [];
    config.plugins.push({
      name: "storybook-composition-cors",
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const origin = req.headers.origin;
          const allowed = "http://localhost:6006";
          if (origin === allowed) {
            res.setHeader("Access-Control-Allow-Origin", allowed);
            res.setHeader("Access-Control-Allow-Credentials", "true");
            res.setHeader("Vary", "Origin");
            if (req.method === "OPTIONS") {
              res.setHeader(
                "Access-Control-Allow-Methods",
                "GET, HEAD, OPTIONS",
              );
              res.setHeader(
                "Access-Control-Allow-Headers",
                "Authorization, Content-Type",
              );
              res.statusCode = 204;
              res.end();
              return;
            }
          }
          next();
        });
      },
    });

    // The stories import packages/vue's source, which builds in the shared
    // recipes, and the Dashboard modules' own, through these aliases, as
    // packages/vue/vite.config.mts does.
    const react = join(__dirname, "../../../packages/react/src");
    const recipes = {
      "#kozmos-recipes": join(react, "recipes/index.ts"),
      "#kozmos-dashboard-recipes": join(react, "dashboard/recipes/index.ts"),
    };
    config.resolve = config.resolve || {};
    const alias = config.resolve.alias || {};
    config.resolve.alias = [
      ...(Array.isArray(alias)
        ? alias
        : Object.entries(alias).map(([find, replacement]) => ({
            find,
            replacement,
          }))),
      ...Object.entries(recipes).map(([find, replacement]) => ({
        find,
        replacement,
      })),
      // The code editor draws Kozmos for Vue's own field and buttons: the
      // source the stories draw, not a second copy from its dist, which would
      // know nothing of the theme and the density round it.
      {
        find: /^@kozmos-ds\/vue$/,
        replacement: join(__dirname, "../../../packages/vue/src/index.ts"),
      },
    ];

    // Dynamically inject the Vue parser into the solitary Storybook Vite bundler
    const vue = (await import("@vitejs/plugin-vue")).default;
    config.plugins = config.plugins || [];
    config.plugins.push(vue());

    return config;
  },
};
export default config;
