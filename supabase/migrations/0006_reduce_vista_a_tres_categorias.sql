-- =====================================================================
-- Marta ha confirmado que, de momento, solo hay datos de arqueologico,
-- religioso y civil. Jon ha borrado de la base de datos las tablas
-- patrimonio_industrial, patrimonio_natural, hitos_turisticos y
-- equipamientos (se reactivaran si Marta las pide mas adelante).
--
-- v_mapa_patrimonio (creada en 0001/0002, ampliada en 0005) seguia
-- haciendo UNION ALL con esas tablas ya borradas, por eso dejo de
-- funcionar (error "Could not find the table v_mapa_patrimonio").
-- Esta migracion la reconstruye con solo las tres tablas que existen
-- de verdad ahora mismo.
--
-- Ejecutar en el SQL Editor de Supabase.
-- =====================================================================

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
    from patrimonio_civil;

-- Igual para la funcion que usan las RPC de alta/edicion/borrado: solo
-- reconoce ya las tres categorias que existen.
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
    else null
  end;
end;
$$;
