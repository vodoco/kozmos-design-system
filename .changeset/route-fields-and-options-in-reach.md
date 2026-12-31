---
"@kozmos-ds/react": patch
"@kozmos-ds/styles": patch
---

The routing parts are easier to reach, by finger and by keyboard. None of these four moves a part or changes its look; what the same parts look like now is in `routes-and-the-assistant-look.md`.

- **RoutingInputGroup's fields take a press in 44,** where they took one in the 40 they are drawn: each stands in a `<label class="kozmos-routing-field">` that reaches 2 above and below it, as WayfindingInputRow's does. A product that styles the group by its markup finds the label between a field's row and its field, after the row's mark.
- **Their wash is `--kozmos-field-wash` and, in focus, `--kozmos-field-wash-focus`,** so a theme that sets them moves these fields too. The same black and white at an alpha were also written on the fields, over them.
- **RoutePreviewPanel brings an option the keyboard reaches whole into view.** One that showed in part stayed cut off. A press leaves the list where it is.
- **A page whose direction changes while it is open keeps the right item in Safari:** RoutePreviewPanel's options start again from the first, and POIMediaGallery keeps its photo. Safari went to the far end of both, and the gallery reported the change.
