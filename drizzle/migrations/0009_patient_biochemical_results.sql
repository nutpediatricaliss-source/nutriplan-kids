CREATE TABLE public.bioquimicos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  paciente_id uuid NOT NULL REFERENCES public.pacientes(id) ON DELETE CASCADE,
  fecha date NOT NULL DEFAULT CURRENT_DATE,
  parametro text NOT NULL,
  valor text NOT NULL,
  unidad text NOT NULL DEFAULT '',
  rango text NOT NULL DEFAULT '',
  estado text,
  nota text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT bioquimicos_estado_valid CHECK (estado IS NULL OR estado IN ('bajo', 'normal', 'alto')),
  CONSTRAINT bioquimicos_parametro_valid CHECK (length(trim(parametro)) > 0),
  CONSTRAINT bioquimicos_valor_valid CHECK (length(trim(valor)) > 0)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bioquimicos TO authenticated;
GRANT ALL ON public.bioquimicos TO service_role;
ALTER TABLE public.bioquimicos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read biochemical results" ON public.bioquimicos FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Owners create biochemical results" ON public.bioquimicos FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()) AND paciente_id IN (SELECT id FROM public.pacientes WHERE user_id = (select auth.uid())));
CREATE POLICY "Owners update biochemical results" ON public.bioquimicos FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()) AND paciente_id IN (SELECT id FROM public.pacientes WHERE user_id = (select auth.uid())));
CREATE POLICY "Owners delete biochemical results" ON public.bioquimicos FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE INDEX bioquimicos_patient_date_idx ON public.bioquimicos (paciente_id, fecha DESC);
CREATE INDEX bioquimicos_owner_created_idx ON public.bioquimicos (user_id, created_at DESC);