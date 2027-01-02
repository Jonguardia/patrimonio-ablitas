import { supabase } from "./supabaseClient.js";
import {
  TABLA_POR_CATEGORIA,
  ETIQUETA_POR_CATEGORIA,
  CAMPOS_POR_CATEGORIA,
  CATEGORIAS_VISIBLES,
} from "./categorias.js";
import { crearMiniMapa } from "./miniMapa.js";
import { convertirAUtm, convertirDeUtm, formatoUtm } from "./utm.js";
import { iconoMarcadorSeleccion } from "./mapa.js";

const parametros = new URLSearchParams(window.location.search);
const idEdicion = parametros.get("id") ? Number(parametros.get("id")) : null;
// Si se abre "Nuevo elemento" sin venir de ningun sitio concreto, no se
// asume ninguna categoria por defecto: el empleado tiene que elegirla
// expresamente para no crear, por ejemplo, un yacimiento arqueologico
// sin querer cuando en realidad era patrimonio civil.
const categoriaInicial = parametros.get("categoria") || (idEdicion ? "arqueologico" : null);

let mapaMini;
let marcador = null;

export async function iniciarFormulario() {
  const selectCategoria = document.getElementById("categoria");
  if (!categoriaInicial) {
    const vacia = document.createElement("option");
    vacia.value = "";
    vacia.textContent = "— Elige un tipo —";
    vacia.disabled = true;
    vacia.selected = true;
    selectCategoria.appendChild(vacia);
  }
  for (const valor of CATEGORIAS_VISIBLES) {
    const opcion = document.createElement("option");
    opcion.value = valor;
    opcion.textContent = ETIQUETA_POR_CATEGORIA[valor];
    selectCategoria.appendChild(opcion);
  }

  await iniciarMiniMapa();

  if (categoriaInicial) {
    selectCategoria.value = categoriaInicial;
    renderizarCampos(categoriaInicial);
  }

  if (idEdicion) {
    document.getElementById("titulo-formulario").textContent = "Editar elemento";
    document.getElementById("btn-borrar").hidden = false;
    selectCategoria.disabled = true; // no se puede cambiar de tabla al editar
    await cargarElementoExistente(categoriaInicial, idEdicion);
  }

  selectCategoria.addEventListener("change", (evento) => {
    renderizarCampos(evento.target.value);
  });

  document.getElementById("form-elemento").addEventListener("submit", guardar);
  document.getElementById("btn-borrar").addEventListener("click", borrar);
}

async function iniciarMiniMapa() {
  mapaMini = await crearMiniMapa("mapa-mini");

  mapaMini.on("click", (evento) => {
    colocarMarcador(evento.latlng.lat, evento.latlng.lng);
  });

  // Tambien se pueden escribir las coordenadas UTM a mano (mas facil
  // para quien ya las tiene, sin tener que buscar el punto exacto en
  // el mapa). Al escribir las dos, el marcador se mueve solo.
  const campoX = document.getElementById("utm_x");
  const campoY = document.getElementById("utm_y");
  const sincronizarDesdeCampos = () => {
    const x = parseFloat(campoX.value);
    const y = parseFloat(campoY.value);
    if (Number.isNaN(x) || Number.isNaN(y)) return;
    const { lat, lng } = convertirDeUtm(x, y);
    colocarMarcador(lat, lng);
    mapaMini.setView([lat, lng], 17);
  };
  campoX.addEventListener("change", sincronizarDesdeCampos);
  campoY.addEventListener("change", sincronizarDesdeCampos);
}

function colocarMarcador(lat, lng) {
  if (marcador) mapaMini.removeLayer(marcador);
  marcador = L.marker([lat, lng], { icon: iconoMarcadorSeleccion() }).addTo(mapaMini);
  // lat/lng (decimal) son los que se guardan de verdad en la base de
  // datos; el usuario solo ve y escribe los campos UTM.
  document.getElementById("lat").value = lat.toFixed(6);
  document.getElementById("lng").value = lng.toFixed(6);
  const utm = convertirAUtm(lat, lng);
  document.getElementById("utm_x").value = utm.x.toFixed(2);
  document.getElementById("utm_y").value = utm.y.toFixed(2);
  document.getElementById("ayuda-coordenadas").textContent =
    `Coordenadas elegidas: ${formatoUtm(lat, lng)}`;
}

