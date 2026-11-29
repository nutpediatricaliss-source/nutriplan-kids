import { useState } from "react";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { CalendarDays, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import BiochemicalStateControl from "./BiochemicalStateControl";
import BiochemicalParameterInput from "./BiochemicalParameterInput";
import { emptyResult, parameterKey, parameterSuggestions, resultPayload, type ResultDraft, type Parameter, type BiochemicalState } from "@/lib/biochemicals";
import type { BiochemicalResult } from "@/hooks/useBiochemicals";

type DraftRow = ResultDraft & { key: string };
const makeRow = (value: ResultDraft = emptyResult()): DraftRow => ({ ...value, key: crypto.randomUUID() });
export default function BiochemicalResultsDialog({ patientId, userId, initialDate, editing, suggestions, onClose, onSaved, onDelete }: {
  patientId: string; userId: string; initialDate: string; editing: BiochemicalResult | null; suggestions: Parameter[];
  onClose: () => void; onSaved: () => void; onDelete: (result: BiochemicalResult) => void;
}) {
  const [date, setDate] = useState(initialDate);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [rows, setRows] = useState<DraftRow[]>(() => [makeRow(editing ? {
    parametro: editing.parametro, valor: editing.valor, unidad: editing.unidad, rango: editing.rango,
    estado: editing.estado as BiochemicalState | null, nota: editing.nota ?? "",
  } : emptyResult())]);
  const options = parameterSuggestions([...suggestions, ...rows]);
  const patch = (key: string, value: Partial<ResultDraft>) => setRows((current) => current.map((row) => row.key === key ? { ...row, ...value } : row));
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!date || rows.some((r) => !r.parametro.trim() || !r.valor.trim())) { toast.error("Completa la fecha, el parámetro y el valor de cada fila."); return; }
    setSaving(true);
    try {
      if (editing) {
        const row = rows[0];
        if (!row) return;
        const { data, error } = await supabase.from("bioquimicos").update({ ...resultPayload(row), fecha: date })
          .eq("id", editing.id).eq("user_id", userId).eq("paciente_id", patientId).select("id").single();
        if (error || !data) throw error ?? new Error("Result unavailable");
      } else {
        const { error } = await supabase.from("bioquimicos").insert(rows.map((row) => ({ ...resultPayload(row), fecha: date, user_id: userId, paciente_id: patientId })));
        if (error) throw error;
      }
      toast.success(editing ? "Resultado actualizado" : "Resultados registrados");
      onSaved(); onClose();
    } catch { toast.error("No se pudieron guardar los resultados. Intenta nuevamente."); }
    finally { setSaving(false); }
  };
  return <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
    <DialogContent className="max-h-[90vh] w-[calc(100%-2rem)] max-w-5xl overflow-y-auto rounded-2xl">
      <DialogHeader><DialogTitle>{editing ? "Editar resultado" : "Registrar resultados"}</DialogTitle></DialogHeader>
      <form onSubmit={save} className="space-y-4">
        <div className="space-y-1">
          <Label>Fecha de toma</Label>
          <Popover open={calendarOpen} onOpenChange={setCalendarOpen}><PopoverTrigger asChild>
            <Button type="button" variant="outline" aria-label="Fecha de toma" className="flex h-9 justify-start gap-2"><CalendarDays className="h-4 w-4" />{format(parseISO(date), "d MMM yyyy", { locale: es })}</Button>
          </PopoverTrigger><PopoverContent align="start" className="w-auto p-0">
            <Calendar mode="single" selected={parseISO(date)} onSelect={(day) => { if (day) { setDate(format(day, "yyyy-MM-dd")); setCalendarOpen(false); } }} initialFocus locale={es} className="pointer-events-auto p-3" />
          </PopoverContent></Popover>
        </div>
        <fieldset disabled={saving} className="space-y-3">
          {rows.map((row, index) => <div key={row.key} className="grid items-start gap-2 border-b pb-3 sm:grid-cols-2 lg:grid-cols-[minmax(180px,2fr)_minmax(80px,1fr)_minmax(80px,1fr)_minmax(100px,1fr)_110px_minmax(110px,1fr)_32px]">
            <div className="min-w-0 space-y-1"><Label className="text-xs" htmlFor={`param-${row.key}`}>Parámetro {index + 1}</Label>
              <BiochemicalParameterInput id={`param-${row.key}`} value={row.parametro} suggestions={options} onChange={(parametro) => {
                const match = options.find((s) => parameterKey(s.parametro) === parameterKey(parametro));
                patch(row.key, { parametro, ...(!row.unidad && match ? { unidad: match.unidad } : {}) });
              }} onSelect={(s) => patch(row.key, { parametro: s.parametro, unidad: s.unidad })} />
            </div>
            {([['valor', 'Valor'], ['unidad', 'Unidad'], ['rango', 'Rango']] as const).map(([field, label]) => <div key={field} className="min-w-0 space-y-1">
              <Label className="text-xs" htmlFor={`${field}-${row.key}`}>{label} {index + 1}</Label>
              <Input id={`${field}-${row.key}`} required={field === 'valor'} value={row[field]} className="h-8" onChange={(e) => patch(row.key, { [field]: e.target.value })} />
            </div>)}
            <div className="space-y-1"><Label className="text-xs">Estado</Label><BiochemicalStateControl value={row.estado} onChange={(estado) => patch(row.key, { estado })} /></div>
            <div className="min-w-0 space-y-1"><Label className="text-xs" htmlFor={`nota-${row.key}`}>Nota {index + 1}</Label><Input id={`nota-${row.key}`} className="h-8" value={row.nota} onChange={(e) => patch(row.key, { nota: e.target.value })} /></div>
            {!editing && <Button variant="ghost" type="button" size="icon" aria-label={`Quitar parámetro ${index + 1}`} title="Quitar parámetro" disabled={rows.length === 1} className="h-8 w-8 lg:mt-5" onClick={() => setRows((current) => current.filter((r) => r.key !== row.key))}><Trash2 className="h-4 w-4" /></Button>}
          </div>)}
        </fieldset>
        {!editing && <Button type="button" variant="outline" size="sm" disabled={saving} onClick={() => setRows((current) => [...current, makeRow()])}><Plus className="mr-1.5 h-4 w-4" />Agregar parámetro</Button>}
        <DialogFooter className="gap-2">
          {editing && <Button type="button" variant="outline" disabled={saving} className="mr-auto text-destructive" onClick={() => onDelete(editing)}><Trash2 className="mr-1.5 h-4 w-4" />Eliminar resultado</Button>}
          <Button variant="outline" type="button" disabled={saving} onClick={onClose}>Cancelar</Button>
          <Button type="submit" disabled={saving}><Save className="mr-1.5 h-4 w-4" />{saving ? "Guardando…" : "Guardar resultados"}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}
