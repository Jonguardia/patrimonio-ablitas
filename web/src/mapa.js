import { supabase } from "./supabaseClient.js";
import { CATEGORIAS_VISIBLES } from "./categorias.js";

// Colores por categoria, para distinguir en el mapa
const ESTILO_POR_CATEGORIA = {
  arqueologico: { color: "#8B4513", radius: 6 },
  religioso: { color: "#6A0DAD", radius: 7 },
  civil: { color: "#1E88E5", radius: 7 },
  industrial: { color: "#757575", radius: 7 },
  natural: { color: "#2E7D32", radius: 7 },
  turistico: { color: "#F9A825", radius: 7 },
  equipamiento: { color: "#D81B60", radius: 7 },
};

let mapa;
let capasPorCategoria = {}; // categoria -> L.layerGroup (anadido al mapa)
let entradas = [];          // [{ registro, capa, nombreNormalizado }]
let categoriaVisible = {};  // categoria -> bool
let textoBusqueda = "";
let tipologiaSeleccionada = ""; // filtro adicional, solo aplica a "arqueologico"

export async function iniciarMapa() {
  mapa = L.map("mapa").setView([42.0, -1.65], 13); // centro aproximado de Ablitas

  // --- Capas base ---
  const osm = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap",
  });

  const ortofotoIGN = L.tileLayer.wms("https://www.ign.es/wms-inspire/pnoa-ma?", {
    layers: "OI.OrthoimageCoverage",
    format: "image/jpeg",
    transparent: false,
    attribution: "PNOA — Instituto Geográfico Nacional",
  });

  // Grupo de capas de catastro de IDENA (parcelas rusticas, urbanas, viales...)
  const catastroIdena = L.tileLayer.wms("http://idena.navarra.es/ogc/wms", {
    layers: "IDENA:catastro",
    format: "image/png",
    transparent: true,
    attribution: "IDENA — Gobierno de Navarra",
  });

  osm.addTo(mapa);

  const controlCapas = L.control
    .layers(
      {
        "Mapa (OpenStreetMap)": osm,
        "Ortofoto (PNOA/IGN)": ortofotoIGN,
      },
      {
        "Catastro (IDENA/SITNA)": catastroIdena,
      }
    )
    .addTo(mapa);

  for (const categoria of CATEGORIAS_VISIBLES) {
    capasPorCategoria[categoria] = L.layerGroup().addTo(mapa);
    categoriaVisible[categoria] = true;
  }

  await Promise.all([cargarDatos(), cargarCapasReferencia(controlCapas)]);
}

// Capas de referencia tomadas del proyecto QGIS (exportadas a GeoJSON):
// limite municipal, habitats prioritarios y habitats de interes. Se
// cargan como ficheros estaticos (web/data/*.geojson) y se anaden al
// mismo selector de capas que el catastro, apagadas por defecto para
// no saturar el mapa a quien no las necesite.
async function cargarCapasReferencia(controlCapas) {
  const definiciones = [
    {
      nombre: "Límite municipal",
      archivo: "data/limite_municipal.geojson",
      estilo: { color: "#B71C1C", weight: 3, fill: false },
    },
    {
      nombre: "Hábitats prioritarios",
      archivo: "data/habitats_prioritarios.geojson",
      estilo: { color: "#1B5E20", weight: 1, fillColor: "#2E7D32", fillOpacity: 0.35 },
    },
    {
      nombre: "Hábitats de interés",
      archivo: "data/habitats_interes.geojson",
      estilo: { color: "#01579B", weight: 1, fillColor: "#0288D1", fillOpacity: 0.25 },
    },
  ];

  for (const { nombre, archivo, estilo } of definiciones) {
    try {
      const respuesta = await fetch(archivo);
      if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
      const geojson = await respuesta.json();
      const capa = L.geoJSON(geojson, {
        style: estilo,
        onEachFeature: (feature, capaIndividual) => {
          const etiqueta = feature.properties?.HABITATUE1 || feature.properties?.NAMEUNIT;
          if (etiqueta) capaIndividual.bindPopup(escaparHtml(etiqueta));
        },
      });
      controlCapas.addOverlay(capa, nombre);
    } catch (error) {
      console.error(`No se ha podido cargar la capa "${nombre}" (${archivo}):`, error);
    }
  }
}

async function cargarDatos() {
  const { data, error } = await supabase.from("v_mapa_patrimonio").select("*");
  if (error) {
    console.error("Error cargando v_mapa_patrimonio:", error);
    document.getElementById("estado-carga").textContent =
      "Error al cargar los datos. Revisa la consola (F12).";
    return;
  }

  document.getElementById("estado-carga").textContent = `${data.length} elementos cargados.`;

  entradas = [];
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

    entradas.push({
      registro,
      capa,
      nombreNormalizado: normalizarTexto(registro.nombre || ""),
    });
  }

  aplicarFiltros();
}

function normalizarTexto(texto) {
  return String(texto)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, ""); // quita acentos para que la busqueda sea mas tolerante
}

