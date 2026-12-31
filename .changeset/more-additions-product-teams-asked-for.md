---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": minor
---

More additions product teams asked for. Each is off until you ask for it:

- **EmptyState:** `titleLevel` makes the title a heading of that level, from 2 to 6, for an empty state that is a page's main message ("Page not found"). A person who reads by headings finds it. It looks the same; with no `titleLevel` the title is text, as it was.
- **PageHeader:** `leading` is a place before the title for a client's logo or an Avatar. Its middle stays on the middle of the title's first line, whatever its height, and so do the actions. It is outside the `h1`, so the heading is the title alone and an Avatar's initials keep their own type.
- **DescriptionList:** `maxLines` on a DescriptionListItem holds a long value to its first lines, with a "Read more" link under it that shows the rest and "Read less" that folds it again. The link is there only where the value runs past those lines, and starts where the value does. `readMoreLabel` and `readLessLabel` are its words in your language.
