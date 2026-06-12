const defaultTimeZone = "Europe/Istanbul";

export function getCurrentAnalysisDate(now = new Date(), timeZone = defaultTimeZone) {
  const parts = new Intl.DateTimeFormat("tr-TR", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const isoDate = `${values.year}-${values.month}-${values.day}`;
  const displayDate = `${values.day}.${values.month}.${values.year}`;

  return {
    isoDate,
    displayDate,
    timeZone,
  };
}

export function normalizeAnalysisDate(value, now = new Date(), timeZone = defaultTimeZone) {
  if (!value) return getCurrentAnalysisDate(now, timeZone);

  if (typeof value === "object" && value.isoDate && value.displayDate) {
    return {
      isoDate: String(value.isoDate),
      displayDate: String(value.displayDate),
      timeZone: String(value.timeZone || timeZone),
    };
  }

  const raw = String(value).trim();
  const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    return {
      isoDate: raw,
      displayDate: `${isoMatch[3]}.${isoMatch[2]}.${isoMatch[1]}`,
      timeZone,
    };
  }

  const localMatch = raw.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  if (localMatch) {
    return {
      isoDate: `${localMatch[3]}-${localMatch[2]}-${localMatch[1]}`,
      displayDate: raw,
      timeZone,
    };
  }

  return getCurrentAnalysisDate(now, timeZone);
}
