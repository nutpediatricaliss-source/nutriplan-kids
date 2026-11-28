import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import type { FollowUpAppointment, FollowUpConsultation, FollowUpPatient } from "@/lib/dashboardFollowUp";

export function useDashboardFollowUp(today: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["dashboard-follow-up", user?.id, today],
    enabled: Boolean(user),
    queryFn: async () => {
      if (!user) return { patients: [] as FollowUpPatient[], consultations: [] as FollowUpConsultation[], appointments: [] as FollowUpAppointment[] };
      const loadPatients = async () => {
        const rows: FollowUpPatient[] = [];
        for (let offset = 0; ; offset += 1000) {
          const { data, error } = await supabase.from("pacientes").select("id,nombre,fecha_nacimiento,contacto_celular")
            .eq("user_id", user.id).order("id").range(offset, offset + 999);
          if (error) throw error;
          rows.push(...data);
          if (data.length < 1000) return rows;
        }
      };
      const loadConsultations = async () => {
        const rows: FollowUpConsultation[] = [];
        for (let offset = 0; ; offset += 1000) {
          const { data, error } = await supabase.from("consultas").select("paciente_id,fecha,pacientes!inner(user_id)")
            .eq("pacientes.user_id", user.id).order("id").range(offset, offset + 999);
          if (error) throw error;
          rows.push(...data);
          if (data.length < 1000) return rows;
        }
      };
      const loadAppointments = async () => {
        const rows: FollowUpAppointment[] = [];
        for (let offset = 0; ; offset += 1000) {
          const { data, error } = await supabase.from("citas").select("paciente_id,fecha,estado")
            .eq("user_id", user.id).gte("fecha", today).order("id").range(offset, offset + 999);
          if (error) throw error;
          rows.push(...data);
          if (data.length < 1000) return rows;
        }
      };
      const [patients, consultations, appointments] = await Promise.all([loadPatients(), loadConsultations(), loadAppointments()]);
      return { patients, consultations, appointments };
    },
    refetchInterval: 60000,
  });
}
