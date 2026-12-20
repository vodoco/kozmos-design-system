---
"@kozmos-ds/styles": patch
"@kozmos-ds/react": patch
---

ImageCropper's Zoom out and Zoom in keep the icon button's size beside the zoom Slider at any width (GAP-316): the Slider, a field at inline-size 100%, grew from its own width and the buttons shrank to make room, to 33.2 px touch and 26 px compact in a 320 px column, under a 44 px tap target. The Slider now grows from a 0 basis and takes what the buttons leave (`.kozmos-image-cropper-slider`), and the buttons never shrink (`.kozmos-image-cropper-zoom > .kozmos-button`), so they are 44 touch and 32 compact as every icon button is. Only the zoom row's widths change.
