---
"@kozmos-ds/react": patch
---

FileUpload draws its drop area's hint only when it has words (GAP-306): with `maxSize={0}` and no `accept` or `emptyDescription`, it drew a bare "0" under "or drag and drop".