function renderizarCampos(categoria) {
  const contenedor = document.getElementById("campos-especificos");
  contenedor.innerHTML = "";

  for (const campo of CAMPOS_POR_CATEGORIA[categoria] || []) {
    contenedor.appendChild(crearCampo(campo));
  }

  // Para un yacimiento nuevo, sugerimos la siguiente sigla libre
  // (mismo estilo que ya usa la base de datos: ABL + 4 digitos), para
  // que el empleado no tenga que inventarla ni mirar la tabla.
  if (categoria === "arqueologico" && !idEdicion) {
    sugerirSiglaDocumentacion();
  }
}

async function sugerirSiglaDocumentacion() {
  const contenedor = document.getElementById("campo-sigla_documentacion");
  const numero = contenedor?.querySelector(".sigla-numero");
  if (!numero) return;
  const { data, error } = await supabase.from("patrimonio_arqueologico").select("sigla_documentacion");
  if (error || !data) return;

  let maximo = 0;
  for (const fila of data) {
    const coincidencia = /(\d+)\s*$/.exec(fila.sigla_documentacion || "");
    if (coincidencia) maximo = Math.max(maximo, Number(coincidencia[1]));
  }
  // Solo como "placeholder": se ve en gris y hay que confirmarlo (o
  // escribir otro numero), nunca se guarda solo porque se sugiera.
  numero.placeholder = String(maximo + 1).padStart(4, "0");
}

function crearCampo(campo) {
  const envoltorio = document.createElement("div");
  envoltorio.className = "campo";

  const etiqueta = document.createElement("label");
  etiqueta.textContent = campo.label;
  etiqueta.setAttribute("for", `campo-${campo.key}`);
  // Asterisco rojo para que se vea a simple vista que el campo es
  // obligatorio (ademas del "required" del propio navegador).
  if (campo.requerido) {
    const asterisco = document.createElement("span");
    asterisco.className = "asterisco-obligatorio";
    asterisco.title = "Obligatorio";
    asterisco.textContent = " *";
    etiqueta.appendChild(asterisco);
  }

  // Sigla/codigo con prefijo fijo (ej. "ABL" + numero): el prefijo no
  // se puede tocar, y el numero se sugiere como "placeholder" (en gris,
  // sin rellenar de verdad) para que se vea claramente que es una
  // propuesta a completar/confirmar, no un valor ya puesto.
  if (campo.type === "sigla") {
    const contenedor = document.createElement("div");
    contenedor.className = "campo-sigla";
    contenedor.id = `campo-${campo.key}`;
    const prefijo = document.createElement("span");
    prefijo.className = "sigla-prefijo";
    prefijo.textContent = campo.prefijo;
    const numero = document.createElement("input");
    numero.type = "text";
    numero.className = "sigla-numero";
    numero.inputMode = "numeric";
    numero.maxLength = campo.digitos;
    contenedor.appendChild(prefijo);
    contenedor.appendChild(numero);
    envoltorio.appendChild(etiqueta);
    envoltorio.appendChild(contenedor);
    return envoltorio;
  }

  // Varias casillas (una por opcion), para campos donde se puede elegir
  // mas de un valor a la vez (ej. un yacimiento de Bronce y Hierro).
  // El valor se guarda como texto uniendo las opciones marcadas con
  // "-", igual que ya se escriben estos campos en la base de datos.
  if (campo.type === "multiselect") {
    const contenedor = document.createElement("div");
    contenedor.className = "campo-multiselect";
    contenedor.id = `campo-${campo.key}`;
    for (const opcion of campo.opciones) {
      const etiquetaOpcion = document.createElement("label");
      etiquetaOpcion.className = "filtro-item";
      const casilla = document.createElement("input");
      casilla.type = "checkbox";
      casilla.value = opcion;
      etiquetaOpcion.appendChild(casilla);
      etiquetaOpcion.append(" " + opcion);
      contenedor.appendChild(etiquetaOpcion);
    }
    envoltorio.appendChild(etiqueta);
    envoltorio.appendChild(contenedor);
    return envoltorio;
  }

  let control;
  if (campo.type === "textarea") {
    control = document.createElement("textarea");
    control.rows = 3;
  } else if (campo.type === "checkbox") {
    control = document.createElement("input");
    control.type = "checkbox";
  } else if (campo.type === "number") {
    control = document.createElement("input");
    control.type = "number";
    control.step = "any";
  } else if (campo.type === "percent") {
    control = document.createElement("input");
    control.type = "number";
    control.min = "0";
    control.max = "100";
    control.step = "5";
  } else if (campo.type === "select") {
    control = document.createElement("select");
    const vacia = document.createElement("option");
    vacia.value = "";
    vacia.textContent = "— Selecciona —";
    control.appendChild(vacia);
    for (const opcion of campo.opciones) {
      const el = document.createElement("option");
      el.value = opcion;
      el.textContent = opcion;
      control.appendChild(el);
    }
  } else {
    control = document.createElement("input");
    control.type = "text";
  }
  control.id = `campo-${campo.key}`;
  control.name = campo.key;
  if (campo.requerido) control.required = true;

  if (campo.type === "checkbox") {
    const envoltorioCheckbox = document.createElement("div");
    envoltorioCheckbox.className = "campo-checkbox";
    envoltorioCheckbox.appendChild(control);
    envoltorioCheckbox.appendChild(etiqueta);
    return envoltorioCheckbox;
  }

  envoltorio.appendChild(etiqueta);
  envoltorio.appendChild(control);
  if (campo.type === "percent") {
    const sufijo = document.createElement("span");
    sufijo.className = "sufijo-porcentaje";
    sufijo.textContent = "%";
    envoltorio.appendChild(sufijo);
  }
  return envoltorio;
}

