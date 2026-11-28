---
"@kozmos-ds/react": patch
---

NavigationItem's, Sidebar's, Navbar's and BottomNavigation's classes move into the package's shared `recipes` module (NavigationItem's `navigationItemVariants`, which its entry still exports, its icon, label, badge, trailing and rail-bar classes, the state it draws and the content it infers; Sidebar's aside, header, navigation, tools and footer classes and the variant `collapsed` gives; Navbar's slot classes; BottomNavigation's bar, item, icon, label and badge classes), which `@kozmos-ds/vue` builds its own NavigationItem, Sidebar, Navbar and BottomNavigation from, so the two draw the same element (wave V3, navigation). Nothing changes for a product: every export is as before, `dist/index.d.ts`, `index.d.mts`, `index.d.cts` and `style.css` are byte-identical to main's, and the parts' tests pass unchanged. The published files gain `dist/esm/recipes/navigation-item.mjs`, `sidebar.mjs`, `navbar.mjs` and `bottom-navigation.mjs`.
