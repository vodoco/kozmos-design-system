---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": minor
---

Lists, notices and navigation look as Figma draws them, and on a phone as the phones' own do. No prop changes. Four to look for in your own screens:

- **A toast is at the bottom on a phone.** Under 640 wide a toast stood along the top; it stands along the bottom, 16 from both sides and from the safe area, and rises from below. The newest is the lowest. Over a bottom bar it covers the bar while it shows: lift it with the Toaster's `style`, `{ bottom: 64 }` over a BottomNavigation.
- **A dialog's buttons are a row on a phone too.** `DialogFooter` stacked them full width under 640; they stand in a row at the end, and stack only when their labels do not fit. `layout="stacked"` is as it was.
- **Tabs fill the width on a phone.** Under 640 a TabsList that fits is as wide as its space, its tabs one width. Beside another control in a flex row it is as wide as its tabs, as before. A display class of your own on the list, `grid`, still wins.
- **A Timeline's dots are plain.** Each event has a blue dot of 10 and no ring round it, a line of 2 between the dots, its time at 14, its title at 16 and its description at 14, on lines of 20, 24 and 20. An event is shorter by about 14. Right to left the dots and the line are at the right: they stood at the left, away from the words.

The rest are smaller:

- Pagination's words, numbers and chevrons are the default ink, not the theme's. The current page is as it was, white with a blue edge and number, and turns grey under the pointer as the others do.
- An Alert's title is 14 medium on a line of 20, not 16. Its icon is 16, whatever size it is given, 8 before the words, and on the middle of the title's line.
- An Accordion's title is 14, not the size of the page's text, over an answer in the muted ink. Its chevron is muted too. A disabled or loading title is grey; a disabled one looked like the others.
- A compact Tree's rows are 44 on touch, as the default's are. Under a mouse they are 32, as they were. PageUp and PageDown, and a virtualised tree's room, go by the rows' real height; on touch they counted rows of 44 as 40.
- A Stepper's lines are 2 thick with round ends.
- A Breadcrumb's names stand 8 from the chevrons at every width; it was 6 under 640 and 10 from there.
- The chevron of a menu row that opens another menu stands 8 clear of the words. In the widest row it touched them.
- Toasts shown together stand 8 apart; they touched. What shows round a toast takes a press.

In Windows' high contrast mode a Timeline's dots and line and a Stepper's lines are drawn; they were lost with their fill.