async function cargarElementoExistente(categoria, id) {
  const { data, error } = await supabase.rpc("obtener_elemento", {
    p_categoria: categoria,
    p_id: id,
  });

  if (error || !data) {
    console.error("Error cargando elemento:", error);
    document.getElementById("mensaje-formulario").textContent =
      "No se ha podido cargar el elemento a editar.";
    return;
  }

  rellenarCampo("nombre", data.nombre);
  rellenarCampo("municipio", data.municipio);
  rellenarCampo("merindad", data.merindad);
  for (const campo of CAMPOS_POR_CATEGORIA[categoria] || []) {
    rellenarCampo(campo.key, data[campo.key], campo.type);
  }

  if (data.lat != null && data.lng != null) {
    mapaMini.setView([data.lat, data.lng], 17);
    colocarMarcador(data.lat, data.lng);
  }
}

function rellenarCampo(key, valor, tipo) {
  const control = document.getElementById(`campo-${key}`) || document.getElementById(key);
  if (!control || valor == null) return;
  if (tipo === "checkbox") {
    control.checked = Boolean(valor);
  } else if (tipo === "multiselect") {
    // control es el div contenedor de casillas; marcamos las que
    // coincidan con alguno de los valores guardados (separados por "-").
    const valores = String(valor)
      .split("-")
      .map((v) => v.trim())
      .filter(Boolean);
    for (const casilla of control.querySelectorAll('input[type="checkbox"]')) {
      casilla.checked = valores.includes(casilla.value);
    }
  } else if (tipo === "percent") {
    control.value = convertirAPorcentaje(valor);
  } else if (tipo === "sigla") {
    // control es el div contenedor; dejamos solo los digitos del valor
    // guardado (quitando el prefijo fijo, ej. "ABL") en el input real.
    const numero = control.querySelector(".sigla-numero");
    if (numero) numero.value = String(valor).replace(/^\D+/, "");
  } else if (tipo === "select") {
    // Los datos antiguos a veces no coinciden en mayusculas/acentos con
    // la opcion del desplegable (ej. "urbano" guardado vs "Urbano" en
    // la lista); buscamos la opcion equivalente antes de rendirnos.
    const normalizado = normalizarParaComparar(valor);
    const opcion = Array.from(control.options).find((o) => normalizarParaComparar(o.value) === normalizado);
    control.value = opcion ? opcion.value : valor;
  } else {
    control.value = valor;
  }
}

