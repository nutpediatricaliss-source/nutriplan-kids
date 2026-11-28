DROP POLICY IF EXISTS "Alimentos visibles para todos los autenticados" ON public.alimentos_smae;
CREATE POLICY "Usuarios ven catalogo base y sus alimentos" ON public.alimentos_smae FOR SELECT TO authenticated USING (user_id IS NULL OR user_id = (select auth.uid()));
DROP POLICY IF EXISTS "Imagenes publicas lectura" ON storage.objects;
CREATE POLICY "Usuarios listan sus imagenes" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'receta-imagenes' AND (storage.foldername(name))[1] = (select auth.uid())::text);