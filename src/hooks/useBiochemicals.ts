import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import type { Tables } from "@/integrations/supabase/types";
import { parameterSuggestions, type Parameter } from "@/lib/biochemicals";
export type BiochemicalResult = Tables<"bioquimicos">;
export function useBiochemicals(patientId: string) {
  const { user } = useAuth();
  const results = useQuery({
    queryKey: ["biochemicals", user?.id, patientId], enabled: Boolean(user && patientId),
    queryFn: async () => {
      if (!user) return [];
      const rows: BiochemicalResult[] = [];
      for (let offset = 0; ; offset += 1000) {
        const { data, error } = await supabase.from("bioquimicos").select("*").eq("user_id", user.id).eq("paciente_id", patientId)
          .order("fecha", { ascending: false }).order("created_at", { ascending: false }).order("id").range(offset, offset + 999);
        if (error) throw error;
        rows.push(...(data ?? []));
        if (!data || data.length < 1000) break;
      }
      return rows;
    },
  });
  const suggestions = useQuery({
    queryKey: ["biochemical-parameters", user?.id], enabled: Boolean(user),
    queryFn: async () => {
      if (!user) return parameterSuggestions([]);
      const rows: Parameter[] = [];
      for (let offset = 0; ; offset += 1000) {
        const { data, error } = await supabase.from("bioquimicos").select("parametro,unidad").eq("user_id", user.id)
          .order("created_at", { ascending: false }).order("id").range(offset, offset + 999);
        if (error) throw error;
        rows.push(...(data ?? []));
        if (!data || data.length < 1000) break;
      }
      return parameterSuggestions(rows);
    },
  });
  return { results, suggestions, user };
}
