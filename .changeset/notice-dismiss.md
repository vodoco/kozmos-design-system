---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": minor
---

Notice can be dismissed (decision 243, GAP-356). Given `onDismiss`, a close (×) ends the notice's first row, after
More, so it sits at its top end in either direction, in the tone's text colour, with a 44 target from the owned
stylesheet's `kozmos-notice-dismiss` rule; `dismissLabel` names it, "Dismiss notice" by default. Pressed, it calls
`onDismiss` and the product takes the notice away: the notice does not hide itself. Its × centres on the first line as
the mark does, or on the row with `iconAlign="center"`, and a one-line notice keeps its height. With no `onDismiss`
nothing changes. There is no swipe to dismiss. Vue's `KozmosNotice` takes the same as `@dismiss` and `dismiss-label`.
