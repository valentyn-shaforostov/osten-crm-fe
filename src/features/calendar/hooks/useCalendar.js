import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getCalendar } from "@/features/calendar/api/calendar.api";

export const calendarKeys = {
  all: ["calendar"],
  range: (params) => ["calendar", "range", params],
};

export function useCalendar(params, options = {}) {
  return useQuery({
    queryKey: calendarKeys.range(params),
    queryFn: () => getCalendar(params),
    placeholderData: keepPreviousData,
    ...options,
  });
}
