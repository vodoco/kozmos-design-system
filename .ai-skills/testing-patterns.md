# Kozmos Design System - Testing Patterns Guide

> **Purpose:** how Kozmos is tested on its three platforms, React, SwiftUI and Jetpack Compose,
> with excerpts from the real tests. The suites planned before the code are kept as a proposal in
> the maintainers' planning notes, outside this repository.

---

## Table of Contents

1. [Testing Philosophy](#1-testing-philosophy)
2. [React Testing](#2-react-testing)
3. [iOS Testing](#3-ios-testing)
4. [Android Testing](#4-android-testing)
5. [React Native Testing](#5-react-native-testing)
6. [Vue Testing](#6-vue-testing)
7. [Visual Regression Testing](#7-visual-regression-testing)
8. [Accessibility Testing](#8-accessibility-testing)
9. [Performance Testing](#9-performance-testing)
10. [CI Integration](#10-ci-integration)

---

## 1. Testing Philosophy

### The Layers

| Layer         | What runs                                                                        | Where                                                   |
| ------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Unit          | Vitest in jsdom, with Testing Library and `vitest-axe`                           | beside each React component                             |
| Unit          | XCTest, and image snapshots with `swift-snapshot-testing`                        | `packages/ios/Tests/KozmosTests`                        |
| Unit          | Paparazzi snapshots and JUnit tests                                              | `packages/android/src/test/java/com/kozmos/components/` |
| Built package | Playwright against the built library and Storybook, in Chromium, Firefox, WebKit | `scripts/check-*.mjs`, run by their `package.json` name |
| Accessibility | axe on stories, in light and dark, at 320 and 1280 px wide                       | `pnpm test:storybook-audit`                             |
| Visual        | every story in light and dark, against committed baselines                       | `tests/visual`                                          |

### Component Maturity

Kozmos marks no component alpha, beta or stable, so nothing is tested by maturity. Every React
component directory has a test and a story (116 of 116), and in CI every story is audited by axe
and drawn by the visual review, with nothing to register.

### What to Test

| Test               | Don't Test             |
| ------------------ | ---------------------- |
| Component behavior | Implementation details |
| User interactions  | Internal state         |
| Accessibility      | CSS styling            |
| Edge cases         | Third-party libraries  |
| Error states       | Platform internals     |

---

## 2. React Testing

### Setup

React's tests run with Vitest in jsdom, from `packages/react/vitest.config.ts`:

```typescript
// kozmos-skills: template — abridged from packages/react/vitest.config.ts
/// <reference types="vitest" />
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { resolve } from "path";

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
    include: ["src/**/*.test.{ts,tsx}", "tests/**/*.spec.{ts,tsx}"],
    exclude: [
      "**/node_modules/**",
      "**/dist/**",
      "tests/visual/**",
      "tests/e2e/**",
    ],
    alias: {
      "@kozmos-ds/react": resolve(__dirname, "./src"),
    },
  },
});
```

The alias points the package's own name at its source, so a test never reads a stale build.

### Test Setup File

`packages/react/src/test/setup.ts` adds Testing Library's DOM matchers and `vitest-axe`'s
`toHaveNoViolations` (typed by `src/test/vitest-axe.d.ts`), and stands in for the browser APIs
jsdom lacks, `ResizeObserver` and pointer capture:

```typescript
// kozmos-skills: template — abridged from packages/react/src/test/setup.ts
import "@testing-library/jest-dom";
import * as matchers from "vitest-axe/matchers";
import { expect } from "vitest";

expect.extend(matchers);

global.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

if (!Element.prototype.setPointerCapture) {
  Element.prototype.setPointerCapture = function setPointerCapture() {};
  Element.prototype.releasePointerCapture = function releasePointerCapture() {};
  Element.prototype.hasPointerCapture = function hasPointerCapture() {
    return false;
  };
}
```

### Test Utilities

There is no shared render helper: a test renders its component directly, inside a
`ThemeProvider` where it needs one.

### Button Component Tests

From `packages/react/src/components/Button/Button.test.tsx`:

```tsx
// kozmos-skills: template — a test beside Button in packages/react, importing its source
import { createRef } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { Button } from "./Button";

describe("Button", () => {
  it("renders correctly", () => {
    render(<Button>Click me</Button>);
    expect(
      screen.getByRole("button", { name: /click me/i }),
    ).toBeInTheDocument();
  });

  it("renders loading state correctly", () => {
    render(
      <Button disabled={undefined} isLoading>
        Loading...
      </Button>,
    );
    const button = screen.getByRole("button");
    expect(button).toBeDisabled();
    expect(screen.getByText("Loading...")).toBeInTheDocument();
    expect(button.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("forwards the native button ref and click event", () => {
    const ref = createRef<HTMLButtonElement>();
    const onClick = vi.fn((event) =>
      expect(event.currentTarget).toBe(ref.current),
    );
    render(
      <Button ref={ref} type="button" onClick={onClick}>
        Click me
      </Button>,
    );
    const button = screen.getByRole("button", { name: /click me/i });
    expect(ref.current).toBe(button);
    expect(button).toHaveAttribute("type", "button");
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
```

The file goes on to test that a disabled or loading Button ignores a click, and what each
`emotion` points the button's colours at.

### Input Component Tests

`packages/react/src/components/Input/Input.test.tsx` covers the field's label and placeholder, its
error and helper text and the `aria-describedby` and `aria-invalid` it sets from them, its warning
and success tones, and `disabled` and `readOnly` reaching the native input.

### Modal Component Tests

Kozmos has no Modal: `Dialog` is the dialog, and its tests are
`packages/react/src/components/Dialog/Dialog.test.tsx`. The Modal tests written before the code are
kept in the maintainers' planning notes, outside this repository.

---

## 3. iOS Testing

SwiftUI's tests are XCTest cases in `packages/ios/Tests/KozmosTests`, one file per subject
(`KozmosButtonAPITests.swift`, `KozmosDialogTests.swift`), importing the package with
`@testable import Kozmos`. Images are compared with `swift-snapshot-testing`
(`KozmosButtonImageSnapshotTests.swift`, built for iOS only). From `KozmosButtonAPITests.swift`:

```swift
import XCTest
import SwiftUI
@testable import Kozmos

final class KozmosButtonAPITests: XCTestCase {
    func testButtonDefaultVariant() {
        let view = KozmosButton("Label Binding", action: {})

        XCTAssertEqual(view.label, "Label Binding")
        XCTAssertEqual(view.variant, .default)
        XCTAssertEqual(view.size, .default)
        XCTAssertFalse(view.isDisabled)
        XCTAssertFalse(view.isLoading)
    }

    func testButtonDestructiveVariant() {
        let view = KozmosButton("Delete Item", variant: .destructive, action: {})
        XCTAssertEqual(view.label, "Delete Item")
        XCTAssertEqual(view.variant, .destructive)
    }
}
```

`swift test` on macOS compiles the iOS-only tests out, so `node scripts/check-ios-poi.mjs` runs the
whole target on the pinned simulator, as CI's iOS job does; read the test names back from its
results ([AGENTS.md](../AGENTS.md)).

The simulator's interaction tests send hardware keys, and two traps made them fail on CI's loaded runners:

- **The keyboard switch eats a key's modifiers.** The hardware key that switches the simulator from the on-screen
  keyboard to hardware-keyboard mode reaches the app without its modifiers. If the on-screen keyboard comes back
  between two keys, the next key is spent on the switch again: in the Escape-in-a-presentation tests, End spent the
  first switch, the keyboard came back, and Command-period arrived as a bare ".", so the search never heard Escape
  (seven failures, 13 to 15 Nov). The fixture now keeps the on-screen keyboard down in those scenarios, as a hardware
  keyboard does, and logs every key press and release and every move of the on-screen keyboard; a failure message
  says what the app heard (#559). A test that sends a modified key keeps the on-screen keyboard down, and its failure
  names the keys the app received.
- **A fixed sleep is a guess.** Wait for the condition the test needs, with a deadline, not a fixed delay: the
  Combobox turn-to-mixed tests now wait until their script has made its last change (#556), as the Vue bridge's
  specs wait with `eventually` (#557).

The tests written before the code are kept in
the maintainers' planning notes, outside this repository.

---

## 4. Android Testing

Compose's tests are Paparazzi snapshots and JUnit tests in
`packages/android/src/test/java/com/kozmos/components/<name>/`, in the package of the component
they test. From `button/KozmosButtonPaparazziTest.kt`:

```kotlin
package com.kozmos.components.button

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import app.cash.paparazzi.Paparazzi
import org.junit.Rule
import org.junit.Test

class KozmosButtonPaparazziTest {
    @get:Rule
    val paparazzi = Paparazzi(maxPercentDifference = 0.0)

    @Test
    fun defaultButtonSnapshot() {
        paparazzi.snapshot {
            MaterialTheme {
                Box(modifier = Modifier.padding(24.dp)) {
                    KozmosButton(onClick = {}) {
                        Text("Snapshot Verification")
                    }
                }
            }
        }
    }
}
```

A snapshot allows no difference, or `CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE` from
`PaparazziTolerance.kt` where a golden was recorded on a Mac (below). CI's Android job runs `./gradlew
verifyPaparazziDebug` in `packages/android`; read the test names back from the JUnit XML. The tests
written before the code are kept in the maintainers' planning notes, outside this repository.

### Recording a golden

Compose's goldens are recorded only in a Linux amd64 container like CI's Android job (ubuntu-latest,
Zulu 17), never on a bare Mac (owner, 2026-10-24). `scripts/paparazzi/` builds it and runs Gradle in
it on the checkout. Paparazzi 1.3.5 keeps one PNG per snapshot in
`packages/android/src/test/snapshots/images/`. With Docker running, from the checkout:

```bash
pnpm android:paparazzi build
pnpm android:paparazzi recordPaparazziDebug --tests 'com.kozmos.components.button.KozmosButtonPaparazziTest'
pnpm android:paparazzi verifyPaparazziDebug
```

- **`build`** builds the image, `kozmos-paparazzi:17`, from `scripts/paparazzi/Dockerfile` for
  `linux/amd64`: once, and again when the Dockerfile changes. It copies in the Android SDK licences
  already accepted on the machine, from `ANDROID_HOME` or `packages/android/local.properties`'s
  `sdk.dir`.
- **`recordPaparazziDebug --tests '<class>'`** records one class's goldens into the checkout.
  Record only the class whose drawing you changed.
- **`verifyPaparazziDebug`** checks them, as CI does. Both tasks run the JVM test task,
  `testDebugUnitTest`, so with no `--tests` it runs every JVM test.
- **Read the results by name** from the JUnit XML under
  `<output>/android/test-results/testDebugUnitTest/`, where `<output>` is the folder the run prints
  (`PAPARAZZI_OUT` sets it). Gradle builds there, not in `packages/android/build/`, so a Mac's own
  build is left alone. A green task does not say which tests ran.

A recording keeps whatever the code drew, so open each PNG it wrote and compare it with the one it
replaces. Commit only the goldens you meant to change, and `git restore` any other the run rewrote.
CI never records: its Android job runs `./gradlew verifyPaparazziDebug` on Linux
(`.github/workflows/ci.yml`), and its verdict is the one that counts. When it fails, it uploads
Paparazzi's delta images as the `paparazzi-failures` artifact.

- **Older goldens were recorded on a Mac.** They pass on Linux within
  `CROSS_PLATFORM_MAX_PERCENT_DIFFERENCE`, 0.0001 % (`PaparazziTolerance.kt`, whose comment gives
  the measurement), which is why that file exists. Once every golden of a class is re-recorded in
  the container, its test may tighten to `maxPercentDifference = 0.0`. A Mac's own Gradle does not
  draw as CI does: `KozmosWayfindingInputRowPaparazziTest.theRowInDarkMode` fails there by
  0.000001 %, with or without a change, and passes on CI's Linux.
- **Paparazzi's own window is dark.** A translucent or host-dependent part snapshotted with nothing
  under it reads on that dark window, which hides a colour that depends on its host. Draw it on its
  host's surface and snapshot Dark explicitly, as `categoryfield/KozmosCategoryFieldPaparazziTest.kt`
  does with `KozmosThemeTokens.semanticsSurface0` and `LocalKozmosUseDarkTokens provides true`.
- **Paparazzi drops writes to `Settings.Global.ANIMATOR_DURATION_SCALE`**, so a test that writes it
  still draws with animations on. Say the scale through `LocalKozmosAnimatorScale`
  (`src/main/java/com/kozmos/components/Motion/SystemAnimations.kt`), as
  `navigation/KozmosProgressMotionTest.kt` does.
- **CI's Linux anti-aliases edges differently from a Mac,** so a test that counts a colour's pixels
  never asserts a count of 0. It allows the unwanted colour up to 1 % of the expected colour's
  pixels, as `theme/KozmosMaterialSchemeTest.kt` does for a resting date field's edge
  (`materialEdge * 100 <= edge`), and the unfixed code must still fail that bound.

---

## 5. React Native Testing

There is no React Native package: Kozmos is built for React, SwiftUI and Jetpack Compose. What this section held, from the original scope, is kept as a proposal in the maintainers' planning notes, outside this repository.

---

## 6. Vue Testing

Vue is being built: `@kozmos-ds/vue` (every part native Vue on Reka UI; `@kozmos-ds/vue/react-bridge` mounts a React part of an app's own) is published only as prereleases on npm's `next` tag (`<styles version>-next.<n>`, never `latest`), from its first `next` release, and there are no Lit Web Components to test. Each Vue port is held to its React part by `packages/vue/test` (Vitest, in `pnpm test`): the API contract (`test/contract`: props, types, defaults, `v-model`, events and slots against React's built declarations), the DOM parity check (`test/parity`: each React args story and an app's attributes drawn in both, the server renders compared, ids by what refers to what but an app's own ids as written, and an app's listeners mounted in both, found anywhere in the document and held to the element they land on; a part whose content React portals draws nothing on the server, so its stories name a mounted spec), and `test/coverage.spec.ts`, which fails when a port is not registered in `test/ports.ts`, or leaves a story, a part or an event without a spec that draws it in both. Build React and Vue first: the contract reads both `dist` folders. What this section held, from the original scope, is kept as a proposal in the maintainers' planning notes, outside this repository.

### The Vue browser suites

Four suites read the built Vue Storybook in a real browser (`scripts/check-vue-{themes,owned-css,token-references,interactions}.mjs`, run together by `pnpm test:vue-stories`; `scripts/vue/coverage.mjs` says what each holds): build it with `pnpm --filter @kozmos-ds/docs build-storybook:vue`, and pick the engine with `ADAPTIVE_BROWSER=chromium|firefox|webkit` and the suites with `VUE_SUITES=themes,interactions`. `VUE_PART=1/2` draws one part of the stories in the interaction and owned-CSS suites, as CI's shards do (`scripts/vue/part.mjs`), on the desktop and on a phone; the other two refuse it, because they also fail an allowance no story needs, which only a run over every story can tell. Each draws at a 1280 × 800 desktop with a mouse.

`ADAPTIVE_DEVICE=phone` draws them on a phone instead (`scripts/vue/stories.mjs`): Playwright's `iPhone 15` in WebKit and `Pixel 7` in Chromium, with the device's viewport, pixel ratio, mobile user agent and touch. Firefox has no mobile emulation in Playwright, and phone mode refuses it. On a phone:

- **interactions** presses by tap where the desktop clicks, points at nothing between presses, and makes no hover check (touch has none): each check it does not make is named under its story's PASS line, with the reason, and so is what Playwright cannot do by touch in WebKit (a swipe, a long press), which Chromium's phone run does through the DevTools protocol. Every control the suite taps, and every control drawn as a story draws and after its interaction, must be a tap target at least 44 × 44 (WCAG 2.5.5, Apple's 44 pt, the touch density's 44), its own box or its `<label>`'s, the larger; a control in a sentence or under a compact density mark is counted and not held. A smaller one that may stay so goes in `TAP_TARGET_EXCEPTIONS` (`scripts/vue/tap-targets.mjs`) with its selector, a story that draws it and why; an exception its story does not draw fails, in the part that draws that story.
- **themes** reads its density sizes at the phone's width, and fails a story that scrolls the page sideways (the document wider than the viewport by more than a pixel), naming what widens it. A part in its own scroller widens nothing; a story that may scroll sideways goes in `SCROLLS_SIDEWAYS` with why.
- **owned-css** and **token-references** run as they are.

```bash
ADAPTIVE_BROWSER=webkit ADAPTIVE_DEVICE=phone VUE_SUITES=themes,interactions pnpm test:vue-stories
```

CI runs the phone lanes as their own jobs, `Vue Phone Suites (<browser>, <suite>)` (`.ai-skills/ci-cd-configuration.md`).

---

## 7. Visual Regression Testing

### The visual review

The repository's own visual review draws every story in light and dark with Chromium in the
Playwright image and compares it with the baseline committed in `tests/visual/baselines`
(`.github/workflows/visual.yml`; the "Visual Review" check is required on every pull request).
Locally, `pnpm test:visual` compares and `pnpm test:visual:update` records, both in Docker, never on a
bare Mac, whose fonts draw differently. `docs/visual-review.md` explains how to read a difference and
how to accept one.

A story that cannot draw the same way every time (live data, a running animation with no reduced
state) opts out with `tags: ["no-visual"]`; everything else must be deterministic, and the suite
helps: a fixed clock, seeded `Math.random`, reduced motion, outside requests refused, map canvases
masked.

---

## 8. Accessibility Testing

### axe-core Integration

`packages/react/tests/a11y/components.a11y.spec.tsx` runs axe on Button in each variant,
IconButton, Card and Input, and holds Button's token pairs to their WCAG contrast in light and dark,
reading the built token CSS. Tooltip's and MapStatusPill's own tests run axe too. From the spec:

```tsx
// kozmos-skills: template — a spec in packages/react/tests/a11y, importing the package's source
import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { axe } from "vitest-axe";
import * as matchers from "vitest-axe/matchers";
import { Button } from "../../src/components/Button/Button";

expect.extend(matchers);

describe("WCAG 2.1 Native A11y Validations", () => {
  it.each([
    "default",
    "destructive",
    "outline",
    "secondary",
    "ghost",
    "link",
    "glass",
  ] as const)(
    "Button %s variant has no structural axe violations",
    async (variant) => {
      const { container } = render(
        <Button variant={variant}>WCAG Accessible Button</Button>,
      );
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    },
  );
});
```

### Automated A11y Tests for All Components

Every component is audited through its stories, with nothing to register:
`pnpm test:storybook-audit` runs axe through Playwright on each component's Default story, or on
every story with `STORY_SCOPE=all` as CI runs it, in light and dark at 320 and 1280 px wide. It
fails on any violation, and on a page wider than its viewport. It reads a built Storybook at
`STORYBOOK_URL` (`http://127.0.0.1:6008` by default).
[accessibility-guide.md](./accessibility-guide.md) §10 has the rest.

---

## 9. Performance Testing

### Bundle Size Tests

The bundle budgets are one check, `scripts/performance/bundle-analyzer.ts`, which the
`analyze-bundle` job in `.github/workflows/bundle-size.yml` runs. It bundles `@kozmos-ds/react` the
way a Vite app builds and holds four budgets, gzipped: any one export alone, `Button` alone, every
export at once, and the stylesheet. [performance-benchmarks.md](./performance-benchmarks.md) has
their values.

```bash
pnpm tsx scripts/performance/bundle-analyzer.ts
```

### Render Performance Tests

There are no render-timing tests. Storybook's performance addon
(`storybook-addon-performance`) shows a story's render timings while you work. The timing tests
written before the code are kept in the maintainers' planning notes, outside this repository.

---

## 10. CI Integration

### Where the Tests Run

There is no `test.yml`: the tests run in `.github/workflows/ci.yml`
([ci-cd-configuration.md](./ci-cd-configuration.md)).

- **`Web Build & Test`:** `pnpm test` (Vitest, React's suite with its `vitest-axe` checks), and the
  built-library checks in Chromium, Firefox and WebKit, in four parts at once.
- **Twelve browser shards:** the Storybook suites against the built Storybook, one browser each.
- **`Core Pipeline & POI Gallery`:** React's Playwright tests and the Storybook regressions.
- **`iOS Build`:** `swift test` in `packages/ios`; and on the pinned simulator the whole test target
  (`node scripts/check-ios-poi.mjs --only components`) and the touch tests, in two halves
  (`--only interactions --part 1/2`), at once. With no option the script runs all of it. It builds the
  touch tests, waits until the simulator has finished its first start's own work, then runs them:
  before that a tap can reach the app a second after the test has read what it should have changed.
- **`Android Build`:** `./gradlew verifyPaparazziDebug` in `packages/android`.

Nothing uploads coverage, and there is no React Native package to test.

---

## Quick Reference

### Test Commands

```bash
# Run all tests
pnpm test

# Run React's tests in watch mode
pnpm --filter @kozmos-ds/react test:watch

# Run specific package tests
pnpm --filter @kozmos-ds/react test

# Run the React tests whose names match a pattern (Vitest's -t; it has no --grep)
pnpm --filter @kozmos-ds/react test -- -t "<pattern>"
```

There is no coverage run: `@vitest/coverage-v8` is not installed, so `--coverage` fails.

### Test File Naming

```
Component.test.tsx             # Unit tests, beside every React component
Component.isolation.test.tsx   # A provider's scoping: ThemeProvider, DesignConfigContext
module.test.ts                 # A hook, a utility or a layout module
tests/a11y/*.a11y.spec.tsx     # The axe and contrast spec
tests/contracts/*.spec.ts      # The POI card's consumer contract, with Pact
```

---

## Version History

| Version | Date       | Changes                                                      |
| ------- | ---------- | ------------------------------------------------------------ |
| 1.0.0   | 2026-02-07 | Initial testing patterns guide                               |
| 1.1.0   | 2026-09-29 | The tests as they are; the planned suites move to a proposal |
| 1.2.0   | 2026-11-16 | iOS: the keyboard switch eats modifiers; wait, don't sleep   |

---

**Maintainer:** Kozmos Design System Core Team
**Last Updated:** 2026-11-16
