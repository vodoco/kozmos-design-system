# @kozmos-ds/vue

Kozmos for Vue 3, on Reka UI (Vue 3 Phase 0, decision 76). It ships as prereleases on npm's `next` tag,
one after each Vue porting wave, and never on `latest` (decision 162):

```bash
npm install @kozmos-ds/vue@next vue
```

A version reads `<styles version>-next.<n>`: `0.17.0-next.2` is the third built on `@kozmos-ds/styles`
and `@kozmos-ds/react` 0.17.0, which it pins exactly (it installs that stylesheet itself). React is needed only for the bridge, below.

## Three entries

- **`@kozmos-ds/vue`**: the Vue parts, with `useTheme` and `useDesignConfig`. Each draws the element its
  React counterpart draws, from the same recipes, imports no React and renders on the server. The
  [Platform support guide](https://vodoco.github.io/kozmos-design-system/storybook/?path=/docs/guides-platform-support--docs)
  lists every part ported so far. `KozmosIcon` and `KozmosCodeBlock` draw their glyphs from
  `@kozmos-ds/icons/vue`, which it installs; `KozmosIcon`'s `icon` takes a component from that entry.
- **`@kozmos-ds/vue/dashboard`**: Pointr Cloud's Dashboard modules (decision 183), native too:
  `KozmosBrandLoader`, `KozmosPropertyField`, `KozmosOpeningHoursEditor`, `KozmosRatingEditor`,
  `KozmosKeyValueList`, `KozmosPropertyPicker`, `KozmosImageField` and `KozmosMapEditToolbar`, every
  one React has. An app that imports only `@kozmos-ds/vue` carries none of them. Their stylesheet is React's, loaded after the main one: `import "@kozmos-ds/styles/dashboard.css"`.
- **`@kozmos-ds/vue/react-bridge`**: `createVueWrapper`, which mounts a React part of your own as a Vue
  component. It needs `react`, `react-dom` and `@kozmos-ds/react`. Every Kozmos part Vue has is
  native, in the main entry or `./dashboard`, and none is here: a part left the bridge when its Vue port landed, so one name was never
  two components.

Import the stylesheet once: `import "@kozmos-ds/styles/style.css"`.

## The bridge

A bridged part is a React part of your own, wrapped with `createVueWrapper`.

**One React tree per compound (GAP-230).** A bridged part in no other bridged part's slot is a React
root. One in another's slot is drawn in that part's React tree, by a portal into its own box where the
React part draws the slot, so it finds the context its compound gives it:

```vue
<script setup>
import { createContext, createElement, useContext } from "react";
import { createVueWrapper } from "@kozmos-ds/vue/react-bridge";
const Level = createContext("no level");
const Floor = createVueWrapper(({ name, children }) =>
  createElement(Level.Provider, { value: name }, children),
);
const Sign = createVueWrapper(() =>
  createElement("p", null, useContext(Level)),
);
</script>

<template>
  <Floor name="Level 2"><Sign /></Floor>
</template>
```

A slot the React part does not draw shows nothing. Kozmos's own compounds are native, in the main
entry: Accordion and Tabs with their parts, WayfindingCard with its input row, and Toast with its
parts, `KozmosToaster` and `toast()` (Vue's `toast()` is a queue of its own, which a `KozmosToaster`
draws).

**Vue's providers reach the React parts (decision 172).** Every React root the bridge mounts is drawn
inside React's providers, given what the nearest Vue provider holds, and follows its changes:

| Vue provider                 | What a bridged part reads                                                                                                                                |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `KozmosThemeProvider`        | React's `ThemeProvider`: the theme, direction, density and tokens; its portal, so dialogs and toasts are in the theme; `useTheme().setTheme` sets Vue's  |
| `KozmosDensityScope`         | React's `DensityScope`: the density                                                                                                                      |
| `KozmosAnalyticsProvider`    | React's `AnalyticsProvider`, which hands each event to the Vue provider's batch                                                                          |
| `KozmosDesignConfigProvider` | its glass, shadow and motion properties, through its theme provider's tokens, and its glass spotlight; its reduced motion only in place, not in a portal |
| (none)                       | a Radix `TooltipProvider`, for the tooltips a bridged part draws                                                                                         |

A part drawn in a compound's tree is given only the providers that sit between it and the compound.
`KozmosDesignConfigProvider`'s reduced motion marks what a bridged part draws in place, but not what it
draws in a portal: React's `MotionContext` is not exported, so the bridge cannot give it.

```vue
<script setup lang="ts">
import { createElement } from "react";
import { Button } from "@kozmos-ds/react";
import {
  KozmosAnalyticsProvider,
  KozmosButton,
  KozmosThemeProvider,
  type KozmosAnalyticsEvent,
} from "@kozmos-ds/vue";
import { createVueWrapper } from "@kozmos-ds/vue/react-bridge";
const send = (events: KozmosAnalyticsEvent[]) => console.log(events);
// A React part of your own, made with @kozmos-ds/react.
const SaveAll = createVueWrapper(() => createElement(Button, null, "Save all"));
</script>

<template>
  <KozmosThemeProvider theme="dark" density="compact">
    <KozmosAnalyticsProvider @dispatch="send">
      <!-- a bridged part: its button reports button_clicked, in the same batch -->
      <SaveAll />
      <!-- a native part: reports button_clicked -->
      <KozmosButton>Save</KozmosButton>
    </KozmosAnalyticsProvider>
  </KozmosThemeProvider>
</template>
```

**Props in either case (GAP-238).** An attribute in kebab-case reaches React by its camelCase name, as
Vue gives a declared prop: `<MyField default-value="1234" helper-text="Sent by SMS" />` is React's
`defaultValue` and `helperText`. `aria-*` and `data-*` pass as written. Write a custom attribute as
`data-*`.

**Listeners, `v-model` and booleans.** `createVueWrapper(Part, models, options)` takes the part's models
(`{ modelValue: { prop: "value", callback: "onChange", empty: "" } }`), the listeners its part does not
take (`notTaken`) and its boolean props by kind (`booleans`): `src/react-bridge/react-adapter.ts` says
how each is read. A Kozmos part wrapped in the bridge itself has them read from React's types, by
`pnpm --filter @kozmos-ds/vue bridge:takes`, into `src/react-bridge/part-takes.ts`, which is never
edited by hand and lists none now.

## Tests

```bash
pnpm --filter "@kozmos-ds/react..." build
pnpm --filter @kozmos-ds/vue build
pnpm --filter @kozmos-ds/vue test
pnpm --filter @kozmos-ds/vue test:react18
```

## Licence

PolyForm Shield 1.0.0: use, change and share it, in paid products too, except to provide a product that competes with
Kozmos or with a product its licensor, or the licensor's affiliates, provide using it. `LICENSE` has the terms, and they
are what counts.
