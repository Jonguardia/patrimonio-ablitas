import {
  centrarEnElemento,
  GRUPOS_TIPOLOGIA,
  gruposCoincidentes,
  idsGruposTipologiaActivos,
  categoriasVisiblesActivas,
} from "./mapa.js";
import { supabase } from "./supabaseClient.js";
import { CATEGORIAS_VISIBLES, ETIQUETA_POR_CATEGORIA } from "./categorias.js";
import { convertirAUtm, formatoNumeroEs } from "./utm.js";

// Vista "como Excel" de todos los elementos: se puede buscar, ordenar
// por columna, filtrar por categoria y elegir que columnas se ven (hay
// muchas mas de las que caben a la vez, y no todas aplican a todas las
// categorias). Usa la misma funcion (listar_elementos) que ya usa la
// exportacion a Excel, asi que trae TODOS los campos de cada tabla, no
// solo los que se usan para pintar el mapa.

const COLUMNA_FIJA = { clave: "nombre", etiqueta: "Nombre" };

const COLUMNA_CATEGORIA = { clave: "categoria", etiqueta: "Categoría" };

// Columnas que se pueden activar/desactivar. "soloCategorias" limita en
// que categorias tiene sentido (las demas mostraran "—").
const COLUMNAS_OPCIONALES = [
  { clave: "municipio", etiqueta: "Municipio" },
  { clave: "merindad", etiqueta: "Merindad" },
  { clave: "tipo_suelo", etiqueta: "Tipo de suelo" },
  { clave: "clasificacion_cultural", etiqueta: "Clasificación cultural" },
  { clave: "grado_conservacion", etiqueta: "Conservación" },
  { clave: "coordenada_x", etiqueta: "X (UTM)" },
  { clave: "coordenada_y", etiqueta: "Y (UTM)" },
  { clave: "descripcion", etiqueta: "Descripción" },
  { clave: "observaciones", etiqueta: "Observaciones" },
  { clave: "tipologia", etiqueta: "Tipología", soloCategorias: ["arqueologico"] },
  { clave: "sigla_documentacion", etiqueta: "Sigla", soloCategorias: ["arqueologico"] },
  { clave: "codigo_yacimiento", etiqueta: "Código", soloCategorias: ["arqueologico"] },
  { clave: "extension_m2", etiqueta: "Extensión (m²)", soloCategorias: ["arqueologico"] },
  { clave: "grado_proteccion", etiqueta: "Protección", soloCategorias: ["religioso", "civil"] },
  { clave: "restauraciones", etiqueta: "Restauraciones", soloCategorias: ["religioso", "civil"] },
];

// Agrupacion para el panel de "Columnas": primero las generales (se
// aplican a las 3 tablas), luego las propias de cada tabla, cada grupo
// con su titulo.
const GRUPOS_COLUMNAS = [
  {
    titulo: "Generales",
    claves: [
      "municipio",
      "merindad",
      "tipo_suelo",
      "clasificacion_cultural",
      "grado_conservacion",
      "coordenada_x",
      "coordenada_y",
      "descripcion",
      "observaciones",
    ],
  },
  { titulo: "Yacimientos arqueológicos", claves: ["tipologia", "sigla_documentacion", "codigo_yacimiento", "extension_m2"] },
  { titulo: "Patrimonio religioso y civil", claves: ["grado_proteccion", "restauraciones"] },
];

const CLAVE_COLUMNAS_GUARDADAS = "patrimonio_tabla_columnas";
const COLUMNAS_POR_DEFECTO = ["municipio", "clasificacion_cultural", "grado_conservacion", "descripcion"];

let columnasActivas = cargarColumnasGuardadas();
let orden = { columna: "nombre", ascendente: true };
let categoriaFiltro = "todas";
let textoFiltro = "";
let filasCache = [];
// Si al abrir la tabla el mapa tenia aislado algun periodo (ej. "solo
// Romano"), se respeta aqui tambien: null = sin filtro de periodo, o
// la lista de ids de periodo activos. Se puede quitar desde la propia
// tabla sin que afecte al mapa.
let periodosActivos = null;
// Igual, pero para las categorias (Yacimientos/Religioso/Civil): si en
// el mapa tienes alguna desmarcada, "Todas las categorías" en la tabla
// no las incluye. null = sin restriccion (las 3 marcadas en el mapa).
let categoriasActivas = null;

function cargarColumnasGuardadas() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE_COLUMNAS_GUARDADAS));
    if (Array.isArray(guardado)) return new Set(guardado);
  } catch {
    // ignorar y usar el valor por defecto
  }
  return new Set(COLUMNAS_POR_DEFECTO);
}

function guardarColumnas() {
  try {
    localStorage.setItem(CLAVE_COLUMNAS_GUARDADAS, JSON.stringify([...columnasActivas]));
  } catch {
    // si localStorage no esta disponible, simplemente no se recuerda
  }
}

