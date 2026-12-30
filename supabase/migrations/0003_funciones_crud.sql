-- =====================================================================
-- Funciones para que el formulario web pueda dar de alta, editar y leer
-- elementos sin que el navegador tenga que construir geometria PostGIS
-- a mano (eso es complicado y fragil desde JavaScript).
--
-- - obtener_elemento(categoria, id): devuelve una fila como JSON, con
--   lat/lng ya extraidos de la geometria, para rellenar el formulario.
-- - guardar_elemento(categoria, id, lat, lng, datos): inserta (id = null)
--   o actualiza (id = numero) un elemento. "datos" es un JSON con el
--   resto de columnas (nombre, descripcion, etc.).
--
-- Ambas usan "security invoker": se ejecutan con los permisos del
-- usuario que llama, así que RLS (solo autenticados) se sigue aplicando
-- exactamente igual que en cualquier consulta normal.
--
-- Ejecutar este archivo en el SQL Editor de Supabase, despues de
-- 0001_esquema_inicial.sql y 0002_vista_geojson.sql.
-- =====================================================================

create or replace function public.nombre_tabla_categoria(p_categoria text)
returns text
language plpgsql
immutable
as $$
begin
  return case p_categoria
    when 'arqueologico' then 'patrimonio_arqueologico'
    when 'religioso'    then 'patrimonio_religioso'
    when 'civil'        then 'patrimonio_civil'
    when 'industrial'   then 'patrimonio_industrial'
    when 'natural'      then 'patrimonio_natural'
    when 'turistico'    then 'hitos_turisticos'
    else null
  end;
end;
$$;

-- ---------------------------------------------------------------------
create or replace function public.obtener_elemento(p_categoria text, p_id bigint)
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
      select (to_jsonb(t) - 'geom')
             || jsonb_build_object('lat', ST_Y(t.geom), 'lng', ST_X(t.geom))
      from %I t
      where t.id = $1
    $f$,
    v_tabla
  ) into v_resultado using p_id;

  return v_resultado;
end;
$$;

grant execute on function public.obtener_elemento(text, bigint) to authenticated;

-- ---------------------------------------------------------------------
create or replace function public.guardar_elemento(
  p_categoria text,
  p_id        bigint,
  p_lat       double precision,
  p_lng       double precision,
  p_datos     jsonb
) returns bigint
language plpgsql
security invoker
set search_path = public, extensions
as $$
declare
  v_tabla   text := public.nombre_tabla_categoria(p_categoria);
  v_geom    text;
  v_cols    text;
  v_vals    text;
  v_set     text;
  v_nuevo_id bigint;
  v_datos_filtrados jsonb;
begin
  if v_tabla is null then
    raise exception 'Categoria desconocida: %', p_categoria;
  end if;

  -- quitamos del JSON las claves vacias ('') para no pisar columnas
  -- numericas/fecha con texto vacio; y quitamos columnas que no se
  -- deben tocar desde el formulario.
  select coalesce(jsonb_object_agg(key, value), '{}'::jsonb)
    into v_datos_filtrados
  from jsonb_each_text(p_datos)
  where value is not null and value <> ''
    and key not in ('id', 'geom', 'creado_en', 'modificado_en', 'modificado_por', 'categoria', 'lat', 'lng');

  if p_lat is not null and p_lng is not null then
    v_geom := format('ST_SetSRID(ST_MakePoint(%s, %s), 4326)', p_lng, p_lat);
  else
    v_geom := 'NULL';
  end if;

  if p_id is null then
    select
      coalesce(string_agg(quote_ident(key), ', '), ''),
      coalesce(string_agg(quote_nullable(value), ', '), '')
    into v_cols, v_vals
    from jsonb_each_text(v_datos_filtrados);

    if v_cols = '' then
      execute format(
        'insert into %I (geom, modificado_por) values (%s, auth.uid()) returning id',
        v_tabla, v_geom
      ) into v_nuevo_id;
    else
      execute format(
        'insert into %I (%s, geom, modificado_por) values (%s, %s, auth.uid()) returning id',
        v_tabla, v_cols, v_vals, v_geom
      ) into v_nuevo_id;
    end if;
  else
    select string_agg(format('%I = %L', key, value), ', ')
      into v_set
    from jsonb_each_text(v_datos_filtrados);

    execute format(
      'update %I set %s geom = %s, modificado_en = now(), modificado_por = auth.uid() where id = %s returning id',
      v_tabla,
      case when v_set is null then '' else v_set || ', ' end,
      v_geom,
      p_id
    ) into v_nuevo_id;
  end if;

  return v_nuevo_id;
end;
$$;

grant execute on function public.guardar_elemento(text, bigint, double precision, double precision, jsonb) to authenticated;
