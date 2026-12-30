import { supabase } from "./supabaseClient.js";
import { TABLA_POR_CATEGORIA, ETIQUETA_POR_CATEGORIA } from "./categorias.js";

// --- EXPORTAR --------------------------------------------------------
// Genera un .xlsx con una hoja por categoria, usando exactamente las
// mismas columnas que espera la importacion (asi "exportar -> editar en
// Excel -> importar" funciona siempre sin tener que adivinar nombres de
// columnas).
export async function exportarTodoAExcel(actualizarEstado) {
  const libro = XLSX.utils.book_new();

  for (const categoria of Object.keys(TABLA_POR_CATEGORIA)) {
    actualizarEstado?.(`Exportando ${ETIQUETA_POR_CATEGORIA[categoria]}…`);
    const { data, error } = await supabase.rpc("listar_elementos", { p_categoria: categoria });
    if (error) {
      console.error(`Error exportando ${categoria}:`, error);
      continue;
    }
    const filas = (data || []).map(limpiarFilaParaExcel);
    const hoja = XLSX.utils.json_to_sheet(filas);
    // Nombres de hoja de Excel: maximo 31 caracteres, sin ciertos simbolos
    const nombreHoja = ETIQUETA_POR_CATEGORIA[categoria].slice(0, 31);
    XLSX.utils.book_append_sheet(libro, hoja, nombreHoja);
  }

  actualizarEstado?.("Generando archivo…");
  const fecha = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(libro, `patrimonio_ablitas_${fecha}.xlsx`);
  actualizarEstado?.("Listo. Descarga iniciada.");
}

function limpiarFilaParaExcel(fila) {
  // quitamos columnas tecnicas que no interesa editar a mano
  const { creado_en, modificado_en, modificado_por, ...resto } = fila;
  return resto;
}

// --- IMPORTAR ----------------------------------------------------------
// Lee un .xlsx (tal y como lo genera exportarTodoAExcel) y para cada fila
// de la hoja de la categoria elegida, inserta (si no trae "id") o
// actualiza (si trae "id") el elemento correspondiente.
export async function importarDesdeExcel(archivo, categoria, actualizarEstado) {
  const buffer = await archivo.arrayBuffer();
  const libro = XLSX.read(buffer, { type: "array" });

  const nombreHoja =
    libro.SheetNames.find((n) => n === ETIQUETA_POR_CATEGORIA[categoria]) || libro.SheetNames[0];
  const hoja = libro.Sheets[nombreHoja];
  const filas = XLSX.utils.sheet_to_json(hoja, { defval: "" });

  actualizarEstado?.(`Leídas ${filas.length} filas de la hoja "${nombreHoja}". Importando…`);

  let insertadas = 0;
  let actualizadas = 0;
  let errores = 0;

  for (const [indice, fila] of filas.entries()) {
    const { id, lat, lng, nombre, municipio, ...resto } = fila;

    if (!nombre || String(nombre).trim() === "") continue; // fila vacia, se ignora

    const datos = { nombre: String(nombre).trim(), municipio: municipio ? String(municipio) : "" };
    for (const [clave, valor] of Object.entries(resto)) {
      datos[clave] = valor === "" || valor === undefined || valor === null ? "" : String(valor);
    }

    const { error } = await supabase.rpc("guardar_elemento", {
      p_categoria: categoria,
      p_id: id ? Number(id) : null,
      p_lat: lat === "" || lat === undefined ? null : Number(lat),
      p_lng: lng === "" || lng === undefined ? null : Number(lng),
      p_datos: datos,
    });

    if (error) {
      console.error(`Fila ${indice + 2}:`, error);
      errores++;
    } else if (id) {
      actualizadas++;
    } else {
      insertadas++;
    }

    actualizarEstado?.(`Procesando fila ${indice + 1} de ${filas.length}…`);
  }

  return { insertadas, actualizadas, errores, total: filas.length };
}
