import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import PatientAllergies from "@/components/PatientAllergies";
import NewPatientDialog from "@/components/NewPatientDialog";
import { patientMatches } from "@/lib/diagnosisTags";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Users, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { edadLegible } from "@/lib/nutritionCalc";

type Paciente = {
  id: string;
  nombre: string;
  fecha_nacimiento: string;
  sexo: string;
  diagnostico: string | null;
  diagnosticos: string[];
  notas_generales: string | null;
  representante1_nombre: string | null;
  representante2_nombre: string | null;
  alergias: string[] | null;
};

export default function Pacientes() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [loading, setLoading] = useState(true);
  const [busqueda, setBusqueda] = useState("");
  const [open, setOpen] = useState(false);

  const fetchPacientes = async () => {
    if (!user) return;
    const all: Paciente[] = [];
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await supabase.from("pacientes").select("*")
        .eq("user_id", user.id).order("nombre").order("id").range(offset, offset + 999);
      if (error) { toast.error("Error al cargar pacientes"); setLoading(false); return; }
      all.push(...(data ?? []));
      if (!data || data.length < 1000) break;
    }
    setPacientes(all);
    setLoading(false);
  };

  useEffect(() => {
    fetchPacientes();
  }, [user?.id]);

  const filtrados = useMemo(() => {
    const q = busqueda.trim();
    if (!q) return pacientes;
    return pacientes.filter((p) => patientMatches(p, q));
  }, [pacientes, busqueda]);

  return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Pacientes</h1>
        <p className="text-sm text-muted-foreground">Expedientes y seguimiento de consultas</p>
      </div>
      <Button onClick={() => setOpen(true)} className="rounded-xl"><Plus className="mr-2 h-4 w-4" />Nuevo paciente</Button>
    </div>

    <div className="relative max-w-md">
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input placeholder="Buscar paciente, representante o diagnóstico..." value={busqueda} onChange={(event) => setBusqueda(event.target.value)} className="rounded-xl pl-9" />
    </div>

    {loading ? <p className="text-sm text-muted-foreground">Cargando...</p> : filtrados.length === 0 ? (
      <Card className="rounded-2xl"><CardContent className="flex flex-col items-center gap-3 py-14 text-center">
        <Users className="h-10 w-10 text-muted-foreground/50" />
        <p className="text-muted-foreground">{pacientes.length === 0 ? "Aún no tienes pacientes registrados." : "Sin resultados para tu búsqueda."}</p>
      </CardContent></Card>
    ) : <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {filtrados.map((p) => <Card key={p.id} onClick={() => navigate(`/pacientes/${p.id}`)} className="cursor-pointer rounded-2xl transition-shadow hover:shadow-md">
        <CardContent className="flex items-center justify-between gap-3 p-5">
          <div className="min-w-0">
            <p className="truncate font-semibold">{p.nombre}</p>
            <PatientAllergies allergies={p.alergias} />
            <p className="text-sm text-muted-foreground">{edadLegible(p.fecha_nacimiento)}</p>
            <div className="mt-2 flex flex-wrap gap-1">{p.diagnosticos.map((tag) => <Badge key={tag} variant="secondary" className="max-w-full break-words rounded-lg text-xs font-normal">{tag}</Badge>)}</div>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
        </CardContent>
      </Card>)}
    </div>}
    <NewPatientDialog open={open} onOpenChange={setOpen} />
  </div>;
}
