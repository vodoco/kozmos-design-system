import assert from "node:assert/strict";
import test from "node:test";
import { credentialsFor, takesIdentity } from "./credential.mjs";

const react = "@kozmos-ds/react";
const charts = "@kozmos-ds/charts";
const job = {
  ACTIONS_ID_TOKEN_REQUEST_URL: "https://github.test/identity?api=1",
  ACTIONS_ID_TOKEN_REQUEST_TOKEN: "ask-github",
};
/** GitHub's identity and npm's exchange, trusting `names` alone. */
const registry = (names, seen = []) => {
  return async (url, init = {}) => {
    seen.push({ url, init });
    if (url.startsWith("https://github.test/"))
      return { ok: true, json: async () => ({ value: "the-identity" }) };
    return {
      ok: names.some((name) => url.endsWith(`/${name.replace("/", "%2f")}`)),
      json: async () => assert.fail("npm's answer is never read"),
    };
  };
};

test("npm publishes with an identity from 11.5.1", () => {
  for (const version of ["11.5.1", "11.6.0", "11.21.3\n", "12.0.0"])
    assert.equal(takesIdentity(version), true, version);
  for (const version of ["10.9.9", "11.5.0", "11.4.9"])
    assert.equal(takesIdentity(version), false, version);
});

test("a package that trusts the workflow needs no token", async () => {
  const seen = [];
  const credentials = await credentialsFor([react], {
    env: job,
    npmVersion: "11.21.3",
    apiFetch: registry([react], seen),
  });
  assert.deepEqual([...credentials], [[react, "identity"]]);
  assert.equal(
    seen[0].url,
    "https://github.test/identity?api=1&audience=npm%3Aregistry.npmjs.org",
  );
  assert.equal(
    seen[1].url,
    "https://registry.npmjs.org/-/npm/v1/oidc/token/exchange/package/@kozmos-ds%2freact",
  );
  assert.equal(seen[1].init.method, "POST");
  assert.equal(seen[1].init.headers.Authorization, "Bearer the-identity");
});

test("one that does not yet, a first release's, takes the token", async () => {
  const credentials = await credentialsFor([react, charts], {
    env: { ...job, NODE_AUTH_TOKEN: "a-token" },
    npmVersion: "11.21.3",
    apiFetch: registry([react]),
  });
  assert.deepEqual(
    [...credentials],
    [
      [react, "identity"],
      [charts, "token"],
    ],
  );
});

test("with neither, the release stops and names every such package", async () => {
  await assert.rejects(
    credentialsFor([react, charts], {
      env: { ...job, NODE_AUTH_TOKEN: "" },
      npmVersion: "11.21.3",
      apiFetch: registry([]),
    }),
    /refuse @kozmos-ds\/react, @kozmos-ds\/charts: .*Nothing was published/,
  );
});

test("an npm too old for an identity is not asked for one", async () => {
  const asked = () => assert.fail("nothing to ask");
  const options = { npmVersion: "10.9.9", apiFetch: asked };
  const credentials = await credentialsFor([react], {
    ...options,
    env: { ...job, NODE_AUTH_TOKEN: "a-token" },
  });
  assert.deepEqual([...credentials], [[react, "token"]]);
  await assert.rejects(credentialsFor([react], { ...options, env: job }));
});
