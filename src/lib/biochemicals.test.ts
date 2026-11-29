import { describe, expect, it } from "vitest";
import { INITIAL_PARAMETERS, comparisonRows, parameterSuggestions, resultPayload, toggleResultState, emptyResult } from "./biochemicals";

describe("manual biochemical results", () => {
  it("preserves text values, free ranges and an unset state without calculations", () => {
    expect(resultPayload({ ...emptyResult(), parametro: "Ferritina", valor: "<5", rango: "12 - 15", unidad: "ng/mL" })).toEqual({ parametro: "Ferritina", valor: "<5", rango: "12 - 15", unidad: "ng/mL", estado: null, nota: null });
  });
  it("keeps states exclusive and deselectable", () => {
    expect(toggleResultState("bajo", "normal")).toBe("normal");
    expect(toggleResultState("normal", "alto")).toBe("alto");
    expect(toggleResultState("alto", "alto")).toBeNull();
  });
  it("orders initial parameters first, custom names alphabetically and dates newest first", () => {
    const result = comparisonRows([
      { parametro: "Urea", unidad: "mg/dL", fecha: "2026-01-10" },
      { parametro: "Zeta", unidad: "", fecha: "2026-03-01" },
      { parametro: "Hemoglobina", unidad: "g/dL", fecha: "2026-01-10" },
      { parametro: "Alfa", unidad: "", fecha: "2026-02-01" },
    ]);
    expect(result.parameters).toEqual(["Hemoglobina", "Urea", "Alfa", "Zeta"]);
    expect(result.dates).toEqual(["2026-03-01", "2026-02-01", "2026-01-10"]);
  });
  it("provides all 25 initial parameters with the specified editable units", () => {
    expect(INITIAL_PARAMETERS).toHaveLength(25);
    expect(INITIAL_PARAMETERS[0]).toEqual(["Hemoglobina", "g/dL"]);
    expect(INITIAL_PARAMETERS[11]).toEqual(["Insulina", "µUI/mL"]);
    expect(INITIAL_PARAMETERS[24]).toEqual(["Urea", "mg/dL"]);
  });
  it("offers custom parameters immediately and deduplicates case and accents", () => {
    const options = parameterSuggestions([{ parametro: "hierro SERICO", unidad: "other" }, { parametro: "Magnesio", unidad: "mg/dL" }]);
    expect(options).toHaveLength(26);
    expect(options.find((r) => r.parametro === "Hierro sérico")?.unidad).toBe("µg/dL");
    expect(options[25]).toEqual({ parametro: "Magnesio", unidad: "mg/dL" });
  });
});