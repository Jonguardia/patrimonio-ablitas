import { supabase } from "./supabaseClient.js";
import { CATEGORIAS_VISIBLES, ETIQUETA_POR_CATEGORIA, enlaceIrA } from "./categorias.js";

// Margen (en pixeles) alrededor del limite municipal al encuadrar el
// mapa al abrir la pagina. Un solo numero para los dos sitios donde se
// usa (el encuadre de partida y el encuadre final, una vez cargados
// los datos de verdad) para que no se note ningun salto entre los dos.
export const MARGEN_ENCUADRE_INICIAL = [10, 10];

// Rectangulo (esquina suroeste, esquina noreste) que rodea todo el
// termino municipal de Ablitas, calculado a partir de
// data/limite_municipal.geojson. Se usa como encuadre de partida,
// antes incluso de haber cargado ese fichero, para que el mapa no
// empiece centrado en el pueblo y luego "salte" al encuadre final.
export const LIMITES_MUNICIPIO_ABLITAS = [
  [41.90989372, -1.660506403],
  [42.016670631, -1.49884872],
];

// Boton "Centrar" reutilizable: vuelve a encuadrar un mapa Leaflet en
// el mismo rectangulo (y el mismo margen) con el que empieza al
// abrirse, por si el usuario se ha movido/alejado navegando. Se usa
// tanto en el mapa grande como en los mini-mapas de la ficha y del
// formulario de alta/edicion.
export function agregarBotonCentrar(mapaLeaflet, limites = LIMITES_MUNICIPIO_ABLITAS, margen = MARGEN_ENCUADRE_INICIAL) {
  const control = L.control({ position: "topleft" });
  control.onAdd = () => {
    const contenedor = L.DomUtil.create("div", "leaflet-bar leaflet-control-centrar");
    const boton = L.DomUtil.create("a", "", contenedor);
    boton.href = "#";
    boton.title = "Centrar el mapa";
    boton.setAttribute("role", "button");
    boton.setAttribute("aria-label", "Centrar el mapa en el encuadre inicial");
    boton.innerHTML = "⛶";
    L.DomEvent.on(boton, "click", (evento) => {
      L.DomEvent.stop(evento);
      mapaLeaflet.fitBounds(limites, { padding: margen });
    });
    L.DomEvent.disableClickPropagation(contenedor);
    return contenedor;
  };
  control.addTo(mapaLeaflet);
}

// Colores y forma por categoria, para distinguir en el mapa (la forma
// ayuda a quien tenga dificultad para distinguir colores: no todo
// depende del color).
export const ESTILO_POR_CATEGORIA = {
  arqueologico: { color: "#424242", radius: 6, forma: "circulo" },
  religioso: { color: "#6A0DAD", radius: 7, forma: "triangulo" },
  civil: { color: "#1E88E5", radius: 7, forma: "cuadrado" },
  industrial: { color: "#757575", radius: 7, forma: "circulo" },
  natural: { color: "#2E7D32", radius: 7, forma: "circulo" },
  turistico: { color: "#F9A825", radius: 7, forma: "circulo" },
  equipamiento: { color: "#D81B60", radius: 7, forma: "circulo" },
};

// Construye el SVG de una forma (circulo/triangulo/cuadrado) de un color,
// usado tanto para el icono del mapa como para la muestra del filtro.
export function svgForma(forma, color, tamano = 14) {
  const mitad = tamano / 2;
  switch (forma) {
    case "triangulo":
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${tamano}" height="${tamano}" viewBox="0 0 ${tamano} ${tamano}"><polygon points="${mitad},1 ${tamano - 1},${tamano - 1} 1,${tamano - 1}" fill="${color}" stroke="#333" stroke-width="1"/></svg>`;
    case "cuadrado":
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${tamano}" height="${tamano}" viewBox="0 0 ${tamano} ${tamano}"><rect x="1" y="1" width="${tamano - 2}" height="${tamano - 2}" fill="${color}" stroke="#333" stroke-width="1"/></svg>`;
    default:
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${tamano}" height="${tamano}" viewBox="0 0 ${tamano} ${tamano}"><circle cx="${mitad}" cy="${mitad}" r="${mitad - 1}" fill="${color}" stroke="#333" stroke-width="1"/></svg>`;
  }
}

