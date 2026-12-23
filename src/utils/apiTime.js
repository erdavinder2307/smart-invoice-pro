/**
 * The API stores times in UTC but sends them without a zone
 * ("2026-01-01T10:00:00"), which the browser would read as local time.
 */
export function parseApiTime(value) {
  const noZone = typeof value === 'string' && /T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(value);
  return new Date(noZone ? `${value}Z` : value);
}
