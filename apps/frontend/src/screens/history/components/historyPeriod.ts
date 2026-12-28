export type HistoryPeriod = { anchor: Date; months: number; day?: number };

// Keep the full calendar visible when a day filters the list.
export function periodBounds({ anchor, months }: HistoryPeriod) {
  const year = anchor.getFullYear();
  const first = Math.floor(anchor.getMonth() / months) * months;
  return {
    start: new Date(year, first, 1),
    end: new Date(year, first + months, 1),
  };
}
