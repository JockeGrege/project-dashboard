import { describe, expect, it } from "vitest";
import { dateTimeLabel, issueTimeLabel } from "./issue-time-label";

// Built from local-time parts, so the tests pass in any time zone.
const at = (y: number, mo: number, d: number, h = 0, mi = 0) =>
  new Date(y, mo - 1, d, h, mi).getTime();

const NOW = at(2026, 11, 29, 18, 30);

describe("dateTimeLabel", () => {
  it("shows day, month and 24-hour time within the current year", () => {
    expect(dateTimeLabel(at(2026, 11, 27, 14, 5), NOW)).toBe("27 Nov 14:05");
  });

  it("adds the year for other years", () => {
    expect(dateTimeLabel(at(2025, 3, 2, 9, 0), NOW)).toBe("2 Mar 2025 09:00");
  });

  it("pads minutes and hours, keeps midnight as 00:00", () => {
    expect(dateTimeLabel(at(2026, 1, 1, 0, 0), NOW)).toBe("1 Jan 00:00");
    expect(dateTimeLabel(at(2026, 6, 15, 23, 59), NOW)).toBe("15 Jun 23:59");
  });

  it("names every month the same way on every platform", () => {
    const months = Array.from({ length: 12 }, (_, i) => dateTimeLabel(at(2026, i + 1, 1), NOW).split(" ")[1]);
    expect(months).toEqual(["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]);
  });

  it("treats New Year's Eve last year as another year", () => {
    const jan1 = at(2027, 1, 1, 0, 10);
    expect(dateTimeLabel(at(2026, 12, 31, 23, 50), jan1)).toBe("31 Dec 2026 23:50");
  });
});

describe("issueTimeLabel", () => {
  it("joins the age and the date/time", () => {
    expect(issueTimeLabel(at(2026, 11, 27, 14, 5), NOW)).toBe("2d · 27 Nov 14:05");
  });

  it("works for something filed just now", () => {
    expect(issueTimeLabel(NOW, NOW)).toBe("now · 29 Nov 18:30");
  });

  it("works across years", () => {
    expect(issueTimeLabel(at(2025, 3, 2, 9, 0), NOW)).toBe("1y · 2 Mar 2025 09:00");
  });
});
