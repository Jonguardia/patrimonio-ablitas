# Conectar QGIS a la base de datos (para Marta y Sandra)

Esta guía es solo para quien vaya a usar **QGIS de escritorio** conectado
directamente a la misma base de datos que usa la web del Ayuntamiento
(Supabase/Postgres+PostGIS). Los empleados del Ayuntamiento no necesitan
nada de esto: ellos usan únicamente la web.

## Qué versión de QGIS instalar

Se recomienda instalar la **misma versión que usa Jon: QGIS 3.44.16**.

QGIS 3.44 es la última serie **LTR** (Long Term Release, "de soporte
largo") de la rama 3.x. A partir de ahí el proyecto pasó a la rama
4.x, con cambios más profundos. Usar todos la misma versión 3.44.x
evita sorpresas de compatibilidad entre quienes abren el mismo
proyecto `.qgz`.

### Dónde descargarla

La fuente oficial y segura es siempre **qgis.org** (nunca una web de
descargas de terceros tipo "filehorse" u otras parecidas — no hay
garantía de que esos instaladores no estén modificados).

1. Ve a la página oficial de descargas/archivo: <https://qgis.org/downloads/>
2. Busca en el listado la versión **3.44.16** (instalador de Windows,
   "OSGeo4W" o el instalador independiente/standalone, según prefieras).
3. Si no la ves en la página principal (que suele destacar solo la
   versión más reciente), entra en la sección "All downloads" /
   archivo de versiones antiguas, donde quedan listadas todas las
   versiones publicadas de la serie 3.44.

Si en algún momento no localizáis el instalador exacto de la 3.44.16,
decídmelo y busco el enlace concreto de ese momento (los enlaces de
versiones antiguas a veces se reorganizan).

## Cómo conectar QGIS a la base de datos

En QGIS: **Capa → Añadir capa → Añadir capa PostgreSQL…** y creas una
conexión nueva con estos datos (los sacas de Supabase → *Project
Settings → Database*):

- **Host**: `db.<ref-del-proyecto>.supabase.co` (o el host del
  *connection pooler*, que admite más conexiones a la vez — mejor
  opción si varias personas tendréis QGIS abierto al mismo tiempo).
- **Puerto**: `5432` (conexión directa) o `6543` (pooler, modo
  *transaction*).
- **Base de datos**: `postgres`.
- **Usuario**: `postgres`.
- **Contraseña**: la contraseña de la base de datos (la misma que ya
  tenéis).

Una vez conectado veréis `patrimonio_arqueologico`, `patrimonio_religioso`
y `patrimonio_civil` como capas normales, con su columna `geom` en
PostGIS. Se puede editar desde ahí en paralelo con la web: ambos
caminos leen y escriben las mismas tablas.

**Importante**: si tenéis QGIS abierto mucho rato, usad el puerto del
pooler (6543) en vez del directo (5432), para no agotar el límite de
conexiones simultáneas del plan gratuito de Supabase.
