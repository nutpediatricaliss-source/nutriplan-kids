import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import type { Database } from "@/integrations/supabase/types";

const sessionFile = process.env.MENU_ORDER_TEST_SESSION_FILE;
describe.skipIf(!sessionFile)("saved menu ordering", () => {
  it("saves only meal/order atomically, rejects other days and requires an owned plan", async () => {
    if (!sessionFile) return;
    const { session } = JSON.parse(readFileSync(sessionFile, "utf8"));
    const url = import.meta.env.VITE_SUPABASE_URL;
    const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    const client = createClient<Database>(url, key, { global: { headers: { Authorization: `Bearer ${session.access_token}` } }, auth: { persistSession: false, autoRefreshToken: false } });
    const anonymous = createClient<Database>(url, key, { auth: { persistSession: false } });
    const { data: identity } = await client.auth.getUser(session.access_token);
    if (!identity.user) throw new Error("Test session required");
    const { data: plan, error } = await client.from("planes_menu").insert({ user_id: identity.user.id, nombre_paciente: "Prueba temporal de orden", tiempos_comida: ["Desayuno", "Comida", "Cena"] }).select().single();
    if (error || !plan) throw new Error("Could not create test plan");
    try {
      const { data: items, error: itemError } = await client.from("plan_items").insert([0, 1, 2].map((n) => ({ plan_id: plan.id, dia: n === 2 ? 2 : 1, tiempo_comida: "Desayuno", orden: n, tipo: "personalizado", item_id: crypto.randomUUID(), porcion: "1/2", nota_menu: "Conservar", marca: "blw", incluir_detalle_pdf: false }))).select();
      if (itemError || !items || items.length !== 3) throw new Error("Could not create test items");
      const [a, b, otherDay] = items;
      if (!a || !b || !otherDay) throw new Error("Test items missing");
      const call = (itemId: string, meal: string, beforeId?: string) => client.rpc("move_menu_item", { _plan_id: plan.id, _item_id: itemId, _day: 1, _meal: meal, _before_id: beforeId });
      expect((await call(a.id, "Comida")).error).toBeNull();
      expect((await call(b.id, "Comida", a.id)).error).toBeNull();
      const { data: saved } = await client.from("plan_items").select().eq("plan_id", plan.id).order("orden");
      expect(saved?.filter((i) => i.dia === 1).map((i) => i.id)).toEqual([b.id, a.id]);
      expect(saved?.find((i) => i.id === a.id)).toEqual({ ...a, tiempo_comida: "Comida", orden: 1 });
      expect(saved?.find((i) => i.id === otherDay.id)).toEqual(otherDay);
      expect((await call(otherDay.id, "Comida")).error).not.toBeNull();
      expect((await call(a.id, "Desayuno", otherDay.id)).error).not.toBeNull();
      expect((await call(a.id, "Tiempo inexistente")).error).not.toBeNull();
      expect((await client.rpc("move_menu_item", { _plan_id: crypto.randomUUID(), _item_id: a.id, _day: 1, _meal: "Cena" })).error).not.toBeNull();
      expect((await anonymous.rpc("move_menu_item", { _plan_id: plan.id, _item_id: a.id, _day: 1, _meal: "Cena" })).error).not.toBeNull();
      const { data: unchanged } = await client.from("plan_items").select().eq("plan_id", plan.id).order("orden");
      expect(unchanged).toEqual(saved);
    } finally {
      const { error: cleanup } = await client.from("planes_menu").delete().eq("id", plan.id);
      if (cleanup) throw new Error("Could not remove test plan");
    }
  }, 30000);
});