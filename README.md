# Patrimonio Ablitas — herramienta interna de consulta

Herramienta de coste cero (0 €) para que el Ayuntamiento de Ablitas
consulte y gestione su inventario de patrimonio cultural: SIG (QGIS) +
Excel como fuente de verdad de trabajo, publicados en una base de datos
espacial con login para consulta/edición desde el navegador.

Ver `docs/arquitectura.md` para la justificación de cada pieza del stack
y por qué se descartaron otras opciones.

## Puesta en marcha (orden recomendado)

1. **Crear el proyecto en Supabase** (https://supabase.com, plan Free,
   sin tarjeta) y activar la extensión PostGIS: *Database > Extensions >
   postgis*.
2. **Aplicar el esquema**: pega el contenido de
   `supabase/migrations/0001_esquema_inicial.sql` en el editor SQL de
   Supabase y ejecútalo.
3. **Desactivar el alta pública de usuarios**: *Authentication >
   Providers > Email > "Allow new users to sign up"* → OFF. Da de alta
   a cada empleado a mano desde *Authentication > Users > Add user*.
4. **Migrar los datos existentes** del `.gpkg` con
   `data/scripts/migrar_gpkg_a_supabase.sh` (lee los comentarios del
   propio script antes de ejecutarlo: hay que cerrar QGIS y tener ya
   corregidas las incidencias de datos pendientes).
5. **Cargar desde Excel** las categorías que aún no existen como capa
   (patrimonio civil, y cuando estén listas: industrial, natural,
   hitos turísticos, equipamientos) con
   `data/scripts/excel_a_supabase.py`.
6. **Configurar el keep-alive**: añade los secrets `SUPABASE_URL` y
   `SUPABASE_ANON_KEY` en GitHub (Settings > Secrets and variables >
   Actions) para que `.github/workflows/keepalive.yml` evite que el
   proyecto gratuito se pause por inactividad.
7. **Actualizar la vista del mapa**: pega el contenido de
   `supabase/migrations/0002_vista_geojson.sql` en el editor SQL de
   Supabase y ejecútalo (hace que `v_mapa_patrimonio` devuelva las
   geometrías en formato GeoJSON, que es lo que entiende el mapa web).
8. **Rellenar la clave pública en el código web**: abre
   `web/src/supabaseClient.js` y sustituye `PEGA_AQUI_TU_ANON_KEY` por
   tu `anon public key` (Project Settings > API Keys en Supabase). Es
   una clave pensada para ser pública; la protección real la da RLS.
9. **Desplegar `web/`** en Cloudflare Pages (o Vercel/Netlify): conectar
   el repo, carpeta de salida `web/`, sin más configuración.

## Estado

- [x] Esquema de base de datos (`supabase/migrations/0001_esquema_inicial.sql`) — aplicado en Supabase
- [x] Proyecto Supabase creado, PostGIS activado, Data API + RLS por defecto activadas
- [x] Script de migración del `.gpkg` (`data/scripts/migrar.py`, recomendado en Windows; `migrar_gpkg_a_supabase.sh` para Mac/Linux)
- [x] Yacimientos arqueológicos migrados (100 filas) y patrimonio religioso migrado (2 filas) — ver `data/sql/02_insertar_desde_stage.sql`
- [x] Patrimonio civil migrado (4 filas: Castillo, Estandarte Gamazada sin coordenadas, Torre de Pedriz, Casa-Palacio del Conde)
- [ ] Patrimonio industrial, natural curado e hitos turísticos — pendiente de decidir alcance con Marta
- [x] Script de carga desde Excel (`data/scripts/excel_a_supabase.py`)
- [x] Keep-alive de Supabase (`.github/workflows/keepalive.yml`)
- [x] Esqueleto del visor de mapa (Leaflet + base OSM/PNOA) — `web/src/mapa.js` — pendiente: nombre exacto de la capa WMS de IDENA/SITNA
- [x] Login (Supabase Auth) — `web/login.html` + `web/src/auth.js`
- [x] Filtros por categoría (mostrar/ocultar capas) — `web/src/filtros.js`
- [ ] Pendiente antes de usar: rellenar `anon key` en `web/src/supabaseClient.js`, ejecutar `0002_vista_geojson.sql`, desplegar en Cloudflare Pages
- [ ] Buscador por texto libre y filtros adicionales (clasificación, conservación, protección)
- [ ] Formulario de alta/edición — `web/src/formulario.js`
- [ ] Import/export Excel — `web/src/excel.js`
- [ ] Fichas PDF — `web/src/pdfFicha.js`
- [ ] Mini-manual para empleados — `docs/manual_empleados.md`

Pendiente de confirmar con Marta antes de avanzar en fichas PDF
autogeneradas: si el alcance de la Fase I realmente las necesita vivas
desde la web, o basta con fichas estáticas generadas aparte (ver
conversación del 29/12).
