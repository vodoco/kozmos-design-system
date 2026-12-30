---
"@kozmos-ds/react": patch
---

AdaptiveMapShell's bottom sheet, fitted to its content, mounts at the height it rests at. It was drawn too tall for a frame, then settled: by 28 with AICompanionPanel under the grip, by 16 with a list there or with AICompanionPanel and no grip. The shell read the content in the padding of its first layout and read it again only a task later, once the grip had taken that padding's place; now it reads it again before the browser paints. So it does when the detent, the detents on offer, the panel's side or a device's safe areas change.

A sheet that offers only `collapsed` and `content`, over content a few pixels taller than the collapsed sheet, now comes to rest with its grip. It went back and forth between the two heights, its grip coming and going, for as long as it was open.
