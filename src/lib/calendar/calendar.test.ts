import { describe, expect, it } from "vitest";
import { addDays, buildWeek, compactView, isOngoing, osloMidnight, type CalEvent } from "./days";
import { parseCalendar } from "./ics";

const OSLO_TZ = `BEGIN:VTIMEZONE
TZID:Europe/Oslo
BEGIN:DAYLIGHT
TZOFFSETFROM:+0100
TZOFFSETTO:+0200
TZNAME:CEST
DTSTART:19810329T020000
RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU
END:DAYLIGHT
BEGIN:STANDARD
TZOFFSETFROM:+0200
TZOFFSETTO:+0100
TZNAME:CET
DTSTART:19961027T030000
RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU
END:STANDARD
END:VTIMEZONE`;

const ics = (...events: string[]) =>
  ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:test", OSLO_TZ, ...events, "END:VCALENDAR"].join("\r\n");

const vevent = (lines: string[]) => ["BEGIN:VEVENT", ...lines, "END:VEVENT"].join("\r\n");

const range = (from: string, to: string) => [new Date(from), new Date(to)] as const;

describe("osloMidnight / addDays", () => {
  it("handles winter, summer and DST days", () => {
    expect(osloMidnight("2026-11-30").toISOString()).toBe("2026-11-29T23:00:00.000Z");
    expect(osloMidnight("2026-07-01").toISOString()).toBe("2026-06-30T22:00:00.000Z");
    expect(osloMidnight("2027-03-28").toISOString()).toBe("2027-03-27T23:00:00.000Z"); // DST starts 02:00
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("parseCalendar", () => {
  it("reads a timed event in Oslo time", () => {
    const events = parseCalendar(
      ics(
        vevent([
          "UID:a",
          "SUMMARY:Middag",
          "DTSTART;TZID=Europe/Oslo:20261203T180000",
          "DTEND;TZID=Europe/Oslo:20261203T200000",
        ]),
      ),
      ...range("2026-11-30T00:00:00Z", "2026-12-07T00:00:00Z"),
    );
    expect(events).toEqual([
      expect.objectContaining({
        title: "Middag",
        allDay: false,
        start: "2026-12-03T17:00:00.000Z",
        end: "2026-12-03T19:00:00.000Z",
      }),
    ]);
  });

  it("uses the summer offset after the DST change", () => {
    const [e] = parseCalendar(
      ics(
        vevent([
          "UID:d",
          "SUMMARY:Tur",
          "DTSTART;TZID=Europe/Oslo:20270328T100000",
          "DTEND;TZID=Europe/Oslo:20270328T110000",
        ]),
      ),
      ...range("2027-03-27T00:00:00Z", "2027-03-30T00:00:00Z"),
    );
    expect(e.start).toBe("2027-03-28T08:00:00.000Z");
  });

  it("expands weekly recurrences within the range, skipping EXDATE and applying moved occurrences", () => {
    const events = parseCalendar(
      ics(
        vevent([
          "UID:r",
          "SUMMARY:Fotball",
          "DTSTART;TZID=Europe/Oslo:20260105T190000",
          "DTEND;TZID=Europe/Oslo:20260105T203000",
          "RRULE:FREQ=WEEKLY;BYDAY=MO",
          "EXDATE;TZID=Europe/Oslo:20261207T190000",
        ]),
        vevent([
          "UID:r",
          "RECURRENCE-ID;TZID=Europe/Oslo:20261130T190000",
          "SUMMARY:Fotball (flyttet)",
          "DTSTART;TZID=Europe/Oslo:20261201T180000",
          "DTEND;TZID=Europe/Oslo:20261201T193000",
        ]),
      ),
      ...range("2026-11-29T23:00:00Z", "2026-12-21T23:00:00Z"),
    );
    expect(events.map((e) => [e.title, e.start])).toEqual([
      ["Fotball (flyttet)", "2026-12-01T17:00:00.000Z"],
      ["Fotball", "2026-12-14T18:00:00.000Z"],
      ["Fotball", "2026-12-21T18:00:00.000Z"],
    ]);
  });

  it("reads all-day and multi-day all-day events as whole Oslo days", () => {
    const events = parseCalendar(
      ics(
        vevent(["UID:b", "SUMMARY:Bursdag", "DTSTART;VALUE=DATE:20261202", "DTEND;VALUE=DATE:20261203"]),
        vevent(["UID:f", "SUMMARY:Ferie", "DTSTART;VALUE=DATE:20261204", "DTEND;VALUE=DATE:20261207"]),
      ),
      ...range("2026-11-30T00:00:00Z", "2026-12-10T00:00:00Z"),
    );
    expect(events.map((e) => [e.title, e.allDay, e.start, e.end])).toEqual([
      ["Bursdag", true, "2026-12-01T23:00:00.000Z", "2026-12-02T23:00:00.000Z"],
      ["Ferie", true, "2026-12-03T23:00:00.000Z", "2026-12-06T23:00:00.000Z"],
    ]);
  });

  it("leaves out events outside the range", () => {
    expect(
      parseCalendar(
        ics(
          vevent([
            "UID:o",
            "SUMMARY:Gammel",
            "DTSTART;TZID=Europe/Oslo:20250101T100000",
            "DTEND;TZID=Europe/Oslo:20250101T110000",
          ]),
        ),
        ...range("2026-11-30T00:00:00Z", "2026-12-07T00:00:00Z"),
      ),
    ).toEqual([]);
  });
});

const ev = (title: string, start: string, end: string, allDay = false): CalEvent => ({
  key: title,
  title,
  location: null,
  allDay,
  start,
  end,
});

describe("buildWeek", () => {
  const now = new Date("2026-11-30T12:00:00Z"); // Monday 13:00 Oslo
  const events = [
    ev("Ferdig", "2026-11-30T07:00:00Z", "2026-11-30T08:00:00Z"),
    ev("Middag", "2026-11-30T17:00:00Z", "2026-11-30T19:00:00Z"),
    ev("Nattevakt", "2026-12-01T21:00:00Z", "2026-12-02T05:00:00Z"), // crosses midnight
    ev("Ferie", "2026-12-02T23:00:00Z", "2026-12-04T23:00:00Z", true), // Thu + Fri
  ];
  const week = buildWeek(events, now);

  it("starts today, has 7 days and hides finished events", () => {
    expect(week).toHaveLength(7);
    expect(week[0].dateKey).toBe("2026-11-30");
    expect(week[0].events.map((e) => e.title)).toEqual(["Middag"]);
  });

  it("shows events spanning midnight and multi-day events on every day", () => {
    expect(week[1].events.map((e) => e.title)).toEqual(["Nattevakt"]);
    expect(week[2].events.map((e) => e.title)).toEqual(["Nattevakt"]);
    expect(week[3].events.map((e) => e.title)).toEqual(["Ferie"]);
    expect(week[4].events.map((e) => e.title)).toEqual(["Ferie"]);
    expect(week[5].events).toEqual([]);
  });
});

describe("compactView", () => {
  const now = new Date("2026-11-30T12:00:00Z");
  it("shows today's remaining events, marking ongoing ones", () => {
    const events = [
      ev("Møte", "2026-11-30T11:30:00Z", "2026-11-30T12:30:00Z"),
      ev("Middag", "2026-11-30T17:00:00Z", "2026-11-30T19:00:00Z"),
    ];
    const c = compactView(events, now);
    expect(c.kind === "today" && c.events.map((e) => e.title)).toEqual(["Møte", "Middag"]);
    expect(isOngoing(events[0], now)).toBe(true);
  });
  it("falls back to the next event when today is empty", () => {
    const c = compactView([ev("Tannlege", "2026-12-03T08:00:00Z", "2026-12-03T09:00:00Z")], now);
    expect(c).toEqual({ kind: "next", event: expect.objectContaining({ title: "Tannlege" }) });
  });
  it("says none when nothing is within the week", () => {
    expect(compactView([ev("Langt fram", "2027-01-20T08:00:00Z", "2027-01-20T09:00:00Z")], now)).toEqual({
      kind: "none",
    });
  });
});

describe("eventTimeLabel", () => {
  const clock = (iso: string) => new Date(iso).toISOString().slice(11, 16); // UTC is enough for the test
  it("labels normal, all-day and midnight-crossing events", async () => {
    const { eventTimeLabel } = await import("./days");
    const night = ev("Natt", "2026-12-01T21:00:00Z", "2026-12-02T05:00:00Z");
    expect(
      eventTimeLabel(ev("Middag", "2026-11-30T17:00:00Z", "2026-11-30T19:00:00Z"), "2026-11-30", clock),
    ).toBe("17:00–19:00");
    expect(
      eventTimeLabel(ev("Ferie", "2026-12-02T23:00:00Z", "2026-12-04T23:00:00Z", true), "2026-12-03", clock),
    ).toBe("Hele dagen");
    expect(eventTimeLabel(night, "2026-12-01", clock)).toBe("fra 21:00");
    expect(eventTimeLabel(night, "2026-12-02", clock)).toBe("til 05:00");
  });
});

describe("mockCalendarEvents", () => {
  it("gives today 3 events and every day of the week 1–3 events", async () => {
    const { mockCalendarEvents } = await import("./mock");
    for (const iso of ["2026-11-30T08:00:00Z", "2026-11-30T21:30:00Z", "2027-03-27T12:00:00Z"]) {
      const now = new Date(iso);
      const week = buildWeek(mockCalendarEvents(now), now);
      expect(week[0].events).toHaveLength(3);
      for (const day of week) {
        expect(day.events.length).toBeGreaterThanOrEqual(1);
        expect(day.events.length).toBeLessThanOrEqual(3);
      }
    }
  });
});
