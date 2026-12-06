---
"@kozmos-ds/styles": patch
"@kozmos-ds/react": patch
---

Calendar holds a 44 tap target for every day and both month buttons on touch (GAP-313), its look unchanged: each keeps
its drawn size, with a 44 hit area centred on it, and on a coarse pointer the space between them grows until neighbouring
targets meet and do not cross. The days' 4 becomes 8 in a single-date month (a range's 40 days keep their 4), and the
month buttons' 4 becomes 12, so a single month is 300 wide on touch (276 under a fine pointer). DatePicker's and
DateRangePicker's panels take the same. React's touch-target spec now covers the month.

DatePicker's and DateRangePicker's panel is no wider or taller than the room its popper gives it, and scrolls: on a
phone a range's two months (620 wide) wrap one under the other instead of running off the screen, where their month
buttons could not be pressed.

The panel also keeps 8 from the screen's edges, as the field popups do (`DATE_PICKER_COLLISION_PADDING`, exported from
the recipes): on a phone a range's panel no longer touches both edges.
