import { supabase } from "@/integrations/supabase/client";
import type { PlanMenu } from "@/lib/types";

export async function createMenuPlan(userId: string) {
  return supabase.from("planes_menu").insert({
    user_id: userId,
    nombre_paciente: "Nuevo Paciente",
    dias: 14,
    tiempos_comida: ["Desayuno", "Colación AM", "Comida", "Colación PM", "Cena"],
  }).select().single();
}

export async function createMenuPlanFromTemplate(template: PlanMenu, userId: string) {
  const { data: newPlan, error } = await supabase.from("planes_menu").insert({
    user_id: userId,
    nombre_paciente: "Nuevo Paciente",
    dias: template.dias,
    tiempos_comida: template.tiempos_comida,
    pautas_extra: template.pautas_extra,
    generalidades: template.generalidades,
    snacks_colaciones: template.snacks_colaciones,
    recomendaciones: template.recomendaciones,
    mensaje_agradecimiento: template.mensaje_agradecimiento,
    estilo_pdf: template.estilo_pdf,
  }).select().single();

  if (error || !newPlan) return { data: null, error };

  const { data: items } = await supabase.from("plan_items").select("*").eq("plan_id", template.id);
  if (items && items.length > 0) {
    await supabase.from("plan_items").insert(items.map(({ id, created_at, ...item }) => ({
      ...item,
      plan_id: newPlan.id,
    })));
  }
  return { data: newPlan, error: null };
}
