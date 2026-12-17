---
"@kozmos-ds/react": patch
"@kozmos-ds/styles": patch
---

AIMessageList keeps the reader's place (decision 259, GAP-387). With `followLatest` on, the thread follows its growth only while the reader is within 16px of its end, judged from where they were before the growth, so a reader who scrolled up to read an earlier answer is no longer pulled back down by the next word; it resumes when they scroll back to the end. It still opens at its end, and now stays there when its own height shrinks while the reader is there (a ResizeObserver, where the browser has one). A `UserMessage` added to the thread brings it to its end wherever the reader was (answered by the owner, 17 Dec). Screen-reader announcements are unchanged.

A sent question is read from the top (decision 262, closes GAP-064): while the visitor's latest message is in view, following stops with it 16px below the top of the thread, so a long reply scrolls up as it grows until its question reaches the top, then grows below the fold. A short reply is followed as before. UserMessage now passes its own element to its thread.

AIMessage's streaming dots rest under reduced motion (decision 260, GAP-388): drawn and still at full strength under the system's setting or DesignConfigProvider's `motion: "reduced"`, where they kept pulsing. The pulse and its stagger move to an owned class, `.kozmos-ai-message-dot`, in `@kozmos-ds/styles`.