// Marcador (pin) en rojo para senalar "este es el elemento" en los
// mini-mapas de la ficha y del formulario de alta/edicion. Antes se
// usaba el pin azul por defecto de Leaflet, que se puede confundir con
// otros elementos azules de la web (periodos, enlaces...). Se usa uno
// propio, en rojo bien visible, en vez del PNG por defecto.
export function iconoMarcadorSeleccion() {
  // Forma clasica de "chincheta" de mapa (la misma silueta que usan
  // Google Maps y la mayoria de apps de mapas), en rojo. El viewBox
  // 384x512 y la silueta son los del icono "map-marker" (muy extendido,
  // de uso libre); el circulo blanco se dibuja aparte encima.
  //
  // Antes llevaba un borde (stroke) fino alrededor de la silueta: a
  // este tamano tan pequeno, ese borde quedaba por debajo de 1 pixel
  // de grosor en pantalla, y el navegador lo suaviza (antialiasing) de
  // una forma que se ve borrosa/"pixelada". Se quita el borde (el
  // propio color solido ya se distingue bien) y se sube un poco el
  // tamano, para que se vea nitido tanto en pantalla como en la foto
  // que se captura para el PDF.
  const ancho = 34;
  const alto = Math.round(ancho * (512 / 384) * 10) / 10;
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}" viewBox="0 0 384 512" shape-rendering="geometricPrecision">
      <path d="M172.268 501.67C26.97 291.031 0 269.413 0 192 0 85.961 85.961 0 192 0s192 85.961 192 192c0 77.413-26.97 99.031-172.268 309.67-9.535 13.774-29.93 13.773-39.464 0z"
            fill="#D32F2F"/>
      <circle cx="192" cy="192" r="80" fill="#fff"/>
    </svg>
  `;
  return L.divIcon({
    html: svg,
    className: "icono-marcador-seleccion",
    iconSize: [ancho, alto],
    iconAnchor: [ancho / 2, alto],
  });
}

let mapa;
let capasPorCategoria = {}; // categoria -> L.layerGroup (anadido al mapa)
let entradas = [];          // [{ registro, capa, nombreNormalizado }]
let categoriaVisible = {};  // categoria -> bool
let textoBusqueda = "";

let capaBaseOsm;
let capaBaseOrtofoto;
let capaBaseActual;
const capasReferencia = {}; // id -> L.layer (catastro, limite municipal, habitats...)

// Definicion de las capas de referencia para construir los controles de
// la columna izquierda, en el mismo orden en que deben aparecer.
export const CAPAS_REFERENCIA_DEFS = [
  { id: "catastro", etiqueta: "Catastro (IDENA/SITNA)" },
  { id: "limite_municipal", etiqueta: "Límite municipal", activaPorDefecto: true },
  { id: "habitats_prioritarios", etiqueta: "Hábitats prioritarios", activaPorDefecto: true },
  { id: "habitats_interes", etiqueta: "Hábitats de interés", activaPorDefecto: true },
];

// Grupos de periodo arqueologico, calcados de las capas del proyecto
// QGIS ("Yacimientos Edad Media y posterior", "Yacimientos Hierro",
// etc). Cada grupo coincide si el texto de "clasificacion_cultural"
// contiene alguno de sus terminos (igual que el filtro LIKE '%...%' de
// QGIS), asi que un yacimiento con varios periodos a la vez (ej.
// "Bronce-Hierro") aparece en los dos grupos correspondientes.
export const GRUPOS_TIPOLOGIA = [
  {
    id: "edad_media",
    etiqueta: "Edad Media",
    terminos: ["Edad Media", "Moderno", "Contemporáneo", "Tardoantiguo"],
    color: "#3949AB",
  },
  { id: "hierro", etiqueta: "Hierro", terminos: ["Hierro"], color: "#FDD835" },
  { id: "bronce", etiqueta: "Bronce", terminos: ["Bronce"], color: "#FB8C00" },
  { id: "eneolitico", etiqueta: "Eneolítico", terminos: ["Eneolítico"], color: "#00ACC1" },
  { id: "neolitico", etiqueta: "Neolítico", terminos: ["Neolítico"], color: "#7CB342" },
  { id: "paleolitico", etiqueta: "Paleolítico", terminos: ["Paleolítico"], color: "#6D4C41" },
  { id: "romano", etiqueta: "Romano", terminos: ["Romano"], color: "#E53935" },
];

// Por defecto todos activos (como en QGIS, donde todas las capas
// empiezan marcadas).
const gruposTipologiaActivos = {};
for (const grupo of GRUPOS_TIPOLOGIA) gruposTipologiaActivos[grupo.id] = true;

export async function iniciarMapa() {
  // Encuadre de partida: el rectangulo que rodea todo el termino
  // municipal (calculado una vez a partir de limite_municipal.geojson).
  // Antes aqui habia un "setView" a un punto fijo del centro del pueblo,
  // y al terminar de cargar los datos el mapa saltaba/se recolocaba al
  // encuadre final (se notaba un "salto" hacia la izquierda). Empezando
  // ya con este mismo rectangulo, ese salto desaparece.
  mapa = L.map("mapa").fitBounds(LIMITES_MUNICIPIO_ABLITAS, { padding: MARGEN_ENCUADRE_INICIAL });
  agregarBotonCentrar(mapa);

  // --- Capas base (se eligen con botones en la columna izquierda, no
  // con el control flotante de Leaflet: es mas intuitivo para alguien
  // que no esta acostumbrado a un SIG) ---
  capaBaseOsm = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap",
  });

  capaBaseOrtofoto = L.tileLayer.wms("https://www.ign.es/wms-inspire/pnoa-ma?", {
    layers: "OI.OrthoimageCoverage",
    format: "image/jpeg",
    transparent: false,
    attribution: "PNOA — Instituto Geográfico Nacional",
  });

  capaBaseActual = capaBaseOsm;
  capaBaseActual.addTo(mapa);

  // Pane propio, por encima del de las capas de referencia (limite
  // municipal, habitats...), para que los elementos de patrimonio
  // siempre se vean encima aunque esas capas se activen despues.
  mapa.createPane("capaElementos");
  mapa.getPane("capaElementos").style.zIndex = 650;

  // Grupo de capas de catastro de IDENA (parcelas rusticas, urbanas, viales...)
  capasReferencia.catastro = L.tileLayer.wms("http://idena.navarra.es/ogc/wms", {
    layers: "IDENA:catastro",
    format: "image/png",
    transparent: true,
    attribution: "IDENA — Gobierno de Navarra",
  });

  for (const categoria of CATEGORIAS_VISIBLES) {
    capasPorCategoria[categoria] = L.layerGroup().addTo(mapa);
    categoriaVisible[categoria] = true;
  }

  await Promise.all([cargarDatos(), cargarCapasReferencia()]);

  // Al abrir la pagina por primera vez, Leaflet a veces calcula el
  // tamano del mapa antes de que el layout (CSS flex) termine de
  // asentarse, y el mapa queda descentrado/cortado hasta que se
  // redimensiona la ventana. Forzamos un recalculo poco despues de
  // cargar para evitarlo.
  requestAnimationFrame(() => mapa.invalidateSize());
  setTimeout(() => mapa.invalidateSize(), 300);
  window.addEventListener("load", () => mapa.invalidateSize());

  // Encuadre inicial: todo el termino municipal visible (como en la
  // captura de referencia), no solo el nucleo urbano. Si por lo que sea
  // no se ha podido cargar el limite municipal, se queda la vista fija
  // de respaldo del setView de arriba.
  if (capasReferencia.limite_municipal) {
    setTimeout(() => {
      mapa.fitBounds(capasReferencia.limite_municipal.getBounds(), { padding: MARGEN_ENCUADRE_INICIAL });
    }, 320);
  }
}

// Cambia la capa base (fondo del mapa): "osm" o "ortofoto".
export function alternarCapaBase(nombre) {
  const nueva = nombre === "ortofoto" ? capaBaseOrtofoto : capaBaseOsm;
  if (nueva === capaBaseActual) return;
  mapa.removeLayer(capaBaseActual);
  capaBaseActual = nueva;
  capaBaseActual.addTo(mapa);
}

// Muestra/oculta una capa de referencia (catastro, limite municipal,
// habitats...) por su id, definido en CAPAS_REFERENCIA_DEFS.
export function alternarCapaReferencia(id, visible) {
  const capa = capasReferencia[id];
  if (!capa) return;
  if (visible) capa.addTo(mapa);
  else mapa.removeLayer(capa);
}

// Capas de referencia tomadas del proyecto QGIS (exportadas a GeoJSON):
// limite municipal, habitats prioritarios y habitats de interes. Se
// cargan como ficheros estaticos (web/data/*.geojson). El limite y los
// habitats se muestran activados nada mas abrir la pagina (asi se ve
// de entrada el contexto del termino municipal, igual que en QGIS).
async function cargarCapasReferencia() {
  const definiciones = [
    {
      id: "limite_municipal",
      archivo: "data/limite_municipal.geojson",
      estilo: { color: "#B71C1C", weight: 3, fill: false },
      activaPorDefecto: true,
    },
    {
      id: "habitats_prioritarios",
      archivo: "data/habitats_prioritarios.geojson",
      estilo: { color: "#1B5E20", weight: 1, fillColor: "#2E7D32", fillOpacity: 0.35 },
      activaPorDefecto: true,
    },
    {
      id: "habitats_interes",
      archivo: "data/habitats_interes.geojson",
      estilo: { color: "#01579B", weight: 1, fillColor: "#0288D1", fillOpacity: 0.25 },
      activaPorDefecto: true,
    },
  ];

  for (const { id, archivo, estilo, activaPorDefecto } of definiciones) {
    try {
      const respuesta = await fetch(archivo);
      if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
      const geojson = await respuesta.json();
      capasReferencia[id] = L.geoJSON(geojson, {
        style: estilo,
        onEachFeature: (feature, capaIndividual) => {
          const etiqueta = feature.properties?.HABITATUE1 || feature.properties?.NAMEUNIT;
          if (etiqueta) capaIndividual.bindPopup(escaparHtml(etiqueta));
        },
      });
      if (activaPorDefecto) capasReferencia[id].addTo(mapa);
    } catch (error) {
      console.error(`No se ha podido cargar la capa de referencia "${id}" (${archivo}):`, error);
    }
  }
}

async function cargarDatos() {
  const { data, error } = await supabase.from("v_mapa_patrimonio").select("*");
  if (error) {
    console.error("Error cargando v_mapa_patrimonio:", error);
    document.getElementById("estado-carga").textContent =
      "Error al cargar los datos. Revisa la consola (F12).";
    return;
  }

  document.getElementById("estado-carga").textContent = `${data.length} elementos cargados.`;

  entradas = [];
  for (const registro of data) {
    if (!registro.geom) continue; // sin coordenadas (ej. Estandarte Gamazada)
    const estilo = ESTILO_POR_CATEGORIA[registro.categoria] || { color: "#000", radius: 6, forma: "circulo" };
    const esYacimiento = registro.categoria === "arqueologico";
    const formaDistinta = !esYacimiento && estilo.forma !== "circulo";

    const capa = L.geoJSON(registro.geom, {
      pointToLayer: (_, latlng) => {
        if (esYacimiento) {
          return L.marker(latlng, { pane: "capaElementos", icon: iconoYacimiento(registro.clasificacion) });
        }
        if (formaDistinta) {
          const tamano = estilo.radius * 2;
          return L.marker(latlng, {
            pane: "capaElementos",
            icon: L.divIcon({
              html: svgForma(estilo.forma, estilo.color, tamano),
              className: "icono-categoria",
              iconSize: [tamano, tamano],
              iconAnchor: [tamano / 2, tamano / 2],
            }),
          });
        }
        return L.circleMarker(latlng, {
          pane: "capaElementos",
          radius: estilo.radius,
          color: estilo.color,
          fillColor: estilo.color,
          fillOpacity: 0.8,
        });
      },
      style: { pane: "capaElementos", color: estilo.color, weight: 2, fillOpacity: 0.3 },
    });

    capa.bindPopup(fichaHtml(registro));

    entradas.push({
      registro,
      capa,
      nombreNormalizado: normalizarTexto(registro.nombre || ""),
    });
  }

  aplicarFiltros();
}

function normalizarTexto(texto) {
  return String(texto)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, ""); // quita acentos para que la busqueda sea mas tolerante
}

function fichaHtml(registro) {
  const enlaceEditar = `formulario.html?categoria=${encodeURIComponent(registro.categoria)}&id=${registro.id}`;
  const enlaceFicha = `ficha.html?categoria=${encodeURIComponent(registro.categoria)}&id=${registro.id}`;
  const coords = coordenadasDeRegistro(registro);
  return `
    <div class="ficha-popup">
      <h3>${escaparHtml(registro.nombre)}</h3>
      <p><strong>Categoría:</strong> ${escaparHtml(registro.categoria)}</p>
      ${registro.clasificacion ? `<p><strong>Clasificación:</strong> ${escaparHtml(registro.clasificacion)}</p>` : ""}
      ${registro.grado_conservacion ? `<p><strong>Conservación:</strong> ${escaparHtml(registro.grado_conservacion)}</p>` : ""}
      ${registro.grado_proteccion ? `<p><strong>Protección:</strong> ${escaparHtml(registro.grado_proteccion)}</p>` : ""}
      ${registro.descripcion ? `<p>${escaparHtml(registro.descripcion).slice(0, 220)}${registro.descripcion.length > 220 ? "…" : ""}</p>` : ""}
      <div class="ficha-popup-botones">
        <a href="${enlaceFicha}">Ver ficha</a>
        <a href="${enlaceEditar}">Editar</a>
        ${coords ? `<a href="${enlaceIrA(coords.lat, coords.lng)}" target="_blank" rel="noopener">📍 Ir a (Maps)</a>` : ""}
      </div>
    </div>
  `;
}

// Extrae {lat, lng} de la geometria de un registro (GeoJSON guarda
// [lng, lat]), o null si no es un punto con coordenadas.
function coordenadasDeRegistro(registro) {
  const coords = registro.geom?.coordinates;
  if (!Array.isArray(coords) || coords.length < 2) return null;
  const [lng, lat] = coords;
  return { lat, lng };
}

// Popup para varios elementos superpuestos en el mismo punto: una
// lista corta con el nombre y la categoria de cada uno, y sus enlaces,
// para elegir cual se quiere ver/editar.
function fichaHtmlMultiple(registros) {
  const items = registros
    .map((registro) => {
      const enlaceFicha = `ficha.html?categoria=${encodeURIComponent(registro.categoria)}&id=${registro.id}`;
      const enlaceEditar = `formulario.html?categoria=${encodeURIComponent(registro.categoria)}&id=${registro.id}`;
      const coords = coordenadasDeRegistro(registro);
      return `
        <li>
          <strong>${escaparHtml(registro.nombre)}</strong>
          <br />
          <span class="ficha-popup-categoria">${escaparHtml(ETIQUETA_POR_CATEGORIA[registro.categoria] || registro.categoria)}</span>
          <br />
          <a href="${enlaceFicha}">Ver ficha</a> · <a href="${enlaceEditar}">Editar</a>${
            coords ? ` · <a href="${enlaceIrA(coords.lat, coords.lng)}" target="_blank" rel="noopener">📍 Ir a (Maps)</a>` : ""
          }
        </li>`;
    })
    .join("");
  return `
    <div class="ficha-popup ficha-popup-multiple">
      <h3>${registros.length} elementos en este punto</h3>
      <ul>${items}</ul>
    </div>
  `;
}

function escaparHtml(texto) {
  const div = document.createElement("div");
  div.textContent = String(texto);
  return div.innerHTML;
}

// Recorre todas las entradas y decide, segun categoria visible + texto de
// busqueda, si cada marcador va dentro de su layerGroup o no.
function aplicarFiltros() {
  for (const grupo of Object.values(capasPorCategoria)) {
    grupo.clearLayers();
  }

  const visiblesEntradas = [];
  for (const entrada of entradas) {
    const { registro, capa, nombreNormalizado } = entrada;
    const categoriaOk = categoriaVisible[registro.categoria];
    const textoOk = textoBusqueda === "" || nombreNormalizado.includes(textoBusqueda);
    const tipologiaOk =
      registro.categoria !== "arqueologico" ||
      todosLosGruposActivos() ||
      GRUPOS_TIPOLOGIA.some(
        (grupo) => gruposTipologiaActivos[grupo.id] && tipologiaCoincide(registro.clasificacion, grupo.terminos)
      );
    if (categoriaOk && textoOk && tipologiaOk) {
      capa.addTo(capasPorCategoria[registro.categoria]);
      visiblesEntradas.push(entrada);
    }
  }

  // Si dos o mas elementos visibles caen en el mismo punto (o casi, ej.
  // un organo dentro de una iglesia que coincide con una torre), el
  // click normal de Leaflet solo abre el de arriba del todo. Para que
  // se puedan ver y elegir todos, agrupamos por coordenada y les damos
  // a todos el mismo popup con la lista completa.
  const gruposPorCoordenada = new Map();
  for (const entrada of visiblesEntradas) {
    const clave = claveCoordenada(entrada.registro);
    if (!clave) continue;
    if (!gruposPorCoordenada.has(clave)) gruposPorCoordenada.set(clave, []);
    gruposPorCoordenada.get(clave).push(entrada);
  }
  for (const grupo of gruposPorCoordenada.values()) {
    const html =
      grupo.length > 1 ? fichaHtmlMultiple(grupo.map((e) => e.registro)) : fichaHtml(grupo[0].registro);
    for (const entrada of grupo) entrada.capa.unbindPopup().bindPopup(html);
  }

  const visibles = visiblesEntradas.length;
  const totalCargado = entradas.length;
  document.getElementById("estado-carga").textContent =
    textoBusqueda === "" && Object.values(categoriaVisible).every(Boolean)
      ? `${totalCargado} elementos cargados.`
      : `${visibles} de ${totalCargado} elementos visibles.`;
}

// Misma coordenada (redondeada a ~1 metro) para agrupar marcadores
// superpuestos. Devuelve null si el registro no tiene un punto (otras
// geometrias no se agrupan).
function claveCoordenada(registro) {
  const coords = registro.geom?.coordinates;
  if (!Array.isArray(coords) || coords.length < 2) return null;
  const [lng, lat] = coords;
  return `${lat.toFixed(5)},${lng.toFixed(5)}`;
}

export function alternarCategoria(categoria, visible) {
  categoriaVisible[categoria] = visible;
  aplicarFiltros();
}

export function aplicarBusqueda(texto) {
  textoBusqueda = normalizarTexto(texto || "");
  aplicarFiltros();
}

export function categoriasDisponibles() {
  return CATEGORIAS_VISIBLES;
}

// Foto fija de que categorias (Yacimientos/Religioso/Civil) estan
// marcadas ahora mismo en el mapa, para que por ejemplo la tabla pueda
// abrirse sin ensenar patrimonio civil si esa casilla esta desmarcada.
export function categoriasVisiblesActivas() {
  return CATEGORIAS_VISIBLES.filter((categoria) => categoriaVisible[categoria]);
}

function tipologiaCoincide(texto, terminos) {
  if (!texto) return false;
  return terminos.some((termino) => texto.includes(termino));
}

// Que periodos (de los 7 de GRUPOS_TIPOLOGIA) coinciden con el texto de
// clasificacion cultural de un yacimiento. Un yacimiento puede tener
// varios a la vez (ej. "Romano-Moderno"). Exportada para que la tabla
// "como Excel" pueda aplicar el mismo filtro de periodo que el mapa.
export function gruposCoincidentes(clasificacion) {
  return GRUPOS_TIPOLOGIA.filter((grupo) => tipologiaCoincide(clasificacion, grupo.terminos));
}

// Icono de un yacimiento arqueologico: un circulo de color solido si
// solo tiene un periodo, o una "tarta" repartida a partes iguales
// entre colores si tiene varios (ej. Romano + Edad Media), para poder
// distinguirlos sin tener que abrir cada ficha uno a uno.
function iconoYacimiento(clasificacion) {
  const colores = gruposCoincidentes(clasificacion).map((grupo) => grupo.color);
  if (colores.length === 0) colores.push(ESTILO_POR_CATEGORIA.arqueologico.color);

  const radio = 7;
  const diametro = radio * 2;
  const radioInterno = radio - 1;
  let interior;

  if (colores.length === 1) {
    interior = `<circle cx="${radio}" cy="${radio}" r="${radioInterno}" fill="${colores[0]}" stroke="#333" stroke-width="1"/>`;
  } else {
    let angulo = -90; // empieza arriba del todo
    const porCuna = 360 / colores.length;
    const cunas = colores
      .map((color) => {
        const a0 = (angulo * Math.PI) / 180;
        angulo += porCuna;
        const a1 = (angulo * Math.PI) / 180;
        const x0 = (radio + radioInterno * Math.cos(a0)).toFixed(2);
        const y0 = (radio + radioInterno * Math.sin(a0)).toFixed(2);
        const x1 = (radio + radioInterno * Math.cos(a1)).toFixed(2);
        const y1 = (radio + radioInterno * Math.sin(a1)).toFixed(2);
        const arcoGrande = porCuna > 180 ? 1 : 0;
        return `<path d="M${radio},${radio} L${x0},${y0} A${radioInterno},${radioInterno} 0 ${arcoGrande} 1 ${x1},${y1} Z" fill="${color}"/>`;
      })
      .join("");
    interior = `${cunas}<circle cx="${radio}" cy="${radio}" r="${radioInterno}" fill="none" stroke="#333" stroke-width="1"/>`;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${diametro}" height="${diametro}" viewBox="0 0 ${diametro} ${diametro}">${interior}</svg>`;
  return L.divIcon({
    html: svg,
    className: "icono-yacimiento",
    iconSize: [diametro, diametro],
    iconAnchor: [radio, radio],
  });
}

