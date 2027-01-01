---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": minor
---

A route can have stops. Give RoutingInputGroup `onEditPoint` and each point is a place in a field of its own, with its name and level in a small line over it. A circle marks the start, a smaller one a stop and a pin the end. Without it the group is as it was.

- **Change a place** with a press on its field. Set `editingPointId` and the field is typed in, with the places you pass in `options` under the points: what is on the way, say, and what each adds to it. The arrow keys and Enter choose one, and Escape gives up.
- **Add a stop** with `onAddPoint`, and take one out with `onRemovePoint`.
- **Move any point** with `onMovePoint`: drag its handle, press the arrow keys on it, or press it for a menu with Move up and Move down. A screen reader hears where the point went.
- `presentation="hosted"` draws the points alone, for a RouteSetupPanel or a sheet that is the card.

RouteSetupPanel's `onContinue` may be left out: a step that ends by itself, such as choosing a stop, then has no Continue. A wrapper that calls `RouteSetupPanelProps["onContinue"]` itself needs a check for it first.