function normalizarParaComparar(texto) {
  return String(texto)
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

// El grado de conservacion se guardaba antes como una fraccion de 0 a 1
// (0.0 a 1.0, formato del Excel/QGIS original). Si el valor existente
// viene asi, lo pasamos a porcentaje; si ya es un numero normal (o
// viene con "%"), simplemente se queda igual.
function convertirAPorcentaje(valor) {
  const numero = parseFloat(String(valor).replace(",", "."));
  if (Number.isNaN(numero)) return "";
  if (numero >= 0 && numero <= 1) return String(Math.round(numero * 100));
  return String(Math.round(numero));
}

async function guardar(evento) {
  evento.preventDefault();
  const mensaje = document.getElementById("mensaje-formulario");
  mensaje.textContent = "Guardando…";

  const categoria = document.getElementById("categoria").value;
  const formulario = document.getElementById("form-elemento");
  const datos = {};

  datos.nombre = formulario.nombre.value.trim();
  datos.municipio = formulario.municipio.value.trim();
  datos.merindad = formulario.merindad.value.trim();

  for (const campo of CAMPOS_POR_CATEGORIA[categoria] || []) {
    const control = document.getElementById(`campo-${campo.key}`);
    if (!control) continue;
    if (campo.type === "checkbox") {
      datos[campo.key] = String(control.checked);
    } else if (campo.type === "multiselect") {
      const marcadas = Array.from(control.querySelectorAll('input[type="checkbox"]:checked')).map(
        (casilla) => casilla.value
      );
      datos[campo.key] = marcadas.join("-");
    } else if (campo.type === "percent") {
      datos[campo.key] = control.value === "" ? "" : `${control.value} %`;
    } else if (campo.type === "sigla") {
      const numero = control.querySelector(".sigla-numero");
      // Si el empleado no toca el numero, se acepta la sugerencia que
      // se ve en gris (el placeholder); si lo borra del todo sin
      // escribir nada y tampoco hay sugerencia, se deja vacio.
      const valorNumero = (numero?.value || numero?.placeholder || "").trim();
      datos[campo.key] = valorNumero
        ? `${campo.prefijo}${valorNumero.padStart(campo.digitos, "0")}`
        : "";
    } else {
      datos[campo.key] = control.value;
    }
  }

  const lat = document.getElementById("lat").value;
  const lng = document.getElementById("lng").value;

  const { data: nuevoId, error } = await supabase.rpc("guardar_elemento", {
    p_categoria: categoria,
    p_id: idEdicion,
    p_lat: lat === "" ? null : Number(lat),
    p_lng: lng === "" ? null : Number(lng),
    p_datos: datos,
  });

  if (error) {
    console.error("Error guardando:", error);
    mensaje.textContent = "Error al guardar: " + error.message;
    return;
  }

  mensaje.textContent = "Guardado correctamente.";
  setTimeout(() => {
    window.location.href = `ficha.html?categoria=${categoria}&id=${nuevoId}`;
  }, 600);
}

async function borrar() {
  if (!idEdicion) return;
  const categoria = document.getElementById("categoria").value;
  const tabla = TABLA_POR_CATEGORIA[categoria];

  if (!confirm("¿Seguro que quieres borrar este elemento? No se puede deshacer.")) return;

  const { error } = await supabase.from(tabla).delete().eq("id", idEdicion);
  if (error) {
    console.error("Error borrando:", error);
    document.getElementById("mensaje-formulario").textContent = "Error al borrar: " + error.message;
    return;
  }
  window.location.href = "index.html";
}
