import { supabase } from "./supabaseClient.js";
import { ETIQUETA_POR_CATEGORIA, CAMPOS_POR_CATEGORIA, enlaceIrA } from "./categorias.js";
import { generarPdfFicha, nombreParaArchivo } from "./pdfFicha.js";
import { convertirAUtm, formatoNumeroEs } from "./utm.js";
import { crearMiniMapa } from "./miniMapa.js";
import { iconoMarcadorSeleccion } from "./mapa.js";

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
  creado_en: "Creado en",
  modificado_en: "Modificado en",
};

let datosActuales = null;
let mapaMiniActual = null;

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

  // "Ver PDF": abre una pestana con el visor de PDF del navegador para
  // revisarlo antes de decidir si se descarga.
  document.getElementById("btn-pdf").addEventListener("click", async () => {
    const botonPdf = document.getElementById("btn-pdf");
    const textoOriginal = botonPdf.textContent;
    // La pestana se abre YA, antes de cualquier "await": si se abre
    // despues de esperar algo (la foto del mapa tarda un poco), el
    // navegador puede bloquearla como si fuera un popup no deseado, al
    // no venir ya "pegada" al clic del usuario.
    const ventanaVistaPrevia = window.open("", "_blank");
    try {
      ventanaVistaPrevia?.document.write(
        "<title>Generando PDF…</title><p style=\"font-family:sans-serif;padding:2rem;color:#555\">Generando el PDF de la ficha…</p>"
      );
    } catch {
      // si por lo que sea no se puede escribir en la pestana, no pasa
      // nada: simplemente se quedara en blanco hasta que cargue el PDF
    }
    botonPdf.disabled = true;
    botonPdf.textContent = "Generando…";
    try {
      const mapaImagen = await capturarMapaFicha();
      generarPdfFicha({
        categoria,
        datos: datosActuales,
        etiquetasCampo: ETIQUETAS_CAMPO,
        mapaImagen,
        ventanaVistaPrevia,
      });
    } finally {
      botonPdf.disabled = false;
      botonPdf.textContent = textoOriginal;
    }
  });

  // "Descargar ficha_nombre.pdf": enlace aparte, visible desde el
  // principio (no hace falta pulsar antes "Ver PDF"), que genera su
  // propio PDF y lo descarga directamente con el nombre correcto — sin
  // pasar por una pestana de vista previa, asi que no tiene el
  // problema del nombre de archivo "suelto" que pone el propio visor
  // de PDF del navegador para una descarga desde un blob:.
  const enlaceDescargaDirecta = document.getElementById("enlace-pdf-directo");
  enlaceDescargaDirecta.addEventListener("click", async (evento) => {
    evento.preventDefault();
    const textoOriginal = enlaceDescargaDirecta.textContent;
    enlaceDescargaDirecta.textContent = "Generando…";
    enlaceDescargaDirecta.setAttribute("aria-disabled", "true");
    try {
      const mapaImagen = await capturarMapaFicha();
      generarPdfFicha({
        categoria,
        datos: datosActuales,
        etiquetasCampo: ETIQUETAS_CAMPO,
        mapaImagen,
      });
    } finally {
      enlaceDescargaDirecta.textContent = textoOriginal;
      enlaceDescargaDirecta.removeAttribute("aria-disabled");
    }
  });
}

// Espera a que el mapa este quieto (sin animacion pendiente) y con los
// tiles ya cargados, para no capturar una imagen a mitad de transicion
// (eso era lo que hacia que la foto del PDF saliera con el encuadre
// equivocado: muy alejada, no el de 300 m que se ve en pantalla).
function esperarMapaAsentado(mapaLeaflet) {
  if (!mapaLeaflet) return Promise.resolve();
  mapaLeaflet.invalidateSize();
  const capa = mapaLeaflet.capaBaseOsm;
  if (!capa || typeof capa.isLoading !== "function" || !capa.isLoading()) {
    // Si no se puede saber si esta cargando, damos un margen fijo
    // corto en vez de capturar al instante.
    return new Promise((resolve) => setTimeout(resolve, 150));
  }
  return new Promise((resolve) => {
    capa.once("load", resolve);
    // Red lenta o tile que nunca "carga" del todo: no bloquear el PDF
    // indefinidamente.
    setTimeout(resolve, 2500);
  });
}

