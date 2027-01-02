// Panel de "Estadísticas": un resumen rapido de numeros del catalogo
// (cuantos hay de cada categoria, de cada periodo, como esta de
// completa la informacion...), calculado al vuelo a partir de los
// mismos datos que usa la tabla "como Excel" (no hace falta guardar
// nada nuevo en la base de datos).
import { supabase } from "./supabaseClient.js";
import { CATEGORIAS_VISIBLES, ETIQUETA_POR_CATEGORIA } from "./categorias.js";
import { GRUPOS_TIPOLOGIA, gruposCoincidentes } from "./mapa.js";

export function iniciarEstadisticas() {
  document.getElementById("btn-estadisticas")?.addEventListener("click", abrirEstadisticas);
}

async function obtenerTodosLosRegistros() {
  const resultados = await Promise.all(
    CATEGORIAS_VISIBLES.map(async (categoria) => {
      const { data, error } = await supabase.rpc("listar_elementos", { p_categoria: categoria });
      if (error) {
        console.error(`Error cargando ${categoria} para las estadísticas:`, error);
        return [];
      }
      return (data || []).map((fila) => ({ ...fila, categoria }));
    })
  );
  return resultados.flat();
}

function porcentaje(parte, total, decimales = 1) {
  if (!total) return "0%";
  return `${((parte / total) * 100).toFixed(decimales)}%`;
}

function promedio(numeros) {
  if (!numeros.length) return null;
  return numeros.reduce((suma, n) => suma + n, 0) / numeros.length;
}

async function abrirEstadisticas() {
  document.getElementById("modal-estadisticas")?.remove();

  const fondo = document.createElement("div");
  fondo.id = "modal-estadisticas";
  fondo.className = "modal-fondo";
  fondo.addEventListener("click", (evento) => {
    if (evento.target === fondo) cerrar();
  });

  const tarjeta = document.createElement("div");
  tarjeta.className = "modal-tarjeta modal-tarjeta-estadisticas";

  const cabecera = document.createElement("div");
  cabecera.className = "modal-cabecera";
  const titulo = document.createElement("h2");
  titulo.textContent = "Estadísticas del catálogo";
  const botonCerrar = document.createElement("button");
  botonCerrar.type = "button";
  botonCerrar.className = "modal-cerrar";
  botonCerrar.setAttribute("aria-label", "Cerrar");
  botonCerrar.textContent = "×";
  botonCerrar.addEventListener("click", cerrar);
  cabecera.appendChild(titulo);
  cabecera.appendChild(botonCerrar);

  const cuerpo = document.createElement("div");
  cuerpo.className = "modal-estadisticas-cuerpo";
  cuerpo.textContent = "Calculando…";

  tarjeta.appendChild(cabecera);
  tarjeta.appendChild(cuerpo);
  fondo.appendChild(tarjeta);
  document.body.appendChild(fondo);
  document.addEventListener("keydown", escapeParaCerrar);

  const registros = await obtenerTodosLosRegistros();
  cuerpo.innerHTML = "";
  cuerpo.appendChild(construirContenido(registros));

  function cerrar() {
    fondo.remove();
    document.removeEventListener("keydown", escapeParaCerrar);
  }
  function escapeParaCerrar(evento) {
    if (evento.key === "Escape") cerrar();
  }
}

