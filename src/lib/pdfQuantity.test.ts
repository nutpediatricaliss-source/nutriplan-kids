import { describe, expect, it } from "vitest";
import { formatPdfAmount, pdfQuantity } from "./pdfQuantity";

describe("PDF base portion quantities", () => {
  it("multiplies 0.25 taza by 4", () => expect(pdfQuantity("0.25 taza", "4")).toBe("1 taza"));
  it("multiplies 30 gramos by 2.5 and abbreviates grams", () => expect(pdfQuantity("30 gramos", "2.5")).toBe("75 g"));
  it("prints a half cup for one base portion", () => expect(pdfQuantity("0.5 taza", "1")).toBe("½ taza"));
  it("rounds 0.3333 pieza times 3 to one piece", () => expect(pdfQuantity("0.3333 pieza", "3")).toBe("1 pieza"));
  it.each([[0.25, "¼"], [1 / 3, "⅓"], [0.5, "½"], [2 / 3, "⅔"], [0.75, "¾"], [1.5, "1 ½"], [0.9999, "1"]])("formats %s as %s", (value, text) => expect(formatPdfAmount(Number(value))).toBe(text));
  it.each(["", " ", null, undefined])("uses the macro fallback of one for empty portions %s", (value) => expect(pdfQuantity("30 gramos", value)).toBe("30 g"));
  it("applies a recipe base portion", () => expect(pdfQuantity("½ taza", "3")).toBe("1 ½ taza"));
  it("preserves custom text with no base", () => expect(pdfQuantity(null, "al gusto")).toBe("al gusto"));
  it("does not invent quantities for custom items with empty portions", () => expect(pdfQuantity(null, "")).toBe(""));
  it("reads decimal comma bases", () => expect(pdfQuantity("0,25 taza", "4")).toBe("1 taza"));
  it("reads ordinary base fractions", () => expect(pdfQuantity("1/3 pieza", "3")).toBe("1 pieza"));
  it("reads mixed base fractions", () => expect(pdfQuantity("1 1/2 taza", "2")).toBe("3 taza"));
  it("matches the macro multiplier for fractional portions", () => expect(pdfQuantity("30 g", "1/2")).toBe("15 g"));
});