-- =====================================================================
-- Funcion auxiliar para la exportacion a Excel desde la web: devuelve
-- todas las filas de una categoria como un array JSON, con lat/lng ya
-- extraidos (igual que obtener_elemento, pero para todas las filas a
-- la vez en lugar de una sola).
--
-- Ejecutar en el SQL Editor de Supabase despues de 0003_funciones_crud.sql.
-- =====================================================================

create or replace function public.listar_elementos(p_categoria text)
returns jsonb
language plpgsql
security invoker
set search_path = public, extensions
as $$
declare
  v_tabla text := public.nombre_tabla_categoria(p_categoria);
  v_resultado jsonb;
begin
  if v_tabla is null then
    raise exception 'Categoria desconocida: %', p_categoria;
  end if;

  execute format(
    $f$
      select coalesce(jsonb_agg(
               (to_jsonb(t) - 'geom')
               || jsonb_build_object('lat', ST_Y(t.geom), 'lng', ST_X(t.geom))
               order by t.id
             ), '[]'::jsonb)
      from %I t
    $f$,
    v_tabla
  ) into v_resultado;

  return v_resultado;
end;
$$;

grant execute on function public.listar_elementos(text) to authenticated;
