import { supabase } from "./supabaseClient.js";

// Colores por categoria, para distinguir en el mapa
const ESTILO_POR_CATEGORIA = {
  arqueologico: { color: "#8B4513", radius: 6 },
  religioso: { color: "#6A0DAD", radius: 7 },
  civil: { color: "#1E88E5", radius: 7 },
  industrial: { color: "#757575", radius: 7 },
  natural: { color: "#2E7D32", radius: 7 },
  turistico: { color: "#F9A825", radius: 7 },
};

let mapa;
let capasPorCategoria = {}; // categoria -> L.layerGroup
let todosLosRegistros = [];

export function iniciarMapa() {
  mapa = L.map("mapa").setView([42.0, -1.65], 13); // centro aproximado de Ablitas

  // --- Capas base ---
  const osm = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap",
  });

  const ortofotoIGN = L.tileLayer.wms("https://www.ign.es/wmts/pnoa-ma?", {
    layers: "OI.OrthoimageCoverage",
    format: "image/jpeg",
    transparent: false,
    attribution: "PNOA — Instituto Geográfico Nacional",
  });

  const catastroIdena = L.tileLayer.wms("http://idena.navarra.es/ogc/wms", {
    layers: "", // rellenar con el nombre exacto de la capa tras consultar el GetCapabilities de IDENA
    format: "image/png",
    transparent: true,
    attribution: "IDENA — Gobierno de Navarra",
  });

  osm.addTo(mapa);

  L.control.layers(
    { "Mapa (OpenStreetMap)": osm, "Ortofoto (PNOA/IGN)": ortofotoIGN },
    {}
  ).addTo(mapa);

  cargarDatos();
}

async function cargarDatos() {
  const { data, error } = await supabase.from("v_mapa_patrimonio").select("*");
  if (error) {
    console.error("Error cargando v_mapa_patrimonio:", error);
    document.getElementById("estado-carga").textContent =
      "Error al cargar los datos. Revisa la consola (F12).";
    return;
  }

  todosLosRegistros = data;
  document.getElementById("estado-carga").textContent = `${data.length} elementos cargados.`;

  // agrupar por categoria para poder mostrar/ocultar con los filtros
  for (const categoria of Object.keys(ESTILO_POR_CATEGORIA)) {
    capasPorCategoria[categoria] = L.layerGroup().addTo(mapa);
  }

  for (const registro of data) {
    if (!registro.geom) continue; // sin coordenadas (ej. Estandarte Gamazada)
    const estilo = ESTILO_POR_CATEGORIA[registro.categoria] || { color: "#000", radius: 6 };

    const capa = L.geoJSON(registro.geom, {
      pointToLayer: (_, latlng) =>
        L.circleMarker(latlng, {
          radius: estilo.radius,
          color: estilo.color,
          fillColor: estilo.color,
          fillOpacity: 0.8,
        }),
      style: { color: estilo.color, weight: 2, fillOpacity: 0.3 },
    });

    capa.bindPopup(fichaHtml(registro));
    capa.addTo(capasPorCategoria[registro.categoria]);
  }
}

function fichaHtml(registro) {
  return `
    <div class="ficha-popup">
      <h3>${escaparHtml(registro.nombre)}</h3>
      <p><strong>Categoría:</strong> ${escaparHtml(registro.categoria)}</p>
      ${registro.clasificacion ? `<p><strong>Clasificación:</strong> ${escaparHtml(registro.clasificacion)}</p>` : ""}
      ${registro.grado_conservacion ? `<p><strong>Conservación:</strong> ${escaparHtml(registro.grado_conservacion)}</p>` : ""}
      ${registro.grado_proteccion ? `<p><strong>Protección:</strong> ${escaparHtml(registro.grado_proteccion)}</p>` : ""}
      ${registro.descripcion ? `<p>${escaparHtml(registro.descripcion).slice(0, 300)}${registro.descripcion.length > 300 ? "…" : ""}</p>` : ""}
    </div>
  `;
}

function escaparHtml(texto) {
  const div = document.createElement("div");
  div.textContent = String(texto);
  return div.innerHTML;
}

export function alternarCategoria(categoria, visible) {
  const capa = capasPorCategoria[categoria];
  if (!capa) return;
  if (visible) {
    mapa.addLayer(capa);
  } else {
    mapa.removeLayer(capa);
  }
}

export function categoriasDisponibles() {
  return Object.keys(ESTILO_POR_CATEGORIA);
}