export function iniciarTablaDatos() {
  document.getElementById("btn-ver-tabla")?.addEventListener("click", () => abrirTablaDatos("todas"));
  document
    .getElementById("btn-ver-tabla-yacimientos")
    ?.addEventListener("click", () => abrirTablaDatos("todas"));
}

export function abrirTablaDatos(categoriaInicial = "todas") {
  categoriaFiltro = categoriaInicial;
  textoFiltro = "";
  orden = { columna: "nombre", ascendente: true };
  // Si en el mapa hay un "solo" aplicado (ej. solo Romano), la tabla se
  // abre ya filtrada igual; si estan los 7 activos, no hay filtro.
  const idsActivos = idsGruposTipologiaActivos();
  periodosActivos = idsActivos.length < GRUPOS_TIPOLOGIA.length ? idsActivos : null;
  // Igual, pero con las categorias (Yacimientos/Religioso/Civil): si
  // alguna esta desmarcada en el mapa, la tabla tampoco la ensena.
  const categoriasVisibles = categoriasVisiblesActivas();
  categoriasActivas = categoriasVisibles.length < CATEGORIAS_VISIBLES.length ? categoriasVisibles : null;
  construirModal();
}

async function obtenerFilas(categoria) {
  const categorias =
    categoria === "todas" ? categoriasActivas ?? CATEGORIAS_VISIBLES : [categoria];
  const resultados = await Promise.all(
    categorias.map(async (cat) => {
      const { data, error } = await supabase.rpc("listar_elementos", { p_categoria: cat });
      if (error) {
        console.error(`Error cargando ${cat} para la tabla:`, error);
        return [];
      }
      return (data || []).map((fila) => ({ ...fila, categoria: cat }));
    })
  );
  let filas = resultados.flat();
  // El filtro de periodo solo tiene sentido para yacimientos
  // arqueologicos; religioso/civil pasan siempre.
  if (periodosActivos) {
    filas = filas.filter(
      (fila) =>
        fila.categoria !== "arqueologico" ||
        gruposCoincidentes(fila.clasificacion_cultural).some((grupo) => periodosActivos.includes(grupo.id))
    );
  }
  return filas;
}

