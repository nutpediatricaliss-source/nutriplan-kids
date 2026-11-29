import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import type { Database } from "@/integrations/supabase/types";
const sessionFile = process.env.BIOCHEMICALS_TEST_SESSION_FILE;
describe.skipIf(!sessionFile)("biochemical database access", () => {
  it("keeps results private, rejects forged owners and invalid states, appends same-date results and cascades on patient deletion", async () => {
    if (!sessionFile) return;
    const { session } = JSON.parse(readFileSync(sessionFile, "utf8"));
    const url = import.meta.env.VITE_SUPABASE_URL;
    const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    const client = createClient<Database>(url, key, { global: { headers: { Authorization: `Bearer ${session.access_token}` } }, auth: { persistSession: false, autoRefreshToken: false } });
    const anonymous = createClient<Database>(url, key, { auth: { persistSession: false } });
    const { data: identity } = await client.auth.getUser(session.access_token);
    if (!identity.user) throw new Error("Session required");
    const { data: patient, error } = await client.from("pacientes").insert({ user_id: identity.user.id, nombre: "Prueba bioquímicos temporal", fecha_nacimiento: "2020-01-01" }).select("id").single();
    if (error || !patient) throw new Error("Temporary patient unavailable");
    try {
      const payload = { user_id: identity.user.id, paciente_id: patient.id, fecha: "2026-11-28", parametro: "Ferritina", valor: "<5", rango: "12 - 15", unidad: "ng/mL" };
      const { data: row, error: insertError } = await client.from("bioquimicos").insert(payload).select().single();
      expect(insertError).toBeNull();
      expect(row?.valor).toBe("<5");
      expect(row?.estado).toBeNull();
      const { error: forged } = await client.from("bioquimicos").insert({ ...payload, user_id: crypto.randomUUID() });
      expect(Boolean(forged)).toBe(true);
      const { error: invalid } = await client.from("bioquimicos").insert({ ...payload, estado: "calculado" });
      expect(Boolean(invalid)).toBe(true);
      const { data: publicRows } = await anonymous.from("bioquimicos").select("id").eq("paciente_id", patient.id);
      expect(publicRows ?? []).toEqual([]);
      const { error: appendError } = await client.from("bioquimicos").insert({ ...payload, parametro: "Hemoglobina", valor: "13", estado: "normal" });
      expect(appendError).toBeNull();
      const { data: rows } = await client.from("bioquimicos").select("id,fecha").eq("paciente_id", patient.id);
      expect(rows).toHaveLength(2);
      expect(rows?.map((r) => r.fecha)).toEqual(["2026-11-28", "2026-11-28"]);
    } finally {
      const { error: deleteError } = await client.from("pacientes").delete().eq("id", patient.id);
      expect(deleteError).toBeNull();
      const { data: remaining } = await client.from("bioquimicos").select("id").eq("paciente_id", patient.id);
      expect(remaining).toEqual([]);
    }
  }, 30000);
});
