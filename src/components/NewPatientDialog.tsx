import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useDiagnosisSuggestions } from "@/hooks/useDiagnosisSuggestions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import TagsInput from "@/components/TagsInput";

const emptyForm = () => ({ nombre: "", fecha_nacimiento: "", sexo: "M", diagnosticos: [] as string[] });

export default function NewPatientDialog({ open, onOpenChange, onCreated }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (patientId: string) => void;
}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: suggestions = [], refetch: refreshSuggestions, isError: suggestionsError } = useDiagnosisSuggestions();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const crearPaciente = async () => {
    if (!user) return;
    if (!form.nombre.trim() || !form.fecha_nacimiento) {
      toast.error("Nombre y fecha de nacimiento son obligatorios");
      return;
    }
    setSaving(true);
    const { data, error } = await supabase.from("pacientes").insert({
      user_id: user.id,
      nombre: form.nombre.trim(),
      fecha_nacimiento: form.fecha_nacimiento,
      sexo: form.sexo,
      diagnosticos: form.diagnosticos,
    }).select().single();
    setSaving(false);
    if (error) {
      toast.error("No se pudo crear el paciente");
      return;
    }
    onOpenChange(false);
    setForm(emptyForm());
    void refreshSuggestions();
    toast.success("Paciente creado");
    onCreated?.(data.id);
    navigate(`/pacientes/${data.id}`);
  };

  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl">
      <DialogHeader><DialogTitle>Nuevo paciente</DialogTitle></DialogHeader>
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="nuevo-paciente-nombre">Nombre completo</Label>
          <Input id="nuevo-paciente-nombre" value={form.nombre} onChange={(event) => setForm({ ...form, nombre: event.target.value })} className="rounded-xl" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="nuevo-paciente-nacimiento">Fecha de nacimiento</Label>
            <Input id="nuevo-paciente-nacimiento" type="date" value={form.fecha_nacimiento} onChange={(event) => setForm({ ...form, fecha_nacimiento: event.target.value })} className="rounded-xl" />
          </div>
          <div className="space-y-2">
            <Label>Sexo</Label>
            <Select value={form.sexo} onValueChange={(sexo) => setForm({ ...form, sexo })}>
              <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="M">Masculino</SelectItem><SelectItem value="F">Femenino</SelectItem></SelectContent>
            </Select>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="nuevo-diagnosticos">Diagnóstico (opcional)</Label>
          <TagsInput id="nuevo-diagnosticos" value={form.diagnosticos} suggestions={suggestions} onChange={(diagnosticos) => setForm((current) => ({ ...current, diagnosticos }))} />
          {suggestionsError && <p className="text-sm text-destructive">No se pudieron cargar las sugerencias.</p>}
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={() => onOpenChange(false)} className="rounded-xl">Cancelar</Button>
        <Button onClick={() => void crearPaciente()} disabled={saving} className="rounded-xl">Guardar</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
