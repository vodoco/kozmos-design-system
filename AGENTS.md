# AGENTS.md

Kozmos is the design system for Pointr's indoor mapping products: one set of tokens and parts,
built for React on the web, SwiftUI on iOS and Jetpack Compose on Android, and checked against the
Figma library they come from. This file is what a coding agent needs before changing anything here.

## What ships

- **npm**, under `@kozmos-ds`: `react` (the components, with a copy of the stylesheet), `styles`
  (the stylesheet, built from React's and Vue's sources), `tokens` (CSS, TS, Swift and Kotlin),
  `icons`, and `product-contracts` (the shapes a product passes the Product / SDK components).
  These five publish through Changesets on `latest`. `charts` (the charts for React and Vue) is
  versioned through Changesets too, on its own, and is on npm from Kozmos 0.21.0. So is `code-editor`
  (a small JSON editor for React and Vue), on npm from 0.22.0. `vue` (Kozmos for Vue 3) ships only as
  prereleases on npm's `next` tag, versioned by hand as `<styles version>-next.<n>`, after each Vue
  porting wave; `docs/release-process.md` has the channel.
- **SwiftUI** in `packages/ios` (library `Kozmos`) and **Compose** in `packages/android`
  (`com.kozmos`), used from a checkout: neither is published to a package registry yet.
- **The website**, built from `apps/site`, publishes from `main` to
  <https://vodoco.github.io/kozmos-design-system/>, and Storybook, built from `apps/docs`, with it
  at <https://vodoco.github.io/kozmos-design-system/storybook/>. Storybook is the component
  reference — each component's docs, stories, controls and code on every platform; the site is
  the front door and says where each component exists. Vue's Storybook (`apps/docs/.storybook-vue`)
  publishes inside it, at <https://vodoco.github.io/kozmos-design-system/storybook/vue/>.

## Where things are

| Path                                                     | What                                                                                                       |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `packages/{react,styles,tokens,icons,product-contracts}` | the npm packages; tokens start in `packages/tokens/src`, the stylesheet in `packages/styles/src`           |
| `packages/charts`                                        | charts for React and Vue, and on a MapLibre map; on npm from 0.21.0. SwiftUI's and Compose's are in theirs |
| `packages/code-editor`                                   | a small JSON editor for React and Vue, the web alone; on npm from 0.22.0                                   |
| `packages/ios`, `packages/android`                       | SwiftUI and Compose                                                                                        |
| `packages/vue`                                           | Kozmos for Vue 3 on Reka UI; unported parts in ./react-bridge; `PORTING.md` ports one                      |
| `apps/docs`                                              | Storybook: stories, docs pages, and `stories/examples/`                                                    |
| `apps/site`                                              | the website; its `GAPS.md` lists what Kozmos cannot do yet                                                 |
| `apps/` (the rest)                                       | playgrounds, the Pointr QA app and a product prototype                                                     |
| `figma/foundations-importer`                             | the Figma plugin that paints the Core Library                                                              |
| `scripts/`                                               | the checks (tokens, parity, Figma, releases), run by name                                                  |
| `tests/visual`                                           | the visual review's suite and its committed baselines                                                      |
| `docs/`                                                  | the written documentation                                                                                  |
| `docs/claude-design/`                                    | what the Claude Design artifact carries, generated (below)                                                 |
| `.ai-skills/`                                            | the knowledge base for AI assistants, kept true by `skills:check`                                          |
| `.changeset/`, `release/`                                | changes waiting for a release, and the plan a release publishes                                            |

## Commands

Node 20 or later, and pnpm 9.

```bash
pnpm install --frozen-lockfile
pnpm build                                     # every package and app, through Turborepo
pnpm --filter "@kozmos-ds/react..." build      # React and what it needs; a fresh worktree has nothing built
pnpm test
pnpm --filter @kozmos-ds/vue test:react18      # Vue's tests on React 18, as CI runs them
pnpm lint --filter='!mapscale-review'          # as CI runs it
pnpm typecheck
pnpm --filter @kozmos-ds/docs storybook:react  # Storybook on port 6006
```

`pnpm ci:local` runs the steps of CI's web job here, and `pnpm ci:local --job web-browsers` that
check's browser suites (`--list` shows what a run skips, `--job ios` runs another job). The checks under `scripts/` run by their `package.json` names —
`pnpm components:contract:check`, `pnpm tokens:theme:check`, `pnpm skills:check` and the rest —
and `pnpm native:check` compiles Swift and Kotlin.

`ci:local` is not a full release verdict: the bundle gate is a separate workflow. Run it with
`pnpm ci:local --workflow bundle-size.yml --job analyze-bundle`. Before claiming readiness,
follow the candidate checklist in [`docs/design-system-maintenance.md`](docs/design-system-maintenance.md)
and verify the required GitHub checks on the final committed SHA, after hook formatting.

Workspace packages resolve to each other's `dist`: rebuild a package after changing it, before
testing what uses it, and restart Storybook after a rebuild.

## Rules every change follows

- **Merging** needs all 20 required checks green, on a branch that is up to date with `main`.
  Changes reach `main` through a pull request.