function todosLosGruposActivos() {
  return GRUPOS_TIPOLOGIA.every((grupo) => gruposTipologiaActivos[grupo.id]);
}

export function alternarGrupoTipologia(id, activo) {
  gruposTipologiaActivos[id] = activo;
  aplicarFiltros();
}

// "Solo este": deja encendido unicamente el periodo indicado y apaga
// todos los demas, de una vez (para "quiero ver solo los romanos", sin
// tener que desmarcar los otros 6 a mano).
export function aislarGrupoTipologia(id) {
  for (const grupo of GRUPOS_TIPOLOGIA) gruposTipologiaActivos[grupo.id] = grupo.id === id;
  aplicarFiltros();
}

// "Seleccionar todo": vuelve a marcar los 7 periodos de golpe, para
// deshacer un "solo" sin tener que marcar uno a uno.
export function activarTodosLosGruposTipologia() {
  for (const grupo of GRUPOS_TIPOLOGIA) gruposTipologiaActivos[grupo.id] = true;
  aplicarFiltros();
}

// Foto fija de que periodos estan activos ahora mismo en el mapa (para
// que, por ejemplo, la tabla "como Excel" pueda abrirse respetando un
// "solo Romano" ya aplicado).
export function idsGruposTipologiaActivos() {
  return GRUPOS_TIPOLOGIA.filter((grupo) => gruposTipologiaActivos[grupo.id]).map((grupo) => grupo.id);
}

