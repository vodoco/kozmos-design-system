import { defineConfig } from "vite";

/**
 * The page's own libraries, bundled before the first test opens it. Left to
 * find them, Vite bundles each as the page asks for it, and then loads the page
 * again under the tests that are reading it. Each run keeps its own copies, so
 * three can start side by side.
 */
export default defineConfig(({ mode }) => ({
  cacheDir: `../../node_modules/.vite/${mode}`,
  optimizeDeps: {
    include: ["react", "react/jsx-dev-runtime", "react-dom/client", "vue"],
  },
}));
