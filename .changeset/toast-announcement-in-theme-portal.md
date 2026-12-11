---
"@kozmos-ds/react": patch
"@kozmos-ds/styles": patch
---

Toast's announcement is drawn in the ThemeProvider's portal, in its theme, as Vue's is (GAP-302). Radix's Toast announces
each toast through a hidden status it portalled into the body, outside every Kozmos root; `ToastProvider`, and so the
Toaster, now gives Radix the theme's portal, unless a product passes its own `announcerContainer`. With no
ThemeProvider it stays in the body. Its words, its timing (two frames after the toast, gone a second later) and its
politeness are unchanged, and it is still announced once. `announcerContainer` is new in `@radix-ui/react-toast`
1.2.16; Toast moves to 1.2.18 with the rest of Radix (the Radix 30 June 2026 changeset). Vue's `KozmosToastProvider`
takes the same `announcerContainer`.
