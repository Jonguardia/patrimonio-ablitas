import { alternarCategoria, categoriasDisponibles, GRUPOS_TIPOLOGIA, alternarGrupoTipologia } from "./mapa.js";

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

    etiqueta.appendChild(checkbox);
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

  for (const grupo of GRUPOS_TIPOLOGIA) {
    const etiqueta = document.createElement("label");
    etiqueta.className = "filtro-item";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = true;
    checkbox.addEventListener("change", () => alternarGrupoTipologia(grupo.id, checkbox.checked));

    etiqueta.appendChild(checkbox);
    etiqueta.append(" " + grupo.etiqueta);
    contenedor.appendChild(etiqueta);
  }
}
