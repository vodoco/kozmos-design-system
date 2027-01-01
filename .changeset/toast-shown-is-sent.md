---
"@kozmos-ds/react": patch
---

Toast sends `toast_shown` to your analytics once as each toast appears, with no properties and none of its words. It was in the list of events and was never sent.
