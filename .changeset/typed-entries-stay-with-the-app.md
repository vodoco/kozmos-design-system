---
"@kozmos-ds/react": minor
---

**ChipInput's events no longer carry what was typed.** `entry_added` and `entry_removed` are still
sent, one for each entry, without the entry in `value`: a list someone types is often e-mail
addresses. What `onValueChange` gives your app is as it was. SearchBar's `search_initiated` still
carries the words searched for, in `query`, and its page now says so.
