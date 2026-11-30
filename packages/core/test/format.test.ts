import { describe, expect, it } from "vitest";
import { formatArea, formatCoord, formatLength, formatNumber } from "../src/format";

describe("number formatting", () => {
  it("writes German by default: decimal comma, grouping dot", () => {
    expect(formatNumber(1234.5)).toBe("1.234,50");
    expect(formatLength(3.14159)).toBe("3,14 m");
    expect(formatArea(12)).toBe("12,00 m²");
  });

  it("writes English when asked", () => {
    expect(formatLength(1234.5, "en-US")).toBe("1,234.50 m");
  });

  it("keeps the axes apart from the decimal commas", () => {
    expect(formatCoord(1.5, 2, -3)).toBe("X: 1,50; Y: 2,00; Z: -3,00");
  });
});
