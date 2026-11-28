import { CalendarPlus, MessageCircle } from "lucide-react";
import type { PendingFollowUp } from "@/lib/dashboardFollowUp";
import { followUpWhatsappUrl } from "@/lib/dashboardFollowUp";
import { formatAgendaDay } from "@/lib/agenda";
import { edadLegible } from "@/lib/nutritionCalc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export default function DashboardPendingPanel({ pending, days, onDaysChange, onSchedule, loading, error, onRetry }: {
  pending: PendingFollowUp[];
  days: number;
  onDaysChange: (days: number) => void;
  onSchedule: (patient: PendingFollowUp["patient"]) => void;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}) {
  return <Card className="pending-band band-butter rounded-2xl">
    <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0 px-4 py-3">
      <CardTitle className="text-base">Pendientes de agendar</CardTitle>
      <Select value={String(days)} onValueChange={(value) => onDaysChange(Number(value))}>
        <SelectTrigger aria-label="Días desde la última consulta" className="h-8 w-28 rounded-xl text-xs"><SelectValue /></SelectTrigger>
        <SelectContent>{[15, 30, 45, 60].map((value) => <SelectItem key={value} value={String(value)}>{value} días</SelectItem>)}</SelectContent>
      </Select>
    </CardHeader>
    <CardContent className="space-y-2 px-4 pb-3">
      {loading ? <p className="py-3 text-sm text-muted-foreground">Buscando pacientes…</p> : error ? <div className="space-y-2"><p className="text-sm text-destructive">No se pudieron cargar los pendientes.</p><Button variant="outline" size="sm" onClick={onRetry}>Reintentar</Button></div> :
        pending.length ? pending.map(({ patient, lastConsultation, daysSince }) => {
          const whatsapp = followUpWhatsappUrl(patient.nombre, patient.contacto_celular);
          return <article key={patient.id} className="space-y-2 rounded-xl border bg-muted/20 p-3">
            <div className="min-w-0">
              <p className="break-words text-sm font-semibold">{patient.nombre}</p>
              <p className="text-xs text-muted-foreground">{edadLegible(patient.fecha_nacimiento)}</p>
              <p className="mt-1 text-xs text-muted-foreground">Última consulta: {formatAgendaDay(lastConsultation, { day: "numeric", month: "short", year: "numeric" })} · hace {daysSince} días</p>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" className="h-8 flex-1 rounded-xl text-xs" onClick={() => onSchedule(patient)}><CalendarPlus className="mr-1 h-3.5 w-3.5" />Agendar cita</Button>
              <Tooltip><TooltipTrigger asChild>{whatsapp ? <Button asChild size="icon" variant="outline" className="h-8 w-8 shrink-0 rounded-xl">
                <a href={whatsapp} target="_blank" rel="noopener noreferrer" aria-label={`Enviar WhatsApp a ${patient.nombre}`}><MessageCircle className="h-4 w-4" /></a>
              </Button> : <span><Button disabled size="icon" variant="outline" className="h-8 w-8 rounded-xl" aria-label={`Sin celular de contacto para ${patient.nombre}`}><MessageCircle className="h-4 w-4" /></Button></span>}</TooltipTrigger>
                <TooltipContent>{whatsapp ? "Abrir WhatsApp" : "Sin celular de contacto"}</TooltipContent></Tooltip>
            </div>
          </article>;
        }) : <p className="py-3 text-sm text-muted-foreground">No hay pacientes pendientes de agendar.</p>}
    </CardContent>
  </Card>;
}
