---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": minor
---

`ListItemStatus` is the one step status for Pointr Cloud's publish steps and MapScale's processing (GAP-357, decision
244). `status` takes three new values: `running`, work the system is doing, drawn as Spinner's own arc in the theme,
which turns and rests under reduced motion as every Kozmos spinner does, and its row's title is semibold; `failed`,
the danger alert circle; and `skipped`, the not started ring with a dash. Each is read in its own words, "Running",
"Failed" or "Skipped", or the product's `label`. `todo` (an empty ring), `inProgress` (a step someone has started) and
`done` are unchanged. Only the mark is coloured: a step's name stays in ink. A status word may trail the row in
`trailing`, drawn only (`aria-hidden`), since the mark says it first. Vue's `KozmosListItemStatus` takes the same
values. `ListItemStatusValue` widens to the six values.
