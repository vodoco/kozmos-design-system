---
"@kozmos-ds/react": patch
---

An uncontrolled ImageCropper re-frames when its `aspectRatio` changes (GAP-320): the frame is held to the new ratio at the same zoom about the same middle, and the image is drawn unstretched. The frame was read once, when the image loaded, so a new ratio gave the box its new shape while the image kept the old ratio's frame and was drawn stretched: a 1600 × 1200 image at 1:1, then 16:9, stayed 133.3333% × 100% in a box of 1.7778. A ratio change is the owner's, not the user's, so it calls no `onCrop`; the next move, zoom or drag reports the new frame. A controlled cropper is held to its `value` as before. The recipes gain `imageCropperReframe`, which `@kozmos-ds/vue` re-frames with.
