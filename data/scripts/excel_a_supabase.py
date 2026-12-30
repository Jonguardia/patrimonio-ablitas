#!/usr/bin/env python3
"""
Carga una pestana de un Excel (con columnas X, Y en EPSG:25830, como las
vuestras) en una tabla de Supabase, transformando las coordenadas a
EPSG:4326 para que Leaflet las entienda directamente.

Uso:
  pip install pandas openpyxl psycopg2-binary pyproj
  export SUPABASE_PG="host=db.XXXX.supabase.co port=5432 dbname=postgres \
      user=postgres password=TU_PASSWORD sslmode=require"
  python3 excel_a_supabase.py Patrimonio_Ablitas.xlsx "Patrimonio civil" patrimonio_civil

El tercer argumento es el nombre de la tabla destino (debe existir ya,
creada por supabase/migrations/0001_esquema_inicial.sql).

Este script asume que las columnas del Excel ya se llaman igual que las
columnas de la tabla destino, salvo X/Y que se convierten en "geom".
Si no coinciden, renombra las columnas del DataFrame antes de insertar
(ver el diccionario RENOMBRAR mas abajo).
"""
import os
import sys

import pandas as pd
import psycopg2
from psycopg2.extras import execute_values
from pyproj import Transformer

RENOMBRAR = {
    # columna_excel: columna_tabla_destino
    "nombre_": "nombre",
    "grado de protección": "grado_proteccion",
    "grado de proteccion": "grado_proteccion",
    "Restauraciones": "restauraciones",
    "Observaciones": "observaciones",
}

TRANSFORMER_25830_A_4326 = Transformer.from_crs("EPSG:25830", "EPSG:4326", always_xy=True)


def _valor_limpio(v):
    """Convierte NaN/NaT de pandas en None de verdad (pd.DataFrame.where
    con other=None NO hace esto de forma fiable: deja el NaN tal cual)."""
    try:
        if pd.isna(v):
            return None
    except (TypeError, ValueError):
        pass
    return v


def cargar(excel_path: str, hoja: str, tabla: str) -> None:
    df = pd.read_excel(excel_path, sheet_name=hoja)
    # quita filas completamente vacias (restos de plantilla al final de la hoja)
    df = df.dropna(how="all")
    df = df.rename(columns=RENOMBRAR)
    df.columns = [c.strip() for c in df.columns]

    tiene_xy = "X" in df.columns and "Y" in df.columns
    if tiene_xy:
        def a_geom_wkt(row):
            if pd.isna(row["X"]) or pd.isna(row["Y"]):
                return None
            lon, lat = TRANSFORMER_25830_A_4326.transform(row["X"], row["Y"])
            return f"SRID=4326;POINT({lon} {lat})"

        df["geom"] = df.apply(a_geom_wkt, axis=1)
        df = df.drop(columns=["X", "Y"])

    # en algunas hojas "grado_conservacion" viene como numero de formato
    # porcentaje de Excel (0.5, 1.0...) en vez de texto ("50%", "100%"),
    # segun como se guardo la celda. Lo normalizamos a texto siempre.
    if "grado_conservacion" in df.columns:
        def _a_porcentaje_texto(v):
            if isinstance(v, (int, float)) and not pd.isna(v):
                return f"{round(v * 100)}%"
            return v

        df["grado_conservacion"] = df["grado_conservacion"].apply(_a_porcentaje_texto)

    # nos quedamos solo con las columnas que de verdad existen como
    # columnas de la tabla (evita errores si el Excel trae columnas de
    # ayuda/vacias que no queremos cargar)
    conn = psycopg2.connect(os.environ["SUPABASE_PG"])
    cur = conn.cursor()
    cur.execute(
        "select column_name from information_schema.columns where table_name = %s",
        (tabla,),
    )
    columnas_tabla = {r[0] for r in cur.fetchall()}
    columnas_validas = [c for c in df.columns if c in columnas_tabla]
    if not columnas_validas:
        raise SystemExit(
            f"Ninguna columna del Excel coincide con las de la tabla '{tabla}'. "
            f"Columnas Excel: {list(df.columns)} / columnas tabla: {sorted(columnas_tabla)}"
        )
    df = df[columnas_validas]
    if "nombre" in df.columns:
        df = df[df["nombre"].apply(lambda v: not pd.isna(v))]

    cols_sql = ", ".join(f'"{c}"' for c in columnas_validas)
    valores = [
        tuple(_valor_limpio(v) for v in row)
        for row in df.itertuples(index=False, name=None)
    ]
    # geom llega como texto WKT con SRID: hay que envolverlo en ST_GeomFromEWKT
    if "geom" in columnas_validas:
        idx_geom = columnas_validas.index("geom")
        plantilla = "(" + ", ".join(
            "ST_GeomFromEWKT(%s)" if i == idx_geom else "%s"
            for i in range(len(columnas_validas))
        ) + ")"
    else:
        plantilla = None  # execute_values usa su propio %s por defecto

    sql = f'insert into {tabla} ({cols_sql}) values %s'
    execute_values(cur, sql, valores, template=plantilla)
    conn.commit()
    print(f"Insertadas {len(valores)} filas en '{tabla}' desde la hoja '{hoja}'.")
    cur.close()
    conn.close()


if __name__ == "__main__":
    if len(sys.argv) != 4:
        print(__doc__)
        sys.exit(1)
    cargar(sys.argv[1], sys.argv[2], sys.argv[3])
