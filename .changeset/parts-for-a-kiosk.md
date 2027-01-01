---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": minor
---

Parts for a kiosk, a screen on a stand that many people use. Each is new, and nothing changes until you ask for it:

- **OnScreenKeyboard** is new: a keyboard drawn on the screen, for a screen that has none of its own. It types into the field you give it as a real one does: at the caret, as `input` events, and Enter is the field's own. The field keeps the focus. It has English, German, French, Spanish, Turkish, Russian and Arabic, and takes an alphabet of yours. A phone or a tablet brings its own keyboard, so this is on the web only.
- **SearchMatchList** is new: the few best matches under a search while someone types, each with its typed letters marked, where it is and how far. It takes the items a POIResultList takes, and keeps its room, so the keyboard under it stays where it is. On the web only, as the keyboard is.
- **InactivityPrompt** is new: it asks "Still there?" when nobody has touched the screen for a minute, counts twenty seconds down, and tells your screen to start over for the next person. A finger, a key or its button says someone is there. On the web only.

Dialog's and Drawer's descriptions keep their place in a page that spaces its own paragraphs out.
