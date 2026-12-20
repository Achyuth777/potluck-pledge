import { describe, expect, it } from "vitest";
import { buildIcs, icsFileName } from "./ics";

const event = { id: "k3Vq9aTz", name: "Lohri", date: "2027-01-13", url: "https://potluck.example/e/k3Vq9aTz" };
const unfold = (ics: string) => ics.replace(/\r\n /g, "").split("\r\n");

describe("buildIcs", () => {
  it("writes one all-day event", () => {
    expect(buildIcs(event, new Date("2026-12-20T06:30:15.123Z"))).toBe(
      [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Potluck Pledge//Potluck Pledge//EN",
        "CALSCALE:GREGORIAN",
        "METHOD:PUBLISH",
        "BEGIN:VEVENT",
        "UID:k3Vq9aTz@potluck-pledge",
        "DTSTAMP:20261220T063015Z",
        "DTSTART;VALUE=DATE:20270113",
        "DTEND;VALUE=DATE:20270114",
        "SUMMARY:Lohri",
        "DESCRIPTION:View live potluck: https://potluck.example/e/k3Vq9aTz",
        "URL:https://potluck.example/e/k3Vq9aTz",
        "TRANSP:TRANSPARENT",
        "END:VEVENT",
        "END:VCALENDAR",
        "",
      ].join("\r\n"),
    );
  });

  it.each([
    ["2026-12-31", "20270101"],
    ["2027-02-28", "20270301"],
    ["2028-02-28", "20280229"],
  ])("ends %s on the next day", (date, end) => {
    expect(buildIcs({ ...event, date })).toContain(`DTEND;VALUE=DATE:${end}\r\n`);
  });

  it("escapes commas, semicolons, backslashes and new lines", () => {
    const lines = unfold(buildIcs({ ...event, name: "Food, fun; games\\more\r\nEND:VEVENT\nbye" }));
    expect(lines).toContain("SUMMARY:Food\\, fun\\; games\\\\more\\nEND:VEVENT\\nbye");
    expect(lines.filter((line) => line === "END:VEVENT")).toHaveLength(1);
  });

  it("says what the guest is bringing", () => {
    expect(unfold(buildIcs({ ...event, bringing: "Gulab jamun, Salad" }))).toContain(
      "DESCRIPTION:Bringing: Gulab jamun\\, Salad — View live potluck: https://potluck.example/e/k3Vq9aTz",
    );
  });

  it("folds long lines at 75 bytes without breaking a character", () => {
    const name = "लोहड़ी की रात 🎉 ".repeat(6).trim();
    const ics = buildIcs({ ...event, name });
    for (const line of ics.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(unfold(ics)).toContain(`SUMMARY:${name}`);
  });
});

describe("icsFileName", () => {
  it.each([
    ["Lohri on the terrace!", "lohri-on-the-terrace-potluck.ics"],
    ["New Year potluck", "new-year-potluck.ics"],
    ["Café / Brunch", "cafe-brunch-potluck.ics"],
    ["लोहड़ी", "potluck.ics"],
  ])("names %s", (name, file) => {
    expect(icsFileName(name)).toBe(file);
  });
});
