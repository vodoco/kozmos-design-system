// The guard on the Storybooks' React pin (apps/docs/.storybook/pinned-react.ts).
// The pin gives Storybook's `resolvedReact`, a preset field Storybook uses
// inside and does not document, so an upgrade could stop it applying and
// let a build draw with whatever React pnpm's hidden hoist holds. Each check
// that loads a Storybook page reads, in the page, the react-dom that names
// itself to the devtools hook as it loads: scripts/audit-storybook.mjs holds
// React's to the react-dom apps/docs resolves, and
// scripts/check-storybook-vue-smoke.mjs holds Vue's stories to none, as every
// part there is Vue's own.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const fromDocs = createRequire(
  fileURLToPath(new URL("../../apps/docs/package.json", import.meta.url)),
);

/** The renderer React's Storybook must draw with: apps/docs's react-dom. */
export const PINNED_RENDERER = `react-dom@${fromDocs("react-dom/package.json").version}`;

/**
 * Before any of the page's scripts, a devtools hook that records each
 * renderer naming itself, as React DOM does when it loads.
 */
export async function recordRenderers(page) {
  await page.addInitScript(() => {
    const renderers = [];
    window.__kozmosRenderers = renderers;
    window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
      isDisabled: false,
      supportsFiber: true,
      renderers: new Map(),
      inject(internals) {
        renderers.push(`${internals.rendererPackageName}@${internals.version}`);
        return renderers.length;
      },
      onScheduleFiberRoot() {},
      onCommitFiberRoot() {},
      onCommitFiberUnmount() {},
      onPostCommitFiberRoot() {},
      checkDCE() {},
    };
  });
}

/** The renderers the page recorded so far. */
export const renderersIn = (page) =>
  page.evaluate(() => window.__kozmosRenderers ?? []);

/** Fails unless every renderer seen is the pinned one, and one was seen. */
export function assertPinnedReact(seen, storybook) {
  const renderers = [...new Set(seen)];
  assert.deepEqual(
    renderers,
    [PINNED_RENDERER],
    `${storybook} draws with ${renderers.join(", ") || "no react-dom"}, not apps/docs's ${PINNED_RENDERER}: the React pin (apps/docs/.storybook/pinned-react.ts, Storybook's resolvedReact) no longer applies`,
  );
  return `${storybook} draws with ${PINNED_RENDERER}, apps/docs's`;
}

/**
 * Fails when a story loaded a React renderer: a part of `@kozmos-ds/vue` that
 * draws with React needs it installed, and none may. `seen` is each story's
 * id and what it recorded. That the hook records at all is React's audit's to
 * prove, which fails when it sees none.
 */
export function assertNoReact(seen, storybook) {
  const drawn = seen.filter(([, renderers]) => renderers.length > 0);
  assert.deepEqual(
    drawn,
    [],
    `${storybook} draws ${drawn.length} stories with React; every part there is Vue's own`,
  );
  return `${storybook} draws with no React`;
}
