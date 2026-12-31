---
"@kozmos-ds/react": patch
---

Calendar, DatePicker and DateRangePicker keep focus on the month button that was pressed. It was lost with every press, so a second press from the keyboard did nothing. At the last month, where the button turns off, focus goes to the day. The month's new name is now said to a screen reader too.
