import { obtenerElementosParaTabla, centrarEnElemento } from "./mapa.js";

// Vista "como Excel" de todos los elementos cargados: se puede buscar,
// ordenar por columna y filtrar por categoria; al hacer click en una
// fila, se cierra la ventana y el mapa se centra en ese elemento.

const ETIQUETAS_CATEGORIA = {
  arqueologico: "Yacimiento arqueológico",
  religioso: "Patrimonio religioso",
  civil: "Patrimonio civil",
};

const COLUMNAS = [
  { clave: "nombre", etiqueta: "Nombre" },
  { clave: "categoria", etiqueta: "Categoría" },
  { clave: "clasificacion", etiqueta: "Clasificación" },
  { clave: "grado_conservacion", etiqueta: "Conservación" },
  { clave: "grado_proteccion", etiqueta: "Protección" },
  { clave: "descripcion", etiqueta: "Descripción" },
];

let orden = { columna: "nombre", ascendente: true };
let categoriaFiltro = "todas";
let textoFiltro = "";

export function iniciarTablaDatos() {
  document.getElementById("btn-ver-tabla")?.addEventListener("click", () => abrirTablaDatos("todas"));
  document
    .getElementById("btn-ver-tabla-yacimientos")
    ?.addEventListener("click", () => abrirTablaDatos("arqueologico"));
}

export function abrirTablaDatos(categoriaInicial = "todas") {
  categoriaFiltro = categoriaInicial;
  textoFiltro = "";
  orden = { columna: "nombre", ascendente: true };
  construirModal();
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
    renderizarFilas();
  });

  const campoBusqueda = document.createElement("input");
  campoBusqueda.type = "search";
  campoBusqueda.placeholder = "Buscar por nombre, clasificación...";
  campoBusqueda.className = "modal-buscador";
  campoBusqueda.addEventListener("input", () => {
    textoFiltro = campoBusqueda.value;
    renderizarFilas();
  });

  controles.appendChild(selectCategoria);
  controles.appendChild(campoBusqueda);

  const envoltorioTabla = document.createElement("div");
  envoltorioTabla.className = "modal-tabla-envoltorio";
  const tabla = document.createElement("table");
  tabla.className = "tabla-datos";
  const thead = document.createElement("thead");
  const filaEncabezado = document.createElement("tr");
  for (const columna of COLUMNAS) {
    const th = document.createElement("th");
    th.dataset.columna = columna.clave;
    th.textContent = columna.etiqueta;
    th.addEventListener("click", () => {
      if (orden.columna === columna.clave) orden.ascendente = !orden.ascendente;
      else orden = { columna: columna.clave, ascendente: true };
      renderizarFilas();
    });
    filaEncabezado.appendChild(th);
  }
  thead.appendChild(filaEncabezado);
  const tbody = document.createElement("tbody");
  tabla.appendChild(thead);
  tabla.appendChild(tbody);
  envoltorioTabla.appendChild(tabla);

  const pie = document.createElement("p");
  pie.className = "modal-pie";

  tarjeta.appendChild(cabecera);
  tarjeta.appendChild(controles);
  tarjeta.appendChild(envoltorioTabla);
  tarjeta.appendChild(pie);
  fondo.appendChild(tarjeta);
  document.body.appendChild(fondo);
  document.addEventListener("keydown", escapeParaCerrar);

  function renderizarFilas() {
    for (const th of filaEncabezado.children) {
      th.classList.toggle("ordenada-asc", th.dataset.columna === orden.columna && orden.ascendente);
      th.classList.toggle("ordenada-desc", th.dataset.columna === orden.columna && !orden.ascendente);
    }

    const normal = (textoFiltro || "").toLowerCase().trim();
    let filas = obtenerElementosParaTabla().filter((registro) => {
      if (categoriaFiltro !== "todas" && registro.categoria !== categoriaFiltro) return false;
      if (!normal) return true;
      const texto = `${registro.nombre || ""} ${registro.clasificacion || ""} ${registro.descripcion || ""}`.toLowerCase();
      return texto.includes(normal);
    });

    filas.sort((a, b) => {
      const va = (a[orden.columna] ?? "").toString().toLowerCase();
      const vb = (b[orden.columna] ?? "").toString().toLowerCase();
      const comparacion = va.localeCompare(vb, "es");
      return orden.ascendente ? comparacion : -comparacion;
    });

    tbody.innerHTML = "";
    for (const registro of filas) {
      const fila = document.createElement("tr");
      fila.tabIndex = 0;
      for (const columna of COLUMNAS) {
        const td = document.createElement("td");
        if (columna.clave === "categoria") {
          td.textContent = ETIQUETAS_CATEGORIA[registro.categoria] || registro.categoria;
        } else {
          const valor = registro[columna.clave];
          td.textContent = valor ? valor : "—";
          if (columna.clave === "descripcion" && valor) td.title = valor;
        }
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

  renderizarFilas();
}

function escapeParaCerrar(evento) {
  if (evento.key === "Escape") cerrarModal();
}

function cerrarModal() {
  document.getElementById("modal-tabla-datos")?.remove();
  document.removeEventListener("keydown", escapeParaCerrar);
}
