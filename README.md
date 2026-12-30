# Patrimonio Ablitas — herramienta interna de consulta

Herramienta de coste cero (0 €) para que el Ayuntamiento de Ablitas
consulte y gestione su inventario de patrimonio cultural: SIG (QGIS) +
Excel como fuente de verdad de trabajo, publicados en una base de datos
espacial con login para consulta/edición desde el navegador.

🔗 **Web en producción:** https://patrimonio-ablitas.patrimonioculturalablitas.workers.dev
📘 **Manual para empleados:** `docs/manual_empleados.md`

Ver `docs/arquitectura.md` para la justificación de cada pieza del stack
y por qué se descartaron otras opciones.

## Puesta en marcha (orden recomendado)

1. **Crear el proyecto en Supabase** (https://supabase.com, plan Free,
   sin tarjeta) y activar la extensión PostGIS: *Database > Extensions >
   postgis*.
2. **Aplicar el esquema**: ejecuta en el SQL Editor de Supabase, en este
   orden, los archivos de `supabase/migrations/`:
   - `0001_esquema_inicial.sql` — tablas, RLS
   - `0002_vista_geojson.sql` — vista para el mapa web (requiere DROP+CREATE)
   - `0003_funciones_crud.sql` — funciones para alta/edición desde la web
   - `0004_listar_elementos.sql` — función para exportar a Excel
3. **Desactivar el alta pública de usuarios**: *Authentication >
   Providers > Email > "Allow new users to sign up"* → OFF. Da de alta
   a cada empleado a mano desde *Authentication > Users > Add user*
   (marcando "Auto Confirm User" para que no haga falta verificar email).
4. **Migrar los datos existentes** del `.gpkg` con
   `data/scripts/migrar.py` (Windows/OSGeo4W) o
   `data/scripts/migrar_gpkg_a_supabase.sh` (Mac/Linux).
5. **Cargar desde Excel** las categorías que aún no existen como capa
   con `data/scripts/excel_a_supabase.py`, o directamente desde la web
   en "Importar / Exportar" una vez desplegada.
6. **Configurar el keep-alive**: añade los secrets `SUPABASE_URL` y
   `SUPABASE_ANON_KEY` en GitHub (Settings > Secrets and variables >
   Actions) para que `.github/workflows/keepalive.yml` evite que el
   proyecto gratuito se pause por inactividad.
7. **Rellenar la clave pública en el código web**: en
   `web/src/supabaseClient.js`, la `SUPABASE_ANON_KEY` (ahora llamada
   "Publishable key" en Supabase — funciona igual, es pública, la
   protección real la da RLS).
8. **Desplegar `web/`**: en Cloudflare (Workers & Pages → Create
   application → Connect to Git), con un `wrangler.toml` en la raíz del
   repo que apunta a `web/` como carpeta de assets estáticos (ya
   incluido). Tras el primer deploy, activar el route de producción en
   la pestaña "Domains" del proyecto.

## Estado

- [x] Esquema de base de datos y funciones SQL (`supabase/migrations/0001` a `0004`) — aplicadas en Supabase
- [x] Proyecto Supabase creado, PostGIS activado, Data API + RLS activadas
- [x] Datos migrados: 100 yacimientos arqueológicos, 2 patrimonio religioso, 4 patrimonio civil
- [ ] Patrimonio industrial, natural curado e hitos turísticos — pendiente de decidir alcance con Marta
- [x] Keep-alive de Supabase (`.github/workflows/keepalive.yml`)
- [x] Web desplegada en Cloudflare (Workers con assets estáticos) — ver URL arriba
- [x] Login (Supabase Auth)
- [x] Mapa (Leaflet + OSM + ortofoto PNOA/IGN + catastro IDENA/SITNA) con filtros por categoría y buscador por nombre
- [x] Ficha de cada elemento + descarga en PDF (logos de Ayuntamiento/Gobierno de Navarra pendientes de añadir como imagen, ver `web/src/pdfFicha.js`)
- [x] Formulario de alta / edición / borrado (`web/formulario.html`)
- [x] Exportar/importar en Excel desde la propia web (`web/importar.html`)
- [x] Mini-manual para empleados (`docs/manual_empleados.md`)
- [ ] Cuentas de Supabase Auth para Sandra/Marta/Gobierno de Navarra — crear cuando se confirme quién las necesita

Pendiente de confirmar con Marta: si el alcance de la Fase I necesita
también patrimonio industrial/natural/turístico catalogado, o si de
momento basta con lo ya migrado (arqueológico + religioso + civil).
