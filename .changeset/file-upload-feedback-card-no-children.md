---
"@kozmos-ds/react": patch
---

FileUpload and FeedbackCard no longer accept `children` in their types (GAP-310): both drew their own content over whatever was passed, so an app's children vanished with no warning. Passing children now fails to type-check, as it does for every other part that draws its own content (CodeBlock, CategoryField, TourStep). Nothing drawn changes.
