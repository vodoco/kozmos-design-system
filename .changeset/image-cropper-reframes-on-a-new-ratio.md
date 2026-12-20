---
"@kozmos-ds/react": patch
---

An uncontrolled ImageCropper re-frames when its `aspectRatio` changes (GAP-320): the frame is held to the new ratio at the same zoom about the same middle, and the image is drawn unstretched. The frame was read once, when the image loaded, so a new ratio gave the box its new shape while the image kept the old ratio's frame and was drawn stretched: a 1600 × 1200 image at 1:1, then 16:9, stayed 133.3333% × 100% in a box of 1.7778. After a re-frame on a new `aspectRatio`, `onCrop` is called once with the new frame (decision 287), controlled or not: a controlled cropper is told the frame its `value` is held to under the new ratio. It is never called on image load, where `onImageLoad` stays the only report, nor when an image and a ratio change together, which `onImageLoad` reports alone; the re-frame is not announced. The recipes gain `imageCropperReframe`, which `@kozmos-ds/vue` re-frames with.
