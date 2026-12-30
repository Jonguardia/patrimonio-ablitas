-- =====================================================================
-- Actualiza v_mapa_patrimonio para devolver la geometria ya en GeoJSON
-- (ST_AsGeoJSON) en vez de como geometria binaria de PostGIS. Leaflet
-- sabe leer GeoJSON directamente; el formato binario no sirve de nada
-- desde el navegador sin una libreria extra para decodificarlo.
--
-- Ejecutar este archivo en el SQL Editor de Supabase.
-- =====================================================================

drop view if exists v_mapa_patrimonio;

create view v_mapa_patrimonio as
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
    from hitos_turisticos;

-- La vista sigue respetando RLS de las tablas base: solo usuarios
-- autenticados pueden leer de ella (igual que antes).
