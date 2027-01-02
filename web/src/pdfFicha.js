// Genera un PDF de una sola ficha usando jsPDF + jspdf-autotable
// (cargados como <script> globales en ficha.html, no como modulo,
// porque la version UMD de jsPDF es mas sencilla de usar asi).
//
// LOGOS: el convenio exige que los materiales de difusion lleven el
// escudo/logo del Ayuntamiento de Ablitas y el del Gobierno de Navarra.
// Ambos estan incrustados como PNG en base64 (logoAyuntamiento.js y
// logoGobiernoNavarra.js) para no depender de una peticion de red aparte.
import { LOGO_AYUNTAMIENTO_DATAURL } from "./logoAyuntamiento.js";
import { LOGO_GOBIERNO_NAVARRA_DATAURL } from "./logoGobiernoNavarra.js";

// Campos de fecha/hora que se guardan en ISO (ej.
// "2026-12-30T01:32:45.053661+00:00") y que van siempre al final de la
// tabla, con un formato legible en vez del texto ISO tal cual.
const CAMPOS_FECHA = new Set(["creado_en", "modificado_en"]);

// coordenada_x/coordenada_y llegan ya formateadas para la ficha en
// pantalla con un " m" al final (ej. "614423,94 m"); en el PDF se
// quita, queda mas limpio en la tabla.
const CAMPOS_SIN_UNIDAD_PDF = new Set(["coordenada_x", "coordenada_y"]);

export function generarPdfFicha({ categoria, datos, etiquetasCampo, mapaImagen, ventanaVistaPrevia }) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const anchoPagina = doc.internal.pageSize.getWidth();

  dibujarLogos(doc, anchoPagina);

  doc.setFontSize(16);
  doc.setFont(undefined, "bold");
  doc.text(datos.nombre || "(sin nombre)", 14, 38);

  doc.setFontSize(11);
  doc.setFont(undefined, "normal");
  doc.text(`Ficha de patrimonio cultural — ${etiquetaCategoria(categoria)}`, 14, 45);
  doc.text(`Municipio: Ablitas (Navarra)`, 14, 51);

  let inicioTabla = 58;
  if (mapaImagen?.dataUrl && mapaImagen.ancho && mapaImagen.alto) {
    // Mas pequena que antes (antes ocupaba casi todo el ancho de la
    // pagina) para que la ficha entera quepa en una sola hoja.
    const anchoMaximo = 95;
    const altoMaximo = 65;
    let anchoImagen = anchoMaximo;
    let altoImagen = anchoImagen * (mapaImagen.alto / mapaImagen.ancho);
    if (altoImagen > altoMaximo) {
      altoImagen = altoMaximo;
      anchoImagen = altoImagen * (mapaImagen.ancho / mapaImagen.alto);
    }
    doc.addImage(mapaImagen.dataUrl, "JPEG", 14, inicioTabla, anchoImagen, altoImagen);
    inicioTabla += altoImagen + 8;
  }

  // Las filas normales van primero; "Creado en"/"Modificado en" se
  // guardan aparte para ponerlas siempre al final de la tabla.
  const filasNormales = [];
  const filasFecha = [];
  const camposOcultos = new Set(["nombre", "lat", "lng", "id"]);
  for (const [clave, valor] of Object.entries(datos)) {
    if (camposOcultos.has(clave) || valor === null || valor === undefined || valor === "") continue;
    const etiqueta = etiquetasCampo[clave] || clave;
    if (CAMPOS_FECHA.has(clave)) {
      filasFecha.push([etiqueta, formatoFechaLegible(valor)]);
      continue;
    }
    let texto = typeof valor === "boolean" ? (valor ? "Sí" : "No") : String(valor);
    if (CAMPOS_SIN_UNIDAD_PDF.has(clave)) texto = texto.replace(/\s*m$/, "");
    filasNormales.push([etiqueta, texto]);
  }

  doc.autoTable({
    startY: inicioTabla,
    head: [["Campo", "Valor"]],
    body: [...filasNormales, ...filasFecha],
    styles: { fontSize: 10, cellPadding: 2 },
    headStyles: { fillColor: [139, 69, 19] }, // marron, a juego con el resto de la web
    columnStyles: { 0: { fontStyle: "bold", cellWidth: 55 } },
  });

  const finalY = doc.lastAutoTable.finalY || 58;
  doc.setFontSize(9);
  doc.setTextColor(120);
  doc.text(
    `Plan Director del Patrimonio Cultural de Ablitas — documento generado automáticamente el ${new Date().toLocaleDateString("es-ES")}`,
    14,
    Math.min(finalY + 10, doc.internal.pageSize.getHeight() - 10)
  );

  const nombreArchivo = `ficha_${nombreParaArchivo(datos.nombre)}.pdf`;
  doc.setProperties({ title: nombreArchivo.replace(/\.pdf$/, "") });

  // En vez de descargarlo directamente, se abre en una pestana con el
  // visor de PDF del propio navegador: ahi se puede revisar antes de
  // decidir si se descarga. Si la pestana no se pudo abrir (bloqueador
  // de ventanas emergentes, por ejemplo), se cae en la descarga directa
  // de toda la vida para no perder el PDF generado.
  //
  // El boton de descarga que trae el visor del navegador (dentro de esa
  // pestana) NO respeta el nombre de archivo (usa un identificador
  // suelto tipo "875a2331-....pdf", una limitacion del propio
  // navegador: no hay forma de ponerle nombre a una descarga que sale
  // de un blob: sin pasar por un enlace nuestro). Por eso se devuelve
  // aqui tambien un enlace de descarga directa (con el nombre bueno)
  // para quien lo necesite, en vez de confiar en el boton del visor.
  if (ventanaVistaPrevia && !ventanaVistaPrevia.closed) {
    const blobUrl = doc.output("bloburl");
    ventanaVistaPrevia.location.href = blobUrl;
    return { blobUrl, nombreArchivo };
  }
  doc.save(nombreArchivo);
  return null;
}

