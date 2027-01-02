import {
  alternarCategoria,
  categoriasDisponibles,
  GRUPOS_TIPOLOGIA,
  alternarGrupoTipologia,
  aislarGrupoTipologia,
  activarTodosLosGruposTipologia,
  CAPAS_REFERENCIA_DEFS,
  alternarCapaBase,
  alternarCapaReferencia,
  ESTILO_POR_CATEGORIA,
  svgForma,
} from "./mapa.js";

const ETIQUETAS = {
  arqueologico: "Yacimientos arqueológicos",
  religioso: "Patrimonio religioso",
  civil: "Patrimonio civil",
  industrial: "Patrimonio industrial",
  natural: "Patrimonio natural",
  turistico: "Hitos turísticos",
  equipamiento: "Equipamientos municipales",
};

export function iniciarFiltros() {
  const contenedor = document.getElementById("filtros");
  contenedor.innerHTML = "";

  for (const categoria of categoriasDisponibles()) {
    const etiqueta = document.createElement("label");
    etiqueta.className = "filtro-item";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = true;
    checkbox.dataset.categoria = categoria;
    checkbox.addEventListener("change", () => alternarCategoria(categoria, checkbox.checked));

    // Misma forma y color que los marcadores de esa categoria en el
    // mapa, para que de un vistazo se sepa que icono buscar.
    const estilo = ESTILO_POR_CATEGORIA[categoria];
    const muestraForma = document.createElement("span");
    muestraForma.className = "muestra-forma";
    if (estilo) muestraForma.innerHTML = svgForma(estilo.forma, estilo.color, 14);

    etiqueta.appendChild(checkbox);
    etiqueta.appendChild(muestraForma);
    etiqueta.append(" " + (ETIQUETAS[categoria] || categoria));
    contenedor.appendChild(etiqueta);
  }
}

// Casillas de periodo arqueologico (Edad Media, Hierro, Bronce...),
// calcadas de las capas del proyecto QGIS. Se pintan siempre, con todas
// marcadas por defecto, igual que en QGIS.
export function iniciarFiltroTipologia() {
  const contenedor = document.getElementById("filtro-tipologia-grupos");
  if (!contenedor) return;
  contenedor.innerHTML = "";

  const casillasPorId = {};

  // "Seleccionar todo": deshace un "solo" de golpe, sin tener que ir
  // marcando los 7 periodos uno a uno.
  const botonTodos = document.createElement("button");
  botonTodos.type = "button";
  botonTodos.className = "boton-seleccionar-todo";
  botonTodos.textContent = "Seleccionar todo";
  botonTodos.title = "Volver a marcar todos los periodos";
  botonTodos.addEventListener("click", () => {
    for (const casilla of Object.values(casillasPorId)) casilla.checked = true;
    activarTodosLosGruposTipologia();
  });
  contenedor.appendChild(botonTodos);

  for (const grupo of GRUPOS_TIPOLOGIA) {
    const fila = document.createElement("div");
    fila.className = "filtro-item-con-solo";

    const etiqueta = document.createElement("label");
    etiqueta.className = "filtro-item";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = true;
    checkbox.addEventListener("change", () => alternarGrupoTipologia(grupo.id, checkbox.checked));
    casillasPorId[grupo.id] = checkbox;

    // Mismo color que el icono de ese periodo en el mapa, para que esta
    // lista sirva tambien de leyenda (y no solo de filtro).
    const muestraColor = document.createElement("span");
    muestraColor.className = "muestra-color";
    muestraColor.style.backgroundColor = grupo.color;

    etiqueta.appendChild(checkbox);
    etiqueta.appendChild(muestraColor);
    etiqueta.append(" " + grupo.etiqueta);

    // "solo": deja marcado unicamente este periodo y desmarca los
    // demas, para poder aislar (ej.) solo los yacimientos romanos sin
    // tener que desmarcar los otros 6 a mano.
    const botonSolo = document.createElement("button");
    botonSolo.type = "button";
    botonSolo.className = "boton-solo";
    botonSolo.textContent = "solo";
    botonSolo.title = `Ver solo ${grupo.etiqueta}`;
    botonSolo.addEventListener("click", () => {
      for (const [id, casilla] of Object.entries(casillasPorId)) casilla.checked = id === grupo.id;
      aislarGrupoTipologia(grupo.id);
    });

    fila.appendChild(etiqueta);
    fila.appendChild(botonSolo);
    contenedor.appendChild(fila);
  }
}

// Capa base del mapa (OpenStreetMap / Ortofoto), como botones de radio
// en la columna, en vez del control flotante de Leaflet.
export function iniciarCapaBase() {
  const contenedor = document.getElementById("filtro-capa-base");
  if (!contenedor) return;
  contenedor.innerHTML = "";

  const opciones = [
    { valor: "osm", etiqueta: "Mapa (OpenStreetMap)" },
    { valor: "ortofoto", etiqueta: "Ortofoto (PNOA/IGN)" },
  ];

  for (const [indice, opcion] of opciones.entries()) {
    const etiqueta = document.createElement("label");
    etiqueta.className = "filtro-item";

    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "capa-base";
    radio.checked = indice === 0;
    radio.addEventListener("change", () => {
      if (radio.checked) alternarCapaBase(opcion.valor);
    });

    etiqueta.appendChild(radio);
    etiqueta.append(" " + opcion.etiqueta);
    contenedor.appendChild(etiqueta);
  }
}

// Capas de referencia (catastro, limite municipal, habitats...), como
// casillas en la columna. Apagadas por defecto.
export function iniciarCapasReferencia() {
  const contenedor = document.getElementById("filtro-capas-referencia");
  if (!contenedor) return;
  contenedor.innerHTML = "";

  for (const capa of CAPAS_REFERENCIA_DEFS) {
    const etiqueta = document.createElement("label");
    etiqueta.className = "filtro-item";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = capa.activaPorDefecto ?? false;
    checkbox.addEventListener("change", () => alternarCapaReferencia(capa.id, checkbox.checked));

    etiqueta.appendChild(checkbox);
    etiqueta.append(" " + capa.etiqueta);
    contenedor.appendChild(etiqueta);
  }
}
