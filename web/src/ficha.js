import { supabase } from "./supabaseClient.js";
import { ETIQUETA_POR_CATEGORIA, CAMPOS_POR_CATEGORIA } from "./categorias.js";
import { generarPdfFicha } from "./pdfFicha.js";
import { convertirAUtm, formatoNumeroEs } from "./utm.js";
import { crearMiniMapa } from "./miniMapa.js";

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
  coordenada_x: "Coordenada X (UTM ETRS89, huso 30N)",
  coordenada_y: "Coordenada Y (UTM ETRS89, huso 30N)",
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
  await renderizar(data);

  document.getElementById("enlace-editar").href = `formulario.html?categoria=${categoria}&id=${id}`;
  document.getElementById("btn-pdf").addEventListener("click", () => {
    generarPdfFicha({ categoria, datos: datosActuales, etiquetasCampo: ETIQUETAS_CAMPO });
  });
}

async function renderizar(data) {
  document.getElementById("titulo-ficha").textContent = data.nombre || "(sin nombre)";
  document.getElementById("subtitulo-ficha").textContent = ETIQUETA_POR_CATEGORIA[categoria] || categoria;

  // Coordenadas en UTM (no en grados decimales): es el sistema que se
  // usa en Navarra/IDENA, mas facil de leer y comparar para el personal
  // del Ayuntamiento. Se guardan como dos campos sueltos (X e Y), cada
  // uno con solo el numero, en vez de una frase larga. Se guardan en el
  // propio "data" para que el PDF (que reutiliza este mismo objeto)
  // tambien las incluya.
  if (data.lat != null && data.lng != null) {
    const utm = convertirAUtm(data.lat, data.lng);
    data.coordenada_x = `${formatoNumeroEs(utm.x)} m`;
    data.coordenada_y = `${formatoNumeroEs(utm.y)} m`;
  }

  const dl = document.getElementById("lista-campos");
  dl.innerHTML = "";

  const camposAMostrar = [
    "nombre",
    "municipio",
    "merindad",
    ...(CAMPOS_POR_CATEGORIA[categoria] || []).map((c) => c.key),
    "coordenada_x",
    "coordenada_y",
  ];

  for (const clave of camposAMostrar) {
    const valor = data[clave];
    if (valor === null || valor === undefined || valor === "") continue;
    const dt = document.createElement("dt");
    dt.textContent = ETIQUETAS_CAMPO[clave] || clave;
    const dd = document.createElement("dd");
    if (clave === "coordenada_x" || clave === "coordenada_y") {
      const texto = document.createElement("span");
      texto.textContent = valor;
      const botonCopiar = document.createElement("button");
      botonCopiar.type = "button";
      botonCopiar.className = "boton-copiar";
      botonCopiar.textContent = "Copiar";
      botonCopiar.addEventListener("click", async () => {
        await navigator.clipboard.writeText(valor);
        botonCopiar.textContent = "¡Copiado!";
        setTimeout(() => (botonCopiar.textContent = "Copiar"), 1500);
      });
      dd.appendChild(texto);
      dd.appendChild(botonCopiar);
    } else {
      dd.textContent = typeof valor === "boolean" ? (valor ? "Sí" : "No") : String(valor);
    }
    dl.appendChild(dt);
    dl.appendChild(dd);
  }

  if (data.lat != null && data.lng != null) {
    const mapaMini = await crearMiniMapa("mapa-ficha");
    mapaMini.setView([data.lat, data.lng], 17);
    L.marker([data.lat, data.lng]).addTo(mapaMini);
  } else {
    document.getElementById("mapa-ficha").textContent = "Este elemento no tiene coordenadas registradas.";
  }
}
