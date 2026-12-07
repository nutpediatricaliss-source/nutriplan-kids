import { describe, expect, it } from "vitest";
import type { PlanItem } from "./types";
import { applyOrderPatches, moveMenuItem, orderedMenuItems } from "./menuItemOrder";

const item = (id: string, meal: string, orden: number, extra: Partial<PlanItem> = {}): PlanItem => ({
  id, plan_id: "plan", dia: 1, tiempo_comida: meal, orden, tipo: "alimento", item_id: id,
  created_at: "2026-12-07", porcion: "2", nota_menu: "Nota conservada", marca: "blw",
  nombre_override: "Nombre", incluir_detalle_pdf: false, ...extra,
});
const ids = (items: PlanItem[], meal: string) => orderedMenuItems(items.filter((i) => i.dia === 1 && i.tiempo_comida === meal)).map((i) => i.id);

describe("movimientos dentro del día", () => {
  it("reordena hacia arriba y abajo en el mismo tiempo", () => {
    const original = [item("a", "Desayuno", 0), item("b", "Desayuno", 1), item("c", "Desayuno", 2)];
    const up = moveMenuItem(original, "c", 1, { meal: "Desayuno", beforeId: "a" });
    expect(ids(up, "Desayuno")).toEqual(["c", "a", "b"]);
    expect(ids(moveMenuItem(up, "c", 1, { meal: "Desayuno", beforeId: null }), "Desayuno")).toEqual(["a", "b", "c"]);
    expect(original.map((i) => i.orden)).toEqual([0, 1, 2]);
  });
  it("inserta en la posición de otro tiempo y renumera ambos", () => {
    const moved = moveMenuItem([item("a", "Desayuno", 5), item("b", "Desayuno", 9), item("c", "Comida", 3)], "a", 1, { meal: "Comida", beforeId: "c" });
    expect(ids(moved, "Comida")).toEqual(["a", "c"]);
    expect(moved.find((i) => i.id === "b")?.orden).toBe(0);
    expect(moved.find((i) => i.id === "c")?.orden).toBe(1);
  });
  for (const tipo of ["alimento", "receta", "personalizado"]) {
    it(`mueve ${tipo} a un tiempo vacío conservando todos sus datos`, () => {
      const original = item("a", "Desayuno", 7, { tipo });
      const moved = moveMenuItem([original], "a", 1, { meal: "Cena", beforeId: null });
      expect(moved).toEqual([{ ...original, tiempo_comida: "Cena", orden: 0 }]);
    });
  }
  it("no mueve entre días ni altera los ítems de otros días", () => {
    const original = [item("a", "Desayuno", 0), item("b", "Cena", 8, { dia: 2 })];
    expect(moveMenuItem(original, "b", 1, { meal: "Desayuno", beforeId: null })).toBe(original);
    expect(moveMenuItem(original, "a", 1, { meal: "Cena", beforeId: "b" })).toBe(original);
    expect(moveMenuItem(original, "a", 1, { meal: "Cena", beforeId: null }).find((i) => i.id === "b")).toEqual(original[1]);
  });
  it("mantiene las cantidades y los totales del día, redistribuyendo cada tiempo", () => {
    const original = [item("a", "Desayuno", 0), item("b", "Cena", 0, { porcion: "3", tipo: "receta" })];
    const moved = moveMenuItem(original, "a", 1, { meal: "Cena", beforeId: null });
    const total = (items: PlanItem[]) => items.reduce((sum, i) => sum + Number(i.porcion) * 100, 0);
    expect(total(moved)).toBe(500);
    expect(total(original)).toBe(500);
    expect(total(moved.filter((i) => i.tiempo_comida === "Desayuno"))).toBe(0);
    expect(total(moved.filter((i) => i.tiempo_comida === "Cena"))).toBe(500);
  });
  it("los resultados del guardado no pisan ediciones de cantidad o nota", () => {
    expect(applyOrderPatches([item("a", "Desayuno", 0, { porcion: "4", nota_menu: "Nota nueva" })], [{ id: "a", tiempo_comida: "Cena", orden: 2 }])[0])
      .toEqual(item("a", "Cena", 2, { porcion: "4", nota_menu: "Nota nueva" }));
  });
});