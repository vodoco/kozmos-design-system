---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": patch
---

The assistant's thread keeps the reader's place, reads a sent question from the top, and rests its dots (decisions 259, 260 and 262).

AIMessageList keeps the reader's place (decision 259, GAP-387). With `followLatest` on, the thread follows its growth only while the reader is within 16px of its end. The reader leaves the end the moment they scroll up, by any amount, so a reader who scrolled up to read an earlier answer is no longer pulled back down by the next word; following resumes when a scroll down brings them back within 16px. When the thread's own box shrinks (a product resizing its panel), a reader at the end stays there, as far as decision 262 allows (a ResizeObserver, where the browser has one). Screen-reader announcements are unchanged.

A message the visitor sends brings the thread to its end, wherever the reader was (answered by the owner, 17 Dec), or to the message 16px below the top, whichever is higher up, so a question and its whole answer arriving together are read from the question; the thread opens the same way. Only a `UserMessage` added below the turns that were there is a send: older history inserted above, or a message mounted again where it was (its key changed), is not. UserMessage now passes its own element to its thread, before the page is drawn.

A sent question is read from the top (decision 262, closes GAP-064): while the visitor's lowest message is in view, following stops with it 16px below the top of the thread, so a long reply scrolls up as it grows until its question reaches the top, then grows below the fold. A short reply is followed as before.

AIMessage's streaming dots rest under reduced motion (decision 260, GAP-388): drawn and still at full strength under the system's setting or DesignConfigProvider's `motion: "reduced"`, where they kept pulsing. The pulse and its stagger move to an owned class, `.kozmos-ai-message-dot`, in `@kozmos-ds/styles`.
