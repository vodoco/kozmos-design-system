---
"@kozmos-ds/react": patch
"@kozmos-ds/styles": patch
---

A tap above or below the words in the assistant's bar reaches its field (GAP-575). AIInputBar's field was as tall as its line, 20, inside a pill 44 tall, so a finger on the pill over or under the words focused nothing in Safari and Firefox, and a mouse nothing in any browser. The field is the pill's full height now, over its padding and its edges, as SearchBar's is; its words stand where they did, a taller line grows the pill as before, and the bar draws the same picture.
