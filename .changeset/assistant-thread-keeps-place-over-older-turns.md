---
"@kozmos-ds/react": patch
---

AIMessageList keeps the reader's place as older turns are added above it, at
the very top of the thread too, where no browser did, and in Safari anywhere
in it. A product that loads history as the reader scrolls up adds the turns
and does nothing about the scroll position; one that restored the position
itself should stop doing so. An earlier turn growing, or a "loading" row going,
moves nothing the reader reads either. A visitor's old message in history
taller than the thread was is no longer taken for one just sent. With
`followLatest={false}` the thread still scrolls nothing.
