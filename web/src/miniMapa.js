// Mini-mapa reutilizado en el formulario de alta/edicion y en la
// ficha: mismo contorno del termino municipal, mismas capas de
// habitats y el mismo encuadre inicial que el mapa grande, para que
// el usuario vea siempre el mismo contexto este donde este.
import { LIMITES_MUNICIPIO_ABLITAS, MARGEN_ENCUADRE_INICIAL, agregarBotonCentrar } from "./mapa.js";

const CAPAS_DE_CONTEXTO = [
  { archivo: "data/limite_municipal.geojson", estilo: { color: "#B71C1C", weight: 3, fill: false } },
  {
    archivo: "data/habitats_prioritarios.geojson",
    estilo: { color: "#1B5E20", weight: 1, fillColor: "#2E7D32", fillOpacity: 0.35 },
  },
  {
    archivo: "data/habitats_interes.geojson",
    estilo: { color: "#01579B", weight: 1, fillColor: "#0288D1", fillOpacity: 0.25 },
  },
];

export async function crearMiniMapa(idContenedor) {
  const mapa = L.map(idContenedor).fitBounds(LIMITES_MUNICIPIO_ABLITAS, { padding: MARGEN_ENCUADRE_INICIAL });
  agregarBotonCentrar(mapa);

  const capaBase = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap",
    // Los tiles de OSM sí mandan cabeceras CORS: con esto, html2canvas
    // puede capturar el mapa como imagen (para el PDF de la ficha) sin
    // que el lienzo quede "manchado" (tainted) por imagenes de otro origen.
    crossOrigin: true,
  }).addTo(mapa);
  // Referencia util para quien necesite saber cuando han terminado de
  // cargar los tiles (ej. antes de capturar el mapa como imagen para
  // el PDF, para no hacerlo a mitad de carga).
  mapa.capaBaseOsm = capaBase;

  // Renderer de canvas (en vez del SVG por defecto de Leaflet) para el
  // limite municipal y los habitats: html2canvas (usado para meter este
  // mini-mapa en el PDF) copia el contenido de un <canvas> pixel a
  // pixel, pero tiene que "reconstruir" un SVG a partir de su DOM/CSS,
  // y ahi es donde se veian casos con la linea roja desplazada respecto
  // al marcador/mapa de fondo en el PDF (aunque en pantalla se viera
  // bien). Con canvas, lo que sale en el PDF es exactamente lo mismo
  // que se ve en la pantalla.
  const renderizadorCanvas = L.canvas();
  await Promise.all(
    CAPAS_DE_CONTEXTO.map(async ({ archivo, estilo }) => {
      try {
        const respuesta = await fetch(archivo);
        if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
        const geojson = await respuesta.json();
        L.geoJSON(geojson, { style: estilo, renderer: renderizadorCanvas }).addTo(mapa);
      } catch (error) {
        console.error(`No se ha podido cargar la capa de contexto (${archivo}):`, error);
      }
    })
  );

  // Mismo arreglo que en el mapa grande: el contenedor puede no tener
  // aun su tamano final cuando Leaflet calcula los tiles a cargar.
  requestAnimationFrame(() => mapa.invalidateSize());
  setTimeout(() => mapa.invalidateSize(), 300);

  return mapa;
}
