# Controlled npm releases

Status (2026-11-17): in use; React 0.16.0 is published, with `@kozmos-ds/styles` 0.16.0, tokens 0.9.0 and icons
0.10.0 (evidence below).
It has published every release since 0.1.0 (2026-09-23);
0.5.0, on 2026-09-28, was the first through the approval gate below. It replaced the old
`workflow_run` publisher, and adding `NPM_TOKEN` must never be enough to publish.

**Before every dispatch, `pnpm release:preflight <sha> <ci-run-id>`**: it makes the release
job's own checks against the live CI run and settings (the credential check included),
refuses a plan npm already has, and prints the dispatch command. **After a publish, `pnpm release:tag <sha>`**: the git tags and
GitHub Releases.

## What the workflow requires

1. A reviewed, committed `release/plan.json` listing exact public package names,
   versions and the explicit `next` or `latest` npm tag. Only listed packages ship.
   Versions must match workspace manifests; private/unknown/duplicate packages and
   unversioned changesets are rejected. Prerelease versions cannot use `latest`.
   `@kozmos-ds/vue` publishes on `next` only (below, "The `next` channel").
2. A successful **main-push** run of `.github/workflows/ci.yml` for that exact SHA
   in this repository. Every job must have succeeded, including web and both native
   jobs. PR runs, skipped jobs, forks and unrelated workflows are not evidence.
3. A manual dispatch **from main**, with the full lowercase 40-character SHA,
   the CI run ID and the exact confirmation `publish <SHA>`. The dispatch commit,
   checkout and candidate SHA must agree. The candidate must still be main HEAD
   at each verification, including at the start of the publish job.
4. Repository variable `NPM_RELEASE_ENABLED=true` and an `npm-release`
   environment carrying an exact `main` branch policy, holding `NPM_TOKEN` as an
   environment secret, and requiring Olcay's approval (its one required reviewer is
   his account, `vodoco`, User id 10688082) with administrator bypass off; the
   policy refuses a release if either is undone. See "The approval gate".