function construirContenido(registros) {
  const contenedor = document.createElement("div");
  const total = registros.length;

  if (total === 0) {
    contenedor.textContent = "Todavía no hay elementos en el catálogo.";
    return contenedor;
  }

  contenedor.appendChild(
    bloque(
      "Por categoría",
      CATEGORIAS_VISIBLES.map((categoria) => {
        const n = registros.filter((r) => r.categoria === categoria).length;
        return { etiqueta: ETIQUETA_POR_CATEGORIA[categoria] || categoria, n, total };
      })
    )
  );

  const arqueologicos = registros.filter((r) => r.categoria === "arqueologico");
  if (arqueologicos.length) {
    const filasPeriodo = GRUPOS_TIPOLOGIA.map((grupo) => {
      const n = arqueologicos.filter((r) => gruposCoincidentes(r.clasificacion_cultural).some((g) => g.id === grupo.id)).length;
      return { etiqueta: grupo.etiqueta, n, total: arqueologicos.length };
    });
    const bloquePeriodos = bloque(`Yacimientos arqueológicos por periodo (de ${arqueologicos.length})`, filasPeriodo);
    const nota = document.createElement("p");
    nota.className = "nota-estadisticas";
    nota.textContent = "Pueden sumar más de 100 %: un yacimiento puede tener varios periodos a la vez.";
    bloquePeriodos.appendChild(nota);
    contenedor.appendChild(bloquePeriodos);
  }

  const conSuelo = registros.filter((r) => r.tipo_suelo);
  if (conSuelo.length) {
    const tipos = [...new Set(conSuelo.map((r) => r.tipo_suelo))];
    contenedor.appendChild(
      bloque(
        "Tipo de suelo",
        tipos.map((tipo) => ({ etiqueta: tipo, n: conSuelo.filter((r) => r.tipo_suelo === tipo).length, total: conSuelo.length }))
      )
    );
  }

  // Grado de conservacion: es un campo "percent" (0-100), asi que se
  // puede promediar directamente. Se muestra el promedio general y el
  // de cada categoria que lo usa.
  const conConservacion = registros.filter((r) => r.grado_conservacion !== null && r.grado_conservacion !== undefined);
  if (conConservacion.length) {
    const filas = [{ etiqueta: "Todas las categorías", n: Math.round(promedio(conConservacion.map((r) => Number(r.grado_conservacion)))), total: 100 }];
    for (const categoria of CATEGORIAS_VISIBLES) {
      const delCategoria = conConservacion.filter((r) => r.categoria === categoria);
      if (!delCategoria.length) continue;
      filas.push({
        etiqueta: ETIQUETA_POR_CATEGORIA[categoria] || categoria,
        n: Math.round(promedio(delCategoria.map((r) => Number(r.grado_conservacion)))),
        total: 100,
      });
    }
    contenedor.appendChild(bloque("Grado de conservación medio", filas, { sufijoEtiqueta: "%" }));
  }

  // "Que tan completa" esta la informacion: util para que Marta/Sandra
  // vean que falta por rellenar.
  contenedor.appendChild(
    bloque("Completitud de los datos", [
      { etiqueta: "Con coordenadas en el mapa", n: registros.filter((r) => r.lat != null && r.lng != null).length, total },
      { etiqueta: "Con descripción", n: registros.filter((r) => r.descripcion).length, total },
      { etiqueta: "Con observaciones", n: registros.filter((r) => r.observaciones).length, total },
    ])
  );

  const editables = registros.filter((r) => r.categoria === "religioso" || r.categoria === "civil");
  if (editables.length) {
    contenedor.appendChild(
      bloque(`Grado de protección registrado (de ${editables.length} de religioso/civil)`, [
        { etiqueta: "Con grado de protección", n: editables.filter((r) => r.grado_proteccion).length, total: editables.length },
      ])
    );
  }

  return contenedor;
}

// Una seccion con titulo y una barra de porcentaje por cada fila.
// "n"/"total" son numeros (no ya el %), salvo cuando sufijoEtiqueta es
// "%" y "n" ya es directamente el porcentaje (0-100) a mostrar.
function bloque(titulo, filas, opciones = {}) {
  const seccion = document.createElement("section");
  seccion.className = "bloque-estadisticas";
  const h3 = document.createElement("h3");
  h3.textContent = titulo;
  seccion.appendChild(h3);

  for (const fila of filas) {
    const esPorcentajeDirecto = opciones.sufijoEtiqueta === "%";
    const pct = esPorcentajeDirecto ? fila.n : fila.total ? (fila.n / fila.total) * 100 : 0;
    const textoDerecha = esPorcentajeDirecto ? `${fila.n}%` : `${fila.n} (${porcentaje(fila.n, fila.total)})`;

    const filaEl = document.createElement("div");
    filaEl.className = "fila-estadistica";
    const etiquetaEl = document.createElement("span");
    etiquetaEl.className = "fila-estadistica-etiqueta";
    etiquetaEl.textContent = fila.etiqueta;
    const barra = document.createElement("div");
    barra.className = "barra-estadistica";
    const relleno = document.createElement("div");
    relleno.className = "barra-estadistica-relleno";
    relleno.style.width = `${Math.max(0, Math.min(100, pct))}%`;
    barra.appendChild(relleno);
    const valorEl = document.createElement("span");
    valorEl.className = "fila-estadistica-valor";
    valorEl.textContent = textoDerecha;

    filaEl.appendChild(etiquetaEl);
    filaEl.appendChild(barra);
    filaEl.appendChild(valorEl);
    seccion.appendChild(filaEl);
  }

  return seccion;
}
