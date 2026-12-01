import { describe, expect, it } from "vitest";
import { formatArea, formatCoord, formatLength, formatNumber, parseNumber } from "../src/format";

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

describe("parseNumber", () => {
  it("reads the locale's decimal separator", () => {
    expect(parseNumber("1,5", "de-DE")).toBe(1.5);
    expect(parseNumber("1.5", "en-US")).toBe(1.5);
    expect(parseNumber("-0,25", "de-DE")).toBe(-0.25);
    expect(parseNumber(" 3 ", "en-US")).toBe(3);
    expect(parseNumber("−2", "sv-SE")).toBe(-2);
  });

  it("strips correctly placed group separators", () => {
    expect(parseNumber("1,000", "en-US")).toBe(1000);
    expect(parseNumber("1.234,5", "de-DE")).toBe(1234.5);
  });

  it("rejects trailing garbage and misplaced separators", () => {
    expect(parseNumber("12abc", "en-US")).toBeNaN();
    expect(parseNumber("", "en-US")).toBeNaN();
    expect(parseNumber("1.5", "de-DE")).toBeNaN(); // a German group dot, not a decimal point
    expect(parseNumber("1,2,3", "en-US")).toBeNaN();
  });

  it("round-trips what formatNumber writes", () => {
    for (const lang of ["de-DE", "en-US"]) {
      expect(parseNumber(formatNumber(-12345.67, 2, lang), lang)).toBe(-12345.67);
    }
  });
});