- **A changeset** for a pull request that changes what a published package ships: its `src/`
  apart from tests, stories, docs pages and Code Connect files, its build files, the files
  outside it that its build runs or extends (`scripts/emit-format-declarations.mjs`,
  `tsconfig.base.json`), and the consumer-facing fields and build scripts of its `package.json`.
  Run `pnpm changeset`, or `pnpm changeset --empty` when nothing needs releasing. CI runs
  `node scripts/release/changeset-required.mjs`; run it too.
- **Visual Review baselines** are drawn only by the Playwright image's amd64 build, through
  Docker: build both Storybooks, React's (`pnpm --filter @kozmos-ds/docs build-storybook`) and
  Vue's (`pnpm --filter @kozmos-ds/docs build-storybook:vue`), then
  `pnpm test:visual:update --grep <story>`, or use the Visual Regression workflow's record run.
  `scripts/visual/docker.sh` stops, naming the build to run, when either is missing. Never record
  on a bare Mac: it draws text differently. [`docs/visual-review.md`](docs/visual-review.md) has
  the steps.
- **Compose's Paparazzi goldens** are recorded only in the Linux amd64 container, never on a bare
  Mac. Build its image once with `pnpm android:paparazzi build`, record one class with
  `pnpm android:paparazzi recordPaparazziDebug --tests '<class>'`, verify with
  `pnpm android:paparazzi verifyPaparazziDebug`, and read the JUnit XML by name in the output
  folder it prints. CI never records; its Linux verify is the verdict.
  [`.ai-skills/testing-patterns.md`](.ai-skills/testing-patterns.md) §4 has the steps and traps.
- **Native tests are proven by name.** A green run can have run nothing: `swift test` on macOS
  compiles the iOS-only tests out, and `-only-testing` with a wrong class passes. On iOS,
  `node scripts/check-ios-poi.mjs` runs the whole target on the pinned simulator; read the names
  back with `xcrun xcresulttool get test-results tests --path <results>/TestResults.xcresult`,
  where `<results>` is the folder it prints. On Android, read the JUnit XML under
  `packages/android/build/test-results/`.
- **Stage by file.** Other sessions share the checkout: `git add <path>`, never `git add -A`, `.`
  or a directory, and never a bare `git stash`.
- **A new check must be seen to fail** against the unfixed code, and a green result must name
  what you added.
- **The pre-commit hook** runs Prettier over staged `.md`, `.json` and `.yml` files, ESLint and
  Prettier over staged `.ts`, `.tsx`, `.js` and `.jsx`, and restamps the Figma plugin's build id
  when `figma/foundations-importer/code.js` changes. Commit what it writes.
  It also verifies generated branding after formatting; fix the generator, never its output.

## Where not to put things

- **No session notes in the repository.** Handoffs, dated reports and agent logs go in the
  git-ignored `.notes/` folder, not in `docs/` or anywhere tracked.
- **No internal documents in the repository: it is public.** The product gap register (what a
  `GAP-NNN` and a decision number refer to), the SDK plan, the original scope, the user-stories
  brief and the proposals are in the main checkout's git-ignored `.notes/internal/`, one copy for
  every worktree, with a git history of its own: read and commit them there. A changeset or a pull
  request may name a row or a decision by its number, but does not copy its text here.
- **Generated files are regenerated, never edited:** `docs/status.md`, the data blocks of
  `docs/component-variant-gap-analysis.md`, `.ai-skills/component-inventory.md`,
  everything in `docs/claude-design/` (`pnpm skills:build`, after building React),
  `docs/figma-*.json`, the native token copies in `packages/ios` and `packages/android`
  (`pnpm tokens:build`, then `pnpm tokens:native:copy`), and the Vue bridge's
  `packages/vue/src/react-bridge/part-takes.ts` (`pnpm --filter @kozmos-ds/vue bridge:takes`, after
  building React).
- **Examples use only Kozmos:** what `@kozmos-ds/react` exports, its tokens and its roles. A part
  Kozmos cannot express is recorded as a gap, never worked around. `apps/docs` has no Tailwind
  build of its own, so a story can use only the classes `packages/react` already emits.
- **Figma is painted by the plugin**, never by hand. Run Update, never Rebuild: Rebuild makes new
  node ids, and Code Connect pins the old ones.
- **No secrets in the tree.** The Figma scripts read `FIGMA_ACCESS_TOKEN` from `.env` (see
  `.env.example`); npm publishing happens only in `release.yml`.

## Read next

- [`docs/README.md`](docs/README.md): the documentation, one line on when to read each document.
- [`.ai-skills/README.md`](.ai-skills/README.md): the knowledge base for assistants that design
  or build with Kozmos.
- [`docs/claude-design/README.md`](docs/claude-design/README.md): consuming Kozmos, and one API
  card per component — every prop and an example that compiles — for the Kozmos artifact in
  Claude Design (decision 52). `pnpm skills:build` writes it from the built types and the
  stories; `pnpm skills:check` fails when it is stale or an example stops compiling.
- Releases: [`docs/release-process.md`](docs/release-process.md).
