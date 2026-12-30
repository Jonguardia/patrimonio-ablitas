#!/usr/bin/env bash
# =====================================================================
# Migra las capas del Patrimonio_Ablitas_completo.gpkg a las tablas de
# Supabase creadas por 0001_esquema_inicial.sql, reproyectando de
# EPSG:25830 (CRS de trabajo en QGIS) a EPSG:4258/4326 (web/Leaflet).
#
# AVISO (Windows): si trabajas en la OSGeo4W Shell / cmd.exe de Windows,
# usa en su lugar data/scripts/migrar.py ("python migrar.py"). cmd.exe
# corrompe los nombres de capa que llevan el guion largo "—" (bug de
# cmd.exe con archivos .bat/.sh y UTF-8); este script en bash funciona
# bien en Mac/Linux o en Git Bash, pero en cmd.exe puro dio problemas.
#
# Requiere GDAL/ogr2ogr (ya viene instalado junto con QGIS).
# Antes de ejecutar:
#   1) Haber corregido ya en el .gpkg los problemas de datos pendientes
#      (capa duplicada, nombres duplicados de yacimiento, etc.)
#   2) Haber cerrado QGIS del todo (para que no queden cambios en el WAL)
#   3) Haber creado ya las tablas con 0001_esquema_inicial.sql en Supabase
#   4) Exportar la cadena de conexion de Supabase como variable de entorno.
#      Si tu red es IPv4 (lo habitual), usa el "Session pooler" de
#      Supabase (Project Settings > Database > Connection pooling), no
#      la conexion directa, porque esta ultima solo responde en IPv6:
#        export SUPABASE_PG="host=aws-0-REGION.pooler.supabase.com port=5432 \
#          dbname=postgres user=postgres.PROJECT_REF password=TU_PASSWORD sslmode=require"
# =====================================================================
set -euo pipefail

GPKG="${1:-Patrimonio_Ablitas_completo.gpkg}"

if [ -z "${SUPABASE_PG:-}" ]; then
  echo "Falta la variable de entorno SUPABASE_PG con la cadena de conexion." >&2
  exit 1
fi

echo "== Yacimientos arqueologicos -> patrimonio_arqueologico_stage =="
ogr2ogr -f PostgreSQL "PG:$SUPABASE_PG" "$GPKG" \
  "Patrimonio_Ablitas — yacimientos_arqueologicos" \
  -t_srs EPSG:4326 \
  -nln patrimonio_arqueologico_stage \
  -nlt POINT -overwrite

echo "== Patrimonio religioso -> patrimonio_religioso_stage =="
ogr2ogr -f PostgreSQL "PG:$SUPABASE_PG" "$GPKG" \
  "Patrimonio Religioso" \
  -t_srs EPSG:4326 \
  -nln patrimonio_religioso_stage \
  -nlt POINT -overwrite

cat <<'EOF'

Hecho. Las dos capas estan ahora en tablas "_stage" en Supabase.
Siguiente paso: abre el SQL Editor de Supabase y ejecuta
data/sql/02_insertar_desde_stage.sql para pasarlas a las tablas
definitivas (ese archivo ya tiene los nombres de columna reales,
verificados a mano tras la primera migracion).

"Patrimonio civil", "patrimonio_industrial", "hitos_turisticos" y
"equipamientos" no existen todavia como capas/tablas con datos: cargarlos
con data/scripts/excel_a_supabase.py a partir de las pestanas del Excel
(una vez Marta confirme que campos quiere para industrial/turistico/
equipamientos, que hoy estan vacios).
EOF
