---
"@kozmos-ds/tokens": minor
---

The Kotlin `KozmosThemeTokens.kt` takes an app's own colours. `KozmosThemeTokenSets`, new, holds a set for the light theme and one for the dark, from a colour of `KozmosColors` to the app's, and the Compose theme provider gives it to every part. A colour given for one token reaches the tokens that name it, as an override does in the stylesheet, and the build stops when the two disagree. With none given every colour is what it was. The CSS, TypeScript and Swift files are unchanged.
