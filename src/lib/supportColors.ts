// Presentation only: never used in appointment state or nutritional calculations.
export function appointmentAccent(type: string, state: string, consultation = false) {
  if (state === "cancelada") return "support-rose line-through";
  if (consultation || state !== "programada") return "support-sand support-completed";
  return ({ consulta_inicial: "bg-primary text-primary-foreground", seguimiento: "support-sage", control: "support-blue", otra: "support-sand" } as Record<string, string>)[type] ?? "support-sand";
}

export function mealAccent(name: string) {
  const normalized = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
  if (normalized === "desayuno") return "meal-peach";
  if (normalized === "almuerzo" || normalized === "comida") return "meal-sage";
  if (normalized === "cena") return "meal-blue";
  if (/colacion|snack/.test(normalized)) return "meal-butter";
  return "meal-sand";
}