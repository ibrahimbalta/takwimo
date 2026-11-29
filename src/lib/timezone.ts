export const COMMON_TIMEZONES = [
  { value: "Europe/Istanbul", label: "Europe/Istanbul (TRT +03:00)" },
  { value: "Europe/London", label: "Europe/London (GMT/BST)" },
  { value: "Europe/Berlin", label: "Europe/Berlin (CET/CEST)" },
  { value: "Europe/Paris", label: "Europe/Paris (CET/CEST)" },
  { value: "Asia/Dubai", label: "Asia/Dubai (GST +04:00)" },
  { value: "Asia/Riyadh", label: "Asia/Riyadh (AST +03:00)" },
  { value: "America/New_York", label: "America/New_York (EST/EDT)" },
  { value: "America/Chicago", label: "America/Chicago (CST/CDT)" },
  { value: "America/Los_Angeles", label: "America/Los_Angeles (PST/PDT)" },
  { value: "UTC", label: "UTC (+00:00)" },
] as const;

/**
 * Computes the UTC offset in minutes for a given IANA timezone at a specific UTC instant.
 */
function getTimezoneOffsetMinutes(utcDate: Date, timeZone: string): number {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).formatToParts(utcDate);

    const map: Record<string, number> = {};
    for (const p of parts) {
      if (p.type !== "literal") map[p.type] = Number(p.value);
    }
    const hour = map.hour === 24 ? 0 : map.hour;
    const tzAsUtc = Date.UTC(
      map.year,
      map.month - 1,
      map.day,
      hour,
      map.minute,
      map.second
    );
    return Math.round((tzAsUtc - utcDate.getTime()) / 60_000);
  } catch {
    // Fallback to Europe/Istanbul (+180 min) if invalid timezone string
    return 180;
  }
}

/**
 * Converts a local date ("YYYY-MM-DD") and time ("HH:MM") in the given IANA timezone to a UTC Date.
 */
export function zonedDateTimeToUtc(
  dateStr: string,
  timeStr: string,
  timeZone = "Europe/Istanbul"
): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm] = timeStr.split(":").map(Number);
  const guessUtc = new Date(Date.UTC(y, m - 1, d, hh, mm, 0));
  const offset1 = getTimezoneOffsetMinutes(guessUtc, timeZone);
  const adjusted = new Date(guessUtc.getTime() - offset1 * 60_000);
  const offset2 = getTimezoneOffsetMinutes(adjusted, timeZone);
  if (offset2 !== offset1) {
    return new Date(guessUtc.getTime() - offset2 * 60_000);
  }
  return adjusted;
}

export function getDayBoundsInTimezone(
  dateStr: string,
  timeZone = "Europe/Istanbul"
): { dayStart: Date; dayEnd: Date } {
  const dayStart = zonedDateTimeToUtc(dateStr, "00:00", timeZone);
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60_000 - 1);
  return { dayStart, dayEnd };
}