// Convierte el mini-mapa de la ficha (tal cual se ve, con el marcador)
// en una imagen, para poder incluirla en el PDF. Usa html2canvas,
// cargado como <script> global en ficha.html. Si no esta disponible o
// falla (por ejemplo, sin conexion a los servidores de mapas) se sigue
// generando el PDF, simplemente sin la imagen.
async function capturarMapaFicha() {
  const contenedor = document.getElementById("mapa-ficha");
  if (!contenedor || !window.html2canvas) return null;
  // Ocultamos los controles de Leaflet (zoom, "Centrar", atribucion)
  // mientras se hace la captura, para que en el PDF solo salga el mapa.
  contenedor.classList.add("capturando-pdf");
  try {
    await esperarMapaAsentado(mapaMiniActual);
    // "scale" limitado: en pantallas de alta densidad (movil, portatiles
    // modernos) el devicePixelRatio puede ser 2 o 3, y sin tope
    // html2canvas genera una imagen varias veces mas grande de lo que
    // hace falta para un PDF (esto era buena parte de por que el PDF
    // pesaba tanto). Y JPEG en vez de PNG: para una foto de mapa (muchos
    // colores, nada de texto nitido que proteger) pesa mucho menos.
    const canvas = await window.html2canvas(contenedor, {
      useCORS: true,
      logging: false,
      scale: Math.min(window.devicePixelRatio || 1, 1.5),
    });
    return { dataUrl: canvas.toDataURL("image/jpeg", 0.7), ancho: canvas.width, alto: canvas.height };
  } catch (error) {
    console.error("No se ha podido capturar el mapa para el PDF:", error);
    return null;
  } finally {
    contenedor.classList.remove("capturando-pdf");
  }
}

async function renderizar(data) {
  document.getElementById("titulo-ficha").textContent = data.nombre || "(sin nombre)";
  document.getElementById("subtitulo-ficha").textContent = ETIQUETA_POR_CATEGORIA[categoria] || categoria;
  // El nombre del archivo a descargar se sabe desde el principio (solo
  // depende del nombre del elemento), asi que el enlace ya se muestra
  // con el nombre correcto sin esperar a que se genere ningun PDF.
  document.getElementById(
    "enlace-pdf-directo"
  ).textContent = `⬇ Descargar ficha_${nombreParaArchivo(data.nombre)}.pdf`;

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
    mapaMiniActual = mapaMini;
    // Antes se hacia setView(..., 17): quedaba demasiado pegado al
    // punto y no se veia nada de alrededor. Luego se encuadro una zona
    // de 300 m, pero seguia viendose demasiado "ampliado"/cerca del
    // punto; se amplia el encuadre a 600 m en torno al elemento (se ve
    // con bastante mas contexto alrededor), con un margen visual
    // (padding). Esto se ve igual en pantalla y en la foto que se
    // incluye en el PDF, porque es el mismo mapa el que se captura. Sin
    // animacion (animate:false): con la animacion, si se pedia el PDF
    // justo al entrar en la ficha, la foto del mapa podia capturarse a
    // mitad de la transicion de zoom (el mapa se veia "movido"/muy
    // alejado en el PDF, no el encuadre final que se ve en pantalla).
    const centro = L.latLng(data.lat, data.lng);
    mapaMini.fitBounds(centro.toBounds(600), { padding: [24, 24], animate: false });
    L.marker(centro, { icon: iconoMarcadorSeleccion() }).addTo(mapaMini);

    // "Ir a": enlace a Google Maps con la ruta desde el Ayuntamiento de
    // Ablitas (Plaza de los Fueros) hasta este elemento.
    const enlaceIrAEl = document.getElementById("enlace-ir-a");
    const envoltorioIrA = document.getElementById("ir-a-envoltorio");
    if (enlaceIrAEl && envoltorioIrA) {
      enlaceIrAEl.href = enlaceIrA(data.lat, data.lng);
      envoltorioIrA.hidden = false;
    }
  } else {
    document.getElementById("mapa-ficha").textContent = "Este elemento no tiene coordenadas registradas.";
  }
}
