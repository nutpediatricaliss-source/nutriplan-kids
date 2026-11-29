export const INITIAL_PARAMETERS = [
  ["Hemoglobina", "g/dL"], ["Hematocrito", "%"], ["Ferritina", "ng/mL"], ["Hierro sérico", "µg/dL"],
  ["Vitamina D 25-OH", "ng/mL"], ["Vitamina B12", "pg/mL"], ["Folato", "ng/mL"], ["Zinc", "µg/dL"],
  ["Calcio", "mg/dL"], ["Fósforo", "mg/dL"], ["Glucosa en ayunas", "mg/dL"], ["Insulina", "µUI/mL"],
  ["HbA1c", "%"], ["Colesterol total", "mg/dL"], ["LDL", "mg/dL"], ["HDL", "mg/dL"],
  ["Triglicéridos", "mg/dL"], ["TSH", "µUI/mL"], ["Albúmina", "g/dL"], ["Proteínas totales", "g/dL"],
  ["PCR", "mg/L"], ["ALT/TGP", "U/L"], ["AST/TGO", "U/L"], ["Creatinina", "mg/dL"], ["Urea", "mg/dL"],
] as const;
export type BiochemicalState = "bajo" | "normal" | "alto";
export type Parameter = { parametro: string; unidad: string };
export type ResultDraft = Parameter & { valor: string; rango: string; estado: BiochemicalState | null; nota: string };
export const parameterKey = (name: string) => name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLocaleLowerCase("es");
export const emptyResult = (): ResultDraft => ({ parametro: "", valor: "", unidad: "", rango: "", estado: null, nota: "" });
export function toggleResultState(current: BiochemicalState | null, next: BiochemicalState) { return current === next ? null : next; }
export function parameterSuggestions(previous: Parameter[]) {
  const unique = new Map<string, Parameter>();
  for (const [parametro, unidad] of INITIAL_PARAMETERS) unique.set(parameterKey(parametro), { parametro, unidad });
  for (const row of previous) {
    const key = parameterKey(row.parametro);
    if (key && !unique.has(key)) unique.set(key, { parametro: row.parametro.trim(), unidad: row.unidad });
  }
  return [...unique.values()];
}
export function comparisonRows<T extends Parameter & { fecha: string }>(results: T[]) {
  const names = new Map<string, string>();
  for (const row of results) names.set(parameterKey(row.parametro), row.parametro);
  const initialKeys = INITIAL_PARAMETERS.map(([name]) => parameterKey(name));
  const known = INITIAL_PARAMETERS.filter(([name]) => names.has(parameterKey(name))).map(([name]) => name);
  const custom = [...names].filter(([key]) => !initialKeys.includes(key)).map(([, name]) => name).sort((a, b) => a.localeCompare(b, "es", { sensitivity: "base" }));
  return { parameters: [...known, ...custom], dates: [...new Set(results.map((r) => r.fecha))].sort().reverse() };
}
export function resultPayload(row: ResultDraft) {
  return { parametro: row.parametro.trim(), valor: row.valor.trim(), unidad: row.unidad.trim(), rango: row.rango.trim(), estado: row.estado, nota: row.nota.trim() || null };
}
