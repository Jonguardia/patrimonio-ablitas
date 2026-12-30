-- =====================================================================
-- El convenio pide un "inventario de equipamientos" (salas, archivo,
-- salon de conferencias...) ademas del catalogo de patrimonio. La tabla
-- "equipamientos" ya existia (0001) pero no se podia consultar ni editar
-- desde la web. La anadimos como una categoria mas de v_mapa_patrimonio
-- para reutilizar el mismo mapa, buscador, formulario y RPCs.
--
-- Ejecutar en el SQL Editor de Supabase despues de 0004.
-- =====================================================================

-- "equipamientos" no tenia columna municipio (a diferencia del resto de
-- tablas); el formulario web la envia siempre, asi que la anadimos.
alter table equipamientos add column if not exists municipio text default 'Ablitas';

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
    when 'equipamiento' then 'equipamientos'
    else null
  end;
end;
$$;

create or replace view v_mapa_patrimonio as
  select id, 'arqueologico' as categoria, nombre, clasificacion_cultural as clasificacion,
         grado_conservacion, null::text as grado_proteccion, descripcion,
         ST_AsGeoJSON(geom)::json as geom
    from patrimonio_arqueologico
  union all
  select id, 'religioso', nombre, clasificacion_cultural, grado_conservacion,
         grado_proteccion, descripcion, ST_AsGeoJSON(geom)::json
    from patrimonio_religioso
  union all
  select id, 'civil', nombre, clasificacion_cultural, grado_conservacion,
         grado_proteccion, descripcion, ST_AsGeoJSON(geom)::json
    from patrimonio_civil
  union all
  select id, 'industrial', nombre, clasificacion_cultural, grado_conservacion,
         grado_proteccion, descripcion, ST_AsGeoJSON(geom)::json
    from patrimonio_industrial
  union all
  select id, 'natural', nombre, clasificacion_natural, null::text,
         grado_proteccion, descripcion, ST_AsGeoJSON(geom)::json
    from patrimonio_natural
  union all
  select id, 'turistico', nombre, tipo, null::text, null::text, descripcion,
         ST_AsGeoJSON(geom)::json
    from hitos_turisticos
  union all
  select id, 'equipamiento', nombre, tipo, null::text, null::text,
         coalesce(descripcion, '') || case when capacidad is not null then format(' (capacidad: %s)', capacidad) else '' end,
         ST_AsGeoJSON(geom)::json
    from equipamientos;
