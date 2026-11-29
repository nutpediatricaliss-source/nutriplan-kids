import { useState } from "react";
import { Plus, FlaskConical } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { useBiochemicals, type BiochemicalResult } from "@/hooks/useBiochemicals";
import { comparisonRows, parameterKey } from "@/lib/biochemicals";
import { ecuadorToday, formatAgendaDay } from "@/lib/agenda";
import BiochemicalResultsDialog from "./BiochemicalResultsDialog";
import { ResultStateIcon } from "./BiochemicalStateControl";
export default function PatientBiochemicals({ patientId }: { patientId: string }) {
  const { results, suggestions, user } = useBiochemicals(patientId);
  const [dialog, setDialog] = useState<{ date: string; editing: BiochemicalResult | null } | null>(null);
  const [toDelete, setToDelete] = useState<BiochemicalResult | null>(null);
  const [deleting, setDeleting] = useState(false);
  const rows = results.data ?? [];
  const comparison = comparisonRows(rows);
  const cells = new Map<string, BiochemicalResult[]>();
  for (const row of rows) { const key = `${parameterKey(row.parametro)}/${row.fecha}`; cells.set(key, [...(cells.get(key) ?? []), row]); }
  const refresh = () => { void results.refetch(); void suggestions.refetch(); };
  const remove = async () => {
    if (!toDelete || !user) return;
    setDeleting(true);
    const { data, error } = await supabase.from("bioquimicos").delete().eq("id", toDelete.id).eq("user_id", user.id).eq("paciente_id", patientId).select("id").single();
    setDeleting(false);
    if (error || !data) { toast.error("No se pudo eliminar el resultado"); return; }
    toast.success("Resultado eliminado"); setToDelete(null); setDialog(null); refresh();
  };
  return <section className="min-w-0 space-y-4" aria-label="Resultados bioquímicos">
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 text-lg font-semibold"><FlaskConical className="h-5 w-5 text-primary" />Bioquímicos</h2>
      <Button size="sm" disabled={!user} onClick={() => setDialog({ date: ecuadorToday(), editing: null })}><Plus className="mr-1.5 h-4 w-4" />Registrar resultados</Button>
    </div>
    {results.isLoading ? <p className="text-sm text-muted-foreground">Cargando resultados…</p> : results.isError ? <div role="alert" className="space-y-2"><p className="text-sm text-destructive">No se pudieron cargar los resultados.</p><Button variant="outline" size="sm" onClick={() => void results.refetch()}>Reintentar</Button></div> : rows.length === 0 ?
      <p className="py-8 text-center text-sm text-muted-foreground">Aún no hay resultados. Registra el primero.</p> :
      <div className="max-w-full overflow-x-auto rounded-lg border bg-card">
        <table className="w-full border-collapse text-sm" aria-label="Comparativa de resultados bioquímicos">
          <thead><tr className="border-b bg-muted"><th scope="col" className="sticky left-0 z-20 min-w-[160px] bg-muted px-3 py-3 text-left font-semibold">Parámetro</th>
            {comparison.dates.map((date) => <th key={date} scope="col" className="min-w-[180px] px-3 py-2 text-left"><div className="whitespace-nowrap font-semibold">{formatAgendaDay(date, { day: "2-digit", month: "short", year: "numeric" })}</div>
              <Button variant="ghost" size="sm" className="mt-1 h-7 gap-1 px-0 text-xs text-primary" aria-label={`Agregar resultado del ${date}`} onClick={() => setDialog({ date, editing: null })}><Plus className="h-3.5 w-3.5" />Agregar resultado</Button>
            </th>)}
          </tr></thead>
          <tbody>{comparison.parameters.map((parameter) => <tr key={parameterKey(parameter)} className="border-b last:border-b-0"><th scope="row" className="sticky left-0 z-10 max-w-[200px] border-r bg-card px-3 py-3 text-left font-medium">{parameter}</th>
            {comparison.dates.map((date) => <td key={date} className="px-2 py-2 align-top">
              {(cells.get(`${parameterKey(parameter)}/${date}`) ?? []).map((row) => <Button key={row.id} variant="ghost" className="h-auto w-full flex-col items-start gap-1 whitespace-normal px-2 py-2 text-left font-normal"
                aria-label={`Editar ${row.parametro} del ${row.fecha}`} onClick={() => setDialog({ date: row.fecha, editing: row })}>
                <span className="flex w-full flex-wrap items-center gap-1.5"><span className="font-semibold">{row.valor}</span><span className="text-xs text-muted-foreground">{row.unidad}</span><ResultStateIcon state={row.estado} /></span>
                {row.rango && <span className="text-xs text-muted-foreground">{row.rango}</span>}
                {row.nota && <span className="whitespace-pre-wrap text-xs text-muted-foreground">{row.nota}</span>}
              </Button>)}
              {!cells.has(`${parameterKey(parameter)}/${date}`) && <span className="px-2 text-muted-foreground">—</span>}
            </td>)}
          </tr>)}</tbody>
        </table>
      </div>}
    {suggestions.isError && <p className="text-xs text-destructive">No se pudieron cargar los parámetros anteriores. Puedes escribirlos manualmente.</p>}
    {dialog && user && <BiochemicalResultsDialog patientId={patientId} userId={user.id} initialDate={dialog.date} editing={dialog.editing}
      suggestions={suggestions.data ?? []} onClose={() => setDialog(null)} onSaved={refresh} onDelete={setToDelete} />}
    <AlertDialog open={Boolean(toDelete)} onOpenChange={(open) => { if (!open && !deleting) setToDelete(null); }}><AlertDialogContent>
      <AlertDialogHeader><AlertDialogTitle>¿Eliminar este resultado?</AlertDialogTitle><AlertDialogDescription>{toDelete?.parametro} · {toDelete?.fecha}. Esta acción no se puede deshacer.</AlertDialogDescription></AlertDialogHeader>
      <AlertDialogFooter><AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel><Button variant="destructive" disabled={deleting} onClick={remove}>{deleting ? "Eliminando…" : "Eliminar"}</Button></AlertDialogFooter>
    </AlertDialogContent></AlertDialog>
  </section>;
}