function fichaHtml(registro) {
  const enlaceEditar = `formulario.html?categoria=${encodeURIComponent(registro.categoria)}&id=${registro.id}`;
  const enlaceFicha = `ficha.html?categoria=${encodeURIComponent(registro.categoria)}&id=${registro.id}`;
  return `
    <div class="ficha-popup">
      <h3>${escaparHtml(registro.nombre)}</h3>
      <p><strong>Categoría:</strong> ${escaparHtml(registro.categoria)}</p>
      ${registro.clasificacion ? `<p><strong>Clasificación:</strong> ${escaparHtml(registro.clasificacion)}</p>` : ""}
      ${registro.grado_conservacion ? `<p><strong>Conservación:</strong> ${escaparHtml(registro.grado_conservacion)}</p>` : ""}
      ${registro.grado_proteccion ? `<p><strong>Protección:</strong> ${escaparHtml(registro.grado_proteccion)}</p>` : ""}
      ${registro.descripcion ? `<p>${escaparHtml(registro.descripcion).slice(0, 220)}${registro.descripcion.length > 220 ? "…" : ""}</p>` : ""}
      <div class="ficha-popup-botones">
        <a href="${enlaceFicha}">Ver ficha</a>
        <a href="${enlaceEditar}">Editar</a>
      </div>
    </div>
  `;
}

function escaparHtml(texto) {
  const div = document.createElement("div");
  div.textContent = String(texto);
  return div.innerHTML;
}

// Recorre todas las entradas y decide, segun categoria visible + texto de
// busqueda, si cada marcador va dentro de su layerGroup o no.
function aplicarFiltros() {
  for (const grupo of Object.values(capasPorCategoria)) {
    grupo.clearLayers();
  }

  let visibles = 0;
  for (const entrada of entradas) {
    const { registro, capa, nombreNormalizado } = entrada;
    const categoriaOk = categoriaVisible[registro.categoria];
    const textoOk = textoBusqueda === "" || nombreNormalizado.includes(textoBusqueda);
    const tipologiaOk =
      tipologiaSeleccionada === "" ||
      registro.categoria !== "arqueologico" ||
      separarTipologias(registro.clasificacion).includes(tipologiaSeleccionada);
    if (categoriaOk && textoOk && tipologiaOk) {
      capa.addTo(capasPorCategoria[registro.categoria]);
      visibles++;
    }
  }

  const totalCargado = entradas.length;
  document.getElementById("estado-carga").textContent =
    textoBusqueda === "" && Object.values(categoriaVisible).every(Boolean)
      ? `${totalCargado} elementos cargados.`
      : `${visibles} de ${totalCargado} elementos visibles.`;
}

export function alternarCategoria(categoria, visible) {
  categoriaVisible[categoria] = visible;
  aplicarFiltros();
}

export function aplicarBusqueda(texto) {
  textoBusqueda = normalizarTexto(texto || "");
  aplicarFiltros();
}

export function categoriasDisponibles() {
  return CATEGORIAS_VISIBLES;
}

// Un mismo yacimiento puede abarcar varias epocas a la vez (p.ej.
// "Bronce-Hierro" si el lugar estuvo ocupado en ambos periodos), igual
// que en QGIS un yacimiento puede aparecer a la vez en la capa "Bronce"
// y en la capa "Hierro". En esta base de datos el separador real que se
// usa en "clasificacion_cultural" es el guion (ej. "Hierro-Romano-Edad
// Media"), aunque tambien se admiten coma, punto y coma, barra o la
// palabra "y" por si en el futuro se escribe de otra forma. OJO: un
// periodo individual puede llevar su propio espacio ("Edad Media",
// "Paleolítico Medio") pero ninguno lleva guion en su nombre, asi que
// separar por guion no los rompe.
function separarTipologias(texto) {
  if (!texto) return [];
  return texto
    .split(/-|[,;/]| y /i)
    .map((parte) => parte.trim())
    .filter((parte) => parte !== "");
}

// Valores distintos de "clasificacion" (clasificacion_cultural en la
// tabla) presentes entre los yacimientos arqueologicos cargados, para
// construir el desplegable de "tipo de yacimiento". Se calculan de los
// datos reales en vez de un listado fijo, asi siempre reflejan lo que
// hay de verdad en la base de datos, y cada yacimiento con varios
// periodos aporta una opcion por cada uno de ellos (igual que en QGIS).
export function obtenerTipologiasArqueologico() {
  const valores = new Set();
  for (const { registro } of entradas) {
    if (registro.categoria === "arqueologico") {
      for (const tipologia of separarTipologias(registro.clasificacion)) {
        valores.add(tipologia);
      }
    }
  }
  return [...valores].sort((a, b) => a.localeCompare(b, "es"));
}

export function aplicarFiltroTipologia(valor) {
  tipologiaSeleccionada = valor || "";
  aplicarFiltros();
}

// Para el desplegable de sugerencias de busqueda: devuelve hasta
// "maximo" coincidencias con nombre + categoria + id.
export function buscarSugerencias(texto, maximo = 8) {
  const normal = normalizarTexto(texto || "");
  if (!normal) return [];
  return entradas
    .filter((e) => e.nombreNormalizado.includes(normal))
    .slice(0, maximo)
    .map((e) => ({ id: e.registro.id, categoria: e.registro.categoria, nombre: e.registro.nombre }));
}

// Centra el mapa en un elemento concreto (elegido en el desplegable de
// sugerencias) y abre su ficha emergente. Si su categoria estaba oculta
// por los filtros, la vuelve a mostrar primero.
export function centrarEnElemento(categoria, id) {
  const entrada = entradas.find((e) => e.registro.categoria === categoria && e.registro.id === id);
  if (!entrada) return;

  if (!categoriaVisible[categoria]) {
    categoriaVisible[categoria] = true;
    const casilla = document.querySelector(`#filtros input[data-categoria="${categoria}"]`);
    if (casilla) casilla.checked = true;
    aplicarFiltros();
  }

  const centro = entrada.capa.getBounds().getCenter();
  mapa.setView(centro, 17);
  entrada.capa.openPopup(centro);
}
