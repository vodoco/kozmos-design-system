---
"@kozmos-ds/react": patch
---

FileUpload takes its last two fixed English words as props (GAP-307): `listLabel` names the list of chosen files ("Selected files" by default) and `maxSizeLabel` words the drop area's size hint, given the limit as written ("Max 2.0 MB" by default). The `recipes` module gains `defaultMaxSizeLabel`, and `fileUploadHint` takes the label as an optional fourth argument.
