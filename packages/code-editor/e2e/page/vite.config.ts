import { defineConfig } from "vite";

/** The page's own libraries, bundled before the first test opens it, a copy to each run. */
export default defineConfig(({ mode }) => ({
  cacheDir: `../../node_modules/.vite/${mode}`,
  // Kozmos for React and for Vue resolve their framework from their own folders.
  resolve: { dedupe: ["react", "react-dom", "vue"] },
  optimizeDeps: {
    include: [
      "@kozmos-ds/react",
      "@kozmos-ds/vue",
      "react",
      "react/jsx-dev-runtime",
      "react-dom/client",
      "vue",
    ],
  },
}));
