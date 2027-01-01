# Kozmos Design System - Performance Benchmarks

> **Purpose:** what Kozmos measures about its performance, the bundle budgets CI enforces and
> Lighthouse CI, and what nothing measures yet. The budgets, targets and history planned before
> the code are kept as a proposal in
> the maintainers' planning notes, outside this repository.

---

## Table of Contents

1. [Performance Philosophy](#1-performance-philosophy)
2. [Bundle Size Budgets](#2-bundle-size-budgets)
3. [Runtime Performance Budgets](#3-runtime-performance-budgets)
4. [Render Performance](#4-render-performance)
5. [Memory Budgets](#5-memory-budgets)
6. [Network Performance](#6-network-performance)
7. [Platform-Specific Metrics](#7-platform-specific-metrics)
8. [Measurement Tools](#8-measurement-tools)
9. [CI Integration](#9-ci-integration)
10. [Benchmark History](#10-benchmark-history)
11. [Optimization Techniques](#11-optimization-techniques)

---

## 1. Performance Philosophy

### Core Principles

1. **No CSS-in-JS runtime:** the styles are one prebuilt stylesheet, and a variant is a class name
   (`cva`).
2. **Pay for what you import:** the ES build is one file per module and declares its JavaScript
   free of side effects, so an app keeps only the modules behind what it imports; `Button` alone
   costs under 2 KB gzipped.
3. **One stylesheet:** `@kozmos-ds/react/style.css` holds every part's styles and the token
   variables, and no bundler trims it, so it has a budget of its own.
4. **Dependencies are the app's:** Radix, `class-variance-authority`, `clsx` and `tailwind-merge`
   are dependencies, installed with the package and bundled by the app (`DynamicIsland` moves
   with the stylesheet's motion since GAP-293, not `framer-motion`). The budgets in §2 leave them out.

### Performance Budget Tiers

There are no tiers: every public export is held to the same budget, 51 KB gzipped with its dependencies (§2). The
tiers planned before the code are kept in
the maintainers' planning notes, outside this repository.

---

## 2. Bundle Size Budgets

### What CI Enforces

The required `analyze-bundle` check (`.github/workflows/bundle-size.yml`) runs
`scripts/performance/bundle-analyzer.ts`. It builds `@kozmos-ds/react`, bundles it the way a Vite
app's production build would (Rollup, with `process.env.NODE_ENV` replaced as each module is read and
the package's `sideEffects` honoured, its dependencies left out; since 27 Nov, decision 231, each
export alone is read with its dependencies, all but react and react-dom), and holds these budgets,
gzipped:

| Measure                                      | Budget    |
| -------------------------------------------- | --------- |
| Any one public export, with its dependencies | 51 KB     |
| `Button` alone                               | 2 KB      |
| Every export at once                         | 163.57 KB |
| The stylesheet                               | 46 KB     |
| `./dashboard`, every export at once          | 11.5 KB   |
| `dashboard.css`                              | 2.5 KB    |

The whole library's budget went from 64 to 68 KB on 2026-09-28 (decision 53), to 80 KB on 2026-09-30
to 88 KB on 2026-10-06 (decision 56), to 92 KB on 2026-10-21 (decision 114), for the web's date and time panels, to 94 KB on 2026-10-26 (decision 117), for MAP-64's tour family, to 100 KB on 2026-10-28 (decision 126), for 0.15.0's approved APIs, to 112 KB on 2026-11-09 (decision 175), for 0.16.0's promised items, and to 120 KB on 2026-11-17 (decision 213), for 0.17.0; since 23 Nov it follows decision 229's rule, CI's measurement plus 0.5 KB at each step the log below records; the stylesheet's from 30 to 30.5 KB on 2026-10-02, to 32 KB on 2026-10-16 (decision 97), when Track 2's markers
and compact density together measured 30.63 KB, with room for the next density groups, to 36 KB on 2026-11-09 (decision 175), for 0.16.0, to 40 KB on 2026-11-18 (decision 214), for 0.17.0, to 44 KB on 2026-12-29 (decision 317) and to 46 KB on 2027-01-01 (decision 358), for 0.21.0; and the per-export budget from 8 to 8.5 KB on 2026-10-16 (decision
90), when compact density's `DensityScope` took `AdaptiveMapShell` to 8.03 KB on CI. Each was Olcay's decision. The `Button` budget is unchanged.

### Package-Level Budgets

`@kozmos-ds/react` has the budgets above. `@kozmos-ds/vue` (prereleases on `next`
only) has four, measured the same way, its dependencies (`vue`, `reka-ui` and the class
helpers) left out as the app's own:

| Measure                                                             | Budget    |
| ------------------------------------------------------------------- | --------- |
| The main entry, every export at once                                | 199.86 KB |
| `KozmosButton` alone                                                | 2 KB      |
| `./dashboard`, on its own line (the main entry's parts not counted) | 12.5 KB   |
| `./react-bridge`, on its own line (React's parts not counted)       | 5.71 KB   |

Each is the measurement plus about a tenth, rounded up to the half kilobyte: the main entry's of
2026-11-06 (2.69 KB), and the bridge's of 2026-11-07 (8.42 KB on a Mac, 8.47 on CI), after #489 gave it v-model through
each wrapper's models and its listener routing (it measured 3.58 KB before), which gave 9.5. #493 raised it to 11.5: the bridge measured 10.18 KB on a Mac (about 10.23 on CI) once a bare boolean attribute reached React as `true`, since each bridged part's boolean props are read from React's types into `part-takes.ts`, and their 112 prop names alone gzip to about 700 B. It is the rule React's
first budgets were set by (Everything 54.6 KB to 60, the stylesheet 26.4 to 30). The bridge mounts
React, so it never counts towards the main entry, and the analyzer fails if the main entry imports
React. `./dashboard` (Pointr Cloud's Dashboard modules, decision 183) follows the first rule, as React's
does: the parts it draws from the main entry are left out as the app's own, and the analyzer fails if
the main entry reaches one of its modules. Since 23 Nov the main entry's budget follows decision 229's rule, CI's measurement plus 0.5 KB per
Vue wave, and the bridge's falls with each wave to its measurement plus 0.5 KB (decision 228); the
analyzer's comments and the log below hold each step. `@kozmos-ds/tokens` and `@kozmos-ds/icons` have none.

### Component-Level Budgets (React)

Each public export is bundled with its dependencies and held to 51 KB gzipped (decision 231), and
`Button` alone, without them, to 2 KB, as the canary for the per-module build. The analyzer prints the median export and the five heaviest; on
2026-09-22, the first day it measured them, the heaviest was `POIDetailPanel` at 6.15 KB and the
median 1.14 KB.

### Dependency Budget

None. `@kozmos-ds/react` depends on `react` and `react-dom` as peers, and on the Radix primitives
it builds on, `class-variance-authority`, `clsx`, `tailwind-merge` and its sibling packages; the analyzer leaves all of them out, because
the app bundles them.

### Measuring Bundle Size

```bash
# The budgets CI enforces; builds @kozmos-ds/react first
pnpm tsx scripts/performance/bundle-analyzer.ts
```

It prints the median export and the five heaviest, `Button`, everything together and the
stylesheet, each against its budget.

---

## 3. Runtime Performance Budgets

Nothing measures runtime performance: no test times a render, an interaction, an animation or a
theme switch. What is measured is the bundle (§2), and Lighthouse's performance score of four
stories, as a warning (§9). The runtime targets planned before the code are kept in
the maintainers' planning notes, outside this repository.

---

## 4. Render Performance

### React Render Metrics

Not measured (§3).

### Preventing Unnecessary Renders

Memoize what is expensive to render, and pass it stable handlers:

```tsx
import { memo, useCallback, useMemo, useState } from "react";
import { Button } from "@kozmos-ds/react";

type Item = { id: string; label: string };

const ItemList = memo(function ItemList({
  items,
  onPick,
}: {
  items: Item[];
  onPick: (id: string) => void;
}) {
  return (
    <ul>
      {items.map((item) => (
        <li key={item.id}>
          <Button variant="ghost" onClick={() => onPick(item.id)}>
            {item.label}
          </Button>
        </li>
      ))}
    </ul>
  );
});

export function Picker({ items }: { items: Item[] }) {
  const [picked, setPicked] = useState<string | null>(null);
  const sorted = useMemo(
    () => [...items].sort((a, b) => a.label.localeCompare(b.label)),
    [items],
  );
  const onPick = useCallback((id: string) => setPicked(id), []);
  return (
    <>
      <p>{picked ?? "Nothing picked"}</p>
      <ItemList items={sorted} onPick={onPick} />
    </>
  );
}
```

### React DevTools Profiler Targets

Not measured (§3).

---

## 5. Memory Budgets

### JavaScript Heap

Not measured: no check reads the heap.

### Memory Leak Prevention

Undo in an effect's cleanup what the effect started:

```tsx
// kozmos-skills: template — effects inside a component; `emitter`, `handler` and `element` are the app's
useEffect(() => {
  const subscription = emitter.subscribe(handler);
  return () => subscription.unsubscribe();
}, [emitter, handler]);

useEffect(() => {
  const observer = new ResizeObserver(handler);
  observer.observe(element);
  return () => observer.disconnect();
}, [element, handler]);
```

### Detached DOM Nodes

Not measured. Kozmos's overlays (Dialog, Drawer, Popover, Menu, Select, Tooltip) are built on
Radix, which unmounts their content when they close; none sets `forceMount`.

---

## 6. Network Performance

### Asset Loading

| Asset                      | How it ships                                                            |
| -------------------------- | ----------------------------------------------------------------------- |
| Token variables and styles | One stylesheet, `@kozmos-ds/react/style.css`, not trimmed by a bundler  |
| Token overrides (`tokens`) | Inline on the `ThemeProvider`'s element, as custom properties           |
| Components                 | One ES module each, under `dist/esm/`, tree-shaken by the app's bundler |
| Icons (`@kozmos-ds/icons`) | One ES module, `sideEffects: false`, tree-shaken by the app's bundler   |
| Fonts                      | None: the platform's own UI font                                        |
| Images                     | The product's own                                                       |

### Code Splitting Strategy

`@kozmos-ds/react` has no per-component entry points: its exports are `.`, `./style.css` and
`./reset.css`, and `./dashboard` with `./dashboard.css` for Pointr Cloud's Dashboard modules
(decision 183), which the main entry and `style.css` never include. The per-module build already
keeps only what an app imports. Split your own
screens, and make each `lazy` once, at module scope: one made during a render is remade on every
retry and never settles.

```tsx
// kozmos-skills: template — `./SettingsScreen` is a module of the app's own
import { lazy, Suspense } from "react";
import { Skeleton } from "@kozmos-ds/react";

const SettingsScreen = lazy(() => import("./SettingsScreen"));

export function Settings() {
  return (
    <Suspense fallback={<Skeleton className="h-40 w-full" />}>
      <SettingsScreen />
    </Suspense>
  );
}
```

### Preloading Strategy

Preload a screen of your own the same way, by calling its `import()` before it is needed, for
instance on a pointer entering the button that opens it. There is no Kozmos module to preload.

---

## 7. Platform-Specific Metrics

### iOS (SwiftUI)

Nothing measures SwiftUI performance; Xcode Instruments (Time Profiler, Allocations) is the tool.

### Android (Compose)

Nothing measures Compose performance; Android Studio's profiler is the tool. The Paparazzi tests
draw each composable, not time it.

### React Native

There is no React Native package: Kozmos is built for React, SwiftUI and Jetpack Compose. What this section held, from the original scope, is kept as a proposal in the maintainers' planning notes, outside this repository.

### Web (Core Web Vitals)

Lighthouse CI (§9) scores four stories; it fails below an accessibility score of 100, and warns
below a performance score of 0.5. No Core Web Vital has a target.

---

## 8. Measurement Tools

### Bundle Analysis

| Tool                                     | Purpose                                              | Command                                           |
| ---------------------------------------- | ---------------------------------------------------- | ------------------------------------------------- |
| `scripts/performance/bundle-analyzer.ts` | The budgets CI enforces, per export and in total     | `pnpm tsx scripts/performance/bundle-analyzer.ts` |
| Lighthouse CI                            | Performance and accessibility scores of four stories | `.github/workflows/lighthouse.yml`                |

### Runtime Profiling

| Tool                        | Platform | Purpose                    |
| --------------------------- | -------- | -------------------------- |
| React DevTools Profiler     | React    | Render timing              |
| Chrome DevTools Performance | Web      | JS execution, paint        |
| Lighthouse                  | Web      | Core Web Vitals            |
| Safari Web Inspector        | Web/iOS  | Memory, timeline           |
| Xcode Instruments           | iOS      | Time Profiler, Allocations |
| Android Studio Profiler     | Android  | CPU, Memory, Network       |

### Automated Testing

There are no performance tests (§3). The render-timing tests planned before the code are kept in
the maintainers' planning notes, outside this repository.

---

## 9. CI Integration

### Bundle Size Check (GitHub Actions)

`.github/workflows/bundle-size.yml` ("Bundle Size Analysis") runs on pull requests into `main` and on
pushes to `main` that change more than documentation. Its one job, `analyze-bundle`, is a required
check: it installs the workspace and runs `pnpm tsx scripts/performance/bundle-analyzer.ts`, which
fails when a budget in §2 is exceeded. Raise a budget only with the measurement that justifies it.

### Performance Regression Test

There is no `perf.yml`. `.github/workflows/lighthouse.yml` ("Lighthouse CI"), on the same triggers,
builds Storybook (`pnpm turbo run build --filter=@kozmos-ds/docs`) and runs Lighthouse CI; its
`lighthouse` job is a required check.

### lighthouserc.json

[`lighthouserc.json`](../lighthouserc.json) takes four stories from `apps/docs/storybook-static`
(the default Button, Dialog, Toast and POICard stories), one run each, and asserts:

- `categories:accessibility` of at least 1 (a score of 100), as an error;
- `categories:performance` of at least 0.5, as a warning only.

---

## 10. Benchmark History

The published versions are what `npm view @kozmos-ds/react versions` lists: 0.1.0 to 0.9.0 on
2026-10-06, and 0.1.0 to 0.5.0 of `@kozmos-ds/tokens`. The bundle is the one measure with a history, which
`scripts/performance/bundle-analyzer.ts` records in its opening comment:

| Date       | What changed                                                                                                                                                                                                                                                |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| to 09-22   | The ES build was one file, held to 300 KB raw and 70 KB gzipped; importing `Button` cost an app 48.7 KB                                                                                                                                                     |
| 2026-09-22 | One file per module: everything 54.6 KB, the stylesheet 26.4 KB, the heaviest export 6.15 KB                                                                                                                                                                |
| 2026-09-27 | Everything's budget went from 60 to 64 KB, with Olcay's agreement; main measured 59.63 KB                                                                                                                                                                   |
| 2026-09-28 | Everything's budget went from 64 to 68 KB (decision 53); main measured 63.61 KB                                                                                                                                                                             |
| 2026-09-30 | Everything's budget went from 68 to 80 KB for the SDK controls (#175); the candidate measured 74.01 KB                                                                                                                                                      |
| 2026-10-02 | The stylesheet's budget went from 30 to 30.5 KB for the SDK result look (#190); it measured 30.12 KB                                                                                                                                                        |
| 2026-10-06 | Everything's budget went from 80 to 88 KB (decision 56); 0.9.0 measured 79.86 KB on CI, 79.21 KB here after two lossless trims                                                                                                                              |
| 2026-10-16 | The per-export budget went from 8 to 8.5 KB (decision 90); `AdaptiveMapShell` measured 8.03 KB on CI with compact density                                                                                                                                   |
| 2026-10-16 | The stylesheet's budget went from 30.5 to 32 KB (decision 97); Track 2 and compact density together measured 30.63 KB                                                                                                                                       |
| 2026-10-21 | Everything's budget went from 88 to 92 KB (decision 114); the web's date and time panels (#352, #361, #366, #369) measured about 87.93 KB on CI                                                                                                             |
| 2026-10-26 | Everything's budget went from 92 to 94 KB (decision 117); MAP-64's tour parts (#408–#411) measured about 91.2 KB on CI before TourStep                                                                                                                      |
| 2026-10-28 | Everything's budget went from 94 to 100 KB (decision 126); after 0.14.0 it measures about 93.9 KB, before 0.15.0's approved APIs (decision 119)                                                                                                             |
| 2026-11-09 | Everything's budget went from 100 to 112 KB and the stylesheet's from 32 to 36 KB (decision 175), for 0.16.0's promised items (decision 174); main measured 96.53 and 31.79 KB on CI                                                                        |
| 2026-11-17 | Everything's budget went from 112 to 120 KB (decision 213), for 0.17.0 (decision 209); its first wave, the mixed state (#566, #571), measured 111.88 KB on a Mac                                                                                            |
| 2026-11-18 | The stylesheet's budget went from 36 to 40 KB (decision 214), for 0.17.0; wave B (#577) measured 35.81 KB on a Mac                                                                                                                                          |
| 2026-11-18 | The per-export budget went from 8.5 to 9 KB (decision 220); `AdaptiveMapShell` measured 8.60 KB after GAP-084, GAP-226 and GAP-265 (#582)                                                                                                                   |
| 2026-11-27 | The per-export budget went from 9 to 51 KB, each export now read with its dependencies, React's and Vue's alike (decision 231); the heaviest, React's `DynamicIsland`, measured 46.28 KB, about 36 KB of it framer-motion                                   |
| 2026-12-01 | Everything's budget went from 124.68 to 125.23 KB (the owner's ruling, by decision 229's rule: CI's measurement plus 0.5 KB); the tap targets folded into 0.17.4 (#647, GAP-313 to GAP-315) measured 124.73 KB on CI                                        |
| 2026-12-05 | Everything's budget went from 125.23 to 125.76 KB, by decision 229's rule (CI's measurement plus 0.5 KB per Vue wave); the SDK's first Vue wave (#649, S0) measured 125.26 KB on CI                                                                         |
| 2026-12-05 | `@kozmos-ds/vue`'s main entry budget went from 101.62 to 102.60 KB (the owner's ruling: DynamicIsland's native port counts as a Vue wave, CI's measurement plus 0.5 KB); #645 measured 102.10 KB on CI                                                      |
| 2026-12-06 | `@kozmos-ds/vue`'s main entry budget went from 102.60 to 109.45 KB (decision 229's rule: wave V5's dates batch, Calendar, DatePicker, DateRangePicker and TimePicker ported natively, CI's measurement plus 0.5 KB); #646 measured 108.95 KB on CI          |
| 2026-12-07 | Everything's budget went from 125.76 to 126.32 KB, by decision 229's rule (CI's measurement plus 0.5 KB per Vue wave); the SDK's second Vue wave (#666, S1) measured 125.82 KB on CI                                                                        |
| 2026-12-11 | Everything's budget went from 126.32 to 126.83 KB, by decision 229's rule (CI's measurement plus 0.5 KB; the owner's ruling of 11 Dec); Radix's 30 June 2026 train with GAP-302 (#682) measured 126.33 KB on CI                                             |
| 2026-12-07 | `@kozmos-ds/vue`'s main entry budget went from 109.45 to 117.20 KB (decision 229's rule: SDK S1, MapView, LocationPin, UserLocationMarker, NavigationAnnouncer and MapAttribution ported natively, the Pointr logo included); #666 measured 116.70 KB on CI |
| 2026-12-12 | Everything's budget went from 126.83 to 127.38 KB, by decision 229's rule (CI's measurement plus 0.5 KB; the owner's ruling of 12 Dec); decisions 248 and 249 (#691) measured 126.88 KB on CI, 0.10 KB over main's 126.78                                   |
| 2026-12-18 | Everything's budget went from 128.5 to 129.0 KB by the same rule (the owner's second ruling of 18 Dec): #708's fourth to sixth reviews, the shell's held reading of the assistant, measured 128.54 KB on CI                                                 |
| 2026-12-18 | Everything's budget went from 127.38 to 128.5 KB, by decision 229's rule (CI's measurement plus 0.5 KB; the owner's ruling of 18 Dec); decisions 259 to 262 (#708) measured 127.96 KB on CI, 0.93 over main's 127.03                                        |
| 2026-12-21 | Everything's budget went from 129.0 to 129.91 KB (the owner's ruling of 20 Dec for V5: CI's final plus 0.5 KB); wave V5's media port (#716) measured 129.41 KB on CI, 0.66 over main's 128.75                                                               |
| 2026-12-21 | `@kozmos-ds/vue`'s main entry budget went from 117.20 to 122.45 KB (decision 229's rule); wave V5's media port, ColorPicker and ImageCropper native (#716), measured 121.95 KB on CI                                                                        |
| 2026-12-21 | `./react-bridge`'s budget went from 11.86 to 7.25 KB (decision 228's rule, unapplied since V1); without ColorPicker and ImageCropper (#716) it measured 6.75 KB on CI                                                                                       |
| 2026-12-22 | Everything's budget went from 129.91 to 130.57 KB, by decision 229's rule; Vue SDK S4's recipes (POIResultCard, POIResultGroup, POIResultList and POIMediaGallery, #721) measured 130.07 KB on CI                                                           |
| 2026-12-22 | `@kozmos-ds/vue`'s main entry budget went from 122.45 to 128.91 KB (decision 229's rule); the same four parts, native, measured 128.41 KB on CI                                                                                                             |
| 2026-12-22 | Everything's budget went from 130.57 to 131.43 KB, by decision 229's rule; Vue SDK S2 and S3 (map controls, search and browse, #727) measured 130.93 KB on CI                                                                                               |
| 2026-12-22 | `@kozmos-ds/vue`'s main entry budget went from 128.91 to 138.97 KB (decision 229's rule); the same batches, thirteen parts native, measured 138.47 KB on CI                                                                                                 |
| 2026-12-22 | `./react-bridge`'s budget went from 7.25 to 6.68 KB (decision 228's rule); with nine parts left on it (#721, #727) it measured 6.18 KB on CI                                                                                                                |
| 2026-12-22 | Everything's budget went from 131.43 to 131.94 KB, by decision 229's rule; Vue SDK S9 (the map shell's rules in a recipe shared with Vue, #728) measured 131.44 KB on CI                                                                                    |
| 2026-12-22 | `@kozmos-ds/vue`'s main entry budget went from 138.97 to 148.52 KB (decision 229's rule); S9, the map shell native, measured 148.02 KB on CI                                                                                                                |
| 2026-12-22 | `./react-bridge`'s budget went from 6.68 to 6.36 KB (decision 228's rule); with eight parts left on it (#728) it measured 5.86 KB on CI                                                                                                                     |
| 2026-12-23 | Everything's budget went from 131.94 to 134.34 KB, by decision 229's rule; decisions 291 to 295 (an open result group scrolls inside itself, #729) measured 133.84 KB on CI                                                                                 |
| 2026-12-23 | `@kozmos-ds/vue`'s main entry budget went from 148.52 to 150.82 KB (decision 229's rule); the same change, through the shared recipes, measured 150.32 KB on CI                                                                                             |
| 2026-12-29 | The stylesheet's budget went from 40 to 44 KB (decision 317), for 0.21.0; the one disabled grey, the read-only fields and the corner buttons (decisions 301, 310 and 313) measured 40.20 KB on a Mac                                                        |
| 2026-12-29 | Everything's budget went from 134.34 to 135.03 KB, by decision 229's rule; the one disabled grey, the read-only fields, the rating stars and the corner buttons (#734, #736) measured 134.53 KB on CI                                                       |
| 2026-12-29 | `@kozmos-ds/vue`'s main entry budget went from 150.82 to 151.28 KB (decision 229's rule); the same changes, through the shared recipes, measured 150.78 KB on CI                                                                                            |
| 2026-12-30 | Everything's budget went from 135.03 to 135.66 KB, by decision 229's rule; the recipes SDK S5's four parts share with Vue's (#740) measured 135.16 KB on CI                                                                                                 |
| 2026-12-30 | `@kozmos-ds/vue`'s main entry budget went from 151.28 to 156.97 KB (decision 229's rule); SDK S5's four native parts (#740) measured 156.47 KB on CI                                                                                                        |
| 2026-12-30 | Everything's budget went from 135.66 to 139.02 KB, by decision 229's rule; eight additions the product teams asked for (#745) measured 138.52 KB on CI                                                                                                      |
| 2026-12-30 | `@kozmos-ds/vue`'s main entry budget went from 156.97 to 160.30 KB (decision 229's rule); the same eight additions in Vue (#745) measured 159.80 KB on CI                                                                                                   |
| 2026-12-30 | `./react-bridge`'s budget went from 6.36 to 6.31 KB (decision 228's rule); with seven parts left on it (#740) it measured 5.81 KB on CI                                                                                                                     |
| 2026-12-30 | Everything's budget went from 139.02 to 139.91 KB, by decision 229's rule; twenty small faults and a split button's thin edge (#746) measured 139.41 KB on CI                                                                                               |
| 2026-12-30 | `@kozmos-ds/vue`'s main entry budget went from 160.30 to 161.35 KB (decision 229's rule); the same faults in Vue (#746) measured 160.85 KB on CI                                                                                                            |
| 2026-12-30 | `@kozmos-ds/vue/dashboard` has a budget of its own, 12.5 KB, 110% of its measurement to the next half kilobyte; its eight modules measured 11.17 KB on a Mac                                                                                                |
| 2026-12-31 | Everything's budget went from 139.91 to 141.50 KB, by decision 229's rule; the recipes the routing, guidance, assistant and Dashboard parts share with Vue's (#753) measured 141.00 KB on CI                                                                |
| 2026-12-31 | `@kozmos-ds/vue`'s main entry budget went from 161.35 to 175.95 KB (decision 229's rule); the last eighteen native parts (#753) measured 175.45 KB on CI                                                                                                    |
| 2026-12-31 | `./react-bridge`'s budget went from 6.31 to 5.71 KB (decision 228's rule); with no part left on it (#753) it measured 5.21 KB on CI                                                                                                                         |
| 2026-12-31 | Everything's budget went from 141.50 to 143.12 KB, by decision 229's rule; the picker's fixes, the assistant's additions, a list of words and the last small faults (#754) come to 142.62 KB                                                                |
| 2026-12-31 | `@kozmos-ds/vue`'s main entry budget went from 175.95 to 177.59 KB (decision 229's rule); the same in Vue (#754) comes to 177.09 KB                                                                                                                         |
| 2026-12-31 | Everything's budget went from 143.12 to 145.86 KB, by decision 229's rule; Hotspot, TreeSelect, the assistant's words and what else product teams asked for (#755) come to 145.36 KB                                                                        |
| 2026-12-31 | `@kozmos-ds/vue`'s main entry budget went from 177.59 to 180.82 KB (decision 229's rule); the same in Vue (#755) comes to 180.32 KB                                                                                                                         |
| 2027-01-01 | Everything's budget went from 145.86 to 148.44 KB, by decision 229's rule; seven parts for an installer's app (#756) come to 147.94 KB                                                                                                                      |
| 2027-01-01 | `@kozmos-ds/vue`'s main entry budget went from 180.82 to 183.77 KB (decision 229's rule); the same seven in Vue (#756) come to 183.27 KB                                                                                                                    |
| 2027-01-01 | Everything's budget went from 148.44 to 152.01 KB, by decision 229's rule; a route's points as places, with stops (decision 345), come to 151.51 KB                                                                                                         |
| 2027-01-01 | `@kozmos-ds/vue`'s main entry budget went from 183.77 to 187.67 KB (decision 229's rule); the same in Vue (decision 345) comes to 187.17 KB                                                                                                                 |
| 2027-01-01 | Everything's budget went from 152.01 to 152.48 KB, by decision 229's rule; a route's start, stops and end on the map (LocationPin's `route`, decision 350) come to 151.98 KB                                                                                |
| 2027-01-01 | `@kozmos-ds/vue`'s main entry budget went from 187.67 to 188.12 KB (decision 229's rule); the same marks in Vue (decision 350) come to 187.62 KB                                                                                                            |
| 2027-01-01 | Everything's budget went from 152.48 to 154.67 KB, by decision 229's rule; directions on a desktop, a tablet and a phone on its side (decisions 336 to 338 and 351) come to 154.17 KB                                                                       |
| 2027-01-01 | `@kozmos-ds/vue`'s main entry budget went from 188.12 to 190.28 KB (decision 229's rule); the same layouts in Vue come to 189.78 KB                                                                                                                         |
| 2027-01-01 | Everything's budget went from 154.67 to 163.57 KB, by decision 229's rule; a kiosk's size and parts, a code to scan and a place's card in its four corners (decisions 276, 279, 353, 354 and 359) come to 163.07 KB                                         |
| 2027-01-01 | The stylesheet's budget went from 44 to 46 KB (decision 358), for 0.21.0; a kiosk's size and parts measured 45.40 KB on a Mac                                                                                                                               |
| 2027-01-01 | `@kozmos-ds/vue`'s main entry budget went from 190.28 to 199.86 KB (decision 229's rule); the same in Vue come to 199.36 KB                                                                                                                                 |

No render or Core Web Vitals history is recorded.

---

## 11. Optimization Techniques

1. **Import from the package root.** `@kozmos-ds/react` has no subpaths to import a part from,
   and needs none: the per-module build tree-shakes.
2. **Style with the token variables, not literals,** in a class of your own:

   ```css
   .app-panel {
     padding: calc(var(--primitives-layout-spacing-200) * 1px);
     background: var(--primitives-colors-background-100);
   }
   ```

3. **Animate `transform` and `opacity`,** with the motion tokens:

   ```css
   .app-sheet {
     transition:
       transform var(--semantics-motion-duration-standard)
         var(--semantics-motion-easing-standard),
       opacity var(--semantics-motion-duration-standard)
         var(--semantics-motion-easing-standard);
   }
   ```

4. **Defer what can wait,** with React's own tools: `useDeferredValue` for a value that drives an
   expensive render, and `lazy` for a screen (§6).

---

## Quick Reference: Performance Checklist

### Before PR Merge

- [ ] Bundle budgets hold (the `analyze-bundle` check, §2)
- [ ] No unnecessary re-renders (React DevTools Profiler)
- [ ] Animations at 60fps (Performance tab)
- [ ] No memory leaks (Heap snapshot comparison)
- [ ] Lighthouse CI passes (the `lighthouse` check: accessibility 100 on its four stories)

### Before Release

- [ ] The `analyze-bundle` and `lighthouse` checks pass on `main`
- [ ] Native platform profiling complete, where a change could cost a frame
- [ ] No budget raised without the measurement that justifies it

---

## Version History

| Version | Date       | Changes                                                  |
| ------- | ---------- | -------------------------------------------------------- |
| 1.0.0   | 2026-02-07 | Initial performance benchmarks                           |
| 1.1.0   | 2026-09-29 | What is measured; the planned budgets move to a proposal |

---

**Maintainer:** Kozmos Design System Core Team
**Last Updated:** 2026-09-29
