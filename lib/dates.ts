const fmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** "14 December 2026" from "2026-12-14". UTC so the build machine's zone can't shift the day. */
export function formatDate(isoDate: string): string {
  return fmt.format(new Date(`${isoDate}T00:00:00Z`));
}
