-- =====================================================================
-- Pasa los datos de las tablas "_stage" (creadas por ogr2ogr / migrar.py
-- a partir del .gpkg) a las tablas definitivas del esquema.
--
-- Ejecutar en el SQL Editor de Supabase DESPUES de haber corrido
-- data/scripts/migrar.py (o migrar_gpkg_a_supabase.sh).
--
-- Nota real de la primera ejecucion (29-30/12/2026): la columna
-- "extension" llego como texto (varchar) porque el Excel original tenia
-- celdas vacias en esa columna para algunos yacimientos; de ahi el
-- nullif(...)::numeric para convertirla sin que reviente con las vacias.
-- =====================================================================

insert into patrimonio_arqueologico
  (codigo_yacimiento, nombre, municipio, merindad, tipo_suelo,
   extension_m2, clasificacion_cultural, tipologia, grado_conservacion,
   sigla_documentacion, descripcion, observaciones, geom)
select codigo_yacimiento, nombre_yacimiento, municipio, merindad,
       tipo_suelo, nullif(extension, '')::numeric, clasificacion_cultural, tipologia,
       grado_conservacion, sigla_documentacion, descripcion,
       observaciones, geom
from patrimonio_arqueologico_stage;

insert into patrimonio_religioso
  (nombre, municipio, merindad, tipo_suelo, clasificacion_cultural,
   grado_conservacion, descripcion, restauraciones, observaciones,
   grado_proteccion, geom)
select nombre_, municipio, merindad, tipo_suelo, clasificacion_cultural,
       grado_conservacion, descripcion, restauraciones, observaciones,
       "grado de protección", geom
from patrimonio_religioso_stage;

-- Comprobar que ha entrado todo (29/12/2026: dio 100 y 2, como se esperaba)
select
  (select count(*) from patrimonio_arqueologico) as total_arqueologico,
  (select count(*) from patrimonio_religioso) as total_religioso;

-- Solo tras confirmar los totales de arriba:
-- drop table patrimonio_arqueologico_stage;
-- drop table patrimonio_religioso_stage;
