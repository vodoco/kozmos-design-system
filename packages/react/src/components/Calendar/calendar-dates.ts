// The calendar's arithmetic moved to recipes/calendar.ts, shared with
// @kozmos-ds/vue's KozmosCalendar: framework-free, so Vue builds it in.
export {
  addMonths,
  firstDayOfWeek,
  firstOfMonth,
  localToday,
  monthGrid,
  monthOf,
  regionFirstDay,
  toDay,
  toIso,
  toMonth,
  toMonthIso,
  weekdayOf,
} from "../../recipes/calendar";
export { resolveLocale } from "../../recipes/locale";