function dibujarLogos(doc, anchoPagina) {
  // Escudo real del Ayuntamiento de Ablitas (proporcion 156x200 del PNG original)
  const alturaEscudo = 16;
  const anchoEscudo = alturaEscudo * (156 / 200);
  doc.addImage(LOGO_AYUNTAMIENTO_DATAURL, "PNG", 14, 8, anchoEscudo, alturaEscudo);

  // Logo real del Gobierno de Navarra (proporcion 3840x964 del PNG original)
  const anchoLogoGN = 42;
  const altoLogoGN = anchoLogoGN * (964 / 3840);
  doc.addImage(
    LOGO_GOBIERNO_NAVARRA_DATAURL,
    "PNG",
    anchoPagina - 14 - anchoLogoGN,
    8 + (alturaEscudo - altoLogoGN) / 2,
    anchoLogoGN,
    altoLogoGN
  );
}

// Convierte una fecha/hora ISO ("2026-12-30T01:32:45.053661+00:00",
// dificil de leer) en algo legible ("30/12/2026, 02:32"), en la hora
// de Ablitas (Europa/Madrid). Si por lo que sea no se puede interpretar,
// se deja el texto tal cual en vez de romper el PDF.
function formatoFechaLegible(valorIso) {
  const fecha = new Date(valorIso);
  if (Number.isNaN(fecha.getTime())) return String(valorIso);
  return fecha.toLocaleString("es-ES", {
    timeZone: "Europe/Madrid",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Nombre de archivo a partir del nombre del elemento: primero se
// quitan los acentos (para que "Volandín" de "voland_n" en vez de
// "volandin"), y solo despues se cambian los huecos que queden
// (espacios, etc.) por "_". Antes se quitaban los acentos y los
// espacios en el mismo paso, y una vocal con tilde acababa convertida
// en un "_" de mas.
export function nombreParaArchivo(nombre) {
  const sinTildes = String(nombre || "elemento")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  return sinTildes.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "elemento";
}

function etiquetaCategoria(categoria) {
  const etiquetas = {
    arqueologico: "Yacimiento arqueológico",
    religioso: "Patrimonio religioso",
    civil: "Patrimonio civil",
    industrial: "Patrimonio industrial",
    natural: "Patrimonio natural",
    turistico: "Hito turístico",
    equipamiento: "Equipamiento municipal",
  };
  return etiquetas[categoria] || categoria;
}
