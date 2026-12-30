#!/usr/bin/env bash
# =====================================================================
# Migra las capas del Patrimonio_Ablitas_completo.gpkg a las tablas de
# Supabase creadas por 0001_esquema_inicial.sql, reproyectando de
# EPSG:25830 (CRS de trabajo en QGIS) a EPSG:4258/4326 (web/Leaflet).
#
# Requiere GDAL/ogr2ogr (ya viene instalado junto con QGIS).
# Antes de ejecutar:
#   1) Haber corregido ya en el .gpkg los problemas de datos pendientes
#      (capa duplicada, nombres duplicados de yacimiento, etc.)
#   2) Haber cerrado QGIS del todo (para que no queden cambios en el WAL)
#   3) Haber creado ya las tablas con 0001_esquema_inicial.sql en Supabase
#   4) Exportar la cadena de conexion de Supabase como variable de entorno:
#        export SUPABASE_PG="host=db.XXXXXXXX.supabase.co port=5432 \
#          dbname=postgres user=postgres password=TU_PASSWORD sslmode=require"
#      (Project Settings > Database > Connection string > "URI", pero en
#      formato de parametros para ogr2ogr; usa la conexion directa, no el
#      pooler de PgBouncer, porque ogr2ogr abre una sola conexion larga)
# =====================================================================
set -euo pipefail

GPKG="${1:-Patrimonio_Ablitas_completo.gpkg}"

if [ -z "${SUPABASE_PG:-}" ]; then
  echo "Falta la variable de entorno SUPABASE_PG con la cadena de conexion." >&2
  exit 1
fi

echo "== Yacimientos arqueologicos -> patrimonio_arqueologico =="
ogr2ogr -f PostgreSQL "PG:$SUPABASE_PG" "$GPKG" \
  "Patrimonio_Ablitas — yacimientos_arqueologicos" \
  -t_srs EPSG:4326 \
  -nln patrimonio_arqueologico_stage \
  -nlt POINT -overwrite

echo "== Patrimonio religioso -> patrimonio_religioso =="
ogr2ogr -f PostgreSQL "PG:$SUPABASE_PG" "$GPKG" \
  "Patrimonio Religioso" \
  -t_srs EPSG:4326 \
  -nln patrimonio_religioso_stage \
  -nlt POINT -overwrite

cat <<'EOF'

Las dos capas anteriores se han volcado en tablas "_stage" (con los
nombres de columna originales del gpkg, en mayusculas/minusculas tal
cual). Desde el editor SQL de Supabase, copia los datos a las tablas
definitivas haciendo el cambio de nombre de columnas, por ejemplo:

  insert into patrimonio_arqueologico
    (codigo_yacimiento, nombre, municipio, merindad, tipo_suelo,
     extension_m2, clasificacion_cultural, tipologia, grado_conservacion,
     sigla_documentacion, descripcion, observaciones, geom)
  select codigo_yacimiento, nombre_yacimiento, municipio, merindad,
         tipo_suelo, extension, clasificacion_cultural, tipologia,
         grado_conservacion, sigla_documentacion, descripcion,
         observaciones, geom
    from patrimonio_arqueologico_stage;

  insert into patrimonio_religioso
    (nombre, municipio, merindad, tipo_suelo, clasificacion_cultural,
     grado_conservacion, descripcion, restauraciones, observaciones,
     grado_proteccion, geom)
  select nombre_, municipio, merindad, tipo_suelo, clasificacion_cultural,
         grado_conservacion, descripcion, "Restauraciones", "Observaciones",
         "grado de proteccion", geom
    from patrimonio_religioso_stage;

  drop table patrimonio_arqueologico_stage;
  drop table patrimonio_religioso_stage;

"Patrimonio civil", "patrimonio_industrial", "hitos_turisticos" y
"equipamientos" no existen todavia como capas/tablas con datos: cargarlos
con data/scripts/excel_a_supabase.py a partir de las pestanas del Excel
(una vez Marta confirme que campos quiere para industrial/turistico/
equipamientos, que hoy estan vacios).
EOF
