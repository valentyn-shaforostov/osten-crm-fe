const decimalFormatter = new Intl.NumberFormat("uk-UA", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: false,
});

export function secondsToDecimalHours(totalSeconds) {
  if (!Number.isSafeInteger(totalSeconds) || totalSeconds < 0) return null;
  return Math.ceil(totalSeconds / 36) / 100;
}

export function formatDecimalHoursFromSeconds(totalSeconds) {
  const hours = secondsToDecimalHours(totalSeconds);
  return hours == null ? "—" : decimalFormatter.format(hours);
}

export function formatDurationFromSeconds(totalSeconds) {
  if (!Number.isSafeInteger(totalSeconds) || totalSeconds < 0) return "—";
  const totalMinutes = Math.floor(totalSeconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return [hours ? `${hours} год` : "", minutes ? `${minutes} хв` : ""].filter(Boolean).join(" ") || "0 хв";
}
