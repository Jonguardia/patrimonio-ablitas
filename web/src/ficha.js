import { supabase } from "./supabaseClient.js";
import { ETIQUETA_POR_CATEGORIA, CAMPOS_POR_CATEGORIA } from "./categorias.js";
import { generarPdfFicha } from "./pdfFicha.js";

const parametros = new URLSearchParams(window.location.search);
const categoria = parametros.get("categoria");
const id = parametros.get("id") ? Number(parametros.get("id")) : null;

const ETIQUETAS_CAMPO = {
  nombre: "Nombre",
  municipio: "Municipio",
  merindad: "Merindad",
  codigo_yacimiento: "Código de yacimiento",
  tipo_suelo: "Tipo de suelo",
  extension_m2: "Extensión (m²)",
  clasificacion_cultural: "Clasificación cultural",
  clasificacion_natural: "Clasificación natural",
  tipologia: "Tipología",
  grado_conservacion: "Grado de conservación",
  grado_proteccion: "Grado de protección",
  sigla_documentacion: "Sigla de documentación",
  descripcion: "Descripción",
  restauraciones: "Restauraciones",
  observaciones: "Observaciones",
  tipo: "Tipo",
  visitable: "Visitable",
  capacidad: "Capacidad (personas)",
};

let datosActuales = null;

export async function iniciarFicha() {
  if (!categoria || !id) {
    document.getElementById("contenido-ficha").textContent = "Elemento no especificado.";
    return;
  }

  const { data, error } = await supabase.rpc("obtener_elemento", {
    p_categoria: categoria,
    p_id: id,
  });

  if (error || !data) {
    console.error("Error cargando ficha:", error);
    document.getElementById("contenido-ficha").textContent = "No se ha podido cargar este elemento.";
    return;
  }

  datosActuales = data;
  renderizar(data);

  document.getElementById("enlace-editar").href = `formulario.html?categoria=${categoria}&id=${id}`;
  document.getElementById("btn-pdf").addEventListener("click", () => {
    generarPdfFicha({ categoria, datos: datosActuales, etiquetasCampo: ETIQUETAS_CAMPO });
  });
}

function renderizar(data) {
  document.getElementById("titulo-ficha").textContent = data.nombre || "(sin nombre)";
  document.getElementById("subtitulo-ficha").textContent = ETIQUETA_POR_CATEGORIA[categoria] || categoria;

  const dl = document.getElementById("lista-campos");
  dl.innerHTML = "";

  const camposAMostrar = ["nombre", "municipio", ...( (CAMPOS_POR_CATEGORIA[categoria] || []).map(c => c.key) )];

  for (const clave of camposAMostrar) {
    const valor = data[clave];
    if (valor === null || valor === undefined || valor === "") continue;
    const dt = document.createElement("dt");
    dt.textContent = ETIQUETAS_CAMPO[clave] || clave;
    const dd = document.createElement("dd");
    dd.textContent = typeof valor === "boolean" ? (valor ? "Sí" : "No") : String(valor);
    dl.appendChild(dt);
    dl.appendChild(dd);
  }

  if (data.lat != null && data.lng != null) {
    const mapaMini = L.map("mapa-ficha", { zoomControl: false, dragging: false, scrollWheelZoom: false })
      .setView([data.lat, data.lng], 16);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap",
    }).addTo(mapaMini);
    L.marker([data.lat, data.lng]).addTo(mapaMini);
  } else {
    document.getElementById("mapa-ficha").textContent = "Este elemento no tiene coordenadas registradas.";
  }
}
