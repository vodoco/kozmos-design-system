/**
 * The density each Kozmos root and portal of one story should carry, for
 * check-vue-themes.mjs.
 *
 * A provider root carries the density above it (`inherited`, the nearest
 * mark over it), or the toolbar's when nothing is above it. React's
 * ThemeProvider inherits its density from a provider or DensityScope around
 * it unless it names its own, and spreads the same marks onto its portal
 * (packages/react/src/components/ThemeProvider/ThemeProvider.tsx). So a
 * bridged root inside a native DensityScope (KozmosMapOverlay's touch,
 * decision 89) is touch, and so is its portal; a portal is held to the
 * density of one provider root, not to the toolbar's.
 *
 * Portals are not told which provider drew them, so each provider's density
 * is handed to one portal: a portal that carries one of them takes it first,
 * and any portal left over is held to a density no portal has taken. Two
 * providers, compact and touch, with two compact portals fail: one compact
 * portal is held to touch.
 *
 * @param {{ portal: boolean, density: string | null, inherited: string | null }[]} roots
 *   in-page.mjs's roots(), in document order.
 * @param {string} density the toolbar's density.
 * @returns {string[]} the density each root should carry, in the same order.
 */
export function expectedDensities(roots, density) {
  const expected = roots.map((root) =>
    root.portal ? null : (root.inherited ?? density),
  );
  // What the provider roots should carry, one entry for each.
  const left = expected.filter((value) => value !== null);
  const take = (value) => {
    const at = left.indexOf(value);
    if (at === -1) return false;
    left.splice(at, 1);
    return true;
  };
  roots.forEach((root, at) => {
    if (root.portal && take(root.density)) expected[at] = root.density;
  });
  roots.forEach((root, at) => {
    if (!root.portal || expected[at] !== null) return;
    // More portals than providers fails on its own count; such a portal is
    // held to the toolbar's density.
    expected[at] = left.length ? left.shift() : density;
  });
  return expected;
}
