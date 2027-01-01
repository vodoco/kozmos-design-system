---
"@kozmos-ds/react": patch
"@kozmos-ds/styles": patch
---

A part keeps its own spacing in a page that spaces its elements out. Where your page said `p { margin: 20px }`, `h3 { margin: 1em 0 }` or `ul { padding-left: 2rem; list-style: disc }`, the titles, lines and lists these parts draw themselves moved, or took your bullets:

- **Core:** Accordion, Alert, Breadcrumb, Card, Checkbox, Dialog, Drawer, EmptyState, FileUpload, List, Pagination, Switch, Timeline and Toast.
- **Product / SDK:** ActionCard, AIMessage, DirectionStep, FeedbackCard, LanguageSwitcher, MapInfoPanel, POIResultCard and RoutePreviewPanel, and the parts made with these.

What you put in a part still takes your page's spacing, a class of your own on a part still wins over the part's, and on a page with no such rules nothing moves.
