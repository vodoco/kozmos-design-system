---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": minor
---

The routes and the assistant draw what the design system's own rules say. No prop changes.

- **RouteSummary's Start** is a Button like every other: 44 tall, a corner of 16, words of 14 medium, no shadow. It was a pill of 48 with words of 16 semibold, so a card with a Start is 4 shorter. A label of two lines no longer meets the button's edge.
- **WayfindingInputRow's swap** is a rounded square, as every icon button is. It was a circle.
- **DirectionStep** and **DynamicIsland** cast no shadow.
- **A disabled AISearchButton** is grey all over, and its ring stands still. The ring kept its colours and kept turning.
- **A disabled AIInputBar** takes the disabled roles, `--semantics-disabled-fill` and `--semantics-disabled-foreground`, in its field, its hint and its microphone, so a theme that sets them reaches these too. Their greys are the same.
- **RouteOptionCard's warning** starts at the start right to left. It stood at the far side of the card.
- **In forced colours** a plain RouteProgressRail, a ManoeuvreCard on the theme's fill, WayfindingInputRow's fields, a DynamicIsland, a UserMessage, a streaming answer's dots and an AISearchButton have a line. They were drawn by a fill alone, which forced colours take away. AIInputBar's field and AICompanionPanel no longer have a second box round them there while nothing in them is focused.
