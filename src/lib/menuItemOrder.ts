import type { PlanItem } from "./types";

export type MenuDrop = { meal: string; beforeId: string | null };
export type OrderPatch = Pick<PlanItem, "id" | "orden" | "tiempo_comida">;

export function orderedMenuItems(items: PlanItem[]) {
  return [...items].sort((a, b) => a.orden - b.orden || a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
}

export function moveMenuItem(items: PlanItem[], itemId: string, day: number, drop: MenuDrop): PlanItem[] {
  const source = items.find((item) => item.id === itemId && item.dia === day);
  if (!source) return items;
  const target = orderedMenuItems(items.filter((item) => item.dia === day && item.tiempo_comida === drop.meal && item.id !== itemId));
  const index = drop.beforeId === null ? target.length : target.findIndex((item) => item.id === drop.beforeId);
  if (index < 0) return items;
  target.splice(index, 0, { ...source, tiempo_comida: drop.meal });
  const patches: OrderPatch[] = target.map((item, orden) => ({ id: item.id, orden, tiempo_comida: drop.meal }));
  if (source.tiempo_comida !== drop.meal) {
    patches.push(...orderedMenuItems(items.filter((item) => item.dia === day && item.tiempo_comida === source.tiempo_comida && item.id !== itemId))
      .map((item, orden) => ({ id: item.id, orden, tiempo_comida: source.tiempo_comida })));
  }
  return applyOrderPatches(items, patches);
}

export function applyOrderPatches(items: PlanItem[], patches: OrderPatch[]) {
  const byId = new Map(patches.map((patch) => [patch.id, patch]));
  return orderedMenuItems(items.map((item) => ({ ...item, ...byId.get(item.id) })));
}