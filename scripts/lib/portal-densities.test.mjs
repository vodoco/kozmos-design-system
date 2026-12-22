import assert from "node:assert/strict";
import test from "node:test";
import { expectedDensities } from "./portal-densities.mjs";

const provider = (density, inherited = null) => ({
  portal: false,
  density,
  inherited,
});
const portal = (density) => ({ portal: true, density, inherited: null });

/** The roots that carry a density other than the one expected of them. */
const wrong = (roots, density) => {
  const expected = expectedDensities(roots, density);
  return roots.filter((root, at) => root.density !== expected[at]);
};

test("one provider and its portal at the toolbar's density pass", () => {
  assert.deepEqual(
    wrong([provider("compact"), portal("compact")], "compact"),
    [],
  );
});

test("one provider with a portal at another density fails", () => {
  const roots = [provider("compact"), portal("touch")];
  assert.deepEqual(wrong(roots, "compact"), [roots[1]]);
});

test("a provider nested in a touch scope, its portal touch, passes in either portal order", () => {
  for (const portals of [
    [portal("compact"), portal("touch")],
    [portal("touch"), portal("compact")],
  ])
    assert.deepEqual(
      wrong(
        [provider("compact"), provider("touch", "touch"), ...portals],
        "compact",
      ),
      [],
    );
});

test("a provider nested in a touch scope with both portals compact fails", () => {
  const roots = [
    provider("compact"),
    provider("touch", "touch"),
    portal("compact"),
    portal("compact"),
  ];
  assert.equal(wrong(roots, "compact").length, 1);
  assert.equal(wrong(roots, "compact")[0].portal, true);
});

test("a provider nested in a touch scope with both portals touch fails", () => {
  const roots = [
    provider("compact"),
    provider("touch", "touch"),
    portal("touch"),
    portal("touch"),
  ];
  assert.equal(wrong(roots, "compact").length, 1);
  assert.equal(wrong(roots, "compact")[0].portal, true);
});

test("a nested provider that does not carry its scope's density fails", () => {
  const roots = [
    provider("compact"),
    provider("compact", "touch"),
    portal("compact"),
    portal("compact"),
  ];
  assert.deepEqual(wrong(roots, "compact"), [roots[1], roots[3]]);
});