Global concurrency serializes releases without cancelling a running publish.
There is no automatic version PR, publication, git tag or GitHub release; tags and
releases come from `pnpm release:tag <sha>` after a publish (Olcay's decision 33). Changesets
still manage versions/changelogs through `pnpm changeset` and
`pnpm version-packages` on a reviewed branch. `pnpm release` deliberately exits
with instructions; do not replace it with direct `changeset publish`.

## Exact tested artifacts

The prepare job checks out the requested SHA, builds without npm credentials and
runs the existing package-install test. Only when the type, export, server-render
and React 18/19 README checks pass does it retain the **same tarballs** in an artifact.
The candidate manifest binds package identities, SHA-512 integrity and a digest of
the release plan to the source SHA. CI also exercises this export/readback path in
an isolated fixture; that fixture never edits the real release plan.

The publish job runs in the `npm-release` environment, which is the only place
the npm credential exists; it checks out the same SHA and revalidates live
CI/environment/main evidence. It downloads the exact artifact ID
from its own prepare job, checks hashes and packed manifests, and does not rebuild
or repack. Install scripts are disabled in both jobs' dependency installation;
the npm token is supplied only to the final publishing step. Every action in every
workflow, the release workflow's among them, is pinned to a release's commit SHA with a
`# vX.Y.Z` comment naming that release, and CI's `pnpm release:pins:check` asks GitHub
that each SHA is a commit and the one that release's tag points at: until 17 Oct 2026
`pnpm/action-setup`'s pin was the `v4` tag's own object, which resolved only while the tag
stayed put. The release workflow's actions are their Node 24 builds, and its setup-node
restores no cache (`package-manager-cache: false`). The GitHub token has read-only
contents/actions permissions and checkout does not persist it.

Before the first write, the publisher checks registry availability, version
collisions and internal dependency availability. Selected dependencies publish
before dependants; omitted internal dependencies must have a published version
satisfying the packed range. Cycles fail for explicit investigation. Publishing
uses the public npm registry, public access, the approved tag, disabled lifecycle
scripts and npm provenance: the publish job alone may mint an OIDC token, and each
package's `repository` must name this repository (a workflow test pins both). Provenance
was off while the repository was private, since npm attests public repositories only; it is
public now (decision 32), and the first release with provenance is the one after 0.5.0.

This proves source identity, tested package bytes and, with provenance, where npm's copy
was built — **not** reproducible builds, visual approval or product/device readiness. CI
does not build the exact artifact later produced by prepare; prepare independently tests
what it will ship.

## Owner setup — deliberately not performed by the agent

- `NPM_RELEASE_ENABLED` is `true`. Setting it to `false` stops every release at once.
- `npm-release` has a selected branch rule for `main` (not a wildcard or tag), Olcay
  as its only required reviewer (self-approval allowed) and administrator bypass off.
  The REST environment response exposes the reviewers and the bypass setting, and the
  policy asserts both, exactly as "The approval gate" says. Administrators and
  trusted workflow authors remain a trust boundary: automation that runs as Olcay's
  account could approve a publish, so it never does. That is a rule; a separate
  automation account without the right would make it a fence.
- Provision a suitably restricted npm token as the **environment** secret
  `NPM_TOKEN`, never a repository-wide secret, and confirm ownership and publish
  access for the `@kozmos-ds` scope. The token must be granted on the _scope_,
  not on selected packages: before the first release no package exists to
  select. `pnpm release:preflight` runs `pnpm release:credential:check` before every
  dispatch: it asks
  GitHub where `NPM_TOKEN` is configured — names and dates only, never a value —
  and fails if it is a repository secret, or if the environment admits any branch
  but `main`; with no token at all it says what stands in for it, below. The workflow
  cannot check this itself, because a job's `GITHUB_TOKEN` has no grantable `secrets`
  permission and a step reading `secrets.NPM_TOKEN` to test it would break the
  rule that exactly one step in the workflow may reference that secret.

### npm's trusted publisher

npm is ending direct publishing with a token that skips two-factor authentication, as
`NPM_TOKEN` does: its documentation and its changelog of 31 July 2026 say January 2027, with
no day. In its place npm takes this workflow's own identity, for a package that names it as its
[trusted publisher](https://docs.npmjs.com/trusted-publishers). There is then no secret to hold,
leak or renew.

The publish job takes either, per package, with the identity first. Before it writes anything it
asks npm about every package in the plan (`scripts/release/credential.mjs`) and prints which of the
two each will use. If a package has neither, it names it and stops, with nothing published.

The owner's part, once for each package, on npmjs.com under the package's Settings, Trusted
publisher, GitHub Actions:

| Field                    | Value                            |
| ------------------------ | -------------------------------- |
| Organization, repository | `vodoco`, `kozmos-design-system` |
| Workflow filename        | `release.yml`                    |
| Environment name         | `npm-release`                    |

- npm asks for a publish within two days of the setting, so set it when a release is ready.
- A package must exist before it can be set. A new one's first publish takes the token, while npm
  still takes one, or [a staged publish](https://docs.npmjs.com/staged-publishing) that the owner
  approves on npm with two-factor authentication.
- `npm view <package> _npmUser.trustedPublisher` prints `github` for a version published this way.
- When every package publishes so, delete `NPM_TOKEN` from the environment and revoke it on npm.

### The approval gate

Until 2026-09-28 this section explained why there was none. GitHub offers required
reviewers on Free, Pro and Team only for public repositories, and the repository was
private, so Olcay chose a fence around the credential instead (git keeps that text). The
repository is public now, and on 2026-09-28 Olcay chose the approval (decision 27):
`npm-release` requires Olcay's review, with self-approval allowed, since Olcay both
dispatches and approves, and administrator bypass off. The dispatch is no longer the only
human act: the publish job waits under "Review deployments" until Olcay approves. The
credential fence stays too: `NPM_TOKEN` is an environment secret that only the publish job,
on `main`, can read.

What `scripts/release/policy.mjs` checks, in the pre-flight and again in both release jobs,
against GitHub's live `environments/npm-release` response:

- **Exactly one required reviewer, Olcay's account:** one entry across the environment's
  required-reviewer rules, of type `User`, whose account id is `10688082` (`vodoco`). Only
  his account may approve (Olcay's decision, 2026-09-28). The id is compared, not the login:
  a login can be renamed and later registered by someone else, and an account id cannot.
  Another account, a team, a second reviewer beside him, or an entry without that id is
  refused. So is a rule with no reviewers, or no rule at all.
- **Administrator bypass off:** `can_admins_bypass` must be `false`. A response without the
  field is refused, not read as off.
- **A branch rule restricted to `main`:** a `branch_policy` rule, custom branch policies, and
  exactly one policy, the branch `main`.

What no check here can do:

- Protect main and the release workflow/plan from unreviewed edits as part of
  repository governance. Local scripts cannot prevent an administrator or someone
  already holding an npm token from bypassing the workflow outside GitHub.

GitHub references: [environment protection and plan restrictions](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments),
[environment REST permissions](https://docs.github.com/en/rest/deployments/environments),
[deployment branch policies](https://docs.github.com/en/rest/deployments/branch-policies).

## Operating a future approved release

1. Close the browser/WebView policy, device/native/product integration,
   accessibility/motion, visual and package-type release blockers. Green CI alone
   does not approve them; Visual Review is a required check on every pull request,
   not an approval of the release as a whole.
2. Version through Changesets on a reviewed branch, the **version PR**: `pnpm version-packages`
   (private packages are not versioned), an exact `release/plan.json`, and
   `pnpm skills:build` (the AI-facing changelog and inventory carry the versions, and the
   Claude Design page names React's; it reads the built types, so build React first).
   Review the manifests, changelogs and plan together. A first release of something new
   begins on `next`; the checked-in plan is never an implied choice of versions.
   - **Cut the native snapshots by hand.** Changesets writes no SwiftUI or Compose changelog:
     in `packages/ios/CHANGELOG.md` and `packages/android/CHANGELOG.md`, move what is under
     "Unreleased" into a new `## <React's version> — repository snapshot` section and leave
     "Unreleased" empty above it. `pnpm test:release` (`scripts/release/changelogs.test.mjs`)
     fails until both have it, and Storybook's Guides/Releases shows them by these headings.
   - **React and styles are planned and released together.** `.changeset/config.json` puts
     `@kozmos-ds/react` and `@kozmos-ds/styles` in one changesets `fixed` group, so they
     version together, and react pins styles exactly. The plan lists both at one version or
     neither; preflight and the release's guard refuse a plan that splits a fixed group, so
     it never reaches the approval.
   - **A package in React's fixed group takes React's tag,** first release or not: the "begins
     on `next`" rule does not apply to it. `@kozmos-ds/styles` was first published as 0.15.1, with
     React 0.15.1, on 6 Nov 2026 (decision 161: 0.16.0 stays the release the register promises
     Phase 1's parts to). Its first publish under a new name needed the npm token granted on the
     whole `@kozmos-ds` scope, as the setup above requires.
3. Merge it once its checks pass on a branch up to date with `main`, and wait for the
   successful main-push CI run of that merge. A documentation-only main commit has no push
   CI because of path exclusions, but a commit that writes a package's `CHANGELOG.md` always
   runs it, so a version commit has one even when every file it changes is Markdown (as
   folding into an unpublished version is). Do not substitute an older SHA or a PR run, and
   merge nothing between the version PR and the dispatch.
4. `pnpm release:preflight <sha> <ci-run-id>` runs the credential check and the release
   job's own request, evidence and plan checks, refuses if npm already has any planned version
   (a partly published release is recovered as below, never re-dispatched), then prints the
   dispatch command. Dispatch
   `Release Kozmos System` with it, and approve the `npm-release` deployment when the
   publish job asks. If main advances mid-run, validation fails: repeat against the newly
   tested main, not a moving checkout.
5. Check each package version, integrity and dist-tag (the script verifies these after
   each publish), then from the registry: `npm view`, and a clean install into an empty
   project. Then `pnpm release:tag <sha>` for the tags and GitHub Releases (`--dry-run`
   first); it refuses a commit that no successful Release run published, or whose versions
   npm lacks, and it checks every tag and release already there before it makes any (below).
6. Complete the [post-publication documentation checklist](design-system-maintenance.md#post-publication-documentation-checklist).
   Publication does not rewrite maintained plans from "unreleased" to "released". Reconcile
   those claims with evidence, preserve open host/device/design acceptance, and verify the
   deployed site and Storybook separately. Use a documentation PR; do not bump packages again
   for status prose or edit generated API cards by hand.

## The `next` channel: `@kozmos-ds/vue`

`@kozmos-ds/vue` publishes only as a prerelease on npm's `next` tag, one after each Vue porting wave, and
never on `latest` (the owner's plan of 19–20 Nov 2026, decision 162). It goes out through this same
workflow, gate and approval; nothing about publishing is different. What is different is how it is
versioned and planned, and each rule below is a refusal in `scripts/release/policy.mjs` (`NEXT_ONLY`),
which the pre-flight, both release jobs and CI's `pnpm test:release:packages` all run.

- **Its version is `<styles version>-next.<n>`**, such as `0.17.0-next.0`. It pins `@kozmos-ds/styles`
  exactly (and `@kozmos-ds/react`, an optional peer for `./react-bridge` alone, exactly too: a
  `workspace:*` range packs as the version), so the version says which stylesheet and React it was built
  against. A `-next.` version can never equal a stable one, so it cannot collide with a future `latest`.
  The plan refuses `@kozmos-ds/vue` on `latest` at any version, a version on `next` that is not
  `X.Y.Z-next.N`, and an `X.Y.Z` that is not the workspace's styles version.
- **Changesets does not version it.** `changeset version` would bump a prerelease to its release
  (`0.17.0-next.0` plus a patch is `0.17.0`), so `.changeset/config.json` ignores it (and the two private
  apps that depend on it, which Changesets requires). No changeset may name it: one would never be
  consumed and would block every release, and `changeset-required.mjs` refuses it. Its version and its
  `CHANGELOG.md` section are written by hand.
- **When React and styles version, rebase it.** A version PR that moves styles to `0.17.0` must set
  `packages/vue/package.json`'s `version` to `0.17.0-next.0` in the same PR; CI's `test:release:packages`
  fails until it does, naming the version. Nothing is published by that alone.
- **Its plan is its own**, with `"tag": "next"` and `@kozmos-ds/vue` alone, after React's release, never
  in the same plan: one plan has one tag.
- **Every changeset must be versioned first.** The plan refuses pending changesets, as for any release,
  and it matters more here: Vue builds React's recipes in and pins styles exactly, so a Vue release from a
  main whose styles or React has unreleased changes would ship against a stylesheet that lacks them. A
  Vue wave that changes styles or React therefore needs their (`latest`) release first, which is the
  owner's call each time; the standing approval covers `@kozmos-ds/vue` on `next` only.

### Releasing a `next`

1. **The plan PR** (after React's release, nothing pending in `.changeset/`): set
   `packages/vue/package.json`'s `version` (`0.17.0-next.0` for the first built on 0.17.0, then
   `-next.1`, `-next.2`… while styles stays at 0.17.0), add a `## <version>` section to
   `packages/vue/CHANGELOG.md` (`pnpm release:tag` reads it for the GitHub Release), and write
   `release/plan.json`:

   ```json
   {
     "schemaVersion": 1,
     "tag": "next",
     "packages": [{ "name": "@kozmos-ds/vue", "version": "0.17.0-next.0" }]
   }
   ```

   Rehearse it: `pnpm --filter "@kozmos-ds/vue..." build`, then
   `cd packages/vue && npm pack --dry-run` for the file list, and `pnpm test:release:packages`.

2. **Merge it**, wait for main's push CI on that SHA, and merge nothing else until the release is out.
3. **`pnpm release:preflight <sha> <ci-run-id>`**, which prints the dispatch. The owner dispatches
   `Release Kozmos System` with it (`sha`, `ci_run_id`, `confirmation: publish <sha>`) and approves
   `npm-release`. The prepare job packs and tests the tarball (`check-package-install.mjs`: exactly the
   files its exports reach, no source map, a Vue-only install with no React that renders a `KozmosButton`
   on the server, the bridge beside React 19, its README's `vue` blocks type-checked); the publish job runs
   `npm publish <tarball> --tag=next --provenance` and reads `next` back from the registry.
4. **Check the registry:**

   ```sh
   npm view @kozmos-ds/vue dist-tags --json
   npm view @kozmos-ds/vue@next version dependencies peerDependencies --json
   npm audit signatures   # in a project that installed it: the provenance attestation
   ```

   `next` must name the new version, `dependencies` must pin `@kozmos-ds/styles` at its base version, and
   `peerDependencies` must name that `@kozmos-ds/react` with React optional. Install it into an empty
   project (`npm install @kozmos-ds/vue@next vue`) and confirm no React arrives. Then
   `pnpm release:tag <sha> --dry-run`, and `pnpm release:tag <sha>`: the GitHub Release is a prerelease,
   never Latest.

**What the first one leaves on npm.** npm sets `latest` on a name's first publish whatever tag it is
given (it did for all four names on 23 Sep), so after the first `next`, `latest` names
`0.17.0-next.0` too, and stays there, since nothing ever publishes `@kozmos-ds/vue` on `latest`, until its
first stable release; `npm install @kozmos-ds/vue` with no tag gets that prerelease. npm refuses to remove
`latest`. Expect a `0.0.0-stage` placeholder too, as styles' first publish left. Both are the owner's to
settle with their npm login. The token must hold publish rights on the whole `@kozmos-ds` scope to create
the name, as for styles.

## Tags and GitHub Releases

`pnpm release:tag <sha>` makes one git tag and one GitHub Release per package the plan at
`<sha>` shipped: `<package>@<version>`, with that version's changelog section as the notes,
dependencies first and React last.

- **The channel carries over.** A semver prerelease (`0.6.0-beta.1`) is made a GitHub
  prerelease (`--prerelease`). Only a stable React release on `latest` is marked Latest;
  every other release gets `--latest=false`, so a prerelease, or anything on `next`, is
  never Latest. A plan that names neither `next` nor `latest` is refused.
- **Existing tags and releases are checked first, all of them.** Before the first release
  is made, each planned tag is looked up and resolved to its commit, through any annotated
  tags, and must be `<sha>`. A release that already exists must be on such a tag. A tag or a
  release at another commit, a draft release, or a release without its tag refuses the whole
  run, naming each conflict, and nothing is created. It never moves or deletes a tag or a
  release: a conflict is settled by hand.
- **A failed lookup is not an absence.** Only GitHub's 404 means "there is none". Any other
  answer (401, 403, 5xx) or no answer at all (the network) refuses the run.
- **Running it again is safe.** A tag and release that already exist at `<sha>` are left as
  they are, and only the missing ones are made. `--dry-run` makes every check and creates
  nothing.

## Failure and recovery

npm publication is not transactional. A later package can fail after an earlier one
has published. Do not unpublish, overwrite, retag, bump versions or rerun blindly.
Inspect the workflow artifact and registry first. A retry skips an existing version
only if its integrity and requested dist-tag exactly match. Different bytes or a
changed tag fail before any write. A rebuilt artifact may differ; preserve the original
artifact for recovery (retention is seven days). Rerunning a failed publish job can
reuse its prepare artifact, subject to approval and current-main checks. If the artifact
expired, main moved or registry state differs, stop for a separately reviewed recovery
plan. Never delete a released version to make the tests pass.

## Validation evidence

Four workflow regression tests failed against the original configuration before
the replacement. A later retry-tag regression failed before its preflight correction.
The other safety tests are additional coverage, not claimed as old reproduced bugs.

Historical initial workflow validation (not current test totals): **35 release tests passed**, all package builds passed, ordinary
React 18/19 tarball checks passed (14 exports, three CommonJS entries and 11 README
samples), and the isolated export smoke test verified all four retained real-package
tarballs. The three declaration issues were unchanged in that initial batch, not a statement
that they remain in today's release. ESLint, frozen-lockfile
installation, diff checks and Actionlint 1.7.12 passed. Actionlint checked workflow
syntax/expressions with its optional shellcheck/pyflakes integrations disabled; those
external tools were not installed. The official Actionlint archive digest was verified
against its GitHub release metadata before running it from a temporary directory.

```sh
pnpm test:release
pnpm --filter './packages/*' build
pnpm packages:install:check
pnpm test:release:packages
pnpm exec eslint scripts/release scripts/check-package-install.mjs
pnpm install --frozen-lockfile --ignore-scripts
git diff --check
```

`@kozmos-ds/react`, `tokens`, `icons` and `product-contracts` 0.1.0 were
published on 2026-09-23 from `5ec87ec`, and a clean `npm install` of
`@kozmos-ds/react` into an empty directory resolves all four, loads the
CommonJS entry and server-renders a Button. It took four dispatches, and each
failure was a real defect rather than bad luck:

1. `pnpm/action-setup@v4` refuses to start when the action input and
   `package.json`'s `packageManager` both name a version. CI pinned v3 then,
   which has no such check, so the release workflow's `uses:` steps had never
   executed anywhere. The input is gone and a control holds the manifest as the
   only declaration.
2. The npm token was a granular token without **Bypass two-factor
   authentication**, so the registry answered `EOTP` and asked for a code no
   runner can supply. Nothing published.
3. npm's read path is eventually consistent. The readback ran 0.04s after npm
   printed `+ @kozmos-ds/react@0.1.0`, found nothing, and failed a release that
   had succeeded — once per package. See "Confirming a publish" below.
4. Re-running before the registry caught up made the preflight believe a
   published version was missing, so it published again and npm answered
   `403 You cannot publish over the previously published versions`.

Because the first publish of a package always sets `latest`, all four carry
both `next` and `latest`; no promotion step was needed.

### Confirming a publish

`publishPrepared` now retries the readback while the version is **absent**, and
never while the registry **disagrees**. A missing version may be in flight; a
version that is present with different bytes, under a tag pointing elsewhere,
is a fact no waiting will change. The budget is ten minutes per package,
measured from the 2026-09-23 release: about 3.5-3.7 minutes for each name, and
about nine for the first name published into the brand-new scope. The publish
job's `timeout-minutes` is set to cover that budget for every package at once,
so the assertion reports which package the registry never showed rather than
the runner killing the job first. Change one and change the other. Native/Figma/component behavior is unchanged by this batch.

A first publish under a new name can leave a placeholder version beside the planned one. `@kozmos-ds/styles`'s
(0.15.1, 6 Nov 2026) left `0.0.0-stage`, npm's placeholder for staged publishing, as the job began publishing it,
though the job ran a plain `npm publish` (the 0.15.1 record below). It is a prerelease, off `latest`, which no ordinary
range matches. Olcay deprecated styles' on 7 Nov (the 0.15.2 record below). Expect one for the next new name,
`@kozmos-ds/vue`; deprecating it, or unpublishing it within npm's 72 hours, is Olcay's call.

### 0.5.0

On 2026-09-28, 0.5.0 was the first release through the approval gate:

- **Pre-flight:** it was pre-flighted against its main-push CI run (`36397074950`, 17 of 17 jobs).
- **Publish:** Olcay approved it, and it published icons 0.4.0, product-contracts 0.4.0 and
  react 0.5.0 in dependency order.
- **Registry check:** react pins its siblings exactly, and a clean install from the registry
  resolves all four packages and server-renders a Button.
- **Tags:** `pnpm release:tag` created the three tags and releases.
- **A missed step:** its dispatch skipped the credential check, which passed when run afterwards.
  That is why the pre-flight now runs it.

### 0.7.0

Published on 2026-10-01 from `a3dc6f935b7914dedd17067036ebadcde737bfd9` after integration
[#175](https://github.com/vodoco/kozmos-design-system/pull/175), Storybook development-server
security [#174](https://github.com/vodoco/kozmos-design-system/pull/174), and version
[#176](https://github.com/vodoco/kozmos-design-system/pull/176). This entry records that
release, not permission to dispatch another one.

| Evidence                | Verified result                                                                                                                                                                                                                                                                                                   |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Versions                | React 0.7.0, tokens 0.3.0, product-contracts 0.6.0 on npm `latest`; icons 0.5.0 unchanged and omitted from this publication.                                                                                                                                                                                      |
| Exact main-push CI      | [36792093361](https://github.com/vodoco/kozmos-design-system/actions/runs/36792093361): all 17 jobs succeeded, including web, iOS and Android.                                                                                                                                                                    |
| Preflight / publication | Credential placement, exact CI/main identity and unpublished versions passed preflight. [36828049714](https://github.com/vodoco/kozmos-design-system/actions/runs/36828049714) succeeded after Olcay's protected approval; it published the tested candidate tarballs.                                            |
| Registry readback       | All three versions and `latest` tags matched; SHA-512 integrities matched the retained candidate manifest; npm exposed provenance metadata.                                                                                                                                                                       |
| Installed consumer      | A fresh npm installation of React package 0.7.0 with React 19 resolved tokens 0.3.0, icons 0.5.0 and contracts 0.6.0, loaded the package and server-rendered a Button. The prepare job also ran its broader React 18/19 tarball checks.                                                                           |
| Tags / GitHub releases  | `release:tag` dry-run passed, created all three planned tags/releases, and a second dry-run verified their commit targets. Notes matched the committed changelog sections. React 0.7.0 is Latest; no icons release was created.                                                                                   |
| Website / Storybook     | [Pages 36792093275](https://github.com/vodoco/kozmos-design-system/actions/runs/36792093275) built and deployed this exact SHA. Live site, Storybook manager, iframe and story index returned HTTP 200; new SDK component docs and map-browse stories were present. This is not a fresh all-screen visual review. |

Change details and migration notes: [React](../packages/react/CHANGELOG.md#070),
[tokens](../packages/tokens/CHANGELOG.md#030),
[contracts](../packages/product-contracts/CHANGELOG.md#060), and
[generated AI changelog](../.ai-skills/api-changelog.md).
Consumers upgrading FloorSelector from 0.6.0 must opt into `showResultCounts` to retain
list badges; closed-tile counts remain absent. MapOverlay's position gained logical
`topStart`/`topEnd`/`bottomStart`/`bottomEnd` (`TOP_START` and so on in Compose): a Swift or Kotlin
`switch` over `KozmosOverlayPosition` or `OverlayPosition` must add the new cases. Native source changes are not native registry
publication. Figma, external Claude Design artifacts and product deployments are independent.
Private Vue playground dependency advisories remain separately scoped; #174 did not fix them.

### 0.8.0

Published on 2026-10-02 from `152a31349db8832d8b87a9d5ea52e229fca245b5`, the version merge
[#192](https://github.com/vodoco/kozmos-design-system/pull/192), after
[#177](https://github.com/vodoco/kozmos-design-system/pull/177)–[#191](https://github.com/vodoco/kozmos-design-system/pull/191):
the Firefox 146 minimum (#178), P01 accessibility and result-action targets (#185), P02 panel
spacing (#186), P03 staff language and ordered instruction parts (#187, #188) and P04's SDK
result presentation (#190, #191). This entry records that release, not permission to dispatch
another one.

| Evidence                | Verified result                                                                                                                                                                                                                                                             |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Versions                | React 0.8.0, tokens 0.4.0, product-contracts 0.7.0 on npm `latest`; icons 0.5.0 unchanged and omitted from this publication.                                                                                                                                                |
| Exact main-push CI      | [37056723298](https://github.com/vodoco/kozmos-design-system/actions/runs/37056723298): all 17 jobs succeeded, including web, iOS and Android.                                                                                                                              |
| Preflight / publication | `pnpm release:preflight` against that run passed before the dispatch. [37061899561](https://github.com/vodoco/kozmos-design-system/actions/runs/37061899561) succeeded (prepare, guard, publish) after Olcay's protected `npm-release` approval.                            |
| Registry readback       | All three versions are on `latest`, each with SLSA v1 provenance. Their SHA-512 integrities equal the tarballs in the run's `npm-candidate-37061899561-1` artifact (compared 2026-10-04).                                                                                   |
| Installed consumer      | On 2026-10-04 a fresh npm installation of React 0.8.0 with React 19 resolved tokens 0.4.0, icons 0.5.0 and contracts 0.7.0, exposed 264 exports and server-rendered ThemeProvider, Button, SearchBar and MapStatusPill.                                                     |
| Tags / GitHub releases  | `release:tag` was not run after the publish; it was run on 2026-10-04. Its dry-run passed, it created all three planned tags/releases at `152a3134`, and a second dry-run found all three in place. React 0.8.0 is Latest; no icons release was created.                    |
| Website / Storybook     | [Pages 37056723174](https://github.com/vodoco/kozmos-design-system/actions/runs/37056723174) built and deployed this exact SHA. The live site, Storybook, its `index.json` and `iframe.html` returned HTTP 200 on 2026-10-04. This is not a fresh all-screen visual review. |

Change details and migration notes: [React](../packages/react/CHANGELOG.md#080),
[tokens](../packages/tokens/CHANGELOG.md#040),
[contracts](../packages/product-contracts/CHANGELOG.md#070), and
[generated AI changelog](../.ai-skills/api-changelog.md). Upgrading from 0.7.0:

- Firefox 146 or newer is required: the scoped utility styles need native `@scope`.
- POIResultCard and its groups default to the SDK presentation; pass
  `presentationStyle="legacy"` to keep the earlier tab during a staged migration.
- AdaptiveMapShell now supplies 16 units below a fixed panel header and at the top of gripless
  sheets: remove product spacers that did the same.
- POIResultCard actions are disabled when no `onAction` is supplied, as on iOS and Android.

Native source changes are not native registry publication. Figma, external Claude Design
artifacts and product deployments are independent.

### 0.8.1

Published on 2026-10-04 from `42d442695581a2e0e5cda87fc1d56e4f406e7ca6`, the version merge
[#196](https://github.com/vodoco/kozmos-design-system/pull/196), after the accessibility fixes in
[#195](https://github.com/vodoco/kozmos-design-system/pull/195). A React patch alone: tokens 0.4.0,
icons 0.5.0 and product-contracts 0.7.0 are unchanged.

| Evidence                | Verified result                                                                                                                                                                                                                                               |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Versions                | React 0.8.1 on npm `latest`, pinning tokens 0.4.0, icons 0.5.0 and product-contracts 0.7.0 exactly; nothing else published.                                                                                                                                   |
| Exact main-push CI      | [37229344575](https://github.com/vodoco/kozmos-design-system/actions/runs/37229344575): all 17 jobs succeeded, including web, iOS and Android.                                                                                                                |
| Preflight / publication | `pnpm release:preflight` against that run passed. [37231352856](https://github.com/vodoco/kozmos-design-system/actions/runs/37231352856) succeeded (prepare, guard, publish) after Olcay's protected `npm-release` approval.                                  |
| Registry readback       | 0.8.1 is `latest`, with SLSA v1 provenance; its SHA-512 integrity equals the tarball in the run's `npm-candidate-37231352856-1` artifact.                                                                                                                     |
| Installed consumer      | A fresh npm installation of React 0.8.1 with React 19 resolved tokens 0.4.0, icons 0.5.0 and contracts 0.7.0, exposed 264 exports and server-rendered ThemeProvider, Button and a pending LanguageSwitcher, whose trigger is `aria-disabled`, not `disabled`. |
| Tags / GitHub releases  | `release:tag` dry-run passed, it created `@kozmos-ds/react@0.8.1` at `42d44269`, and a second dry-run found it in place. React 0.8.1 is Latest.                                                                                                               |
| Website / Storybook     | [Pages 37229344552](https://github.com/vodoco/kozmos-design-system/actions/runs/37229344552) built and deployed this exact SHA. The live site, Storybook and its `index.json` returned HTTP 200. This is not a fresh all-screen visual review.                |

Change details: [React](../packages/react/CHANGELOG.md#081) and the
[generated AI changelog](../.ai-skills/api-changelog.md). Upgrading from 0.8.0: a pending
LanguageSwitcher trigger is `aria-disabled="true"` rather than `disabled`, so a consumer test that
expected `disabled` while pending must expect `aria-disabled`. No props change. The iOS fixes in
#195 (the map shell no longer crashing with one bottom corner, floor levels read once) ship from the
repository, not a native registry.

### 0.9.0

Published on 2026-10-06 from `c7644af8a773c0d3b1e946cb044e81f4f8ca2632`, the version merge
[#222](https://github.com/vodoco/kozmos-design-system/pull/222), after the navigation completion
([#193](https://github.com/vodoco/kozmos-design-system/pull/193)), the Pointr Maps - Express wayfinding
icons (#199, #201), the native user-location marker and `Map marker` tokens (#211) and the fixes since
0.8.1. All four packages move. Olcay accepted three open items before the dispatch: the iOS 26.5 Combobox
picker that doesn't open on tap, the iOS rail transition arrow that may mirror in right to left, and JS
bundle headroom of 0.14 KB.

| Evidence                | Verified result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Versions                | React 0.9.0, tokens 0.5.0, icons 0.6.0 and product-contracts 0.8.0 on npm `latest`; React pins the other three exactly.                                                                                                                                                                                                                                                                                                                                                                                             |
| Exact main-push CI      | [37491281142](https://github.com/vodoco/kozmos-design-system/actions/runs/37491281142): all 17 jobs succeeded on the first attempt, including web, iOS and Android. Bundle Size Analysis on the merge: JS 79.86 / 80.00 KB, CSS 28.35 / 30.50 KB.                                                                                                                                                                                                                                                                   |
| Preflight / publication | `pnpm release:preflight` against that run passed (credential placement, request, evidence and plan; none of the versions on npm). [37496171190](https://github.com/vodoco/kozmos-design-system/actions/runs/37496171190) succeeded (guard, prepare, publish) after Olcay's protected `npm-release` approval.                                                                                                                                                                                                        |
| Registry readback       | All four versions are on `latest`, each with SLSA v1 provenance. Their SHA-512 integrities equal the tarballs in the run's `npm-candidate-37496171190-1` artifact (compared 2026-10-06).                                                                                                                                                                                                                                                                                                                            |
| Installed consumer      | A fresh npm installation of React 0.9.0 with React 19 resolved tokens 0.5.0, icons 0.6.0 and contracts 0.8.0, exposed 269 exports (ArrivalPanel, RouteLocationField and RouteSetupPanel among them) and server-rendered ThemeProvider, Button, RouteSummary, RouteProgressRail with an active leg, UserLocationMarker and an Icon; the same with React 18.                                                                                                                                                          |
| Tags / GitHub releases  | `release:tag` dry-run passed, it created all four tags and releases at `c7644af8`, and a second dry-run found them in place. React 0.9.0 is Latest.                                                                                                                                                                                                                                                                                                                                                                 |
| Website / Storybook     | [Pages 37491281104](https://github.com/vodoco/kozmos-design-system/actions/runs/37491281104) built and deployed this exact SHA at 17:02Z, once a deploy stuck since 10:46Z ([37451941818](https://github.com/vodoco/kozmos-design-system/actions/runs/37451941818), `038cedc4`, waiting on the reviewer-less `github-pages` environment and holding the `pages` group) was cancelled. The live site, Storybook, its `index.json` and `iframe.html` returned HTTP 200. This is not a fresh all-screen visual review. |

Change details: [React](../packages/react/CHANGELOG.md#090), [tokens](../packages/tokens/CHANGELOG.md#050),
[icons](../packages/icons/CHANGELOG.md#060), [contracts](../packages/product-contracts/CHANGELOG.md#080)
and the [generated AI changelog](../.ai-skills/api-changelog.md). Upgrading from 0.8.1:

- **RouteSummary is hosted inside AdaptiveMapShell's panel by default**: no surface, radius, shadow or
  outer padding of its own (decision 43). Pass `presentation="standalone"` to keep its card in the shell.
- **ManoeuvreCard is theme-filled by default.** A caller that already sets `surface` keeps it;
  `appearance="background"` asks for the neutral surfaces.
- **Analytics:** a press a component reports with its own event no longer also sends the generic
  `Button:button_clicked`; `wayfinding_route_swapped` no longer carries the raw origin and destination.
- **POIDetailPanel's labelled actions are text-only**, apart from Go/Directions.
- `DirectionType` stays a source-compatible alias of product-contracts' `DirectionKind`.
- UserLocationMarker uses the new fixed `Semantics.Map marker` tokens (tokens 0.5.0).

SwiftUI and Compose changes ship from the repository at this commit, not a native registry. Figma,
Code Connect, external Claude Design artifacts and product deployments are separate.

### 0.10.0

Published on 2026-10-09 from `1ddc4d10e67616eaaa9d984ca0c3ec830c78087e`, the version merge
[#267](https://github.com/vodoco/kozmos-design-system/pull/267). It carries decisions 59–69 (the theme fill,
one-override re-branding, emotion and secondary button states, the accent colour, the pins), ClientAppBanner,
the new props since 0.9.0 and the fixes up to #266. React, tokens and product-contracts move; icons stays at
0.6.0 and was not planned. At Olcay's request Claude dispatched the release and approved the protected
`npm-release` deployment, as `vodoco`, for this release only; earlier releases were dispatched and approved
by Olcay.

| Evidence                | Verified result                                                                                                                                                                                                                                                                                                                                                           |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Versions                | React 0.10.0, tokens 0.6.0 and product-contracts 0.9.0 on npm `latest`; React pins tokens 0.6.0, product-contracts 0.9.0 and icons 0.6.0 exactly.                                                                                                                                                                                                                         |
| Exact main-push CI      | [37916254149](https://github.com/vodoco/kozmos-design-system/actions/runs/37916254149): all 17 jobs succeeded on the first attempt, including web, iOS and Android. Bundle Size Analysis on the merge ([37916254077](https://github.com/vodoco/kozmos-design-system/actions/runs/37916254077)): JS 81.34 / 88.00 KB, CSS 29.45 / 30.50 KB.                                |
| Preflight / publication | `pnpm release:preflight` against that run passed (credential placement, request, evidence and plan; none of the versions on npm). [37933834467](https://github.com/vodoco/kozmos-design-system/actions/runs/37933834467) succeeded (guard, prepare, publish); its prepare job's install check passed before the `npm-release` approval.                                   |
| Registry readback       | All three versions are on `latest`, each with SLSA v1 provenance. Their SHA-512 integrities equal the tarballs in the run's `npm-candidate-37933834467-1` artifact (compared 2026-10-09). React's tarball URL answered 404 for about five minutes after the publish while the registry's CDN caught up; the metadata and the job's own registry check were already right. |
| Installed consumer      | A fresh npm installation of React 0.10.0 resolved tokens 0.6.0, icons 0.6.0 and contracts 0.9.0. With React 19 it exposed 270 exports and server-rendered ThemeProvider, Button, a featured LocationPin (named "…, Featured") and ClientAppBanner. With React 18, NavigationItem `asChild` rendered onto its link, and the installed `reset.css` has no `theme()`.        |
| Tags / GitHub releases  | `release:tag` dry-run passed, it created the three tags and releases at `1ddc4d10`, and a second dry-run found them in place. React 0.10.0 is Latest.                                                                                                                                                                                                                     |
| Website / Storybook     | [Pages 37916254384](https://github.com/vodoco/kozmos-design-system/actions/runs/37916254384) built and deployed this exact SHA at 10:17Z. The live site, Storybook, its `index.json` (with ClientAppBanner's stories) and `iframe.html` returned HTTP 200. This is not a fresh all-screen visual review.                                                                  |

Change details: [React](../packages/react/CHANGELOG.md#0100), [tokens](../packages/tokens/CHANGELOG.md#060),
[contracts](../packages/product-contracts/CHANGELOG.md#090) and the
[generated AI changelog](../.ai-skills/api-changelog.md). Upgrading from 0.9.0:

- **Prominent fills are theme 500 with white on them, in both themes** (decision 59). In the dark theme
  the primary Button changes most: from light blue with black text to `#135BEC` with white. To keep your
  brand, override `--primitives-colors-theme-500` on `ThemeProvider`'s `tokens`, with the steps around it
  for hover, focus and pressed; `tokens` takes `{ light, dark }` sets.
- **Token CSS writes aliases as `var()` references** (GAP-23). A tool that reads `css/light.css` or
  `css/dark.css` as text meets `var(--…)` where it read a colour; resolve it in the same file.
- **Featured is the new accent colour** (decision 68): a featured LocationPin and POIResultCard's Featured
  tab and edge are `#FAB735` by default. A featured pin shows its logo (`markerContent`) or a star, never
  its number, and its accessible name gains `featuredLabel` ("Featured"): drop the word from `label` if it
  already says it. Set your accent on `ThemeProvider`: `--primitives-colors-accent-500`, and
  `--semantics-accent-on-fill` for a dark accent.
- **LocationPin's `accent` variant is brand variant 1** (`#4135F1`, white number), and a filled
  `secondary` pin is foreground/400.
- **The secondary Button and the emotion buttons** draw their own hover, focus and pressed tokens; the
  dark secondary fill is `#464A53`.
- **RouteSummary without `onEndRoute`** draws the route preview; existing navigation calls are unchanged.
- **`reset.css` now sets the page's font** to the system sans stack; before, browsers dropped its
  `theme()` declarations and the page kept the browser's serif.

SwiftUI and Compose changes ship from the repository at this commit, not a native registry. Figma
(the Update for decisions 59–69 is next), Code Connect, external Claude Design artifacts and product
deployments are separate.

### 0.11.0

Published on 2026-10-15 from `a315aabe7800ff5c3a35cbd58bdf0aae954bdf4c`, the version merge
[#271](https://github.com/vodoco/kozmos-design-system/pull/271). It carries Track 1
([#270](https://github.com/vodoco/kozmos-design-system/pull/270)) and decisions 72–78: POIResultList's
`onOpen`, ManoeuvreCard's quieter grip, scrollbars by presentation and the scrollbar tokens, the field
popups in a portal, the panel's end inset, Notice's `iconAlign`, the assistant's close button and banner,
LanguageSwitcher's menu above its trigger, and CJK category names on three lines. React and tokens move;
icons stays at 0.6.0 and product-contracts at 0.9.0, neither planned. At Olcay's request Claude dispatched the
release and approved the protected `npm-release` deployment, as `vodoco`, for this release only.

| Evidence                | Verified result                                                                                                                                                                                                                                             |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Versions                | React 0.11.0 and tokens 0.7.0 on npm `latest`; React pins tokens 0.7.0, icons 0.6.0 and product-contracts 0.9.0 exactly, and the new `@radix-ui/react-popper` 1.2.8 and `@radix-ui/react-portal` 1.1.9.                                                     |
| Exact main-push CI      | [38724371656](https://github.com/vodoco/kozmos-design-system/actions/runs/38724371656): all 17 jobs succeeded on the first attempt, including web, iOS and Android. Bundle Size Analysis, Visual Regression, Lighthouse CI and Site succeeded on the merge. |
| Preflight / publication | `pnpm release:preflight` against that run passed (credential placement, request, evidence and plan; neither version on npm). [38729768654](https://github.com/vodoco/kozmos-design-system/actions/runs/38729768654) succeeded (guard, prepare, publish).    |
| Registry readback       | Both versions are on `latest`, each with SLSA v1 provenance. Their SHA-512 integrities equal the tarballs in the run's `npm-candidate-38729768654-1` artifact (compared 2026-10-15).                                                                        |
| Installed consumer      | A fresh npm installation of React 0.11.0 with React 19 resolved tokens 0.7.0, icons 0.6.0 and contracts 0.9.0, exposed 270 exports, and server-rendered ThemeProvider, Button and a Notice with `iconAlign="center"` and no icon, from CJS and ESM.         |
| Tags / GitHub releases  | `release:tag` dry-run passed, it created the two tags and releases at `a315aabe`, and a second dry-run found them in place. React 0.11.0 is Latest.                                                                                                         |
| Website / Storybook     | [Pages 38724371686](https://github.com/vodoco/kozmos-design-system/actions/runs/38724371686) built and deployed this exact SHA. The live Storybook's `index.json` lists the new Toast Open and Notice Search with AI stories.                               |

Note: the version PR's iOS job failed once on a UI-query timeout in an interaction test unrelated to the
change (the same test passed on #270 with identical iOS code) and passed on its re-run; main's run passed
on its first attempt.

Change details: [React](../packages/react/CHANGELOG.md#0110), [tokens](../packages/tokens/CHANGELOG.md#070)
and the [generated AI changelog](../.ai-skills/api-changelog.md). Upgrading from 0.10.0:

- **The map shell's panel leaves 16 below its content** (GAP-085). A fitted panel is 16px taller under a
  short list. If your panel content pads its own bottom to stand in for this space, remove that padding, or
  the space doubles. A part that ends with its own padding gives the shell's back with
  `margin-block-end: calc(-1 * var(--kozmos-panel-inset-bottom, 0px))`.
- **Scrollbars follow the presentation** (decision 75): none at rest in a sheet; Kozmos's thin one beside
  the map and alone, in the new `--semantics-scrollbar-thumb` and `-thumb-hover`.
- **Combobox's and MultiSelect's lists are drawn in a portal**, as tall as the window leaves (16rem at
  most). A test that looked for the list inside the field's DOM finds it at the end of the theme's portal.
- **`Notice icon={null}`** now draws no icon column; before, it drew the default icon.
- **ManoeuvreCard is shorter**: 39 closed and 16 open. A layout that reserved its old height can shrink.

SwiftUI and Compose changes ship from the repository at this commit, not a native registry; on Compose a
scroller at the panel's end applies `kozmosPanelScrollEndPadding()` (see its CHANGELOG). Figma (the Update
for ManoeuvreCard's painter is next), Code Connect, external Claude Design artifacts and product deployments
are separate.

### 0.12.0

Published on 2026-10-16 from `5c3b7ecc7c14f129c03b3f75aebb093a10e7f5fc`, the version merge
[#278](https://github.com/vodoco/kozmos-design-system/pull/278). It carries Track 2
([#273](https://github.com/vodoco/kozmos-design-system/pull/273)): LocationPin draws the SDK's map markers
(decisions 71, 79–81); compact density and `DensityScope`
([#274](https://github.com/vodoco/kozmos-design-system/pull/274), decisions 82, 89, 90 and 97); and the Core
review's fixes with Tag's `removeLabel` ([#277](https://github.com/vodoco/kozmos-design-system/pull/277)).
React, tokens and product-contracts move; icons stays at 0.6.0, not planned. At Olcay's request Claude merged the
version PR, ran the pre-flight, dispatched the release and approved the protected `npm-release` deployment, as
`vodoco`, for this release only.

| Evidence                | Verified result                                                                                                                                                                                                                                                                                                                                                                                        |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Versions                | React 0.12.0, tokens 0.8.0 and product-contracts 0.9.1 on npm `latest`; React pins tokens 0.8.0, icons 0.6.0 and product-contracts 0.9.1 exactly.                                                                                                                                                                                                                                                      |
| Exact main-push CI      | [38954550675](https://github.com/vodoco/kozmos-design-system/actions/runs/38954550675): all 17 jobs succeeded on the first attempt, including web, iOS and Android. Bundle Size Analysis, Visual Regression, Lighthouse CI and Site succeeded on the merge.                                                                                                                                            |
| Preflight / publication | `pnpm release:preflight` against that run passed (credential placement, request, evidence and plan; none of the versions on npm). [38961640954](https://github.com/vodoco/kozmos-design-system/actions/runs/38961640954) succeeded (guard, prepare, publish).                                                                                                                                          |
| Registry readback       | All three versions are on `latest`, each with SLSA v1 provenance. Their SHA-512 integrities equal the tarballs in the run's `npm-candidate-38961640954-1` artifact (compared 2026-10-16).                                                                                                                                                                                                              |
| Installed consumer      | A fresh npm installation of React 0.12.0 with React 19.3.1 resolved tokens 0.8.0, icons 0.6.0 and contracts 0.9.1, exposed 271 exports from CJS and from the ESM entry, and server-rendered ThemeProvider at `density="compact"` with a touch `DensityScope`, Button, a LocationPin with `onOpen`, and a Tag with `removeLabel`. `@kozmos-ds/tokens/css/density.css` resolves. The same with React 18. |
| Tags / GitHub releases  | `release:tag` dry-run passed, it created the three tags and releases at `5c3b7ecc`, and a second dry-run found them in place. React 0.12.0 is Latest.                                                                                                                                                                                                                                                  |
| Website / Storybook     | [Pages 38954550633](https://github.com/vodoco/kozmos-design-system/actions/runs/38954550633) built and deployed this exact SHA. The live Storybook's `index.json` lists the ThemeProvider Density story and the new LocationPin stories (Place among them); the removed ones are gone.                                                                                                                 |

Note: CI on #273's merge to main (`08207f45`) failed once on the iOS interaction test
`testAPressDrawsEachFillsOwnPressedToken` ("Timed out while evaluating UI query"), as on 8 Oct, on code its PR run
passed; its re-run passed. A fix is tracked separately.

Change details: [React](../packages/react/CHANGELOG.md#0120), [tokens](../packages/tokens/CHANGELOG.md#080),
[product-contracts](../packages/product-contracts/CHANGELOG.md#091) and the
[generated AI changelog](../.ai-skills/api-changelog.md). Upgrading from 0.11.0:

- **LocationPin's look and API change** (decisions 79–81). Remove `variant`, `size`, `tint` and `offFloor`; write the
  number into `label` yourself; pass `externalLabel` for visible words. A featured tile and a place are anchored at
  their dot's centre, 3 above their foot. `data-featured` and `data-off-floor` are gone; `data-kind`,
  `data-interactive` and `data-disabled` are new. A selected result is theme 600, not the theme fill.
- **On a map:** with `onOpen`, a second touch tap within 500 ms stays on the pin, and MapLibre fires the map's `click`
  for a marker too: a click handler that clears the selection should skip clicks inside `.kozmos-location-pin`.
- **Density is opt-in.** At the default, touch, nothing changes size, except that Pagination's Previous and Next are
  now the small Button (still 44 in touch, with the same padding).
- **Switch and Checkbox keep a caller's `aria-describedby`** and join their error's to it; a caller's
  `aria-invalid={false}` no longer hides a shown error. A caller's `onCheckedChange` on Checkbox no longer stops
  `checkbox_toggled`.
- **Toast reads its direction:** a test that looked for `space-x-4` or `pr-8` on a toast finds `gap-4` and `pe-8`.

SwiftUI and Compose changes ship from the repository at this commit, not a native registry: `.kozmosLocationPinAt`
on SwiftUI (`.position` mirrors in right-to-left), physical side labels, and the pin's analytics on both (see their
CHANGELOGs). Figma (LocationPin updated and audited clean), Code Connect (published and read back), external Claude
Design artifacts and product deployments are separate.

### 0.12.1

Published on 2026-10-17 from `8207ff4b390335a9c0afbe28f6e4d4d6e28f1738`, the version merge
[#301](https://github.com/vodoco/kozmos-design-system/pull/301). It carries two React fixes: every Kozmos field
draws in Safari 26.0–26.3 as in the other engines (GAP-174,
[#279](https://github.com/vodoco/kozmos-design-system/pull/279)), and ColorPicker mirrors right to left, its swatch,
open button and hue and opacity gradients ([#282](https://github.com/vodoco/kozmos-design-system/pull/282)). React
alone moves; tokens 0.8.0, icons 0.6.0 and product-contracts 0.9.1 are unchanged and not planned. At Olcay's request
Claude merged the version PR, ran the pre-flight, dispatched the release and approved the protected `npm-release`
deployment, as `vodoco`, for this release only.

| Evidence                | Verified result                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Versions                | React 0.12.1 on npm `latest`; it pins tokens 0.8.0, icons 0.6.0 and product-contracts 0.9.1 exactly.                                                                                                                                                                                                                                                                                                                                                                             |
| Exact main-push CI      | [39058268738](https://github.com/vodoco/kozmos-design-system/actions/runs/39058268738): all 17 jobs succeeded on the first attempt, including web, iOS and Android; its new step found the release workflow's 5 SHA-pinned actions to be commits (#295). Bundle Size Analysis, Visual Regression, Lighthouse CI, Pages and Site succeeded on the merge.                                                                                                                          |
| Preflight / publication | `pnpm release:preflight` against that run passed (credential placement, request, evidence and plan; 0.12.1 not on npm). [39061203007](https://github.com/vodoco/kozmos-design-system/actions/runs/39061203007) succeeded (guard, prepare, publish).                                                                                                                                                                                                                              |
| Registry readback       | 0.12.1 is on `latest` with SLSA v1 provenance (Sigstore log index 3299501080). Its SHA-512 integrity equals the one the publish job printed, and the job verified the approved tarball in the registry.                                                                                                                                                                                                                                                                          |
| Installed consumer      | A fresh npm installation of React 0.12.1 with React 19.3.1 resolved tokens 0.8.0, icons 0.6.0 and contracts 0.9.1, exposed 271 exports from CJS and from the ESM entry, and server-rendered ThemeProvider with a right-to-left Button, ColorPicker and Input. The same with React 18.3.1. The installed stylesheet carries the owned field rules (the swatch at `inset-inline-start`, the OTP cells, the AI input), and the ColorPicker module the right-to-left range gradient. |
| Tags / GitHub releases  | `release:tag` dry-run passed, it created `@kozmos-ds/react@0.12.1` at `8207ff4b`, and a second dry-run found it in place. React 0.12.1 is Latest.                                                                                                                                                                                                                                                                                                                                |
| Website / Storybook     | [Pages 39058268690](https://github.com/vodoco/kozmos-design-system/actions/runs/39058268690) built and deployed this exact SHA. The live Storybook's `index.json` (608 entries) lists ColorPicker Open, Search Default and Textarea WithError, and their iframes answer.                                                                                                                                                                                                         |

Change details: [React](../packages/react/CHANGELOG.md#0121) and the
[generated AI changelog](../.ai-skills/api-changelog.md). Upgrading from 0.12.0:

- **A field's `className` and Safari 26.0–26.3.** Those versions apply no `@scope` rule to an `<input>` or a
  `<textarea>`, so a utility class passed to a field's `className` never reaches the field there (it still does in
  Chrome, Edge, Firefox and Safari 26.4). Style a field through its props, the provider's `tokens`, an inline
  `style` or your own CSS, and the layout around it through `wrapperClassName` (the README's "Fields in Safari").
- **ColorPicker right to left:** the swatch sits at the inline start, the open button at the inline end, and the hue
  and opacity gradients run with their sliders. Left to right nothing changes.
- **Build output:** the UMD file gains two parentheses round the factory, and the stylesheet writes `@media`
  preludes without spaces (#283's toolchain); no rule changed.

SwiftUI and Compose changes ship from the repository at this commit, not a native registry (see their CHANGELOGs):
the SwiftUI default analytics log (#286); Android's unused `com.kozmos.utils` analytics copies removed, with a
migration note (#288); ColorPicker's colour square right to left (#290), the iOS format row at phone widths (#296),
Compose's format row and palette field at large text (#298, #299); `KozmosIcon` drawing all 80 icons on SwiftUI
(#297); and POI detail tags drawing Kozmos icons, with the additive `iconName` (#300). The native Code Connect,
with the library icons (#293), was published and read back on 17 Oct (SwiftUI 214, Compose 209 mappings). External
Claude Design artifacts and product deployments are separate.

### 0.12.2

Published on 2026-10-22 from `afcc2fbdc3d6324e9cc0d3c24a9e7d87670b0bd7`, the version merge
[#374](https://github.com/vodoco/kozmos-design-system/pull/374). It carries four React patches:

- a framed `MapView` has the control radius, 16, as the natives do
  ([#338](https://github.com/vodoco/kozmos-design-system/pull/338));
- POIDetailPanel draws an item's `iconName` icon when its `iconUrl` is unsafe or fails to load (GAP-178,
  [#349](https://github.com/vodoco/kozmos-design-system/pull/349));
- POI detail tags draw every name `KozmosIcon` draws on iOS and Android
  ([#308](https://github.com/vodoco/kozmos-design-system/pull/308));
- Stepper marks its current step ([#335](https://github.com/vodoco/kozmos-design-system/pull/335)).

React alone moves; tokens 0.8.0, icons 0.6.0 and product-contracts 0.9.1 are unchanged and not planned. At Olcay's
request (21 Oct: a full release once #335 merged) Claude merged the version PR, ran the pre-flight, dispatched the
release and approved the protected `npm-release` deployment, as `vodoco`, for this release only.

| Evidence                | Verified result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Versions                | React 0.12.2 on npm `latest`; it pins tokens 0.8.0, icons 0.6.0 and product-contracts 0.9.1 exactly.                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Exact main-push CI      | [39743530429](https://github.com/vodoco/kozmos-design-system/actions/runs/39743530429): all 17 jobs succeeded on the first attempt, including web, iOS and Android. It waited about 8 minutes while the workflow's concurrency cancelled the main run for #335's merge (#337, queued, makes a main run wait for the one before it instead). Bundle Size Analysis, Visual Regression, Lighthouse CI, Pages and Site succeeded on the merge.                                                                                                                   |
| Preflight / publication | `pnpm release:preflight` against that run passed on 22 Oct (credential placement, request, evidence and plan; 0.12.2 not on npm). [39821259752](https://github.com/vodoco/kozmos-design-system/actions/runs/39821259752) succeeded (guard, prepare, publish).                                                                                                                                                                                                                                                                                                |
| Registry readback       | 0.12.2 is on `latest` with SLSA v1 provenance (Sigstore log index 3394851033). Its SHA-512 integrity equals the one the publish job printed, and the job verified the approved tarball in the registry.                                                                                                                                                                                                                                                                                                                                                      |
| Installed consumer      | A fresh npm installation of React 0.12.2, lifecycle scripts off, with React 19.3.1 resolved tokens 0.8.0, icons 0.6.0 and contracts 0.9.1 and exposed 271 exports from CJS and from the ESM entry. Server-rendered: Stepper marks one step `aria-current="step"`, and a framed MapView is `rounded-control` (0.12.1, installed the same way, gave none and `rounded-container`). The same with React 18.3.1. The ESM bundle names the POI tags' wayfinding glyphs (`elevator-up`, `follow-the-line`, `security-control`, `log-in-01`), which 0.12.1's lacks. |
| Tags / GitHub releases  | `release:tag` dry-run passed, it created `@kozmos-ds/react@0.12.2` at `afcc2fbd`, and a second dry-run found it in place. React 0.12.2 is Latest.                                                                                                                                                                                                                                                                                                                                                                                                            |
| Website / Storybook     | [Pages 39743530550](https://github.com/vodoco/kozmos-design-system/actions/runs/39743530550) built and deployed this exact SHA. The live Storybook's `index.json` (609 entries) lists MapView, Stepper and POIDetailPanel. Read in Chromium, MapView Default draws a 16px corner and Stepper Default marks one step current.                                                                                                                                                                                                                                 |

Change details: [React](../packages/react/CHANGELOG.md#0122) and the
[generated AI changelog](../.ai-skills/api-changelog.md). Upgrading from 0.12.1, with no API change:

- **A framed MapView's corners are 16, not 20.** A frame of yours that clips a framed MapView at its corners takes
  the control radius, or it cuts the map's border. A map that is the screen, inside `AdaptiveMapShell`, is
  `variant="fill"`, with no border and no corners.
- **POIDetailPanel's artwork falls back:** an item whose `iconUrl` is unsafe or fails to load draws its `iconName`'s
  icon, and a summary fact its kind's glyph, where it drew nothing.
- **POI detail tags draw 27 more names,** the wayfinding glyphs and four outlines, where they drew only the label.
- **Stepper's current step is `aria-current="step"`,** so a screen reader hears it.

SwiftUI and Compose changes ship from the repository at this commit, not a native registry (see their CHANGELOGs):

- the SwiftUI batching analytics modifier delivers as React's provider does (#307);
- a service's POI tag draws its own artwork on iOS (#309);
- the breadcrumb's current page (#322) and the toast's announcement (#334), on both;
- Dynamic Type headings (#331), radios' and toggle buttons' state (#332) and NavigationItem's icon colour (#333) on
  iOS;
- on Compose:
  - the backdrop leaves the focus order (#314);
  - pagination says its words once (#321);
  - FileUpload shows the file's name (#323);
  - Avatar's initials (#324);
  - MapView's fill corners (#325);
  - Popover's side (#326);
  - SplitButton's (#327) and WayfindingCard's (#329) radii;
  - the table header's line (#328);
- POI artwork's fallback (#349) and Stepper's current step (#335) on both.

Every component page's SwiftUI and Compose tabs show the compiled, real API (#310, #312, #315, #317). Figma, Code
Connect, external Claude Design artifacts and product deployments are separate.

### 0.13.0

Published on 2026-10-26 from `ba2a28f427b596d63ee069270f871f4be13dfd41`, the version merge
[#407](https://github.com/vodoco/kozmos-design-system/pull/407). React 0.13.0, icons 0.7.0 and tokens 0.8.1;
product-contracts 0.9.1 is unchanged and not planned. It carries the web's own date and time panels
(decisions 104 and 105, GAP-186): `Calendar` (#352), and DatePicker (#361), DateRangePicker (#366) and TimePicker
(#369) opening it; the 29 icon names the natives draw beyond the library (GAP-179, #364); the product's words on
Pagination, SplitButton and the toast's close (GAP-182, GAP-168); list rows drawn as Figma draws them (#372, #386);
MultiSelect's 44px buttons (#397) and its forced-colours input (#401); a sheet fitted to the assistant (#404); and a
smaller stylesheet: 20 measured trims (#395), and Tailwind's compiler defaults registered rather than declared on
every element (#381). The published `style.css` is 30,539 bytes gzip, down from 0.12.2's 31,414 (`gzip -9`), with
Calendar's and the pickers' panels in it.

Claude dispatched the release after the pre-flight passed (Olcay, 25 Oct). Olcay then asked Claude in chat to
approve the protected `npm-release` deployment for him, and Claude approved it, as `vodoco`, for this release only,
as for 0.12.2.

| Evidence                | Verified result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Versions                | React 0.13.0, icons 0.7.0 and tokens 0.8.1 on npm `latest`. React pins tokens 0.8.1, icons 0.7.0 and product-contracts 0.9.1 exactly.                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Exact main-push CI      | [40366715021](https://github.com/vodoco/kozmos-design-system/actions/runs/40366715021): all 17 jobs succeeded on the first attempt, including web, iOS and Android. Bundle Size Analysis, Visual Regression, Lighthouse CI, Pages and Site succeeded on the merge.                                                                                                                                                                                                                                                                                                                    |
| Preflight / publication | `pnpm release:preflight` against that run passed on 26 Oct (credential placement, request, evidence and plan; none of the three on npm). [40374438773](https://github.com/vodoco/kozmos-design-system/actions/runs/40374438773) succeeded (guard, prepare, publish).                                                                                                                                                                                                                                                                                                                  |
| Registry readback       | All three are on `latest` with SLSA v1 provenance (Sigstore log indexes 3493440859 for icons, 3493481771 for tokens and 3493534973 for React). Each SHA-512 integrity equals the one the publish job printed, and the job verified the approved tarballs in the registry.                                                                                                                                                                                                                                                                                                             |
| Installed consumer      | A fresh npm installation of React 0.13.0, lifecycle scripts off, with React 19.3.1 resolved tokens 0.8.1, icons 0.7.0 and contracts 0.9.1 and exposed 272 exports from CJS and from the ESM entry, `Calendar` the new one (0.12.2, installed the same way: 271, none of them `Calendar`). Server-rendered: a Button, and a `Calendar` for October 2026 as a `role="grid"`. `kozmosIconNamesBeyondTheLibrary` lists 29 names (icons 0.6.0 has none). The same with React 18.3.1, where Calendar's server render printed React 18's `useLayoutEffect` warning, fixed for 0.14.0 (#412). |
| Tags / GitHub releases  | `release:tag` dry-run passed, it created `@kozmos-ds/icons@0.7.0`, `@kozmos-ds/tokens@0.8.1` and `@kozmos-ds/react@0.13.0` at `ba2a28f4`, and a second dry-run found all three in place. React 0.13.0 is Latest.                                                                                                                                                                                                                                                                                                                                                                      |
| Website / Storybook     | [Pages 40366714873](https://github.com/vodoco/kozmos-design-system/actions/runs/40366714873) built and deployed this exact SHA. The live Storybook's `index.json` (622 entries) lists Calendar's six stories.                                                                                                                                                                                                                                                                                                                                                                         |
| Code Connect            | Published from this commit on 26 Oct: 213 React, 214 SwiftUI and 209 Compose docs, every dry run valid first, Compose's `Select.figma.kt` (`KozmosSelectTrigger`, #341) among them (Olcay, 24 Oct).                                                                                                                                                                                                                                                                                                                                                                                   |

Change details: [React](../packages/react/CHANGELOG.md#0130), [icons](../packages/icons/CHANGELOG.md#070),
[tokens](../packages/tokens/CHANGELOG.md#081) and the [generated AI changelog](../.ai-skills/api-changelog.md).
Upgrading from 0.12.2:

- **The date and time pickers open Kozmos's panels** in Chromium, Edge and Safari: a button at each field's end
  opens a Calendar, or for TimePicker a list of times, in a Popover. The value APIs are unchanged, and the new props
  are optional. Firefox 146 keeps the browser's date fields, as no page can hide its picker button (Mozilla's
  webcompat bug 2048623, which waits on platform bug 2051201); it gets TimePicker's list. DateRangePicker's two fields are labelled beside their inputs, not around them.
- **List rows are 44 tall** (40 at compact density), with a light active row and the chosen row's check at the
  end, in Combobox, MultiSelect, Select and Listbox. A screen that fitted a list to 36px rows shows fewer rows.
- **MultiSelect's clear and open are 44px buttons,** so its chips wrap 16px sooner.
- **The stylesheet no longer has utilities nothing in Kozmos uses** (`container`, `hidden`, `pl-8`, `rounded-lg`
  and the rest the React changelog lists). A product class that relied on Kozmos's stylesheet for one needs its own.
- **Code that switches exhaustively over `KozmosIconKey`** now sees 29 more names; an app that looks an icon up by
  name brings in 19.9 KB gzip of icons where it brought in 11.8.
- **`ToastClose` is named "Dismiss notification"** when the caller passes no `aria-label`.

SwiftUI and Compose changes ship from the repository at this commit, not a native registry: both native
CHANGELOGs cut `## 0.13.0 — repository snapshot` here. Since 0.12.2:

- **API, on SwiftUI:** right to left, a tooltip's `.left` and `.right` are now the view's own left and right, and
  the new `.leading` and `.trailing` follow the reading direction (#368), so a `switch` over `KozmosTooltipSide`
  with no `default` needs the two new cases. On Compose: `KozmosText(style =)` (#339), `KozmosSelectTrigger` (#341),
  `KozmosAnalyticsProvider` (#343) and a tooltip on its trigger's leading or trailing side (#367).
- **On both:** the product's words for Pagination (#342), SplitButton's menu half (#346), POICard's and
  WayfindingCard's close buttons (#345), the toast's close (#350) and FileUpload, which also tells the product when
  a file is removed (#357, GAP-185); `KozmosIcon` draws `layers-three-01` and `walking` (#360, GAP-181); an alert's
  variant reaches its icon, title and description (#330); accordion triggers say whether their panel is open
  (#318); muted text and icons are foreground/400 (#393).
- **The pickers:** SwiftUI's are Kozmos fields around the system pickers (#353), and Compose's open Material 3's
  pickers in Kozmos fields (#351), writing dates and times in the locale's style on the device's clock (#347,
  GAP-183); the date and time pickers' icons say nothing (#316, #319).
- **On iOS:** twelve parts take a tap across what they draw (#392); right to left, five parts (#356), the route
  track (#348), a tooltip (#371) and the AI search button's ring (#363) draw as React does; six parts draw a
  `KozmosIcon` in their own colour (#340); the empty state (#362), the save-location pencil's 44pt target (#388),
  a selected navigation item (#344) and bottom-navigation tile (#355) in the person's language; MultiSelect and
  Combobox stay closed when they start unusable (#402).
- **On Compose:** 44dp targets for Pagination, list rows and MultiSelect, and an inert MultiSelect or colour
  picker changes nothing (#396); an icon-only toggle button can be named (#320); the empty state's and route
  option's icon colours (#354, #358); a side tooltip's tip right to left (#365).

Figma (the importer's list rows, #385, which Olcay ran Update for on 23 Oct), external Claude Design artifacts and
product deployments are separate.

### 0.14.0

Published on 2026-11-01 from `5df3af1ff96e4670571564b067e33d68ac1696d5`, the version merge
[#452](https://github.com/vodoco/kozmos-design-system/pull/452). React 0.14.0 alone moves; icons 0.7.0, tokens 0.8.1
and product-contracts 0.9.1 are unchanged and not planned. It carries MAP-64's tour family (decision 116): `TourStep`
(GAP-188, #422, #444), Backdrop's cut-out (GAP-189, #408), `PopoverAnchor` (GAP-190, #410), Stepper's dots (GAP-191,
#409) and options under their groups (GAP-192, #411). A fixed Backdrop is drawn in the theme's portal, with
`placement` (#419), and the design config's reduced motion reaches that portal (#418). Live parts keep speaking under
an open Select or Menu (GAP-193, #420), a card with no header pays its top (GAP-194, #421, React's half), a composed
tree's rows are treeitems (GAP-204, #435), Accordion opens over its content's height (#423), Calendar renders on the
server under React 18 without a warning (#412), and seven defects the website found are fixed (#416). A trim pass
took 1.38 KB off the whole library (#428). The published `style.css` is 31,604 bytes gzip, up from 0.13.0's 30,539
(`gzip -9`). On this commit CI's analyzer reads Everything at 93.15 of 100 KB and the stylesheet at 31.27 of 32 KB.

Olcay approved this release in advance, for 0.14.0 only, and on 1 Nov said "publish 0.14.0 if everything's green".
Claude dispatched the release after the pre-flight passed and approved the protected `npm-release` deployment, as
`vodoco`, for this release only, as for 0.12.2 and 0.13.0.

| Evidence                | Verified result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Versions                | React 0.14.0 alone on npm `latest`. It pins tokens 0.8.1, icons 0.7.0 and product-contracts 0.9.1 exactly.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Exact main-push CI      | [41345138914](https://github.com/vodoco/kozmos-design-system/actions/runs/41345138914), 17 jobs. **Attempt 1 failed in iOS Build,** on `KozmosPOIDetailIconFallbackTests.testAFailedAssetFallsBackToTheIconName` and `testAFailedAssetFallsBackToTheSystemImage`. The commit changes no iOS code, and iOS is not published to npm. One re-run of the failed job, attempt 2, passed: all 17 jobs, 710 iOS tests with 0 failures, those two passing by name. The test's own fix goes in a separate pull request. [Bundle Size Analysis](https://github.com/vodoco/kozmos-design-system/actions/runs/41345138867), [Visual Regression](https://github.com/vodoco/kozmos-design-system/actions/runs/41345138875), [Lighthouse CI](https://github.com/vodoco/kozmos-design-system/actions/runs/41345138866) and [Site](https://github.com/vodoco/kozmos-design-system/actions/runs/41345138918) succeeded on the merge. |
| Preflight / publication | `pnpm release:preflight` against attempt 2 of that run passed on 1 Nov (credential placement, request, evidence and plan; 0.14.0 not on npm). [41353096069](https://github.com/vodoco/kozmos-design-system/actions/runs/41353096069) succeeded (guard, prepare, publish).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Registry readback       | 0.14.0 is on `latest` with SLSA v1 provenance (Sigstore log index 3636247261, publish attestation 3636266989). Its SHA-512 integrity, `sha512-WbzQVP2EeOXicJd…kRX6fJHi8MWRQ==`, equals the one the publish job printed, and the job verified the approved tarball in the registry. Unpacked 1,847,032 bytes in 177 files (0.13.0: 1,759,813 in 170).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Installed consumer      | A fresh npm installation of React 0.14.0, lifecycle scripts off, with React 18.3.1 and with React 19.3.1. Each resolved tokens 0.8.1, icons 0.7.0 and contracts 0.9.1 and exposed 274 exports from CJS and from the ESM entry (0.13.0: 272), with `TourStep`, `PopoverAnchor`, `Backdrop`, `Stepper`, `Combobox`, `TreeParentItemRow` and `TreeChildItemRow` present in both. Server rendering passed for Stepper's dots, Card, TourStep, Backdrop and a tree row, which reads `role="treeitem"`.                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Tags / GitHub releases  | `release:tag` dry-run passed, it created `@kozmos-ds/react@0.14.0` at `5df3af1f` with 111 lines of notes, `git ls-remote` and `gh release list` read it back, and a second dry-run found it in place. React 0.14.0 is Latest.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Website / Storybook     | [Pages 41345138951](https://github.com/vodoco/kozmos-design-system/actions/runs/41345138951) built and deployed this exact SHA. The live Storybook's `index.json` has 647 entries, 12 of them Core/Overlays/TourStep; its iframe and the site's `components/tour-step/` page answer.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Code Connect            | Not republished: no `.figma.tsx`, `.figma.swift`, `.figma.kt` or linked config changed since the last publish, from `422cfd91`. Parse gives the same 218 React documents with no errors, and a dry run is valid. TourStep has no Code Connect yet: Olcay ruled on 1 Nov that it waits for the native TourStep, since the parity check needs every node on all three platforms.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

Change details: [React](../packages/react/CHANGELOG.md#0140) and the
[generated AI changelog](../.ai-skills/api-changelog.md). Upgrading from 0.13.0:

- **A fixed `Backdrop` moves to the theme's portal.** The element and its children (a step card) are in the provider's
  portal root, not in the markup they are rendered in: a product that queried them there finds them in the portal,
  and the element carries the provider's `data-kozmos-density`. Its class, id, attributes and ref are unchanged, it
  adds no wrapper, and React still carries its children's events up the tree it is rendered in.
  - **It is no longer in the server's HTML:** it is drawn a render or two after hydration, once the provider's portal
    exists. An inline one renders on the server as before.
  - **It stacks with the popovers:** whichever opened last is on top, so a Backdrop opened while a Popover, Menu or
    Tooltip is open dims it, and one opened after sits above it. It was under every popover.
  - **Inside a Dialog, Drawer or BottomSheet** it is drawn in the modal's content, as it was drawn in place before.
  - **A product that dimmed a region with `className="absolute"` passes `placement="inline"` now.** A fixed backdrop
    given a positioning class warns once in development and says so.
- **`MapView` is its own stacking context.** A fixed element rendered inside the map that does not portal, a fixed
  `FloatingActionButton`, a `DynamicIsland` or a product's own, now stacks inside the map, under a sticky header and
  the shell's chrome: render it outside the map, or portal it out.
- **`CardContent` or `CardFooter` as a card's first child pays the top:** 24, or 16 with `padding="compact"`. A spacer
  or top margin inside the part now gives that room twice, so remove it. A top padding passed to the part (`pt-6`,
  `p-6`) replaces the new one rather than adding to it, and can go too. A spacer element before the part keeps it from
  being first, so nothing changes until it is removed. A header-led card, and a part inside a wrapper such as a
  `form`, draw as before.
- **Accordion now moves.** It opens and closes over its content's height in 280ms, where it snapped, and its chevron
  turns on the same tokens, where it took 200ms. Both snap under reduced motion, the browser's or the design config's.
- **Live parts say their liveness:** every Kozmos part with a live role also carries `aria-live`. A caller's own
  still wins, and `live="off"` sets none. While a Select or a modal Menu is open, the page stays in reach only where
  Radix keeps it visible: boxes marked `aria-live` that were there as it opened. So a product's own region with a live
  role and no `aria-live` is hidden and out of reach then.
- **A modal `Menu` makes the page inert while it is open,** as Select does; `modal={false}` makes nothing inert.
  `Menu` and `Popover` are now Kozmos's own roots around Radix's, with the same props.
- **`PopoverContent` gives focus back** when it closes with focus lost (Escape, or a button in it): to what had focus
  as it opened, else to the anchor's element. A press outside leaves focus where it landed, as before, and
  `onCloseAutoFocus` with `event.preventDefault()` takes it over.
- **A press in Combobox's or MultiSelect's list that misses a row** (a group's label, the list's padding, the gap
  between rows) leaves the list open and focus in the field, where it closed the list and dropped focus to the page.
- **`TreeItemRow`, `TreeParentItemRow` and `TreeChildItemRow` are treeitems,** with `aria-level`, `aria-expanded`,
  `aria-selected` and `aria-disabled` from the props they already take. A caller's own `role` or `aria-*` still wins,
  and with another role the row adds no tree state. Compose a tree in a `Tree` with children, an expanded parent's
  children in a `<div role="group">` right after its row. A tree from `data` gains `aria-level` alone.
- **What the website found,** with the props unchanged (the React changelog has each one):
  - a Button drawn on a link, and Pagination's links, lose the browser's underline;
  - Listbox's long options end in an ellipsis in a list that no longer scrolls sideways, with no `title`;
  - BottomNavigation's bar is 72 tall at the default density, where it was 64, and pads its bottom by
    `env(safe-area-inset-bottom)`;
  - SplitButton's outline keeps its edge, and the seam tints its inline-end side alone;
  - Tooltip's tip and PopoverArrow overlap the body by 1px, and the tooltip sits where it did;
  - a muted `Text` on glass reads the foreground on glass, as Kozmos's own muted text does.
- **Reduced motion:** the design config's reaches the theme's portal, so a Spinner or Skeleton in a Popover, Dialog or
  Menu stops too, and it carries down to a nested provider. `useDesignConfig()` still returns its own config.
- **Build output:** the JavaScript writes `?.` as the source does, where it wrote each chain out. The syntax is no
  newer than before, as the build already wrote `??`, and an app that targets a browser older than Chrome 91 rewrites
  the chains itself. `surfaceClass` and `SURFACE_CLASSES` have a module of their own, with the same exports.

Nothing else needs changing. No export or prop was removed, and tokens, icons and product-contracts did not move.
`TourStep`, `PopoverAnchor`, `target`, `placement`, `variant="dots"` and `group` are optional additions: a Stepper
with no `variant` is the numbered one, a list with no groups draws as before, and a Backdrop with no target dims the
whole page.

SwiftUI and Compose changes ship from the repository at this commit, not a native registry. This version cut no
native snapshot, so both CHANGELOGs keep them under `Unreleased — repository source`. Since 0.13.0:

- **On iOS:** the floor switcher's tile (#415) and a part said in another language (#417) are one element to XCUITest,
  as they are to VoiceOver. A product's UI tests find a tagged part by its whole label or its identifier now; the
  CHANGELOG has the migration.
- **On both:** Stepper's Code Connect maps Numbered at Count 2 to 8 and shows no snippet for Dots (#409), and
  MapStatusPill's docs draw the walking figure with `KozmosIcon` (#413).
- **Not on either yet:** TourStep, Backdrop's cut-out, `PopoverAnchor`, Stepper's dots and option groups (decision
  116). SwiftUI's and Compose's half of GAP-194 is open in #437, and SwiftUI's muted text on glass (GAP-203) in #436.

Figma is not finished: TourStep's set is on the live file (node 2307:10045), and its painter fix (#450) is on `main`,
awaiting Olcay's Update. External Claude Design artifacts and product deployments are separate.

### 0.15.0

Published on 2026-11-04 from `08e9216c7f5440b45c1c3b9d0692b26113b05bb8`, the version merge
[#469](https://github.com/vodoco/kozmos-design-system/pull/469). React 0.15.0, icons 0.8.0 and product-contracts 0.10.0 move; tokens 0.8.1 is unchanged and not
planned. It carries the APIs of decision 119, less Stepper's objects (decision 149): Accordion's boxed form
(GAP-209, #457), CardTitle's `as` (GAP-205, #438), IconButton's `counter`, CardHeader's `actions` and Input's `action`
(GAP-197, GAP-169, GAP-154, #434), host actions on results and the details card (GAP-028, GAP-130, #430), Navbar's
`navigationAlign` and `logoInset`, Sidebar's `inset`, Drawer's inline `placement` and Tree's `divided` (GAP-196,
GAP-208, GAP-199, GAP-198, GAP-201, #433), Link's `external` (GAP-202, #441), Progress's ring (decision 131, #439),
`toast()` and `<Toaster>` (GAP-167, #426), the venue icon names (GAP-105, #460), AdaptiveMapShell's status and top
corners (GAP-123, #431), and `BuildingPresentation` and `SitePresentation` (GAP-175, #429). Production builds carry no
component names, so an app's bundler leaves out every part it does not use (#447); the stylesheet lost 0.66 KB before
what the release adds (#456); Notice draws each tone's own mark (#459); and TourStep's Close leaves the flow (#458).
The published `style.css` is 32,085 bytes gzip, up from 0.14.0's 31,604 (`gzip -9`). On this commit CI's analyzer
reads Everything at 95.74 of 100 KB and the stylesheet at 31.70 of 32 KB.

Olcay approved this release in advance, for 0.15.0 only, on 1 Nov. Claude dispatched the release after the pre-flight
passed and approved the protected `npm-release` deployment, as `vodoco`, for this release only, as for 0.12.2, 0.13.0
and 0.14.0.

| Evidence                | Verified result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Versions                | React 0.15.0, icons 0.8.0 and product-contracts 0.10.0 on npm `latest`. React pins tokens 0.8.1, icons 0.8.0 and product-contracts 0.10.0 exactly.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Exact main-push CI      | [41852084260](https://github.com/vodoco/kozmos-design-system/actions/runs/41852084260), all 17 jobs passing on attempt 1. [Bundle Size Analysis](https://github.com/vodoco/kozmos-design-system/actions/runs/41852084227), [Visual Regression](https://github.com/vodoco/kozmos-design-system/actions/runs/41852084419), [Lighthouse CI](https://github.com/vodoco/kozmos-design-system/actions/runs/41852084164) and [Site](https://github.com/vodoco/kozmos-design-system/actions/runs/41852084187) succeeded on the merge.                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Preflight / publication | `pnpm release:preflight` against attempt 1 of that run passed on 4 Nov at 16:18 (credential placement, request, evidence and plan; none of the three on npm), once GitHub's job API, about two minutes behind the run, read every job complete: the first attempt refused a job it still read as running. [41865970503](https://github.com/vodoco/kozmos-design-system/actions/runs/41865970503) succeeded (guard, prepare, publish), and its publish job verified the approved tarballs in the registry.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Registry readback       | All three are on `latest` with SLSA v1 provenance naming `08e9216c`, `.github/workflows/release.yml` and `refs/heads/main`, run 41865970503. Each SHA-512 integrity equals the one the publish job printed: React `sha512-5tPBhdKbYaq6C…+lwtexuN6q6lw==` (provenance on Sigstore log index 3691295224, publish attestation 3691297338), icons `sha512-SKJUi/wODhjF+…KURssdrFsUmIQ==` (3691285972, 3691288430) and product-contracts `sha512-IMsjdQ9otMJL7…PwP1uJvZ59Fpw==` (3691288737, 3691294618). React unpacks 1,971,839 bytes in 180 files (0.14.0: 1,847,032 in 177), icons 4,851,605 in 10 (0.7.0: 4,802,893 in 10) and product-contracts 82,949 in 8 (0.9.1: 68,749 in 8).                                                                                                                                                                                                                                                                                                                |
| Installed consumer      | A fresh npm installation of React 0.15.0 with React 19.3.1 and with React 18.3.1. Each resolved tokens 0.8.1, icons 0.8.0 and contracts 0.10.0 and exposed 276 exports from CJS and from the ESM entry (0.14.0: 274; `toast` and `Toaster` are new, and none went). Server rendering under ThemeProvider drew the boxed Accordion, CardTitle as an `h2` and as an `h3` without `as`, an external Link with `target="_blank"`, `noopener` and "opens in a new tab", a circular Progress, and an info Notice whose mark is not warning's; all 15 venue names resolve through `getIconComponent`. With `NODE_ENV=production`, Button has no `displayName`. The same probe against 0.14.0 fails every check (274 exports, `Button` named in production, none of the 15 venue names).                                                                                                                                                                                                                  |
| Tags / GitHub releases  | `release:tag` dry-run passed (it would create the three tags at `08e9216c`, with 138, 19 and 25 lines of notes), it created `@kozmos-ds/react@0.15.0`, `@kozmos-ds/icons@0.8.0` and `@kozmos-ds/product-contracts@0.10.0` at `08e9216c`, `git ls-remote` and `gh release list` read them back, and a second dry-run found all three in place. React 0.15.0 is Latest.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Website / Storybook     | [Pages 41852084474](https://github.com/vodoco/kozmos-design-system/actions/runs/41852084474) built and deployed this exact SHA. The live site was read on 4 Nov from the next deploy, [41893532341](https://github.com/vodoco/kozmos-design-system/actions/runs/41893532341) at `1f477743`, which changes no story, docs page or component source, only the Figma importer, its manifest, Toast's Code Connect files and two checks. Storybook's `index.json` has 675 entries (0.14.0: 647), among them Accordion's Boxed, Boxed Loading and Boxed States, Progress's Circular, Circular Sizes and Circular Complete, Link's External, Navbar's Navigation Align and Logo Inset, Toast's From A Call and Tones, and AdaptiveMapShell's Status And Top Corners and Exit Building. The Boxed and Circular iframes and the site's `components/accordion/` and `components/progress/` pages answer.                                                                                                   |
| Code Connect            | Published on 5 Nov from main `d869d950`, after the release's own mappings (Link's External, #443) and those that merged after it: Toast's Tone (#445), Accordion's boxed form (#464), Progress's ring (#465), IconButton's counter, CardHeader's actions and Input's action (#466), and Navbar's alignment and logo inset, Sidebar's inset, Drawer's placement and Tree's rows (#467). The dry runs were valid: 229 React documents, and 433 SwiftUI and Compose documents together. `figma:publish:linked` and `figma:publish:native:linked` uploaded React, SwiftUI and Compose. Read back through Figma's MCP server: Toast's tone variants on React, Progress's circular variants with shape, size and tone and Accordion's boxed variants with label, disabled and loading on Compose, and Navbar's `logoInset` on Compose, with no `navigationAlign` there, which is web only until 0.16.0. The full Dev Mode readback (`figma:connect:readback`) needs Figma desktop open and was not run. |

Change details: [React](../packages/react/CHANGELOG.md#0150), [icons](../packages/icons/CHANGELOG.md#080),
[product-contracts](../packages/product-contracts/CHANGELOG.md#0100) and the
[generated AI changelog](../.ai-skills/api-changelog.md). Upgrading from 0.14.0:

- **Production builds carry no component names.** Each part's `displayName` is set only when `process.env.NODE_ENV`
  is not `"production"`, so React DevTools shows `ForwardRef` or `Anonymous` in a production build. Your bundler, or
  the ESM CDN that serves the package, must replace `process.env.NODE_ENV`, as React itself needs: a page that loads
  the files in `dist` unbundled, with nothing to replace it, now throws `process is not defined` when it imports them.
  In 0.14.0 it threw later, when a `Backdrop` first rendered or a part reported an event with no `AnalyticsProvider`.
- **55 utilities nothing in Kozmos uses left the stylesheet.** A class a product passes through `className` applies
  only if Kozmos's stylesheet has it: `h-control`, `animate-spin`, `border-none` and the others the CHANGELOG lists now
  need the product's own Tailwind or CSS. Values are written without inner spaces (`calc(a*b)`), which only a tool
  reading `style.css` as text sees.
- **Drawer mirrors right to left.** Its close, the room `DrawerHeader` leaves for it, and the header's words are on
  logical sides. Left to right nothing moves.
- **CardTitle's ref is typed `HTMLHeadingElement`;** it was `HTMLParagraphElement`. A ref of either type still fits. A
  screen reader now hears its level; the title looks as it did.
- **Notice draws each tone's own mark:** `info` an info circle and `critical` an alert circle, where every tone drew
  the warning triangle. A caller's `icon` still wins.
- **TourStep's Close leaves the flow.** With the same lines a step is 32 shorter at touch density and 20 at compact, a
  coachmark 56 and 44, and the welcome card 4; a title beside Close may take one more line.
  `.kozmos-tour-step-header` holds the title too and renders on every card.
- **Progress past its `max` is full,** and `aria-valuenow` says `max`. On the web a bar drew empty and Radix logged an
  error.
- **Toasts follow the reading direction.** `ToastViewport` is at `sm:end-0` (the same left to right), and
  `ToastProvider` takes its swipe direction from the ThemeProvider's `dir` when it isn't told.
- **Icons:** `KozmosIconDefinition` gains `KozmosOwnedIconDefinition`, `source: "owned"`, for `utensils` and
  `accessibility`, which have no `figmaNodeId`: narrow on `source` before reading it. A lookup by name costs 23.44 KB
  gzip, up from 19.84; a named import costs what it did.
- **`inputVariants` and `InputStatus`** move to a module of their own and are exported as before.

Nothing else needs changing. No export or prop was removed, and every new prop is optional: a product that sets none
of them draws as before, apart from the changes above.

SwiftUI and Compose changes ship from the repository at this commit, not a native registry. This version cut no
native snapshot, so both CHANGELOGs keep them under `Unreleased — repository source`. Since 0.14.0:

- **On both:** Accordion's boxed form (#457), Link's `external` (#441), the circular Progress (#439), Navbar's
  `logoInset` (#433), the venue names (#460), host actions on results and the details panel (#430), the building and
  site presentations (#429), card titles as headings (#438), and a card's first part paying the top (GAP-194, #437).
  On Compose the card's, list's and group's `onHostAction` sits before `onAction`, with an overload that keeps
  0.14.0's positional calls.
- **On iOS:** a product's muted text on glass reads at 4.5:1 (GAP-203, #436).
- **Not on either yet:** `toast()` and its tones, AdaptiveMapShell's status and top corners, and the props decision
  134 leaves to 0.16.0 (IconButton's `counter`, CardHeader's `actions`, Input's `action`, Navbar's `navigationAlign`,
  Sidebar's `inset`, Drawer's inline `placement` and Tree's `divided`).

Figma is not finished: the importer at this commit draws 0.15.0's sets, and #470, after it, draws the parity rulings of
4 Nov (decisions 156 to 158). The live library takes them at Olcay's next Import Foundations and Update. External
Claude Design artifacts and product deployments are separate.

### 0.15.1

Published on 2026-11-06 from `4cc3d04119e9f6fe5494417d0bec14cc6de8f7b6`, the version merge
[#483](https://github.com/vodoco/kozmos-design-system/pull/483). React 0.15.1 and icons 0.9.0 move, and
`@kozmos-ds/styles` is published for the first time, at 0.15.1, with React; tokens 0.8.1 and product-contracts 0.10.0
are unchanged and not planned. It is a patch release (decision 161): about 39 of the register's items are promised for
0.16.0, and this release carries none of them. It carries the web packages of Vue 3 Phase 0 (GAP-148): the shared
stylesheet as a package of its own, which React takes its `style.css` and `reset.css` from and pins exactly
(GAP-149, #474, a patch since #481); `@kozmos-ds/icons/vue`, every icon as a Vue 3 component (#475); and Button's
recipe in a module of its own inside React, `recipes`, which `@kozmos-ds/vue` builds its Button from (#478). React's
exports, its HTML and its stylesheet are 0.15.0's: the published `style.css` is 0.15.0's byte for byte, 232,421
bytes and 32,085 gzip (`gzip -9`).

Olcay gave Claude this release to run end to end on 5 Nov ("Yes, run it end to end"), for 0.15.1 only: merge the
version PR, wait for main CI, run the pre-flight, dispatch, approve the protected `npm-release` deployment, and verify
the registry, provenance, a clean install and the tags, stopping to ask at any step that was not clean. Claude merged
#483, dispatched the release and approved the deployment, as `vodoco`, under that authority. It was not standing, and
it is spent.

A flaky test changed the order of the merges. On 5 Nov main CI on `7930b86f` (#479) failed once, on one test alone:
Calendar's "moves by day, week, the week's ends, month and year from the keyboard" took 5,567 ms against its 5,000 ms
limit (2,573 ms on `a06cb073`'s run). #479 changes no React code, and a re-run of the failed job passed. At 23:00 the
same test timed out on #483's own CI (5,249 ms). So #485, which splits the test in four, merged first, at 00:06 on
6 Nov as `b8222809`: it changes a test only and ships nothing, so 0.15.1's contents stayed as reviewed, and it took
the flake out of the version merge's main CI, which the pre-flight needs green. Main CI on `b8222809` passed, #483 was
brought up to date with it (head `d7a16613`, its diff against main unchanged), and it merged at 07:46 as `4cc3d041`.
Times are UTC.

| Evidence                | Verified result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Versions                | React 0.15.1, `@kozmos-ds/styles` 0.15.1 and icons 0.9.0 on npm `latest`. React pins icons 0.9.0, styles 0.15.1, tokens 0.8.1 and product-contracts 0.10.0 exactly.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Exact main-push CI      | [42183089882](https://github.com/vodoco/kozmos-design-system/actions/runs/42183089882), all 17 jobs passing on attempt 1, done at 08:51. [Bundle Size Analysis](https://github.com/vodoco/kozmos-design-system/actions/runs/42183089781), [Visual Regression](https://github.com/vodoco/kozmos-design-system/actions/runs/42183089806), [Lighthouse CI](https://github.com/vodoco/kozmos-design-system/actions/runs/42183089795) and [Site](https://github.com/vodoco/kozmos-design-system/actions/runs/42183089801) succeeded on the merge.                                                                                                                                                                                                                                                                                                                                                 |
| Preflight / publication | `pnpm release:preflight` against attempt 1 of that run passed on 6 Nov (credential placement, request, evidence and plan; none of the three on npm). [42190882501](https://github.com/vodoco/kozmos-design-system/actions/runs/42190882501), dispatched at 08:53, succeeded: guard and prepare approved the candidate (React 0.15.1, styles 0.15.1 and icons 0.9.0 to `latest`), the `npm-release` deployment was approved at 08:56, and publish finished at 09:02. The publisher put dependencies first: icons 0.9.0 at 08:58:59, styles 0.15.1 at 09:01:02 and React 0.15.1 at 09:02:31, each with its provenance on Sigstore (log index 3713529173, 3713573873 and 3713601760), and it verified the approved tarballs in the registry.                                                                                                                                                    |
| Registry readback       | All three are on `latest`: 0.15.1, 0.15.1 and 0.9.0. Each package's attestations answer 200, with a publish attestation (v0.1) and SLSA v1 provenance naming this repository, `release.yml` on `refs/heads/main`, `4cc3d041` and run 42190882501; each package's `repository.directory` names its folder.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Installed consumer      | A fresh npm installation of React 0.15.1 with React 19.3.1 and with React 18.3.1 exposed 276 exports from CJS and from the ESM entry, with the same names as 0.15.0. Against a clean installation of 0.15.0, 38 server renders (Button in every variant, size and emotion, `isLoading`, disabled, `buttonVariants`, and a composed Pagination) are identical, and React's `style.css` and `reset.css` are 0.15.0's and `@kozmos-ds/styles`' own, byte for byte. With `NODE_ENV=production`, Button has no `displayName`. `@kozmos-ds/styles` alone installs only itself. `@kozmos-ds/icons/vue`, with Vue 3.5.45 and no React, exposes 1,212 exports and renders on the server an `<svg>` that takes its size, colour, stroke, class and `aria-*`. The first probe passed `loading`, which is not a Button prop, and React warned; it was corrected to `isLoading`, and the rerun was clean. |
| Tags / GitHub releases  | `release:tag` dry-run passed, it created `@kozmos-ds/styles@0.15.1`, `@kozmos-ds/icons@0.9.0` and `@kozmos-ds/react@0.15.1` at `4cc3d041`, and a second dry-run found all three in place. `git ls-remote` and `gh release list` read them back on 6 Nov. React 0.15.1 is Latest.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Website / Storybook     | [Pages 42183089814](https://github.com/vodoco/kozmos-design-system/actions/runs/42183089814) built and deployed this exact SHA, and is the latest deploy. Read on 6 Nov: the site, its `get-started/` page and Storybook's iframe answer, and Storybook's `index.json` has 675 entries, as for 0.15.0; the release changes no story.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Code Connect            | Not republished: no `.figma.tsx`, `.figma.swift`, `.figma.kt`, linked config or native source changed since the last publish, from `d869d950` on 5 Nov. The Dev Mode readback (`figma:connect:readback`) run on 5 Nov read nothing back: every one of the 299 nodes asked (each asked twice) failed to parse, as Figma now answers with a JSON value followed by more text. Its fix is #482.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

npm holds two things the plan did not name. **`@kozmos-ds/styles` also carries `0.0.0-stage`,** published at
08:59:24 under the `vodoco` npm user, the moment the publish job began publishing styles, a new name: 2 files, 339
bytes, no provenance, and npm's own description, "Temporary package placeholder for staged publishing". 0.15.1 itself
is dated 09:01:02, after npm printed "Your package is being processed and may take a few minutes to become
available". The job ran a plain `npm publish` with the planned tarballs, and its log shows nothing else. npm's
documentation of staged publishing says that staging a package that does not exist yet publishes a `0.0.0-stage`
placeholder; it does not say why a direct publish of a new name made one, or what becomes of it. `latest` is 0.15.1,
and no ordinary range matches a prerelease. It is expected for the next new name, `@kozmos-ds/vue`. Olcay chose on 6 Nov to
deprecate it, with his npm login (`npm deprecate @kozmos-ds/styles@0.0.0-stage`), rather than unpublish it. **`next` is
stale on four packages:** on react, icons, tokens and product-contracts it still points at 0.1.0, from the first
release on 23 Sep, so `@kozmos-ds/react@next` installs 0.1.0. Olcay chose on 6 Nov to remove it from all four, with his
npm login (`npm dist-tag rm <package> next`). Decision 162 keeps `next` for separate prerelease dispatches, such as `@kozmos-ds/vue`'s.

Change details: [React](../packages/react/CHANGELOG.md#0151), [styles](../packages/styles/CHANGELOG.md#0151),
[icons](../packages/icons/CHANGELOG.md#090) and the [generated AI changelog](../.ai-skills/api-changelog.md).
Upgrading from 0.15.0:

- **Nothing needs changing.** React exports the same 276 names and renders the same HTML, and
  `@kozmos-ds/react/style.css`, `@kozmos-ds/react/reset.css` and `@kozmos-ds/react/dist/style.css` resolve as they
  did, to the same bytes.
- **React depends on `@kozmos-ds/styles`,** pinned exactly, so an installation of React adds it. It ships no
  JavaScript and depends on nothing. A web app without React can install it alone and import
  `@kozmos-ds/styles/style.css` and `@kozmos-ds/styles/reset.css`.
- **React's published files gain `dist/esm/recipes/`,** which Button's, SpinnerArc's and Pagination's modules import.
- **Icons 0.9.0 adds `@kozmos-ds/icons/vue`,** for Vue 3.5 or later, an optional peer. The main entry and its
  declarations are 0.8.0's byte for byte. React is an optional peer of icons now, so a Vue app installs no React.

SwiftUI and Compose: nothing changed since 0.15.0 but the Code Connect files published on 5 Nov (#445, #464 to #467).
Figma is unchanged by this release. Olcay keeps Pointr's Claude Design artifact as it is until 0.16.0 (5 Nov), so no
0.15.1 kit is built.

### 0.15.2

Published on 2026-11-07 from `c3da4baa2bae761ecc1aebd8e50ecbe94d40a92e`, the version merge
[#498](https://github.com/vodoco/kozmos-design-system/pull/498). React 0.15.2 and `@kozmos-ds/styles` 0.15.2 move
together (one fixed group, React pinning styles exactly); icons 0.9.0, tokens 0.8.1 and product-contracts 0.10.0 are
unchanged and not planned. It is a patch release: decision 171 ships the patches first, as 0.15.2, and the minors
build toward 0.16.0, so it carries none of the items the register promises for 0.16.0. It carries four fixes:

- **#484, "No results found" is said** (GAP-224, React): Combobox, MultiSelect and RouteLocationField keep a visually
  hidden status mounted from the start and change its words, so a screen reader announces it. Olcay confirmed it with
  VoiceOver on Safari on 7 Nov, arrow navigation with Quick Nav off included. #484 also corrects MultiSelect's docs, which said
  reaching `maxSelected` was announced (GAP-225).
- **#487, the field-end hover** (GAP-227, decisions 164 and 165): the buttons at a field's end draw their hover inside
  themselves, and Input's pressed toggle takes the same shape.
- **#490, OTPInput's first frame:** a controlled OTPInput shows its value from its first render, on the server too,
  and OTPInput now sends `otp_code_completed` once each time typing or a paste fills the last empty cell, never for a
  `value` the parent sets (decision 170 asks the same of SwiftUI and Compose).
- **#491, a prop change in its own commit:** Combobox, MultiSelect and FloorSelector show a prop change in the commit
  it arrives in.

Olcay gave this release to run end to end on 7 Nov, for 0.15.2 only, and the `npm-release` gate was approved under
that authority. It was not standing, and it is spent. Times are UTC.

Three merges of 7 Nov ship nothing in it. **#489** (10:01, `74a74d69`): the Vue bridge's `v-model` goes through the
models each bridged wrapper names, and its listeners are routed by decision 168. **#494** (12:25, `8ccf76da`): the
types reader that writes the bridge's `part-takes.ts` reads packages/react's own React types. Main went red after
#489: pnpm's hidden hoist (`node_modules/.pnpm/node_modules`) served `@types/react` 19 on one install and 18 on
another, and with 19 the generated table changed. **#488** (21:11, `a21a2607`, after the publish): the Vue CI job
"Vue (build, contract, parity, browser suites)", four browser suites over the Vue Storybook, Vue visual baselines, a
React 18 test step, Storybook's React pin and a 9.5 KB budget for the bridge. `@kozmos-ds/vue` stays private. The Vue
job joined the required checks the same evening (below).

| Evidence                | Verified result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Versions                | React 0.15.2 and `@kozmos-ds/styles` 0.15.2 on npm `latest`. React pins styles 0.15.2, and icons 0.9.0, tokens 0.8.1 and product-contracts 0.10.0, exactly.                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Exact main-push CI      | [42408159915](https://github.com/vodoco/kozmos-design-system/actions/runs/42408159915), on `c3da4baa`, done at 20:59. All six workflows on the merge succeeded: CI, [Bundle Size Analysis](https://github.com/vodoco/kozmos-design-system/actions/runs/42408160122), [Visual Regression](https://github.com/vodoco/kozmos-design-system/actions/runs/42408159900), [Lighthouse CI](https://github.com/vodoco/kozmos-design-system/actions/runs/42408159906), [Site](https://github.com/vodoco/kozmos-design-system/actions/runs/42408159897) and [Pages](https://github.com/vodoco/kozmos-design-system/actions/runs/42408160058). |
| Preflight / publication | `pnpm release:preflight` against that run saw its 17 jobs succeed and passed. [42413861626](https://github.com/vodoco/kozmos-design-system/actions/runs/42413861626), dispatched at 21:01, succeeded: guard and prepare approved the candidate (React 0.15.2 and styles 0.15.2 to `latest`), the `npm-release` deployment was approved under the 7 Nov authority, and publish finished at 21:08.                                                                                                                                                                                                                                   |
| Registry readback       | Both are on `latest` at 0.15.2, and each has its provenance attestations.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Installed consumer      | Clean installations of React 0.15.2 with React 18.3.1 and with React 19.3.1, each in development and with `NODE_ENV=production`, exposed 276 exports from CJS and from the ESM entry. React's `style.css` is `@kozmos-ds/styles`' own, byte for byte. `renderToString(<OTPInput value="12" length={4} />)` draws 1 and 2 in its first two boxes, the first frame #490 fixes.                                                                                                                                                                                                                                                       |
| Tags / GitHub releases  | `@kozmos-ds/styles@0.15.2` and `@kozmos-ds/react@0.15.2` at `c3da4baa`, each with its GitHub Release. React 0.15.2 is Latest.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

npm's two leftovers of 0.15.1 are settled. The same evening Olcay removed the stale `next` dist-tag, which still
pointed at 0.1.0, from react, icons, tokens and product-contracts, and deprecated `@kozmos-ds/styles@0.0.0-stage`, as
he chose on 6 Nov. Both were read back on npm.

Change details: [React](../packages/react/CHANGELOG.md#0152), [styles](../packages/styles/CHANGELOG.md#0152) and the
[generated AI changelog](../.ai-skills/api-changelog.md). Upgrading from 0.15.1 needs nothing: React exports the same
276 names and no prop changes. A field-end button's hover is now its `::before`, a fill 4 px in from its edges, and no
longer covers the field's outline (decision 164).

SwiftUI and Compose are unchanged by this release: SwiftUI's OTPInput rebuild and the natives' `otp_code_completed`
(decision 170) came after it, in #492 (merged on 8 Nov, `b60a0d0d`). Figma's field-end hover and pressed variants
follow decision 164 separately, and Olcay keeps Pointr's Claude Design artifact as it is until 0.16.0, so no
0.15.2 kit is built.

### 0.16.0

Published on 2026-11-17 from `8afae665b7a8ae08c33b6bb89d7fbda63bf764f6`, the version merge
[#563](https://github.com/vodoco/kozmos-design-system/pull/563) (merged at 10:03). React 0.16.0 and
`@kozmos-ds/styles` 0.16.0 move together, with tokens 0.9.0 and icons 0.10.0; product-contracts 0.10.0 is unchanged
and not planned. It is the minor decision 174 held until every item the
internal gap register promised for it was in: the register's baseline
lists them, and each row says "Released in 0.16.0" with its pull request. Fifty changesets went into it.

The `npm-release` gate was approved under Olcay's authority for 0.16.0 only (dispatch and approve). It was not
standing, and it is spent. Times are UTC.

| Evidence                | Verified result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Versions                | React 0.16.0, `@kozmos-ds/styles` 0.16.0, tokens 0.9.0 and icons 0.10.0 on npm `latest`. React pins styles 0.16.0, tokens 0.9.0, icons 0.10.0 and product-contracts 0.10.0 exactly.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Exact main-push CI      | [44061295524](https://github.com/vodoco/kozmos-design-system/actions/runs/44061295524), on `8afae665`. Its first attempt failed one iOS UI test, `testMapControlRegionsHaveNamesAndKeepChildActions`: the Locate tap never arrived. The simulator's log shows the only "didn't see a previous touch down … skipping event" lines of the run at 10:57:47.035, about 45 ms after the tap was sent, the simulator race of 24 Oct, which is re-run by rule (8 Nov). The re-run of the iOS job passed, and the run completed green at 12:29. The other workflows on the commit succeeded: [Bundle Size Analysis](https://github.com/vodoco/kozmos-design-system/actions/runs/44061295331), [Visual Regression](https://github.com/vodoco/kozmos-design-system/actions/runs/44061295228), [Lighthouse CI](https://github.com/vodoco/kozmos-design-system/actions/runs/44061295645), [Site](https://github.com/vodoco/kozmos-design-system/actions/runs/44061295282) and [Pages](https://github.com/vodoco/kozmos-design-system/actions/runs/44061295427). |
| Preflight / publication | `pnpm release:preflight` against attempt 2 saw its 18 jobs succeed and passed, with none of the four versions on npm. [44083986011](https://github.com/vodoco/kozmos-design-system/actions/runs/44083986011), dispatched at 12:31, succeeded: guard and prepare approved the candidate, the `npm-release` deployment was approved, and publish ran from 12:34 to 12:47. Nothing merged to `main` between the preflight and the dispatch.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Registry readback       | All four are on `latest` at their versions, each with its SLSA provenance attestation.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Installed consumer      | Clean installations of React 0.16.0 from the registry with React 18.3.1 and with React 19.3.1 exposed 300 exports from CJS and from the ESM entry, with styles 0.16.0 installed. `@kozmos-ds/react/dashboard` loads in both and exports its 12 names, none shared with the main entry.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Tags / GitHub releases  | `@kozmos-ds/styles@0.16.0`, `@kozmos-ds/tokens@0.9.0`, `@kozmos-ds/icons@0.10.0` and `@kozmos-ds/react@0.16.0` at `8afae665`, each with its GitHub Release. React 0.16.0 is Latest. `pnpm release:tag` made them without the dry run the procedure asks for first: it was given `--help`, which it does not know, and it ignores unknown flags. `--dry-run` afterwards found all four as they should be.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |

Change details: [React](../packages/react/CHANGELOG.md#0160), [styles](../packages/styles/CHANGELOG.md#0160),
[tokens](../packages/tokens/CHANGELOG.md#090), [icons](../packages/icons/CHANGELOG.md#0100) and the
[generated AI changelog](../.ai-skills/api-changelog.md). Upgrading from 0.15.2:

- **A second entry, `@kozmos-ds/react/dashboard`, with `dashboard.css`** (decision 183), for Pointr Cloud's Dashboard
  modules. An SDK or Core product never loads either; the main entry and `style.css` hold none of their code.
- **Hovers move to a hover fill role** (decision 173). In light every hover draws what it drew, and the highlighted
  option in a list is one step stronger (background/100, from background/50); in dark every hover is one step lighter.
- **A Chip is never wider than its container**; a long label ends in an ellipsis and is still its name.
- **Android's resources write every `<dimen>` in dp** (#503, #505): a length read as `px` was device pixels.
- Everything else is additive: new parts and props, on React and, where the register says so, SwiftUI and Compose.

SwiftUI and Compose ship as source in the repository at this commit, not to a registry.

**Figma and Code Connect.** `pnpm figma:verify` on 17 Nov found all 118 sets in the live library with no variant drift
and the published file matching what the importer generates; one set is on #537's build (`a7dd4d512bce`). Code
Connect was published from this commit after valid dry runs: 293 React documents, 281 SwiftUI and 275 Compose. Read
back through Figma's MCP server: ImageCropper (2516:15104) on all three platforms; Toast (101:8189), whose variants
show `visible="always"`, the file's default for Close Always Visible (GAP-268); FileUpload's image preview with
`changeLabel` (444:12724, GAP-270); Tree's rows (723:8776), whose Checkable and Disclosure End map to `checked` and
`disclosurePosition` and default off (GAP-277); and the icons of decision 187: `<Icon icon={Copy01} />` on React and
`Image(systemName: "doc.on.doc")` on SwiftUI for copy-01 (2373:10320), and `crop-01` by name. **The read-back found a
defect:** Compose's twelve note-only icon mappings (#561: pencil-01 and the Dashboard toolbar's glyphs) showed
`import com.kozmos.components.feedbackcard.ComponentExample`, a class that does not exist; CI's parse and the dry runs
had passed. [#564](https://github.com/vodoco/kozmos-design-system/pull/564) fixes the generator and adds
`pnpm figma:native:check:android` and `:ios`, which check what the parsers produce; Compose's Code Connect is
republished from `main` after it merges.

**Claude Design.** The kit for Pointr's Kozmos artifact was built from this tag and verified: 312 exports (300 from
the main entry and 12 from the Dashboard's), `dashboard.css` after `style.css`, the Dashboard types, the Dashboard
modules rendering from the bundle, 140 cards, 49 tokens added with their usage notes, and the design skill's shells
rendering. Its tools first had to learn the second entry, as `docs/claude-design/README.md` describes the kit.
Applying it needs Can edit on Pointr's artifact, and is Olcay's.

### 0.17.0

Published on 2026-11-22 from `ecdcdb3a39f8970ac37e8763ca98c8b5d902da11`, the version merge
[#603](https://github.com/vodoco/kozmos-design-system/pull/603) (merged at 23:42 on 21 Nov). React 0.17.0 and
`@kozmos-ds/styles` 0.17.0 move together, with tokens 0.10.0, icons 0.11.0 and product-contracts 0.11.0. It is the
minor of the owner's 17 Nov rulings (decisions 188–211) and of decisions 215–228; the
internal gap register lists what it released, and each row says
"Released in 0.17.0" with its pull request. Thirty-nine changesets went into it. `@kozmos-ds/vue` moved to
`0.17.0-next.0` in the same merge, as the `next` channel requires, and was not in this plan (below).

The `npm-release` gate was approved under Olcay's authority for 0.17.0 only (dispatch and approve). It was not
standing, and it is spent. Times are UTC.

| Evidence                | Verified result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Versions                | React 0.17.0, `@kozmos-ds/styles` 0.17.0, tokens 0.10.0, icons 0.11.0 and product-contracts 0.11.0 on npm `latest`. React pins styles 0.17.0, tokens 0.10.0, icons 0.11.0 and product-contracts 0.11.0 exactly.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Exact main-push CI      | [44963077479](https://github.com/vodoco/kozmos-design-system/actions/runs/44963077479), on `ecdcdb3a`, attempt 1, its 18 jobs green at 00:59 on 22 Nov. The other workflows on the commit succeeded: [Bundle Size Analysis](https://github.com/vodoco/kozmos-design-system/actions/runs/44963077496), [Visual Regression](https://github.com/vodoco/kozmos-design-system/actions/runs/44963077484), [Lighthouse CI](https://github.com/vodoco/kozmos-design-system/actions/runs/44963077564), [Site](https://github.com/vodoco/kozmos-design-system/actions/runs/44963077478) and [Pages](https://github.com/vodoco/kozmos-design-system/actions/runs/44963077630). #603's own Android job had failed once on the pull request, when Gradle could not download the Paparazzi plugin; its re-run passed. |
| Preflight / publication | `pnpm release:preflight` against that run passed: `NPM_TOKEN` reachable only from the publish job on `main`, the 18 jobs green, the plan valid, none of the five versions on npm. [45006744086](https://github.com/vodoco/kozmos-design-system/actions/runs/45006744086), dispatched at 09:16, succeeded: guard and prepare approved the candidate, the `npm-release` deployment was approved, and publish ran from 09:19 to 09:33. Nothing merged to `main` between the preflight and the dispatch.                                                                                                                                                                                                                                                                                                    |
| Registry readback       | All five are on `latest` at their versions, each with its SLSA provenance attestation.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Installed consumer      | Clean installations of React 0.17.0 from the registry with React 18.3.1 and with React 19.3.1 exposed 308 exports from CJS and from the ESM entry, with styles 0.17.0, tokens 0.10.0, icons 0.11.0 and product-contracts 0.11.0 installed. `@kozmos-ds/react/dashboard` loads in both and exports its 12 names, none shared with the main entry. The published `style.css` of styles and of React are the same file, and both hold the release's new owned rules.                                                                                                                                                                                                                                                                                                                                       |
| Tags / GitHub releases  | `pnpm release:tag --dry-run` first, then `@kozmos-ds/styles@0.17.0`, `@kozmos-ds/tokens@0.10.0`, `@kozmos-ds/icons@0.11.0`, `@kozmos-ds/product-contracts@0.11.0` and `@kozmos-ds/react@0.17.0` at `ecdcdb3a`, each with its GitHub Release, at 09:34. React 0.17.0 is Latest.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

Change details: [React](../packages/react/CHANGELOG.md#0170), [styles](../packages/styles/CHANGELOG.md#0170),
[tokens](../packages/tokens/CHANGELOG.md#0100), [icons](../packages/icons/CHANGELOG.md#0110),
[product-contracts](../packages/product-contracts/CHANGELOG.md#0110), the
[generated AI changelog](../.ai-skills/api-changelog.md) and, in Storybook, Guides/Releases. Upgrading from 0.16.0:

- **A disabled Button is drawn from the disabled pair** (decision 197, GAP-218), at full strength, not at half
  opacity, in every variant and emotion, and so is every part drawn as a Button. Every disabled Button's pixels change.
- **Badge is a status badge on Chip's scale** (GAP-147, decision 93): 28, 32 and 36 tall at touch, where every size
  was 44, with no hover states.
- **DialogTitle sits closer to its description** (GAP-275), and the dividers of a divided Tree and of a Table skip a
  selected row (decision 207, GAP-250).
- **Breaking for Android XML resources only** (decision 206, GAP-237): tokens' Android resources write the layout
  lengths as `<dimen>` in dp and the type scale in sp, where they were `<integer>` and `<string>`. An app reading
  them as `@integer/` or `@string/` reads them as `@dimen/`.
- **Product contracts:** `TravelEstimatePresentation.breakdown` is new and optional (GAP-047); without it the cards
  draw what they drew.
- Everything else is additive: new parts (DescriptionList, ChipInput, SpriteIcon), the mixed state on more controls,
  Table's selection and sorting, Grid's virtualising, and the props the changelogs list.

SwiftUI and Compose ship as source in the repository at this commit, not to a registry. Their changelogs cut no
snapshot at 0.14.0, 0.15.x or 0.16.0; the 0.17.0 snapshot holds their changes since 0.13.0, and
`scripts/release/changelogs.test.mjs` now fails a version PR that leaves the cut out.

**Figma and Code Connect.** Code Connect was published on 22 Nov from main `b5c56435`, after #602 (the 17 GAP-206
sets' mappings, and a run that now fails when the CLI leaves out a file it cannot parse) and after valid dry runs and
the native parser checks: 328 React, 304 SwiftUI and 299 Compose documents. Read back through Figma's MCP server:
DescriptionList (2572:68523) on React and Compose, ChipInput (2572:68659) on Compose and SpriteIcon (2572:68551) on
SwiftUI and Compose show their part. **The read-back found snippets that do not compile**, which no check reads:
Table's (237:2547) uses a `density` it never declares (since 24 Aug), DescriptionList's copy action draws an
`IconButton` it does not import, Notice's (2416:21502) draws an empty body and imports an unused `Icon`, and
Compose's ChipInput writes its state as string comparisons (`enabled = "default" != "disabled"`). The fix, and a
check that renders each document as Dev Mode does and compiles it, is the next pull request; Code Connect is
republished from it.

That was #606 (merged 22 Nov as `7e60e4f4`): the four snippets compile, Grid's slot list is written out because the
parser takes only a literal there (CI found the run dropping Grid), and `pnpm figma:snippets:check`, in CI's web job,
renders every document as Dev Mode does and type-checks what it shows. React's Code Connect was republished from it
the same evening, after valid dry runs on all three platforms; SwiftUI's and Compose's files did not change, so they
were not. Read back: Grid (359:1574) shows its columns and gap, and ManoeuvreCard (2210:38624) compiles; the icon
imports Dev Mode lists beside it come from the icons nested in the set, not from its file.

Figma's Glass Button (GAP-229) reached the live file after the release: #605's Update on 22 Nov, then #607's on
23 Nov with build `87c85a8d683d`, both on Button and IconButton only, by Update. See GAP-229 for what was read back.

### `@kozmos-ds/vue` 0.17.0-next.0

The first `@kozmos-ds/vue` on npm, on the `next` tag, published on 2026-11-22 from
`910ada02c9a07beb77efcea666e6ecef036d8ca5`, its plan's merge
[#604](https://github.com/vodoco/kozmos-design-system/pull/604) (merged at 11:48), after React 0.17.0's release
(decisions 162 and 209). It pins `@kozmos-ds/styles` 0.17.0 exactly and names `@kozmos-ds/react` 0.17.0 as an
optional peer, for `./react-bridge` alone. Its main entry holds six native parts: `KozmosThemeProvider`,
`KozmosDensityScope`, `KozmosAnalyticsProvider`, `KozmosButton`, `KozmosBadge` and `KozmosSeparator`. The
`npm-release` gate was approved under Olcay's standing approval for `@kozmos-ds/vue` on `next` (19 Nov). Times are
UTC.

| Evidence                | Verified result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Version                 | `0.17.0-next.0` on npm `next`. `dependencies` pin `@kozmos-ds/styles` 0.17.0; `peerDependencies` name `@kozmos-ds/react` 0.17.0, React and React DOM optional, and Vue `^3.5.0`.                                                                                                                                                                                                                                                                                                                                |
| Exact main-push CI      | [45019152803](https://github.com/vodoco/kozmos-design-system/actions/runs/45019152803), on `910ada02`, attempt 1, its 18 jobs green at 13:18. Bundle Size Analysis, Visual Regression, Lighthouse CI, Site and Pages on the commit succeeded.                                                                                                                                                                                                                                                                   |
| Preflight / publication | `pnpm release:preflight` against that run passed, with the version not on npm. [45026880986](https://github.com/vodoco/kozmos-design-system/actions/runs/45026880986) succeeded: guard and prepare (the Vue-only install rendering a `KozmosButton` on the server, the bridge beside React 19, the README's `vue` blocks type-checked) approved the candidate, the `npm-release` deployment was approved, and publish ran from 13:22 to 13:25. Nothing merged to `main` between the preflight and the dispatch. |
| Installed consumer      | `npm install @kozmos-ds/vue@next vue` into an empty project installed no React and `@kozmos-ds/styles` 0.17.0; the main entry exports its 8 names and renders a `KozmosButton` on the server. `npm audit signatures` verified the attestations of all 31 installed packages.                                                                                                                                                                                                                                    |
| Tags / GitHub releases  | `pnpm release:tag --dry-run` first, then `@kozmos-ds/vue@0.17.0-next.0` at `910ada02`, a prerelease, never Latest.                                                                                                                                                                                                                                                                                                                                                                                              |
| `latest` on npm         | As expected on a name's first publish (above), npm set `latest` to `0.17.0-next.0` too, so `npm install @kozmos-ds/vue` without a tag installs the prerelease until Vue's first stable release. Moving it is the owner's, with their npm login.                                                                                                                                                                                                                                                                 |

### 0.17.1

A patch, published on 2026-11-25 from `cba70263b8addb4a41efb3b6197354fa090d48a6`, the version merge
[#616](https://github.com/vodoco/kozmos-design-system/pull/616) (merged at 22:25 on 24 Nov). React 0.17.1 and
`@kozmos-ds/styles` 0.17.1 move together; tokens 0.10.0, icons 0.11.0 and product-contracts 0.11.0 did not change
and were not in the plan. It was released so that `@kozmos-ds/vue`'s next prerelease could be planned: wave V1's
pull requests left eleven React and styles changesets pending, and a `next` plan refuses pending changesets
(above). `@kozmos-ds/vue` moved to `0.17.1-next.0` in the same merge and was not in this plan (below).

The owner asked for the dispatch and the `npm-release` approval to be done for them, for 0.17.1 only. It was not
standing, and it is spent. Times are UTC.

| Evidence                | Verified result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Versions                | React 0.17.1 and `@kozmos-ds/styles` 0.17.1 on npm `latest`. React pins styles 0.17.1, tokens 0.10.0, icons 0.11.0 and product-contracts 0.11.0 exactly.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Exact main-push CI      | [45500779523](https://github.com/vodoco/kozmos-design-system/actions/runs/45500779523), on `cba70263`, attempt 1, its 22 jobs green at 23:53 on 24 Nov. The other workflows on the commit succeeded: [Bundle Size Analysis](https://github.com/vodoco/kozmos-design-system/actions/runs/45500779525), [Visual Regression](https://github.com/vodoco/kozmos-design-system/actions/runs/45500779606), [Lighthouse CI](https://github.com/vodoco/kozmos-design-system/actions/runs/45500779447), [Site](https://github.com/vodoco/kozmos-design-system/actions/runs/45500779452) and [Pages](https://github.com/vodoco/kozmos-design-system/actions/runs/45500779628). |
| Preflight / publication | `pnpm release:preflight` against that run passed: `NPM_TOKEN` reachable only from the publish job on `main`, the 22 jobs green, the plan valid, neither version on npm. [45569533140](https://github.com/vodoco/kozmos-design-system/actions/runs/45569533140), dispatched at 07:37, succeeded: guard and prepare approved the candidate, the `npm-release` deployment was approved, and publish ran from 07:40 to 07:48. Nothing merged to `main` between the preflight and the dispatch.                                                                                                                                                                          |
| Registry readback       | Both are on `latest` at 0.17.1.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Installed consumer      | Clean installations of React 0.17.1 from the registry with React 18.3.1 and with React 19.3.1 exposed 308 exports from CJS and from the ESM entry, with tokens 0.10.0, icons 0.11.0 and product-contracts 0.11.0 installed. In the React 19 installation `npm audit signatures` verified 92 registry signatures and 14 attestations.                                                                                                                                                                                                                                                                                                                                |
| Tags / GitHub releases  | `pnpm release:tag --dry-run` first, then `@kozmos-ds/styles@0.17.1` and `@kozmos-ds/react@0.17.1` at `cba70263`, each with its GitHub Release. React 0.17.1 is Latest.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |

Change details: [React](../packages/react/CHANGELOG.md#0171), [styles](../packages/styles/CHANGELOG.md#0171) and
the [generated AI changelog](../.ai-skills/api-changelog.md). Upgrading from 0.17.0 changes no export, and the
published types file and `style.css` are the files 0.17.0 published. SwiftUI and Compose changed no source; their
changelogs' `0.17.1 — repository snapshot` says that the GAP-206 sets' Code Connect (#602), recorded under 0.17.0,
landed after the commit tagged `@kozmos-ds/react@0.17.0`.

### `@kozmos-ds/vue` 0.17.1-next.0

Wave V1 of the Vue port on npm's `next` tag, published on 2026-11-25 from
`24ec1d91f2f0c51529590b88a5c73a280e058e97`, its plan's merge
[#617](https://github.com/vodoco/kozmos-design-system/pull/617) (merged at 09:19), after React 0.17.1's release. It
pins `@kozmos-ds/styles` 0.17.1 exactly and names `@kozmos-ds/react` 0.17.1 as an optional peer, for
`./react-bridge` alone. Twenty-nine parts became native in V1 (#610, #611, #612, #613 and #615), so its main entry
holds 35 of the 88 core parts; the 36 bridge exports they replaced left `./react-bridge`, which its
[changelog](../packages/vue/CHANGELOG.md) names as breaking for `0.17.0-next.0`. The `npm-release` gate was
approved under Olcay's standing approval for `@kozmos-ds/vue` on `next` (19 Nov). Times are UTC.

| Evidence                | Verified result                                                                                                                                                                                                                                                                                                                                                             |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Version                 | `0.17.1-next.0` on npm `next`. `dependencies` pin `@kozmos-ds/styles` 0.17.1; `peerDependencies` name `@kozmos-ds/react` 0.17.1, React and React DOM optional, and Vue `^3.5.0`.                                                                                                                                                                                            |
| Exact main-push CI      | [45584332874](https://github.com/vodoco/kozmos-design-system/actions/runs/45584332874), on `24ec1d91`, attempt 1, its 22 jobs green at 10:39. Bundle Size Analysis, Visual Regression, Lighthouse CI, Site and Pages on the commit succeeded.                                                                                                                               |
| Preflight / publication | `pnpm release:preflight` against that run passed, with the version not on npm. [45597273334](https://github.com/vodoco/kozmos-design-system/actions/runs/45597273334) succeeded: guard and prepare approved the candidate, the `npm-release` deployment was approved, and publish ran from 10:44 to 10:47. Nothing merged to `main` between the preflight and the dispatch. |
| Installed consumer      | `npm install @kozmos-ds/vue@next vue` into an empty project installed no React and `@kozmos-ds/styles` 0.17.1; the main entry exports 62 names and renders a `KozmosCard` holding a `KozmosText` on the server. `npm audit signatures` verified 47 registry signatures and 32 attestations.                                                                                 |
| Tags / GitHub releases  | `pnpm release:tag --dry-run` first, then `@kozmos-ds/vue@0.17.1-next.0` at `24ec1d91`, a prerelease, never Latest.                                                                                                                                                                                                                                                          |
| `latest` on npm         | Still `0.17.0-next.0`, set on the name's first publish (above): `npm install @kozmos-ds/vue` without a tag installs the older prerelease. Moving it is the owner's, with their npm login.                                                                                                                                                                                   |

### 0.17.2

A patch, published on 2026-11-26 from `18d91fc502f6d6ec54ce0dac194060f673ad57a5`, the version merge
[#621](https://github.com/vodoco/kozmos-design-system/pull/621) (merged at 10:44). React 0.17.2 and
`@kozmos-ds/styles` 0.17.2 move together; tokens 0.10.0, icons 0.11.0 and product-contracts 0.11.0 did not change
and were not in the plan. It carries the four defects the Vue suites found in React's recipes and the stylesheet
(GAP-287 to GAP-290, [#619](https://github.com/vodoco/kozmos-design-system/pull/619) and
[#620](https://github.com/vodoco/kozmos-design-system/pull/620)), and it was released so that `@kozmos-ds/vue`'s
next prerelease could pin them (below).

The owner asked for the dispatch and the `npm-release` approval to be done for them, for 0.17.2 only. It was not
standing, and it is spent. Times are UTC.

| Evidence                | Verified result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Versions                | React 0.17.2 and `@kozmos-ds/styles` 0.17.2 on npm `latest`. React pins styles 0.17.2, tokens 0.10.0, icons 0.11.0 and product-contracts 0.11.0 exactly.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Exact main-push CI      | [45804111209](https://github.com/vodoco/kozmos-design-system/actions/runs/45804111209), on `18d91fc5`, attempt 1, its 22 jobs green at 12:12. The other workflows on the commit succeeded: [Bundle Size Analysis](https://github.com/vodoco/kozmos-design-system/actions/runs/45804111020), [Visual Regression](https://github.com/vodoco/kozmos-design-system/actions/runs/45804111155), [Lighthouse CI](https://github.com/vodoco/kozmos-design-system/actions/runs/45804110980), [Site](https://github.com/vodoco/kozmos-design-system/actions/runs/45804110953) and [Pages](https://github.com/vodoco/kozmos-design-system/actions/runs/45804110981). |
| Preflight / publication | `pnpm release:preflight` against that run passed: `NPM_TOKEN` reachable only from the publish job on `main`, the 22 jobs green, the plan valid, neither version on npm. [45817821485](https://github.com/vodoco/kozmos-design-system/actions/runs/45817821485), dispatched at 12:14, succeeded: guard and prepare approved the candidate, the `npm-release` deployment was approved, and publish ran from 12:17 to 12:23. Nothing merged to `main` between the preflight and the dispatch.                                                                                                                                                                |
| Registry readback       | Both are on `latest` at 0.17.2.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Installed consumer      | Clean installations of React 0.17.2 from the registry with React 18.3.1 and with React 19.3.1 exposed 308 exports from CJS and from the ESM entry, with tokens 0.10.0, icons 0.11.0 and product-contracts 0.11.0 installed. In the React 19 installation `npm audit signatures` verified 92 registry signatures and 14 attestations.                                                                                                                                                                                                                                                                                                                      |
| Tags / GitHub releases  | `pnpm release:tag --dry-run` first, then `@kozmos-ds/styles@0.17.2` and `@kozmos-ds/react@0.17.2` at `18d91fc5`, each with its GitHub Release. React 0.17.2 is Latest.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

Change details: [React](../packages/react/CHANGELOG.md#0172), [styles](../packages/styles/CHANGELOG.md#0172) and
the [generated AI changelog](../.ai-skills/api-changelog.md). Upgrading from 0.17.1 changes no export; `style.css`
changes for the four fixes: two draw differently in dark only, one where `@scope` is dropped, and one draws
nothing different. SwiftUI and Compose changed no source; their
changelogs' `0.17.2 — repository snapshot` says so.

### `@kozmos-ds/vue` 0.17.2-next.0

Wave V1 of the Vue port on the four fixes above, on npm's `next` tag, published on 2026-11-26 from
`3c35a35c05f73f87070a7685c4f05bd43694a934`, its plan's merge
[#622](https://github.com/vodoco/kozmos-design-system/pull/622) (merged at 14:09), after React 0.17.2's release. It
pins `@kozmos-ds/styles` 0.17.2 exactly and names `@kozmos-ds/react` 0.17.2 as an optional peer, for
`./react-bridge` alone. It changes no Vue API: what `KozmosAlert`, `KozmosListItemStatus`, `KozmosTimeline` and the
parts with an offset focus ring draw follows the fixes, as its [changelog](../packages/vue/CHANGELOG.md) lists. The
`npm-release` gate was approved under Olcay's standing approval for `@kozmos-ds/vue` on `next` (19 Nov). Times are
UTC.

| Evidence                | Verified result                                                                                                                                                                                                                                                                                                                                                             |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Version                 | `0.17.2-next.0` on npm `next`. `dependencies` pin `@kozmos-ds/styles` 0.17.2; `peerDependencies` name `@kozmos-ds/react` 0.17.2, React and React DOM optional, and Vue `^3.5.0`.                                                                                                                                                                                            |
| Exact main-push CI      | [45836098697](https://github.com/vodoco/kozmos-design-system/actions/runs/45836098697), on `3c35a35c`, attempt 1, its 22 jobs green at 15:34. Bundle Size Analysis, Visual Regression, Lighthouse CI, Site and Pages on the commit succeeded.                                                                                                                               |
| Preflight / publication | `pnpm release:preflight` against that run passed, with the version not on npm. [45850654056](https://github.com/vodoco/kozmos-design-system/actions/runs/45850654056) succeeded: guard and prepare approved the candidate, the `npm-release` deployment was approved, and publish ran from 15:48 to 15:51. Nothing merged to `main` between the preflight and the dispatch. |
| Installed consumer      | `npm install @kozmos-ds/vue@next vue` into an empty project installed no React and `@kozmos-ds/styles` 0.17.2; the main entry exports 62 names and renders a `KozmosCard` holding a `KozmosText` on the server. `npm audit signatures` verified 47 registry signatures and 32 attestations.                                                                                 |
| Tags / GitHub releases  | `pnpm release:tag --dry-run` first, then `@kozmos-ds/vue@0.17.2-next.0` at `3c35a35c`, a prerelease, never Latest.                                                                                                                                                                                                                                                          |
| `latest` on npm         | Still `0.17.0-next.0`, set on the name's first publish (above): `npm install @kozmos-ds/vue` without a tag installs the oldest prerelease. Moving it is the owner's, with their npm login.                                                                                                                                                                                  |

### 0.17.3

A patch, published on 2026-11-28 from `733622e85c110099ac46ee627fee384958e657b6`, the version merge
[#629](https://github.com/vodoco/kozmos-design-system/pull/629) (merged at 09:55). React 0.17.3 and
`@kozmos-ds/styles` 0.17.3 move together; tokens 0.10.0, icons 0.11.0 and product-contracts 0.11.0 did not change
and were not in the plan. It carries GAP-292, a chosen radio card's or tile's edge in Safari 26.0–26.3
([#627](https://github.com/vodoco/kozmos-design-system/pull/627)), and the recipes wave V2 of the Vue port shares
with React ([#625](https://github.com/vodoco/kozmos-design-system/pull/625),
[#626](https://github.com/vodoco/kozmos-design-system/pull/626) and
[#628](https://github.com/vodoco/kozmos-design-system/pull/628)), and it was released so that `@kozmos-ds/vue`'s
next prerelease could pin them (below).

The owner granted the dispatch and the `npm-release` approval for 0.17.3 only (27 Nov). It was not standing, and it
is spent. Times are UTC.

| Evidence               | Verified result                                                                                                                                                                                                                                                                                                                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Versions               | React 0.17.3 and `@kozmos-ds/styles` 0.17.3 on npm `latest`. React pins styles 0.17.3, tokens 0.10.0, icons 0.11.0 and product-contracts 0.11.0 exactly.                                                                                                                                                                                                                             |
| Exact main-push CI     | [46132756112](https://github.com/vodoco/kozmos-design-system/actions/runs/46132756112), on `733622e8`, attempt 1, its 25 jobs green at 11:23. Bundle Size Analysis, Visual Regression, Lighthouse CI, Site and Pages on the commit succeeded.                                                                                                                                        |
| Publication            | [46139730354](https://github.com/vodoco/kozmos-design-system/actions/runs/46139730354), dispatched at 11:24, succeeded: guard and prepare approved the candidate, the `npm-release` deployment was approved ("0.17.3: approved under the owner's grant for this release"), and publish ran from 11:27 to 11:32. Nothing merged to `main` between the version merge and the dispatch. |
| Registry readback      | Both are on `latest` at 0.17.3, published at 11:32, each with SLSA v1 provenance.                                                                                                                                                                                                                                                                                                    |
| Tags / GitHub releases | `@kozmos-ds/styles@0.17.3` and `@kozmos-ds/react@0.17.3` at `733622e8`, each with its GitHub Release. React 0.17.3 is Latest.                                                                                                                                                                                                                                                        |

Change details: [React](../packages/react/CHANGELOG.md#0173), [styles](../packages/styles/CHANGELOG.md#0173) and
the [generated AI changelog](../.ai-skills/api-changelog.md). Upgrading from 0.17.2 changes no export; the recipe
moves leave the published declarations and `style.css` byte-identical, and `style.css` changes for GAP-292 alone,
which draws nothing different with `@scope` or in Chromium and Firefox. SwiftUI and Compose changed no source; their
changelogs' `0.17.3 — repository snapshot` says so.

### `@kozmos-ds/vue` 0.17.3-next.0

Wave V2 of the Vue port on npm's `next` tag, published on 2026-11-28 from
`6245a81725f2999cc8e9699983ba30ccf5987f7a`, its plan's merge
[#632](https://github.com/vodoco/kozmos-design-system/pull/632) (merged at 16:44), after React 0.17.3's release. It
pins `@kozmos-ds/styles` 0.17.3 exactly and names `@kozmos-ds/react` 0.17.3 as an optional peer, for
`./react-bridge` alone. 59 of the core's 88 parts are native Vue; 51 bridge exports left `@kozmos-ds/vue/react-bridge`
for the main entry, and the native parts' models follow React's controlled pairs, both breaking for
`0.17.2-next.0`, as its [changelog](../packages/vue/CHANGELOG.md) lists. The `npm-release` gate was approved under
Olcay's standing approval for `@kozmos-ds/vue` on `next` (19 Nov). Times are UTC.

| Evidence               | Verified result                                                                                                                                                                                                                                                                                                       |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Version                | `0.17.3-next.0` on npm `next`. `dependencies` pin `@kozmos-ds/styles` 0.17.3 and `reka-ui` 2.11.0; `peerDependencies` name `@kozmos-ds/react` 0.17.3, React and React DOM optional, and Vue `^3.5.0`.                                                                                                                 |
| Exact main-push CI     | [46166767609](https://github.com/vodoco/kozmos-design-system/actions/runs/46166767609), on `6245a817`, attempt 2, its 25 jobs green at 19:00. Bundle Size Analysis, Visual Regression, Lighthouse CI, Site and Pages on the commit succeeded.                                                                         |
| Publication            | [46178935976](https://github.com/vodoco/kozmos-design-system/actions/runs/46178935976), dispatched at 19:01, succeeded: guard and prepare approved the candidate, the `npm-release` deployment was approved, and publish ran from 19:04 to 19:07. Nothing merged to `main` between the plan's merge and the dispatch. |
| Registry readback      | `next` is `0.17.3-next.0`, published at 19:06, with SLSA v1 provenance.                                                                                                                                                                                                                                               |
| Tags / GitHub releases | `@kozmos-ds/vue@0.17.3-next.0` at `6245a817`, a prerelease, never Latest.                                                                                                                                                                                                                                             |
| `latest` on npm        | Still `0.17.0-next.0`, set on the name's first publish (above): `npm install @kozmos-ds/vue` without a tag installs the oldest prerelease. Moving it is the owner's, with their npm login.                                                                                                                            |

### 0.17.4

A patch, published on 2026-12-01 from `4a594bc9de8eb0b3d177c9f9f88c21b9f647902b`, the merge of
[#652](https://github.com/vodoco/kozmos-design-system/pull/652) (merged at 18:12), which followed the version merge
[#648](https://github.com/vodoco/kozmos-design-system/pull/648) and its fold
[#651](https://github.com/vodoco/kozmos-design-system/pull/651). React 0.17.4 and `@kozmos-ds/styles` 0.17.4 move
together; tokens 0.10.0, icons 0.11.0 and product-contracts 0.11.0 did not change and were not in the plan. It carries
the React defects the Vue port found (GAP-295 to GAP-297, GAP-303 and GAP-305 to GAP-312), touch targets of 44 on touch
(GAP-313), Select's open list no taller than the room the popper gives it (GAP-314), an outside tap closing an open
layer in mobile WebKit (GAP-315), and the recipes waves V3 and V4 of the Vue port share with React. Recorded on 10 Dec
from the runs below. Times are UTC.

| Evidence               | Verified result                                                                                                                                                                                                                                                                             |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Versions               | React 0.17.4 and `@kozmos-ds/styles` 0.17.4 on npm. React pins styles 0.17.4, tokens 0.10.0, icons 0.11.0 and product-contracts 0.11.0 exactly.                                                                                                                                             |
| Exact main-push CI     | [46711948859](https://github.com/vodoco/kozmos-design-system/actions/runs/46711948859), on `4a594bc9`, attempt 1, its 29 jobs green at 19:26. Bundle Size Analysis, Visual Regression and Lighthouse CI on the commit succeeded; Site and Pages did not run (#652 changed a workflow only). |
| Publication            | [46726522940](https://github.com/vodoco/kozmos-design-system/actions/runs/46726522940), dispatched at 19:27, succeeded: guard and prepare approved the candidate, the `npm-release` deployment was approved ("0.17.4"), and publish ran from 19:31 to 19:37.                                |
| Registry readback      | `react@0.17.4` `sha512-Bh9FGgm3…`, `styles@0.17.4` `sha512-qu+QQ9I5…`, read back on 10 Dec. 0.18.0 has since replaced both on `latest`.                                                                                                                                                     |
| Tags / GitHub releases | `@kozmos-ds/styles@0.17.4` and `@kozmos-ds/react@0.17.4`, each with its GitHub Release (19:38).                                                                                                                                                                                             |

Change details: [React](../packages/react/CHANGELOG.md#0174), [styles](../packages/styles/CHANGELOG.md#0174) and
the [generated AI changelog](../.ai-skills/api-changelog.md). SwiftUI and Compose changed no source; their
changelogs' `0.17.4 — repository snapshot` says so.

### `@kozmos-ds/vue` 0.17.4-next.0

Waves V3 and V4 of the Vue port on npm's `next` tag, published on 2026-12-01 from
`199dc3806884f8a92242b7210744f9d26207e32a`, its plan's merge
[#653](https://github.com/vodoco/kozmos-design-system/pull/653) (merged at 21:35), after React 0.17.4's release. It
pins `@kozmos-ds/styles` 0.17.4 and `@kozmos-ds/icons` 0.11.0 exactly and names `@kozmos-ds/react` 0.17.4 as an
optional peer, for `./react-bridge` alone. Every core part but Calendar and its pickers, ColorPicker, ImageCropper
and DynamicIsland renders without React, as its [changelog](../packages/vue/CHANGELOG.md) lists. The `npm-release`
gate was approved under Olcay's standing approval for `@kozmos-ds/vue` on `next` (19 Nov). Recorded on 10 Dec from
the runs below. Times are UTC.

| Evidence               | Verified result                                                                                                                                                                                                                                       |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Version                | `0.17.4-next.0` on npm `next` (`sha512-/RuuFK9l…`). `dependencies` pin `@kozmos-ds/styles` 0.17.4, `@kozmos-ds/icons` 0.11.0 and `reka-ui` 2.11.0; `peerDependencies` name `@kozmos-ds/react` 0.17.4, React and React DOM optional, and Vue `^3.5.0`. |
| Exact main-push CI     | [46750483183](https://github.com/vodoco/kozmos-design-system/actions/runs/46750483183), on `199dc380`, attempt 1, its 29 jobs green at 22:54. Bundle Size Analysis, Visual Regression, Lighthouse CI, Site and Pages on the commit succeeded.         |
| Publication            | [46764630215](https://github.com/vodoco/kozmos-design-system/actions/runs/46764630215), dispatched at 22:54, succeeded: guard and prepare approved the candidate, the `npm-release` deployment was approved, and publish ran from 22:58 to 23:02.     |
| Tags / GitHub releases | `@kozmos-ds/vue@0.17.4-next.0`, a prerelease, never Latest (23:02).                                                                                                                                                                                   |

### 0.18.0

A minor, published on 2026-12-10 from `229559c9b03c35ccac4f6c94eb838db314b6634b`, the version merge
[#679](https://github.com/vodoco/kozmos-design-system/pull/679) (merged at 10:28). React 0.18.0 and
`@kozmos-ds/styles` 0.18.0 move together, with tokens 0.10.1, icons 0.12.0 and product-contracts 0.12.0, which React
pins exactly. It carries DynamicIsland on Kozmos's own motion (GAP-293, **breaking** for a caller that passed
framer-motion props; React no longer depends on framer-motion) and at Apple's Live Activity sizes with expanded
regions (decision 240; GAP-343, GAP-344, GAP-346, [#677](https://github.com/vodoco/kozmos-design-system/pull/677)),
RouteProgressRail's walking marker (decision 237), MapStatusPill's route notices (decision 233, GAP-338),
ManoeuvreCard by its own width (decision 235), RouteSummary's End corner (decision 234), concentric pill ends
(decision 238; GAP-340, GAP-341), Tag 24 tall (decision 239, GAP-342), Calendar's 44 tap targets on touch (GAP-313, after 0.17.4's other parts),
FloorSelector and the map veil off hand-rolled glass (GAP-301,
[#675](https://github.com/vodoco/kozmos-design-system/pull/675)), Select's listbox as its scroller (GAP-337,
[#676](https://github.com/vodoco/kozmos-design-system/pull/676)), and the recipes the Vue port's waves V5, S0 and S1
share with React. GAP-302 was held out of it (9 Dec ruling). `@kozmos-ds/vue`'s manifest moved to `0.18.0-next.0`
with styles; nothing was published for it. Times are UTC.

Two fixes landed before the version merge so that it could pass:
[#678](https://github.com/vodoco/kozmos-design-system/pull/678) builds Vue's JavaScript for Kozmos's declared
browsers (its main entry measured 113.82 KB in CI against its unchanged 117.20 KB cap, from 117.25 KB), and
[#680](https://github.com/vodoco/kozmos-design-system/pull/680) makes the install check's Vue-alone stage install
Vue's sibling tarballs: the version PR's first run failed `notarget` on icons and product-contracts 0.12.0, which npm
did not have yet.

The owner asked for the dispatch to be done for them and approved the `npm-release` deployment themselves, for
0.18.0 only.

| Evidence                | Verified result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Versions                | On npm `latest`: React 0.18.0, `@kozmos-ds/styles` 0.18.0, tokens 0.10.1, icons 0.12.0, product-contracts 0.12.0. React pins all four exactly.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Exact main-push CI      | [48525408733](https://github.com/vodoco/kozmos-design-system/actions/runs/48525408733), on `229559c9`, attempt 1, its 30 jobs green at 11:48. The other workflows on the commit succeeded: [Bundle Size Analysis](https://github.com/vodoco/kozmos-design-system/actions/runs/48525408928), [Visual Regression](https://github.com/vodoco/kozmos-design-system/actions/runs/48525409266), [Lighthouse CI](https://github.com/vodoco/kozmos-design-system/actions/runs/48525408702), [Site](https://github.com/vodoco/kozmos-design-system/actions/runs/48525408704) and [Pages](https://github.com/vodoco/kozmos-design-system/actions/runs/48525417638). |
| Preflight / publication | `pnpm release:preflight` against that run passed: `NPM_TOKEN` reachable only from the publish job on `main`, the 30 jobs green, the plan valid, none of the five on npm. [48628932799](https://github.com/vodoco/kozmos-design-system/actions/runs/48628932799), dispatched at 19:30, succeeded: guard and prepare approved the candidate, the owner approved the `npm-release` deployment, and publish ran from 20:30 to 20:44. Nothing merged to `main` between the version merge and the dispatch.                                                                                                                                                     |
| Registry readback       | All five on `latest`, published 20:33 to 20:44, each with SLSA v1 provenance: `react@0.18.0` `sha512-9qYy73L8…`, `styles@0.18.0` `sha512-nDa6rUIl…`, `tokens@0.10.1` `sha512-systxNms…`, `icons@0.12.0` `sha512-BddkhXlC…`, `product-contracts@0.12.0` `sha512-2I/e/rpe…`.                                                                                                                                                                                                                                                                                                                                                                                |
| Installed consumer      | A clean installation of React 0.18.0 from the registry with React 19.3.1 brought exactly tokens 0.10.1, icons 0.12.0, product-contracts 0.12.0 and styles 0.18.0, and no framer-motion; the ESM entry exposed 309 exports, and a DynamicIsland rendered on the server. `npm audit signatures` verified 87 registry signatures and 14 attestations.                                                                                                                                                                                                                                                                                                        |
| Tags / GitHub releases  | `pnpm release:tag --dry-run` first, then the five tags at `229559c9`, each with its GitHub Release (20:45). React 0.18.0 is Latest.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Figma                   | DynamicIsland updated in the Core Library with main's plugin build `503f37f670bb` (node `1351:8358` kept, so Code Connect still resolves): Compact 240 × 36.67, Minimal a 36.67 circle, Expanded 371 × 120 holding the four region slots. `pnpm figma:verify` found nothing new on it.                                                                                                                                                                                                                                                                                                                                                                    |

Change details: [React](../packages/react/CHANGELOG.md#0180), [styles](../packages/styles/CHANGELOG.md#0180),
[tokens](../packages/tokens/CHANGELOG.md#0101), [icons](../packages/icons/CHANGELOG.md#0120),
[product-contracts](../packages/product-contracts/CHANGELOG.md#0120) and the
[generated AI changelog](../.ai-skills/api-changelog.md). Upgrading from 0.17.4: remove framer-motion props from
DynamicIsland; a product that found Select's list by `role="listbox"` and read the panel's box or classes from it now
reads the listbox's parent. SwiftUI and Compose each have six entries in their changelogs' `0.18.0 — repository snapshot`, the
island's added on 10 Dec (#677 had changed the native source without one).

### 0.19.0

A minor, published on 2026-12-15 from `71a02d3c53c91e072c89a49931c0aa7a962b828e`, the version merge
[#698](https://github.com/vodoco/kozmos-design-system/pull/698) (merged on 14 Dec at 21:58). React 0.19.0 and
`@kozmos-ds/styles` 0.19.0 move together, with tokens 0.11.0, icons 0.13.0 and product-contracts 0.13.0, which React
pins exactly. It carries every close drawing Pointr's `x-close` (decision 253, GAP-372; **breaking** for an icon looked
up by name: the registry no longer takes the aliases `x` and `delete`), success and warning text that read green and
amber in dark (decision 250, GAP-373), a field's status on its label and message with its typed value plain, a
Select's placeholder in foreground 400 and DateRangePicker's Start and End words in its status (decision 255),
DialogContent's `showClose` and Drawer's borderless close on every Dialog, named "Close dialog" (decisions 245 and 252,
GAP-360, [#684](https://github.com/vodoco/kozmos-design-system/pull/684)), a place's live status on results and
RouteSummary's destination (decision 241; GAP-348, GAP-349,
[#690](https://github.com/vodoco/kozmos-design-system/pull/690)), MapAttribution's logo alone on a phone, its credits
behind `showCredits` (decision 246, [#689](https://github.com/vodoco/kozmos-design-system/pull/689)), Notice's dismiss
(decision 243, GAP-356, [#685](https://github.com/vodoco/kozmos-design-system/pull/685)), Go saying what it waits for,
in two phases, and Go 56 tall always (decisions 248 and 249, GAP-370,
[#691](https://github.com/vodoco/kozmos-design-system/pull/691)), ListItemStatus's running, failed and skipped
(decision 244, GAP-357, [#686](https://github.com/vodoco/kozmos-design-system/pull/686)), Radix's 30 June 2026
releases with Toast's announcement in the theme's portal (GAP-302, held out of 0.18.0;
[#682](https://github.com/vodoco/kozmos-design-system/pull/682)), and a warning in development for RadioGroupItem's own
`checked` (decision 254). [#692](https://github.com/vodoco/kozmos-design-system/pull/692) carried the review's fixes to
decisions 243 to 245, and the trains [#695](https://github.com/vodoco/kozmos-design-system/pull/695) and
[#696](https://github.com/vodoco/kozmos-design-system/pull/696) decisions 250 and 253 to 256. #698 consumed 18
changesets, four of them empty, for a package whose build did not change. `@kozmos-ds/vue`'s manifest moved by hand
from `0.18.0-next.0` to `0.19.0-next.0` with styles; nothing was published for it, so its halves of these changes wait
for its next prerelease. GAP-374, the Figma importer's Semi Bold
([#693](https://github.com/vodoco/kozmos-design-system/pull/693)), and
[#697](https://github.com/vodoco/kozmos-design-system/pull/697) are fixes to the Figma importer, which no package
carries: they reached the Core Library by Update (below). Times are UTC.

Before the version merge, #697's main-push run
[49286384845](https://github.com/vodoco/kozmos-design-system/actions/runs/49286384845), on `219c91bb`, failed only at
"Verify Packages Install From Their Tarballs", where npm answered 404 to the tarball installs (12:44), and #698's run
[49286451096](https://github.com/vodoco/kozmos-design-system/actions/runs/49286451096), on its merge of `main`
(`635620c2`), failed the same step with `notarget` (12:42), and its iOS job on the known lost-tap flake
(`InteractionTests.testEscapeInAPopoversSearchClearsItAndKeepsThePopover`: the tap on the field never focused).
Neither change touched a third-party dependency. At 20:05 the full third-party tree resolved against npm, and one
re-run of each failed job, at 20:05, passed; both runs concluded green. Which package npm refused was not recovered:
CI keeps no npm debug log.

The owner dispatched the release and approved the `npm-release` deployment themselves.

| Evidence                | Verified result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Versions                | On npm `latest`: React 0.19.0, `@kozmos-ds/styles` 0.19.0, tokens 0.11.0, icons 0.13.0, product-contracts 0.13.0. React pins all four exactly. `@kozmos-ds/vue` is not among them: npm's `next` is still `0.17.4-next.0` and its `latest` `0.17.0-next.0`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Exact main-push CI      | [49403206515](https://github.com/vodoco/kozmos-design-system/actions/runs/49403206515), on `71a02d3c`, attempt 1, its 30 jobs green at 23:22. The other workflows on the commit succeeded: [Bundle Size Analysis](https://github.com/vodoco/kozmos-design-system/actions/runs/49403206452), [Visual Regression](https://github.com/vodoco/kozmos-design-system/actions/runs/49403206474), [Lighthouse CI](https://github.com/vodoco/kozmos-design-system/actions/runs/49403206453), [Site](https://github.com/vodoco/kozmos-design-system/actions/runs/49403206512) and [Pages](https://github.com/vodoco/kozmos-design-system/actions/runs/49403206577).                                                                                                                                                                                                                                                                   |
| Preflight / publication | `pnpm release:preflight` against that run passed: `NPM_TOKEN` reachable only from the publish job on `main`, the 30 jobs green, the plan valid, none of the five on npm. [49425036016](https://github.com/vodoco/kozmos-design-system/actions/runs/49425036016), dispatched by the owner at 00:01 on 15 Dec, succeeded: guard and prepare succeeded, the owner approved the `npm-release` deployment, and publish ran from 00:04 to 00:17, ending "Approved tarballs verified in the npm registry". Nothing merged to `main` between the version merge and the dispatch.                                                                                                                                                                                                                                                                                                                                                    |
| Registry readback       | All five on `latest`, published 00:06 to 00:17, each with SLSA v1 provenance, its Sigstore log index after it: `product-contracts@0.13.0` `sha512-klW9njG6…` (4409466757), `tokens@0.11.0` `sha512-fHPDyKMe…` (4409482086), `icons@0.13.0` `sha512-cDv2tYab…` (4409512119), `styles@0.19.0` `sha512-5sh2fKgD…` (4409539001), `react@0.19.0` `sha512-xiwNfAcW…` (4409556409). Each one's registry shasum and integrity equal what the publish job printed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Installed consumer      | A clean installation of React 0.19.0 from the registry (`npm install --ignore-scripts`) with React 19.3.1 brought exactly tokens 0.11.0, icons 0.13.0, product-contracts 0.13.0 and styles 0.19.0, and no framer-motion; the ESM and CJS entries each expose 309 exports. On the server an `Input` with `error` words drew its label with `kozmos-field-error`, the input `aria-invalid="true"` with no status text class on its value (decision 255), and the message; a `RadioGroup` drew its value checked. `npm audit signatures` verified 72 registry signatures and 61 attestations.                                                                                                                                                                                                                                                                                                                                  |
| Tags / GitHub releases  | `pnpm release:tag --dry-run` first, then the five tags at `71a02d3c`, each with its GitHub Release (00:23); a second dry run found all five in place. React 0.19.0 is Latest.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Figma                   | Updated in the Core Library (`Yj4O8p6Y9h2Sa9zJVoAiVY`), never rebuilt, so the node ids Code Connect pins are kept. On 14 Dec, 34 sets with main's plugin build `cd9c4231868a`, for decisions 250 to 256: Badge, Chip, Checkbox, Radio, Switch, Slider, SegmentedControl, Input, PasswordInput, NumberInput, Textarea, Search, Select, Combobox, MultiSelect, ChipInput, OTPInput, DatePicker, DateRangePicker, TimePicker, ColorPicker, FileUpload, FormField, Alert, Notice, Toast, TourStep, FeedbackCard, RouteOptionCard, RatingEditor, OpeningHoursEditor, TreeItem, TreeChildItem and TreeParentItem. After #697 merged, Checkbox (`77:1410`), Switch (`77:1465`) and TreeSection (`2416:21301`) with build `c9cef6038eba`: every Checkbox and Switch Label Row holds one control and one label, the original layers, and TreeSection takes #693's Tree / Count style. `pnpm figma:verify` passed (variant drift ok). |

Change details: [React](../packages/react/CHANGELOG.md#0190), [styles](../packages/styles/CHANGELOG.md#0190),
[tokens](../packages/tokens/CHANGELOG.md#0110), [icons](../packages/icons/CHANGELOG.md#0130),
[product-contracts](../packages/product-contracts/CHANGELOG.md#0130) and the
[generated AI changelog](../.ai-skills/api-changelog.md). Upgrading from 0.18.0: look an icon up by name as `x-close`
(or `close`) where it was `x`, and as `trash-01` where it was `delete`; choose a radio group's item by the group's
`value` or `defaultValue`, since an item's own `checked` is ignored and now warns in development; close a Popover, a
Dialog or a Drawer in a test with the whole press (`pointerDown`, `pointerUp`, then `click`), and find SegmentedControl
by the role `radiogroup`, not `group`; give a part drawn `asChild`, or a portal, exactly one element; find a Dialog's
close by "Close dialog", not "Close" or the `kozmos-button` classes; read Go as 56 tall, with no `data-has-estimate`;
and where a map's data licence asks for a visible credit, pass `showCredits` to MapAttribution, which on a phone now
draws the logo alone. Dark success and warning text, a field's plain value in a status and every close's cross are
visible changes that need no code. SwiftUI and Compose have 22 and 25 entries in their changelogs'
`0.19.0 — repository snapshot`, among them decision 251's one overlay close
([#694](https://github.com/vodoco/kozmos-design-system/pull/694)) and decision 256's recipes; every pull request that
changed their source since 0.18.0 has one.

### 0.20.0

A minor, published on 2026-12-21 from `42ab55c53be61a47b4e72d0d5aea3bb2060ebfd9`, the version merge
[#717](https://github.com/vodoco/kozmos-design-system/pull/717) (merged on 21 Dec at 15:47). React 0.20.0 and
`@kozmos-ds/styles` 0.20.0 move together, with tokens 0.11.1; icons 0.13.0 and product-contracts 0.13.0 did not change,
and React pins all four exactly. It carries the assistant thread that keeps the reader's place, reads a sent question
from its top, offers a jump to the latest turn and rests its dots under reduced motion (decisions 259 to 262; GAP-064,
GAP-387, GAP-388 and GAP-390; [#708](https://github.com/vodoco/kozmos-design-system/pull/708)), the minor:
AIMessageList's `jumpToLatest`, `jumpToLatestLabel` and `newActivityLabel`; the required mark beside every labelled
control that takes `required` (decision 265, GAP-469, [#711](https://github.com/vodoco/kozmos-design-system/pull/711));
ColorPicker's controlled field that keeps what is typed, a hue held on a grey, its thumb on token roles and a 44 tap
target for each control on a touch device, with decision 288's four exceptions (GAP-317 to GAP-319 and GAP-523), and
ImageCropper's re-frame on a new `aspectRatio`, reported once (decision 287, GAP-320), and its zoom buttons that keep
their size (GAP-316), with both parts' classes and rules in the recipes Vue's ports share
([#716](https://github.com/vodoco/kozmos-design-system/pull/716)); SearchBar's disabled and read-only look and its
disabled field at full strength in iOS Safari (decision 267, GAP-494,
[#714](https://github.com/vodoco/kozmos-design-system/pull/714)); the map shell's whole shadows (GAP-334,
[#713](https://github.com/vodoco/kozmos-design-system/pull/713)); and the Swift and Kotlin token types' Kozmos prefix,
with the old names as deprecated aliases for one minor (decision 274, GAP-513, #714), tokens' patch. Two doc comments
changed with them: LanguageSwitcher's ([#700](https://github.com/vodoco/kozmos-design-system/pull/700)) and
MapControlsGroup's `locationRevealOnChange` (GAP-117, [#709](https://github.com/vodoco/kozmos-design-system/pull/709)).
#717 consumed 18 changesets; the three empty ones are #700's, #709's and #711's, saying the stylesheet each built was
unchanged. `@kozmos-ds/vue`'s manifest moved by hand from `0.19.0-next.0` to `0.20.0-next.0` with styles; nothing was
published for it, so its halves of these changes, wave V5's native ColorPicker and ImageCropper among them, wait for its
next prerelease, `0.20.0-next.0`, which the owner chose on 21 Dec to publish now, with its known gaps in its changelog,
rather than hold it for the SDK's wave S9 as their ruling of 29 Nov did. The rest of what merged since 0.19.0 is
SwiftUI's and Compose's, which no registry carries: the assistant family (decision 70, GAP-141,
[#703](https://github.com/vodoco/kozmos-design-system/pull/703)), Kozmos's own calendar and time list (decision 258,
[#701](https://github.com/vodoco/kozmos-design-system/pull/701)), LanguageSwitcher, TourStep and Calendar (#700), N3's
fields in error (#709), the text fields' state (#711), Notice's More (GAP-356, #713), decisions 266 to 286 (#714) and
the AIMessageList tests' scroll (GAP-522, [#715](https://github.com/vodoco/kozmos-design-system/pull/715)); the
prop-parity check ([#710](https://github.com/vodoco/kozmos-design-system/pull/710)); the gap intake
([#712](https://github.com/vodoco/kozmos-design-system/pull/712)); and Vite for the site and playgrounds, which no
package ships ([#704](https://github.com/vodoco/kozmos-design-system/pull/704),
[#707](https://github.com/vodoco/kozmos-design-system/pull/707)). Times are UTC.

The owner dispatched the release and approved the `npm-release` deployment themselves.

| Evidence                | Verified result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Versions                | On npm `latest`: React 0.20.0, `@kozmos-ds/styles` 0.20.0 and tokens 0.11.1, with icons 0.13.0 and product-contracts 0.13.0 as before. React pins all four exactly. `@kozmos-ds/vue` is not among them: npm's `next` is still `0.17.4-next.0` and its `latest` `0.17.0-next.0`.                                                                                                                                                                                                                                                                                                                                                                                             |
| Exact main-push CI      | [50838034444](https://github.com/vodoco/kozmos-design-system/actions/runs/50838034444), on `42ab55c5`, attempt 1, its 30 jobs green at 17:27. The other workflows on the commit succeeded: [Bundle Size Analysis](https://github.com/vodoco/kozmos-design-system/actions/runs/50838034325), [Visual Regression](https://github.com/vodoco/kozmos-design-system/actions/runs/50838034268), [Lighthouse CI](https://github.com/vodoco/kozmos-design-system/actions/runs/50838034499), [Site](https://github.com/vodoco/kozmos-design-system/actions/runs/50838034286) and [Pages](https://github.com/vodoco/kozmos-design-system/actions/runs/50838034376).                   |
| Preflight / publication | `pnpm release:preflight` against that run passed at 17:36: `NPM_TOKEN` reachable only from the publish job on `main`, the 30 jobs green, the plan valid, none of the three on npm. [50859823336](https://github.com/vodoco/kozmos-design-system/actions/runs/50859823336), dispatched by the owner at 17:37, succeeded: guard and prepare succeeded, the owner approved the `npm-release` deployment at 17:40, and publish ran from 17:40 to 17:49, ending "Approved tarballs verified in the npm registry". Nothing merged to `main` between the version merge and the dispatch.                                                                                           |
| Registry readback       | The three on `latest`, published 17:42 to 17:49, each with SLSA v1 provenance, its Sigstore log index after it: `tokens@0.11.1` `sha512-7MK3sNir…` (4529495023), `styles@0.20.0` `sha512-+THDrwqi…` (4529509509), `react@0.20.0` `sha512-ITuIUmG9…` (4529555568). Each one's registry shasum and integrity equal what the publish job printed.                                                                                                                                                                                                                                                                                                                              |
| Installed consumer      | A clean installation of React 0.20.0 from the registry (`npm install --ignore-scripts`) with React 19.3.1, and again with React 18.3.1, brought exactly styles 0.20.0, tokens 0.11.1, icons 0.13.0 and product-contracts 0.13.0, and no framer-motion; the ESM and CJS entries each expose 309 exports. On the server an `Input` with a label and `required` drew FieldWrapper's mark (`data-slot="required-mark"`, hidden from assistive technology) and a `required` input, and a `Checkbox` with a label and `required` drew the mark (decision 265); the same probe on 0.19.0 drew neither. `npm audit signatures` verified 72 registry signatures and 61 attestations. |
| Tags / GitHub releases  | `pnpm release:tag --dry-run` first, then the three tags at `42ab55c5`, each with its GitHub Release (17:51); a second dry run found all three in place. React 0.20.0 is Latest.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Figma                   | No Core Library Update was run for 0.20.0. The Figma passes for its decisions, TourStep's Code Connect among them, follow in their own step.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

Change details: [React](../packages/react/CHANGELOG.md#0200), [styles](../packages/styles/CHANGELOG.md#0200),
[tokens](../packages/tokens/CHANGELOG.md#0111) and the [generated AI changelog](../.ai-skills/api-changelog.md).
Upgrading from 0.19.0: AIMessageList now sits in a box that takes the thread's place, so its `className` and `style` go
on that box, and a padding class pads the box, not the turns, while the log keeps its own 16px; the log is a Tab stop
unless a `tabIndex` is passed; the jump control shows while the reader is above the end, so pass `jumpToLatest={false}`
to hide it and `jumpToLatestLabel` and `newActivityLabel` to translate it. In Swift and Kotlin, name the token types
`KozmosShadowToken`, `KozmosGlassEffectToken` and `KozmosCubicBezierToken` (Kotlin: `KozmosGlassEffectToken`); the old
names compile with a deprecation warning until the next minor. A product that drew `.border-white` from Kozmos's
stylesheet now needs its own: the stylesheet drops it with ColorPicker's old thumb. A controlled ColorPicker's field now
keeps a partial hex and calls `onValueChange` once the text is a whole colour; after a new `aspectRatio`, ImageCropper
calls `onCrop` once with the new frame, controlled or not, and a controlled `value` in another ratio's shape is held to
the new ratio's frame. The required mark, SearchBar's disabled and read-only look, the touch targets and the shell's
shadows are visible changes that need no code. SwiftUI and Compose have 20 entries each in their changelogs'
`0.20.0 — repository snapshot`. N3's ([#709](https://github.com/vodoco/kozmos-design-system/pull/709)) was added to both
after the cut, in the record of this release: #709 had changed their source without one, and every other pull request
that changed it since 0.19.0 has one.

### `@kozmos-ds/vue` 0.20.0-next.0

Wave V5 of the Vue port, DynamicIsland's port and the SDK's first batch on npm's `next` tag, published on 2026-12-21
from `cbd5fd4b8c79b99ef344c491ff2907c31b2afeab`, its plan's merge
[#718](https://github.com/vodoco/kozmos-design-system/pull/718) (merged at 20:21), after React 0.20.0's release the same
day. It pins `@kozmos-ds/styles` 0.20.0, `@kozmos-ds/icons` 0.13.0 and `@kozmos-ds/product-contracts` 0.13.0 exactly and
names `@kozmos-ds/react` 0.20.0, React and React DOM as optional peers, for `./react-bridge` alone. Every core part now
renders without React; the bridge keeps 21 SDK parts, and 19 of React's SDK exports and the eight Dashboard modules are
not in Vue yet, as its [changelog](../packages/vue/CHANGELOG.md) lists with its breaking changes and its known
limitation (GAP-369, GAP-526). The owner chose on 21 Dec to publish it now, with those written down, rather than hold it
for the SDK's wave S9 as their ruling of 29 Nov did; they dispatched the release and approved the `npm-release`
deployment themselves. Times are UTC.

| Evidence               | Verified result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Version                | `0.20.0-next.0` on npm `next` (shasum `a76d26af9bb933c6115dae8cb6e8613d73a0fd7f`, `sha512-2lD+0i4E…`, 425 files, 494.8 kB), equal to the publish log's. `dependencies` pin `@kozmos-ds/styles` 0.20.0, `@kozmos-ds/icons` 0.13.0, `@kozmos-ds/product-contracts` 0.13.0 and `reka-ui` 2.11.0; `peerDependencies` name `@kozmos-ds/react` 0.20.0, React and React DOM, all optional, and Vue `^3.5.0`. `latest` stays `0.17.0-next.0`.                                                                                                                                                                                          |
| Exact main-push CI     | [50890598518](https://github.com/vodoco/kozmos-design-system/actions/runs/50890598518), on `cbd5fd4b8`, attempt 2, its 30 jobs green at 22:26. Attempt 1 failed one job, Vue Browser Suites (firefox, owned CSS): one story's page load timed out at 15 s and the next got a NetworkError from the suite's own static server, 386 of 388 stories passing; the job had passed on #718's head, and one re-run passed. Bundle Size Analysis, Visual Regression, Lighthouse CI, Site and Pages on the commit succeeded.                                                                                                            |
| Preflight              | `pnpm release:preflight cbd5fd4b8… 50890598518` passed at 22:27: attempt 2, 30 jobs, `@kozmos-ds/vue@0.20.0-next.0` → `next`, not on npm yet; `NPM_TOKEN` reachable only from the publish job, on `main`.                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Publication            | [50914634363](https://github.com/vodoco/kozmos-design-system/actions/runs/50914634363), dispatched at 22:28: guard, then prepare (packing and testing the tarball) to 22:32; the `npm-release` deployment was approved, and publish ran from 22:34 to 22:37, `npm publish --tag=next --provenance` at 22:37:03, its provenance in Sigstore's log at index 4532941655, ending "Approved tarballs verified in the npm registry".                                                                                                                                                                                                 |
| Installed consumer     | From the registry into empty projects: `@kozmos-ds/vue@next` with Vue 3.5.48 alone installs no React, imports its 227 exports and renders on the server Button, Checkbox, Switch, Input, Slider, RadioGroup, a closed Dialog and, new to its main entry, Calendar, DatePicker, TimePicker, ColorPicker, ImageCropper, DynamicIsland and MapAttribution (each new check failing on `0.17.4-next.0`). Beside `@kozmos-ds/react` 0.20.0 and React 19.3.1, `./react-bridge` imports 21 parts, AdaptiveMapShell among them and ColorPicker no longer. `npm audit signatures`: 109 verified registry signatures and 87 attestations. |
| Tags / GitHub releases | `@kozmos-ds/vue@0.20.0-next.0` at `cbd5fd4b8`, a prerelease, never Latest (22:41), after a dry run; Latest stays `@kozmos-ds/react@0.20.0`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

Found by the consumer check, older than this release: Reka UI's `Presence` calls its slot once while it sets up, to
check it holds one child, so Vue's development build warns `Slot "default" invoked outside of the render function` for
each `Presence` drawn: three for a DynamicIsland, one for an open Accordion, as in `0.17.4-next.0`. It calls the slot
again in its render, so what the slot draws still follows its state; production builds say nothing (GAP-527).

### 0.21.0

A minor, published on 2027-01-02 from `dba25fc982b9243a8f98e7e40e0d3abd9d778e7e`, the version merge
[#760](https://github.com/vodoco/kozmos-design-system/pull/760) (merged on 2 Jan at 11:05). React 0.21.0 and
`@kozmos-ds/styles` 0.21.0 move together, with tokens 0.12.0, product-contracts 0.14.0 and icons 0.13.1, and
`@kozmos-ds/charts` 0.1.0 is on npm for the first time (decision 347). React pins its four exactly. It carries the pass
that made every part look the same on the web, iPhone and Android (decisions 300 to 328;
[#731](https://github.com/vodoco/kozmos-design-system/pull/731) to
[#755](https://github.com/vodoco/kozmos-design-system/pull/755)); the charts, and what usage events carry
([#756](https://github.com/vodoco/kozmos-design-system/pull/756)); long names in lists
([#757](https://github.com/vodoco/kozmos-design-system/pull/757)); the place card's four corners (decision 359,
[#758](https://github.com/vodoco/kozmos-design-system/pull/758)); and directions for every screen with the kiosk density
and its parts ([#759](https://github.com/vodoco/kozmos-design-system/pull/759)). `@kozmos-ds/vue`'s manifest moved by
hand to `0.21.0-next.0` with styles; its preview is a release of its own, below. SwiftUI's and Compose's half is in
their changelogs' `0.21.0 — repository snapshot`; no registry carries them. Times are UTC.

The owner dispatched the release and approved the `npm-release` deployment themselves.

| Evidence                | Verified result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Versions                | On npm `latest`: React 0.21.0, `@kozmos-ds/styles` 0.21.0, tokens 0.12.0, product-contracts 0.14.0, icons 0.13.1 and `@kozmos-ds/charts` 0.1.0, its first. `@kozmos-ds/vue` is not among them: npm's `next` is still `0.20.0-next.0`.                                                                                                                                                                                                                                                                                                  |
| Exact main-push CI      | [53288601082](https://github.com/vodoco/kozmos-design-system/actions/runs/53288601082), on `dba25fc9`, attempt 1, its 54 jobs green at 12:24. The other workflows on the commit succeeded: Bundle Size Analysis, Visual Regression, Lighthouse CI, Site and Pages.                                                                                                                                                                                                                                                                     |
| Preflight / publication | `pnpm release:preflight` against that run passed at 12:25: `NPM_TOKEN` reachable only from the publish job on `main`, the jobs green, the plan valid, none of the six on npm. [53298635883](https://github.com/vodoco/kozmos-design-system/actions/runs/53298635883), dispatched by the owner at 12:39, succeeded: the owner approved the `npm-release` deployment, and publish ran from 13:16 to 13:50, ending "Approved tarballs verified in the npm registry". Nothing merged to `main` between the version merge and the dispatch. |
| Registry readback       | The six on `latest`, published from 13:17 to 13:45, each with SLSA v1 provenance, its Sigstore log index after it: tokens 4701627114, icons 4701638910, styles 4701643634, product-contracts 4701648725, react 4701658953, charts 4701669495. Each one's registry shasum and integrity equal what the publish job printed.                                                                                                                                                                                                             |
| Installed consumer      | A clean installation of React 0.21.0 and charts 0.1.0 from the registry (`npm install --ignore-scripts`) with React 19.3.1, and again with React 18.3.1, brought exactly styles 0.21.0, tokens 0.12.0, icons 0.13.1 and product-contracts 0.14.0; the ESM and CJS entries each expose 330 exports; QRCode, SignalMeter and a bar chart's name, number and table are drawn on the server; each package has its THIRD-PARTY-NOTICES. `npm audit signatures` verified 73 registry signatures and 62 attestations.                         |
| Tags / GitHub releases  | `pnpm release:tag --dry-run` first, then the six tags at `dba25fc9`, each with its GitHub Release, at 15:13; a second dry run found all six in place. React 0.21.0 is Latest.                                                                                                                                                                                                                                                                                                                                                          |
| Figma                   | No Core Library Update was run for 0.21.0.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |

Change details: [React](../packages/react/CHANGELOG.md#0210), [styles](../packages/styles/CHANGELOG.md#0210),
[tokens](../packages/tokens/CHANGELOG.md#0120), [product-contracts](../packages/product-contracts/CHANGELOG.md#0140),
[icons](../packages/icons/CHANGELOG.md#0131), [charts](../packages/charts/CHANGELOG.md#010) and the
[generated AI changelog](../.ai-skills/api-changelog.md). Upgrading from 0.20.0: POIDetailPanel draws a place's icons
only from the components passed in `icons` (decision 290); AdaptiveMapShell's side panel opens at the start, so pass
`panelPlacement="end"` to keep it at the end (decision 297), and its logo and credits never move (decision 296);
PaginationPrevious and PaginationNext no longer take `size`; FileUpload's and ChipInput's events no longer carry a file's
name or what was typed (decisions 346 and 348), so a report that reads them needs the count instead. Heights, corners,
disabled and read-only fields and icon buttons change their look without a line of code: compare your pages before you
ship.
