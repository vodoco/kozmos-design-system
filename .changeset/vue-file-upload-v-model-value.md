---
---

`@kozmos-ds/vue` (versioned by hand on `next`, so this changeset names no package): `KozmosFileUpload` is native (wave V4, content), and the bridge's `v-model` on it becomes `v-model:value`, React's `value` with `onFilesChange`. Each pick, drop or removal emits `update:value` with the files held, then `files-change` with the same files, as React's `onFilesChange`, then `file-select` with the first; an app that wrote `v-model="files"` writes `v-model:value="files"`.
