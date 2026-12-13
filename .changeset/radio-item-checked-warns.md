---
"@kozmos-ds/react": patch
---

RadioGroupItem's own `checked` says it is ignored, in development (decision 254, the owner's ruling of 13 Dec). It
stays deprecated and ignored, as the Radix move left it: the group's `value` alone chooses an item, as Radix's
RadioGroup 1.4.1 decides it, and `checked` is removed in 1.0. An item given `checked`, true or false, now warns once
while it is drawn, as it mounts or when it is first given it, so no product loses it silently:

> RadioGroupItem: checked is deprecated and ignored, as the group's value alone chooses an item; it is removed in 1.0.
> Pass the item's value to the group as its value or defaultValue instead (v-model or default-value in Vue).

Pass the chosen item's value to the group as `value` (or `defaultValue`) instead. The warning runs only while
`process.env.NODE_ENV` is not `"production"`, which an app's production build replaces, so it drops the warning and
its words. Vue's native `KozmosRadioGroupItem` says the same, once an item, when it is given `checked`.
