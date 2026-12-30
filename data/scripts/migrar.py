#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Vuelca las capas de Patrimonio_Ablitas_completo.gpkg a Supabase llamando a
ogr2ogr directamente (sin pasar por el interprete de comandos de Windows,
que corrompe el nombre de capa con el guion largo).

Uso (en la OSGeo4W Shell, en la carpeta donde esta el .gpkg, con
SUPABASE_PG ya puesto con "set SUPABASE_PG=..."):

    python migrar.py

Probado y confirmado funcionando en Windows (OSGeo4W Shell, GDAL 3.13.3)
el 29-30/12/2026: las dos capas de abajo se volcaron sin errores a sus
tablas "_stage". Despues de esto, pasar los datos a las tablas
definitivas con data/sql/02_insertar_desde_stage.sql.
"""
import os
import subprocess
import sys

GPKG = "Patrimonio_Ablitas_completo.gpkg"

CAPAS = [
    ("Patrimonio_Ablitas \u2014 yacimientos_arqueologicos", "patrimonio_arqueologico_stage", "POINT"),
    ("Patrimonio Religioso", "patrimonio_religioso_stage", "POINT"),
]


def main():
    conexion = os.environ.get("SUPABASE_PG")
    if not conexion:
        print("Falta la variable de entorno SUPABASE_PG.")
        print('Ejecuta antes: set SUPABASE_PG=host=... port=... dbname=postgres user=... password=... sslmode=require')
        sys.exit(1)

    if not os.path.isfile(GPKG):
        print(f"No encuentro '{GPKG}' en esta carpeta. Ponte en la carpeta correcta antes de ejecutar esto.")
        sys.exit(1)

    hubo_error = False
    for nombre_capa, tabla_destino, tipo in CAPAS:
        print(f"=== {nombre_capa}  ->  {tabla_destino} ===")
        cmd = [
            "ogr2ogr", "-f", "PostgreSQL", f"PG:{conexion}",
            GPKG, nombre_capa,
            "-t_srs", "EPSG:4326",
            "-nln", tabla_destino,
            "-nlt", tipo,
            "-overwrite",
        ]
        resultado = subprocess.run(cmd)
        if resultado.returncode != 0:
            print(f"*** OJO: ha fallado '{nombre_capa}' (codigo {resultado.returncode}) ***")
            hubo_error = True

    print("=== Hecho ===")
    if hubo_error:
        print("Revisa los mensajes de arriba: al menos una capa no se cargo bien.")
    else:
        print("Las dos capas se han volcado sin errores a las tablas *_stage de Supabase.")


if __name__ == "__main__":
    main()
