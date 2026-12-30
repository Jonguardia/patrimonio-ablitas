// Genera un PDF de una sola ficha usando jsPDF + jspdf-autotable
// (cargados como <script> globales en ficha.html, no como modulo,
// porque la version UMD de jsPDF es mas sencilla de usar asi).
//
// LOGOS: el convenio exige que los materiales de difusion lleven el
// escudo/logo del Ayuntamiento de Ablitas y el del Gobierno de Navarra.
// El del Ayuntamiento ya esta incrustado (logoAyuntamiento.js, PNG en
// base64 para no depender de una peticion de red aparte). El del
// Gobierno de Navarra sigue pendiente: en cuanto se tenga el archivo
// de imagen real (no la pagina web de Wikipedia, si no la imagen en si,
// p.ej. descargandola directamente desde
// https://upload.wikimedia.org/wikipedia/commons/a/a4/Logotipo_del_Gobierno_de_Navarra.svg),
// convertirla a PNG igual que se hizo con el escudo de Ablitas y
// repetir el mismo patron en dibujarLogos().
import { LOGO_AYUNTAMIENTO_DATAURL } from "./logoAyuntamiento.js";

export function generarPdfFicha({ categoria, datos, etiquetasCampo }) {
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

  const filas = [];
  const camposOcultos = new Set(["nombre", "lat", "lng", "id"]);
  for (const [clave, valor] of Object.entries(datos)) {
    if (camposOcultos.has(clave) || valor === null || valor === undefined || valor === "") continue;
    const etiqueta = etiquetasCampo[clave] || clave;
    const texto = typeof valor === "boolean" ? (valor ? "Sí" : "No") : String(valor);
    filas.push([etiqueta, texto]);
  }

  doc.autoTable({
    startY: 58,
    head: [["Campo", "Valor"]],
    body: filas,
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

  const nombreArchivo = `ficha_${(datos.nombre || "elemento").toLowerCase().replace(/[^a-z0-9]+/g, "_")}.pdf`;
  doc.save(nombreArchivo);
}

function dibujarLogos(doc, anchoPagina) {
  // Escudo real del Ayuntamiento de Ablitas (proporcion 156x200 del PNG original)
  const alturaEscudo = 16;
  const anchoEscudo = alturaEscudo * (156 / 200);
  doc.addImage(LOGO_AYUNTAMIENTO_DATAURL, "PNG", 14, 8, anchoEscudo, alturaEscudo);

  // Gobierno de Navarra: pendiente de incrustar la imagen real (ver nota arriba)
  doc.setDrawColor(200);
  doc.setFontSize(7);
  doc.setTextColor(150);
  doc.rect(anchoPagina - 49, 10, 35, 14);
  doc.text("LOGO GOBIERNO\nDE NAVARRA", anchoPagina - 47, 16, { maxWidth: 31 });
  doc.setTextColor(0);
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
