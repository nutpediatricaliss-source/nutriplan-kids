// Presentation only: never used in appointment state or nutritional calculations.
export function appointmentAccent(type: string, state: string, consultation = false) {
  const typeClass = appointmentTypeAccent(type);
  if (consultation || state === "realizada") return `${typeClass} agenda-event agenda-completed`;
  return `${typeClass} agenda-event${state === "cancelada" ? " agenda-cancelled" : ""}`;
}

export function appointmentTypeAccent(type: string) {
  return ({ consulta_inicial: "agenda-type-initial", seguimiento: "agenda-type-followup", control: "agenda-type-control", otra: "agenda-type-other" } as Record<string, string>)[type] ?? "agenda-type-other";
}

export function mealAccent(name: string) {
  const normalized = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
  if (normalized === "desayuno") return "meal-peach";
  if (normalized === "almuerzo" || normalized === "comida") return "meal-sage";
  if (normalized === "cena") return "meal-blue";
  if (/colacion|snack/.test(normalized)) return "meal-butter";
  return "meal-sand";
}