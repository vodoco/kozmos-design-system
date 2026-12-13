---
"@kozmos-ds/react": minor
"@kozmos-ds/icons": minor
---

Every close draws Pointr's `x-close`, the close Figma draws (decision 253, GAP-372). Each part drew Pointr's `x`
(`X`), a shorter cross, 8 across at 16 where `x-close` (`XClose`) is about 9.3. This changes what every close looks
like: its cross is a little larger, its size, colour, target and classes unchanged. The parts: AICompanionPanel,
BottomSheet, CategoryField, Chip's remove, ClientAppBanner's dismiss, Combobox's and MultiSelect's clear, Dialog,
Drawer, FileUpload's remove, MapInfoPanel, Notice's dismiss, POIDetailPanel, RouteSetupPanel, RouteSummary's End,
RoutingInputGroup's remove, Search's and SearchBar's clear, Tag's remove, Toast, TourStep and WayfindingCard. Vue's
native `KozmosBottomSheet`, `KozmosChip`, `KozmosCombobox`, `KozmosDialog`, `KozmosDrawer`, `KozmosFileUpload`,
`KozmosMultiSelect`, `KozmosNotice`, `KozmosSearch`, `KozmosTag`, `KozmosToast` and `KozmosTourStep` draw it too.

**Breaking for a lookup by name:** the icon registry no longer takes the aliases `x` and `delete`. `x` stood for
`x-close` while `X`, a named export, was another cross, so a close called `x` in code was not Figma's; `delete`
stood for `trash-01` while Pointr's `delete`, the named export `Delete`, is a backspace key. `Icon`'s `name`,
`resolveIconName`, `getIconComponent` and `isKozmosIconKey` no longer know `"x"` or `"delete"`, and
`KozmosIconKey` no longer includes them: pass `"x-close"`, or its alias `"close"`, which draw the same as `"x"`
did, and `"trash-01"`, which draws what `"delete"` did. `X` and `Delete` stay named exports. No alias is now
spelled like another Pointr icon, and `pnpm icons:names:check` refuses one that is.