// CSV con ";" como separador (asi lo abre Excel en español sin pedir
// el asistente de importacion), con comillas solo cuando hacen falta.
function escaparCampoCsv(valor) {
  const texto = String(valor ?? "");
  if (/[;"\n]/.test(texto)) return '"' + texto.replace(/"/g, '""') + '"';
  return texto;
}

function valorCelda(registro, clave) {
  if (clave === "categoria") return ETIQUETA_POR_CATEGORIA[registro.categoria] || registro.categoria;
  if (clave === "coordenada_x" || clave === "coordenada_y") {
    if (registro.lat == null || registro.lng == null) return "—";
    const utm = convertirAUtm(registro.lat, registro.lng);
    return formatoNumeroEs(clave === "coordenada_x" ? utm.x : utm.y);
  }
  const valor = registro[clave];
  return valor === null || valor === undefined || valor === "" ? "—" : String(valor);
}

function construirModal() {
  cerrarModal();

  const fondo = document.createElement("div");
  fondo.id = "modal-tabla-datos";
  fondo.className = "modal-fondo";
  fondo.addEventListener("click", (evento) => {
    if (evento.target === fondo) cerrarModal();
  });

  const tarjeta = document.createElement("div");
  tarjeta.className = "modal-tarjeta";

  const cabecera = document.createElement("div");
  cabecera.className = "modal-cabecera";
  const titulo = document.createElement("h2");
  titulo.textContent = "Elementos del catálogo";
  const botonCerrar = document.createElement("button");
  botonCerrar.type = "button";
  botonCerrar.className = "modal-cerrar";
  botonCerrar.setAttribute("aria-label", "Cerrar");
  botonCerrar.textContent = "×";
  botonCerrar.addEventListener("click", cerrarModal);
  cabecera.appendChild(titulo);
  cabecera.appendChild(botonCerrar);

  const controles = document.createElement("div");
  controles.className = "modal-controles";

  const selectCategoria = document.createElement("select");
  selectCategoria.innerHTML = `
    <option value="todas">Todas las categorías</option>
    <option value="arqueologico">Yacimientos arqueológicos</option>
    <option value="religioso">Patrimonio religioso</option>
    <option value="civil">Patrimonio civil</option>
  `;
  selectCategoria.value = categoriaFiltro;
  selectCategoria.addEventListener("change", () => {
    categoriaFiltro = selectCategoria.value;
    if (indicadorCategoria) indicadorCategoria.classList.toggle("oculto", categoriaFiltro !== "todas");
    cargarFilas();
  });

  const campoBusqueda = document.createElement("input");
  campoBusqueda.type = "search";
  campoBusqueda.placeholder = "Buscar...";
  campoBusqueda.className = "modal-buscador";
  campoBusqueda.addEventListener("input", () => {
    textoFiltro = campoBusqueda.value;
    renderizarTabla();
  });

  const botonColumnas = document.createElement("button");
  botonColumnas.type = "button";
  botonColumnas.className = "modal-boton-columnas";
  botonColumnas.textContent = "Columnas ▾";
  botonColumnas.addEventListener("click", () => panelColumnas.classList.toggle("oculto"));

  const botonExportar = document.createElement("button");
  botonExportar.type = "button";
  botonExportar.className = "modal-boton-exportar";
  botonExportar.textContent = "Exportar ⬇";
  botonExportar.addEventListener("click", () => exportarCsv());

  controles.appendChild(selectCategoria);
  controles.appendChild(campoBusqueda);
  controles.appendChild(botonColumnas);
  controles.appendChild(botonExportar);

  if (periodosActivos) {
    const etiquetas = GRUPOS_TIPOLOGIA.filter((grupo) => periodosActivos.includes(grupo.id)).map(
      (grupo) => grupo.etiqueta
    );
    const indicadorPeriodo = document.createElement("span");
    indicadorPeriodo.className = "modal-filtro-periodo";
    indicadorPeriodo.append("Periodo: " + etiquetas.join(", ") + " ");
    const botonQuitarPeriodo = document.createElement("button");
    botonQuitarPeriodo.type = "button";
    botonQuitarPeriodo.className = "modal-filtro-periodo-quitar";
    botonQuitarPeriodo.textContent = "×";
    botonQuitarPeriodo.title = "Quitar este filtro de periodo (solo en la tabla)";
    botonQuitarPeriodo.addEventListener("click", () => {
      periodosActivos = null;
      indicadorPeriodo.remove();
      cargarFilas();
    });
    indicadorPeriodo.appendChild(botonQuitarPeriodo);
    controles.appendChild(indicadorPeriodo);
  }

  let indicadorCategoria = null;
  if (categoriasActivas) {
    const etiquetas = categoriasActivas.map((cat) => ETIQUETA_POR_CATEGORIA[cat] || cat);
    indicadorCategoria = document.createElement("span");
    indicadorCategoria.className = "modal-filtro-periodo";
    indicadorCategoria.append("Categorías: " + etiquetas.join(", ") + " ");
    const botonQuitarCategoria = document.createElement("button");
    botonQuitarCategoria.type = "button";
    botonQuitarCategoria.className = "modal-filtro-periodo-quitar";
    botonQuitarCategoria.textContent = "×";
    botonQuitarCategoria.title = "Quitar esta restricción de categorías (solo en la tabla)";
    botonQuitarCategoria.addEventListener("click", () => {
      categoriasActivas = null;
      indicadorCategoria.remove();
      cargarFilas();
    });
    indicadorCategoria.appendChild(botonQuitarCategoria);
    controles.appendChild(indicadorCategoria);
  }

  const panelColumnas = document.createElement("div");
  panelColumnas.className = "modal-panel-columnas oculto";
  const columnaPorClave = Object.fromEntries(COLUMNAS_OPCIONALES.map((c) => [c.clave, c]));
  for (const grupo of GRUPOS_COLUMNAS) {
    const bloqueGrupo = document.createElement("div");
    bloqueGrupo.className = "grupo-columnas";
    const titulo = document.createElement("h3");
    titulo.textContent = grupo.titulo;
    bloqueGrupo.appendChild(titulo);

    const checks = document.createElement("div");
    checks.className = "grupo-columnas-checks";
    for (const clave of grupo.claves) {
      const columna = columnaPorClave[clave];
      const etiquetaCheckbox = document.createElement("label");
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = columnasActivas.has(columna.clave);
      checkbox.addEventListener("change", () => {
        if (checkbox.checked) columnasActivas.add(columna.clave);
        else columnasActivas.delete(columna.clave);
        guardarColumnas();
        renderizarTabla();
      });
      etiquetaCheckbox.appendChild(checkbox);
      etiquetaCheckbox.append(" " + columna.etiqueta);
      checks.appendChild(etiquetaCheckbox);
    }
    bloqueGrupo.appendChild(checks);
    panelColumnas.appendChild(bloqueGrupo);
  }

  const envoltorioTabla = document.createElement("div");
  envoltorioTabla.className = "modal-tabla-envoltorio";
  const tabla = document.createElement("table");
  tabla.className = "tabla-datos";
  const thead = document.createElement("thead");
  const tbody = document.createElement("tbody");
  tabla.appendChild(thead);
  tabla.appendChild(tbody);
  envoltorioTabla.appendChild(tabla);

  const pie = document.createElement("p");
  pie.className = "modal-pie";

  tarjeta.appendChild(cabecera);
  tarjeta.appendChild(controles);
  tarjeta.appendChild(panelColumnas);
  tarjeta.appendChild(envoltorioTabla);
  tarjeta.appendChild(pie);
  fondo.appendChild(tarjeta);
  document.body.appendChild(fondo);
  document.addEventListener("keydown", escapeParaCerrar);

  function columnasVisibles() {
    return [
      COLUMNA_FIJA,
      COLUMNA_CATEGORIA,
      ...COLUMNAS_OPCIONALES.filter(
        (c) =>
          columnasActivas.has(c.clave) &&
          (!c.soloCategorias || categoriaFiltro === "todas" || c.soloCategorias.includes(categoriaFiltro))
      ),
    ];
  }

  function renderizarCabecera() {
    thead.innerHTML = "";
    const fila = document.createElement("tr");
    for (const columna of columnasVisibles()) {
      const th = document.createElement("th");
      th.dataset.columna = columna.clave;
      th.textContent = columna.etiqueta;
      th.classList.toggle("ordenada-asc", columna.clave === orden.columna && orden.ascendente);
      th.classList.toggle("ordenada-desc", columna.clave === orden.columna && !orden.ascendente);
      th.addEventListener("click", () => {
        if (orden.columna === columna.clave) orden.ascendente = !orden.ascendente;
        else orden = { columna: columna.clave, ascendente: true };
        renderizarTabla();
      });
      fila.appendChild(th);
    }
    thead.appendChild(fila);
  }

  function filasFiltradasYOrdenadas(columnas) {
    const normal = (textoFiltro || "").toLowerCase().trim();
    let filas = filasCache;
    if (normal) {
      filas = filas.filter((registro) =>
        columnas.some((columna) => valorCelda(registro, columna.clave).toLowerCase().includes(normal))
      );
    }
    return [...filas].sort((a, b) => {
      const va = valorCelda(a, orden.columna).toLowerCase();
      const vb = valorCelda(b, orden.columna).toLowerCase();
      const comparacion = va.localeCompare(vb, "es");
      return orden.ascendente ? comparacion : -comparacion;
    });
  }

  function renderizarTabla() {
    renderizarCabecera();
    const columnas = columnasVisibles();
    const filas = filasFiltradasYOrdenadas(columnas);

    tbody.innerHTML = "";
    for (const registro of filas) {
      const fila = document.createElement("tr");
      fila.tabIndex = 0;
      for (const columna of columnas) {
        const td = document.createElement("td");
        const texto = valorCelda(registro, columna.clave);
        td.textContent = texto;
        if ((columna.clave === "descripcion" || columna.clave === "observaciones") && texto !== "—") td.title = texto;
        fila.appendChild(td);
      }
      const irAlMapa = () => {
        centrarEnElemento(registro.categoria, registro.id);
        cerrarModal();
      };
      fila.addEventListener("click", irAlMapa);
      fila.addEventListener("keydown", (evento) => {
        if (evento.key === "Enter") irAlMapa();
      });
      tbody.appendChild(fila);
    }

    pie.textContent =
      filas.length === 1 ? "1 elemento. Clica una fila para verla en el mapa." : `${filas.length} elementos. Clica una fila para verla en el mapa.`;
  }

  async function cargarFilas() {
    renderizarCabecera();
    tbody.innerHTML = "";
    pie.textContent = "Cargando…";
    filasCache = await obtenerFilas(categoriaFiltro);
    renderizarTabla();
  }

  // Exporta exactamente lo que se esta viendo: misma categoria, mismo
  // texto buscado, mismo orden y las mismas columnas activas.
  function exportarCsv() {
    const columnas = columnasVisibles();
    const filas = filasFiltradasYOrdenadas(columnas);
    const lineas = [columnas.map((c) => escaparCampoCsv(c.etiqueta)).join(";")];
    for (const registro of filas) {
      lineas.push(columnas.map((c) => escaparCampoCsv(valorCelda(registro, c.clave))).join(";"));
    }
    const contenido = "\uFEFF" + lineas.join("\r\n");
    const blob = new Blob([contenido], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement("a");
    const fecha = new Date().toISOString().slice(0, 10);
    enlace.href = url;
    enlace.download = `patrimonio_ablitas_${categoriaFiltro}_${fecha}.csv`;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    URL.revokeObjectURL(url);
  }

  cargarFilas();
}

function escapeParaCerrar(evento) {
  if (evento.key === "Escape") cerrarModal();
}

function cerrarModal() {
  document.getElementById("modal-tabla-datos")?.remove();
  document.removeEventListener("keydown", escapeParaCerrar);
}
