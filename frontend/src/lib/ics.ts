// A calendar file for one all-day event, following RFC 5545.

export type CalendarEvent = {
  id: string;
  name: string;
  /** YYYY-MM-DD, as the API stores it. */
  date: string;
  url: string;
  /** What this guest is bringing, such as "Gulab jamun, Salad". */
  bringing?: string;
};

function escapeText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/([;,])/g, "\\$1")
    .replace(/\r\n|\r|\n/g, "\\n");
}

/** Lines may be 75 bytes at most. The rest goes on new lines that start with a space. */
function fold(line: string): string {
  const encoder = new TextEncoder();
  let folded = "";
  let bytes = 0;
  // Whole characters only, so a Hindi letter or an emoji is never cut in half.
  for (const character of line) {
    const size = encoder.encode(character).length;
    if (bytes + size > 75) {
      folded += "\r\n ";
      bytes = 1;
    }
    folded += character;
    bytes += size;
  }
  return folded;
}

function compactDate(isoDate: string, addDays = 0): string {
  const day = new Date(`${isoDate}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + addDays);
  return day.toISOString().slice(0, 10).replace(/-/g, "");
}

export function buildIcs({ id, name, date, url, bringing }: CalendarEvent, now = new Date()): string {
  const view = `View live potluck: ${url}`;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Potluck Pledge//Potluck Pledge//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    // The same ID each time, so adding it again can update the event instead of copying it.
    `UID:${id}@potluck-pledge`,
    `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d{3}/g, "")}`,
    `DTSTART;VALUE=DATE:${compactDate(date)}`,
    // The end day is not part of the event, so one day ends on the next.
    `DTEND;VALUE=DATE:${compactDate(date, 1)}`,
    `SUMMARY:${escapeText(name)}`,
    `DESCRIPTION:${escapeText(bringing ? `Bringing: ${bringing} — ${view}` : view)}`,
    `URL:${url}`,
    // An all-day potluck should not mark the whole day as busy.
    "TRANSP:TRANSPARENT",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map((line) => `${fold(line)}\r\n`).join("");
}

/** "Lohri on the terrace" gives "lohri-on-the-terrace-potluck.ics". */
export function icsFileName(name: string): string {
  const slug = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .replace(/(^|-)potluck$/, "");
  return slug ? `${slug}-potluck.ics` : "potluck.ics";
}

export function downloadIcs(event: CalendarEvent): void {
  const file = URL.createObjectURL(new Blob([buildIcs(event)], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = file;
  link.download = icsFileName(event.name);
  document.body.append(link);
  link.click();
  link.remove();
  // Some phones start reading the file a moment after the tap.
  window.setTimeout(() => URL.revokeObjectURL(file), 10_000);
}