export function aplicarFiltroTipologia(valor) {
  tipologiaSeleccionada = valor || "";
  aplicarFiltros();
}

// Para el desplegable de sugerencias de busqueda: devuelve hasta
// "maximo" coincidencias con nombre + categoria + id.
export function buscarSugerencias(texto, maximo = 8) {
  const normal = normalizarTexto(texto || "");
  if (!normal) return [];
  return entradas
    .filter((e) => e.nombreNormalizado.includes(normal))
    .slice(0, maximo)
    .map((e) => ({ id: e.registro.id, categoria: e.registro.categoria, nombre: e.registro.nombre }));
}

// Centra el mapa en un elemento concreto (elegido en el desplegable de
// sugerencias) y abre su ficha emergente. Si su categoria estaba oculta
// por los filtros, la vuelve a mostrar primero.
export function centrarEnElemento(categoria, id) {
  const entrada = entradas.find((e) => e.registro.categoria === categoria && e.registro.id === id);
  if (!entrada) return;

  if (!categoriaVisible[categoria]) {
    categoriaVisible[categoria] = true;
    const casilla = document.querySelector(`#filtros input[data-categoria="${categoria}"]`);
    if (casilla) casilla.checked = true;
    aplicarFiltros();
  }

  const centro = entrada.capa.getBounds().getCenter();
  mapa.setView(centro, 17);
  entrada.capa.openPopup(centro);
}
