/**
 * What npm will take a publish with, asked before the first write.
 *
 * npm takes either of two: the workflow's own identity, for a package whose
 * trusted publisher on npmjs.com is this workflow, or a token. npm 11.5.1 and
 * later tries the identity first and the token after it, per package and
 * without a word, so a package nobody set up would fail half way through a
 * release. This asks npm for each package by the same exchange
 * (npm's lib/utils/oidc.js) and throws the answer away: a release starts only
 * where every package has one of the two.
 *
 * Neither the identity nor what npm gives for it is ever printed.
 */
const REGISTRY = "https://registry.npmjs.org";
const LEAST_NPM = [11, 5, 1];

/** Whether this npm knows how to publish with a workflow's identity. */
export function takesIdentity(npmVersion) {
  const version = npmVersion.trim().split(/[.-]/).map(Number);
  for (const [at, least] of LEAST_NPM.entries())
    if (version[at] !== least) return version[at] > least;
  return true;
}

async function identityFrom(env, apiFetch) {
  const { ACTIONS_ID_TOKEN_REQUEST_URL: url } = env;
  if (!url || !env.ACTIONS_ID_TOKEN_REQUEST_TOKEN) return null;
  const asked = new URL(url);
  asked.searchParams.append("audience", `npm:${new URL(REGISTRY).hostname}`);
  const response = await apiFetch(asked.href, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${env.ACTIONS_ID_TOKEN_REQUEST_TOKEN}`,
    },
    signal: AbortSignal.timeout(30000),
  });
  return response.ok ? ((await response.json()).value ?? null) : null;
}

/**
 * Which of the two each package is published with: `identity` or `token`.
 * Throws, naming every package that has neither, before anything is written.
 */
export async function credentialsFor(
  names,
  { env, npmVersion, apiFetch = fetch },
) {
  const identity = takesIdentity(npmVersion)
    ? await identityFrom(env, apiFetch)
    : null;
  const credentials = new Map();
  for (const name of names) {
    const trusted =
      identity !== null &&
      (
        await apiFetch(
          `${REGISTRY}/-/npm/v1/oidc/token/exchange/package/${name.replace("/", "%2f")}`,
          {
            method: "POST",
            headers: { Authorization: `Bearer ${identity}` },
            signal: AbortSignal.timeout(30000),
          },
        )
      ).ok;
    if (trusted) credentials.set(name, "identity");
    else if (env.NODE_AUTH_TOKEN) credentials.set(name, "token");
  }
  const without = names.filter((name) => !credentials.has(name));
  if (without.length)
    throw new Error(
      `npm would refuse ${without.join(", ")}: no NPM_TOKEN in the npm-release environment, and ` +
        "npmjs.com does not name this workflow as the package's trusted publisher. " +
        'See docs/release-process.md, "npm\'s trusted publisher". Nothing was published.',
    );
  return credentials;
}
