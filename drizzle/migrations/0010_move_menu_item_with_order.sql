CREATE OR REPLACE FUNCTION public.move_menu_item(_plan_id uuid, _item_id uuid, _day integer, _meal text, _before_id uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE source_meal text; result jsonb; target_ids uuid[]; source_ids uuid[]; insertion integer;
BEGIN
  PERFORM 1 FROM public.planes_menu WHERE id = _plan_id AND user_id = auth.uid() AND tiempos_comida ? _meal FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Plan or meal unavailable'; END IF;
  SELECT tiempo_comida INTO source_meal FROM public.plan_items WHERE id = _item_id AND plan_id = _plan_id AND dia = _day FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Item unavailable for this day'; END IF;
  SELECT coalesce(array_agg(id ORDER BY orden, created_at, id), '{}'::uuid[]) INTO target_ids FROM public.plan_items WHERE plan_id = _plan_id AND dia = _day AND tiempo_comida = _meal AND id <> _item_id;
  IF _before_id IS NULL THEN insertion := cardinality(target_ids) + 1;
  ELSE insertion := array_position(target_ids, _before_id);
    IF insertion IS NULL THEN RAISE EXCEPTION 'Destination item unavailable'; END IF;
  END IF;
  target_ids := coalesce(target_ids[1:insertion-1], '{}'::uuid[]) || ARRAY[_item_id] || coalesce(target_ids[insertion:cardinality(target_ids)], '{}'::uuid[]);
  IF source_meal <> _meal THEN
    SELECT coalesce(array_agg(id ORDER BY orden, created_at, id), '{}'::uuid[]) INTO source_ids FROM public.plan_items WHERE plan_id = _plan_id AND dia = _day AND tiempo_comida = source_meal AND id <> _item_id;
    UPDATE public.plan_items p SET orden = x.position - 1 FROM unnest(source_ids) WITH ORDINALITY AS x(id, position) WHERE p.id = x.id AND p.plan_id = _plan_id;
  END IF;
  UPDATE public.plan_items p SET tiempo_comida = _meal, orden = x.position - 1 FROM unnest(target_ids) WITH ORDINALITY AS x(id, position) WHERE p.id = x.id AND p.plan_id = _plan_id;
  SELECT coalesce(jsonb_agg(jsonb_build_object('id', id, 'orden', orden, 'tiempo_comida', tiempo_comida)), '[]'::jsonb) INTO result FROM public.plan_items WHERE plan_id = _plan_id AND dia = _day AND tiempo_comida IN (source_meal, _meal);
  RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.move_menu_item(uuid, uuid, integer, text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.move_menu_item(uuid, uuid, integer, text, uuid) TO authenticated;
