import { alternarCategoria, categoriasDisponibles } from "./mapa.js";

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
