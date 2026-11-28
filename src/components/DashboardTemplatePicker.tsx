import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { BookmarkCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { createMenuPlanFromTemplate } from "@/lib/menuActions";
import type { PlanMenu } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export default function DashboardTemplatePicker({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [creatingId, setCreatingId] = useState<string | null>(null);
  const templatesQuery = useQuery({
    queryKey: ["dashboard-templates", user?.id],
    enabled: Boolean(user && open),
    queryFn: async () => {
      if (!user) return [] as PlanMenu[];
      const rows: PlanMenu[] = [];
      for (let offset = 0; ; offset += 1000) {
        const { data, error } = await supabase.from("planes_menu").select("*").eq("user_id", user.id)
          .eq("es_plantilla", true).order("nombre_paciente").order("id").range(offset, offset + 999);
        if (error) throw error;
        rows.push(...data);
        if (data.length < 1000) return rows;
      }
    },
  });

  const choose = async (template: PlanMenu) => {
    if (!user || creatingId) return;
    setCreatingId(template.id);
    const { data: newPlan, error } = await createMenuPlanFromTemplate(template, user.id);
    setCreatingId(null);
    if (error || !newPlan) {
      toast.error("Error al crear plan desde plantilla");
      return;
    }
    toast.success("Plan creado desde plantilla");
    onOpenChange(false);
    navigate(`/plan/${newPlan.id}`);
  };

  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-h-[85vh] overflow-y-auto rounded-2xl">
      <DialogHeader><DialogTitle>Usar plantilla</DialogTitle></DialogHeader>
      {templatesQuery.isLoading ? <p className="py-3 text-sm text-muted-foreground">Cargando plantillas…</p> :
        templatesQuery.isError ? <div className="flex flex-wrap items-center gap-3"><p className="text-sm text-destructive">No se pudieron cargar las plantillas.</p><Button variant="outline" onClick={() => void templatesQuery.refetch()}>Reintentar</Button></div> :
        templatesQuery.data?.length ? <div className="space-y-2">{templatesQuery.data.map((template) => <Button key={template.id} variant="outline" disabled={creatingId !== null}
          className="h-auto w-full justify-start whitespace-normal rounded-xl px-3 py-3 text-left" onClick={() => void choose(template)}>
          <BookmarkCheck className="mr-2 h-4 w-4 shrink-0 text-primary" /><span className="min-w-0"><span className="block break-words font-medium">{template.nombre_paciente}</span><span className="block text-xs text-muted-foreground">{template.dias} días · {(template.tiempos_comida as string[]).length} tiempos</span></span>
        </Button>)}</div> : <p className="py-3 text-sm text-muted-foreground">No tienes plantillas guardadas.</p>}
    </DialogContent>
  </Dialog>;
}
