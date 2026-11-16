import { expect, it } from "vitest";
import { formatNotificationDate, notificationTarget } from "./notificationUtils";

it.each([
  ["2026-11-12T12:35:00Z", "12.11.2026, 14:35"],
  ["2026-07-12T12:35:00Z", "12.07.2026, 15:35"],
  ["2026-03-29T00:59:00Z", "29.03.2026, 02:59"],
  ["2026-03-29T01:00:00Z", "29.03.2026, 04:00"],
  ["2026-10-25T00:59:00Z", "25.10.2026, 03:59"],
  ["2026-10-25T01:00:00Z", "25.10.2026, 03:00"],
  [null, "—"], ["bad", "—"],
])("formats Kyiv time %s", (input, expected) => expect(formatNotificationDate(input)).toBe(expected));
it.each([["task", "/tasks"], ["event", "/events"], ["project", "/projects"], ["lead", "/leads"]])("maps %s to existing route", (type, route) => expect(notificationTarget(type, "id")).toBe(`${route}/id`));
it("rejects unknown and external targets and encodes ids", () => {
  expect(notificationTarget("https://evil.test", "id")).toBeNull();
  expect(notificationTarget("__proto__", "id")).toBeNull();
  expect(notificationTarget("task", null)).toBeNull();
  expect(notificationTarget("task", "//evil.test")).toBe("/tasks/%2F%2Fevil.test");
});
