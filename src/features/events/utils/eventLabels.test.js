import { describe, it, expect } from "vitest";
import { eventTypeLabel } from "./eventLabels";

describe("eventTypeLabel", () => {
  const types = [{ id: "type-1", name: "Судове засідання" }];
  it.each([{ event_type_id: "type-1" }, { event_type: "type-1" }, { event_type: { id: "type-1", name: "Судове засідання" } }])("resolves the event type name", event => {
    expect(eventTypeLabel(event, types)).toBe("Судове засідання");
  });
  it("does not render an unresolved UUID", () => {
    expect(eventTypeLabel({ event_type_id: "missing-id" })).toBe("Не вказано");
  });
});
