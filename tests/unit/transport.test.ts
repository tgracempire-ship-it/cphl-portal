import { describe, expect, it } from "vitest";
import { encodeDates, decodeDates } from "../../shared/src/transport";

describe("backend view transport", () => {
  it("preserves nested dates while leaving date-looking document text unchanged", () => {
    const value = {
      records: [
        {
          createdAt: new Date("2026-12-20T10:00:00Z"),
          text: "2026-12-20T10:00:00Z",
        },
      ],
      empty: null,
    };
    expect(decodeDates(JSON.parse(JSON.stringify(encodeDates(value))))).toEqual(
      value,
    );
  });
  it("leaves malformed date tags intact", () => {
    expect(decodeDates({ $cphlDate: "invalid" })).toEqual({
      $cphlDate: "invalid",
    });
  });
});
