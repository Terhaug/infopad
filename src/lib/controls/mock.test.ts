import { describe, expect, it } from "vitest";
import { HEAT_MAX, HEAT_MIN, lightsSummary, MOCK_LIGHTS, stepTarget } from "./mock";

describe("stepTarget", () => {
  it("steps by 0.5 within limits", () => {
    expect(stepTarget(21, 1)).toBe(21.5);
    expect(stepTarget(21, -1)).toBe(20.5);
    expect(stepTarget(HEAT_MAX, 1)).toBe(HEAT_MAX);
    expect(stepTarget(HEAT_MIN, -1)).toBe(HEAT_MIN);
  });
});

describe("lightsSummary", () => {
  it("counts lights that are on", () => {
    expect(lightsSummary(MOCK_LIGHTS)).toBe("2 av 4 på");
    expect(lightsSummary(MOCK_LIGHTS.map((l) => ({ ...l, on: false })))).toBe("Alle av");
  });
});
