---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": minor
---

Parts for an app a person installs and checks equipment with. Each is new or off until you ask for it:

- **LocationPin:** `status` marks a thing with a state, not a search result: a disc in the tone of `neutral`, `success`, `alert` or `danger`, each with a glyph of its own, its centre on the point. `icon` is drawn in place of the glyph. `label` is required with it and says the state in words. With `selected` it is the numbered pin, with its `number` where it has one. The type of a pin with a `status` is `LocationPinStatusProps`; `LocationPinProps` is what it was.
- **LocationPinMove** is new: where a thing stood before it was moved. It draws a dashed ring on the old point and a dashed line to the new one, where its pin stands. `from` and `to` are the two points in pixels, as your map projects them, and `label` names the ring.
- **SignalMeter** is new: how strongly a thing is heard now, on a bar that fills from 0 to 100. `tone` colours it, `reading` stands over it in a Tag, running its own way on a right-to-left page, and `description` under it in muted words. A screen reader finds one meter that says one sentence, `valueText`, and isn't told each time the reading changes. With motion reduced, by the system or by DesignConfigProvider, the bar is still.
- **MapHeaderScrim** is new: a blur of the map behind the words at its top, 180 tall and fading out below, with no tint and no edge. Put it over the map and under the words. With transparency reduced, by the system or by DesignConfigProvider, it is a plain fade of surface 0. Write on it in the text ink: muted and theme-coloured words don't reach 4.5:1 on a blur.
- **CompletionBurst** is new: the moment a long piece of work is done. A tick, or the `icon` you give, stands on a disc in the success colours, and sparks fly out from it once, in 0.46 seconds, and stay where they land. A new `key` plays it again. With motion reduced it is still from the start. It is decoration, so your own words say what is done.
- **ScannerViewfinder** is new: what is drawn over a camera while a person scans a code. Your picture is dimmed but for a clear square 250 wide, under a close button and a title, with a card for your hint and one way on without the camera. Pass `detected` when your scanner has read a code, and the square turns green with a tick. It never opens the camera and never reads a code: your app does both.
- **CameraViewfinder** is new: the same frame for taking a photo, with a clear square 326 wide, a card for your hint and a shutter 72 across with your words under it. Pass `busy` while your app takes the picture: an arc turns on the shutter, it keeps focus and hears no second press. It never opens the camera and never takes the picture.
