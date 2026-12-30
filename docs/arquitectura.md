# Arquitectura — decisiones y por qué

Condición de partida: coste 0 € obligatorio (software y alojamiento),
login privado, multiusuario, modelo de datos plano, mapa compatible con
QGIS y capas SITNA/IGN, import/export Excel, fichas PDF, listo para el
15 de febrero.

## Pieza por pieza

- **Supabase (Postgres + PostGIS + Auth + API REST), plan Free.**
  Da base de datos espacial, login y API sin programar un backend.
  Límites del plan gratuito: 500 MB de base de datos, 1 GB de
  almacenamiento, 5 GB de tráfico/mes, usuarios ilimitados, 2 proyectos
  activos. Importante: **un proyecto gratuito se pausa tras ~7 días sin
  actividad** (se reactiva a mano desde el panel); lo neutralizamos con
  `.github/workflows/keepalive.yml`.

- **Leaflet** en vez de Mapbox GL / Google Maps: no requiere API key ni
  cuenta con tarjeta, y soporta de serie capas WMS (`L.tileLayer.wms`),
  que es justo lo que hace falta para SITNA/IGN.

- **Capas base SITNA/IGN** (gratuitas, de uso público, sin API key):
  - IDENA (SITNA, Gobierno de Navarra) — WMS: `http://idena.navarra.es/ogc/wms`
  - IGN — WMTS de ortofoto PNOA máxima actualidad: `https://www.ign.es/wmts/pnoa-ma`
  Pide el `GetCapabilities` de cada servicio para ver el nombre exacto
  de las capas que os interesen (catastro, parcelario, etc.).

- **Cloudflare Pages** (o Vercel/Netlify) para el frontend: hosting
  estático gratis, HTTPS automático, enlace estable sin depender de
  ningún ordenador encendido.

- **SheetJS (xlsx)** para import/export de Excel, **jsPDF +
  jspdf-autotable** para las fichas PDF, **JSZip** para descargar todas
  las fichas de golpe: todo en el navegador, sin servidor adicional.

## Opciones descartadas

- **QGIS Server + Lizmap**: la opción más "QGIS-nativa", pero exige un
  servidor siempre encendido (Docker, Nginx, TLS, parches). Con datos
  sensibles y 7 semanas de plazo, el riesgo de un servidor mal
  asegurado pesa más que la ventaja de quedarse 100% en QGIS. Candidato
  para una Fase 2, no para el MVP.
- **Firebase**: capa gratuita generosa pero sin PostGIS nativo; guardar
  y filtrar polígonos/líneas se complica.
- **Mapbox / Google Maps Platform / Esri ArcGIS Online**: piden tarjeta
  de crédito al registrar la cuenta aunque no se supere el tramo
  gratuito. Incumple el requisito de coste cero sin tarjeta.
- **Sitio 100% estático sin backend**: no permite login real ni
  edición multiusuario.
- **Autoalojar en un PC del Ayuntamiento**: la opción más privada (cero
  exposición a internet), pero añade un punto único de fallo y
  mantenimiento que el equipo no tiene margen de asumir antes del 15 de
  febrero. Alternativa válida más adelante si el Ayuntamiento garantiza
  un equipo siempre encendido.

## Modelo de datos

Una tabla por categoría (igual que las pestañas del Excel), para que
cada ficha se corresponda 1:1 con una fila editable, sin relaciones
complejas. Una vista (`v_mapa_patrimonio`) une todas las categorías con
columnas comunes para el mapa y el buscador. Ver comentarios dentro de
`supabase/migrations/0001_esquema_inicial.sql` para el detalle de cada
tabla, incluida la nota sobre por qué la capa bruta de hábitats del
Gobierno de Navarra se trata aparte como capa de referencia y no como
parte del catálogo editable.
