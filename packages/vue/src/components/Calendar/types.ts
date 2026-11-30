/**
 * A range of days, `YYYY-MM-DD` at each end, as React's `DateRangeValue`:
 * Calendar's range and DateRangePicker's value. Written out so the
 * package's declarations name nothing outside it.
 */
export interface KozmosDateRangeValue {
  end?: string;
  start?: string;
}
