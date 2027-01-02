// Lista de cambios recientes de la web, para que los empleados puedan
// ver "que se ha añadido" sin tener que preguntar. Se mantiene a mano
// (cada vez que se hace un cambio visible para quien usa la web, se
// añade una linea aqui), mas reciente primero.
export const NOVEDADES = [
  {
    fecha: "2 de enero de 2027",
    cambios: [
"En el formulario de alta/edición, los campos obligatorios (tipo de elemento y nombre) llevan ahora un asterisco rojo junto a su nombre, con una nota arriba explicando qué significa.",
      "Arreglo: el marcador rojo (ficha, formulario y PDF) se veía pixelado/borroso por un borde demasiado fino para su tamaño; se ha quitado ese borde y se ha agrandado un poco, para que se vea nítido.",
      "El mapa de la ficha (y la foto que se incluye en el PDF) muestra ahora todavía más alrededores del yacimiento o sitio (900 m): antes se veía demasiado ampliado, pegado al punto.",
"En la ficha, el botón \"Ver PDF\" y el enlace de descarga directa (con el nombre correcto del archivo) aparecen ya los dos juntos desde el principio; antes el enlace de descarga solo salía después de haber pulsado \"Ver PDF\" una vez.",
"\"Volver al mapa\" ahora sale a los dos lados (izquierda y derecha) de la cabecera en la ficha, el formulario y la pantalla de importar/exportar, con el título centrado en medio.",
      "Arreglo: el botón de descarga del propio visor de PDF del navegador le ponía al archivo un nombre suelto en vez del nombre del elemento (limitación del navegador); ahora junto al botón \"Descargar PDF\" aparece también un enlace de descarga directa con el nombre correcto.",
      "Arreglo: el nombre del archivo del PDF quitaba las tildes sustituyéndolas por \"_\" (ej. \"voland_n\" en vez de \"volandin\"); ahora solo se quita el acento, sin añadir guiones de más.",
      "Al descargar el PDF de la ficha, ahora se abre primero en una pestaña para revisarlo (visor de PDF del navegador), en vez de descargarse directamente.",
      "Los botones \"Ir a\" indican ahora que llevan a Google Maps.",
      "En la tabla (vista \"como Excel\"), cada fila lleva un número a la izquierda (1, 2, 3…) para ubicarse mejor; no es una columna más, solo una referencia visual.",
      "Marcador rojo con forma de chincheta clásica (como Google Maps) en la ficha y el formulario.",
      "Arreglo: en algunos casos, en el PDF la línea roja del límite municipal salía desplazada respecto al marcador (aunque en pantalla se viera bien correcta); ahora esa línea se dibuja con una técnica que no se desplaza al generar la foto del PDF.",
      "Arreglo: la foto del mapa en el PDF a veces salía con el encuadre equivocado (muy alejada); ahora se espera a que el mapa esté asentado antes de capturarla. También se quita la \"m\" final de las coordenadas en el PDF.",
      "Nuevo botón \"Estadísticas\": totales y porcentajes por categoría, por periodo arqueológico, tipo de suelo, conservación media y cuánto está rellenado el catálogo.",
      "El marcador del elemento en la ficha y en el formulario pasa de azul a rojo, para no confundirlo con otros elementos azules de la web.",
      "Botón \"Ir a\" en la ficha y en los popups del mapa: abre Google Maps con la ruta desde el Ayuntamiento de Ablitas hasta ese elemento.",
      "El PDF de la ficha ya incluye una imagen del mapa; \"Creado en\" y \"Modificado en\" van al final, con fecha legible en vez del texto técnico. La imagen va más pequeña y comprimida, y el logo del Gobierno de Navarra pesa mucho menos, para que el PDF no pese tanto.",
      "En la barra lateral, \"Capas de referencia\" pasa a ir antes que \"Mapa base\".",
      "El mini-mapa de la ficha se ve con más contexto alrededor (antes quedaba demasiado pegado al punto).",
      "Botón \"Centrar\" (⛶) en el mapa grande y en los mini-mapas de la ficha y del formulario, para volver al encuadre inicial sin recargar la página.",
      "Nuevo botón \"Conectar QGIS\" junto a \"Salir\", con los datos e instrucciones para que Marta y Sandra conecten QGIS de escritorio a la misma base de datos.",
      "En \"Seleccionar todo\" (encima de los periodos arqueológicos) se vuelven a marcar los 7 periodos de golpe, para deshacer un \"solo\".",
      "Si en el mapa tienes aislado un periodo (por ejemplo \"solo Romano\") o tienes alguna categoría (Yacimientos/Religioso/Civil) desmarcada, la tabla se abre ya filtrada igual, con aviso para quitar esos filtros.",
      "Las coordenadas de la ficha se ven ahora como X e Y por separado, con un botón para copiar cada una.",
      "Nueva vista de tabla (como Excel): buscar, ordenar por columna, elegir qué columnas ver y exportar a CSV. Se abre con \"Ver tabla\" o \"Ver catálogo en tabla\".",
      "Los yacimientos arqueológicos se colorean por periodo en el mapa (repartido en varios colores si tienen más de uno), con un enlace \"solo\" para ver un único periodo.",
      "Patrimonio religioso y civil se distinguen también por forma en el mapa (triángulo y cuadrado), no solo por color.",
      "Las secciones de la columna izquierda se pueden plegar clicando el título.",
      "El mapa ya no \"salta\" al abrirse: empieza encuadrado en todo el término municipal desde el principio.",
      "Mini-mapa de la ficha y del formulario más grande e interactivo, con el contorno del municipio y los hábitats.",
      "Las coordenadas se pueden escribir y ver en UTM (huso 30N), además de en decimales.",
      "Si hay varios elementos en el mismo punto del mapa, al clicar se ve una lista con todos, no solo el de arriba.",
    ],
  },
  {
    fecha: "31 de diciembre de 2026",
    cambios: [
      "La sigla de documentación de los yacimientos se sugiere sola, con el siguiente número disponible.",
      "Tipo de suelo, tipología y clasificación cultural ahora son listas para elegir, en vez de texto libre.",
      "El grado de conservación se ve como porcentaje.",
      "Aparece el campo Merindad (Tudela) en el formulario.",
    ],
  },
  {
    fecha: "30 de diciembre de 2026",
    cambios: [
      "Se añaden las capas del proyecto QGIS (límite municipal, hábitats) como capas activables en el mapa.",
      "El PDF de cada ficha incluye el escudo de Ablitas y el logo del Gobierno de Navarra.",
      "Buscador con sugerencias mientras se escribe.",
      "Exportar e importar el catálogo desde Excel.",
      "Primera versión: mapa, acceso privado, formulario de alta/edición y ficha con PDF.",
    ],
  },
];

export function iniciarNovedades() {
  document.getElementById("btn-novedades")?.addEventListener("click", abrirNovedades);
}

function abrirNovedades() {
  document.getElementById("modal-novedades")?.remove();

  const fondo = document.createElement("div");
  fondo.id = "modal-novedades";
  fondo.className = "modal-fondo";
  fondo.addEventListener("click", (evento) => {
    if (evento.target === fondo) cerrar();
  });

  const tarjeta = document.createElement("div");
  tarjeta.className = "modal-tarjeta modal-tarjeta-novedades";

  const cabecera = document.createElement("div");
  cabecera.className = "modal-cabecera";
  const titulo = document.createElement("h2");
  titulo.textContent = "Novedades de la web";
  const botonCerrar = document.createElement("button");
  botonCerrar.type = "button";
  botonCerrar.className = "modal-cerrar";
  botonCerrar.setAttribute("aria-label", "Cerrar");
  botonCerrar.textContent = "×";
  botonCerrar.addEventListener("click", cerrar);
  cabecera.appendChild(titulo);
  cabecera.appendChild(botonCerrar);

  const cuerpo = document.createElement("div");
  cuerpo.className = "modal-novedades-cuerpo";
  for (const bloque of NOVEDADES) {
    const fecha = document.createElement("h3");
    fecha.textContent = bloque.fecha;
    const lista = document.createElement("ul");
    for (const cambio of bloque.cambios) {
      const item = document.createElement("li");
      item.textContent = cambio;
      lista.appendChild(item);
    }
    cuerpo.appendChild(fecha);
    cuerpo.appendChild(lista);
  }

  tarjeta.appendChild(cabecera);
  tarjeta.appendChild(cuerpo);
  fondo.appendChild(tarjeta);
  document.body.appendChild(fondo);
  document.addEventListener("keydown", escapeParaCerrar);

  function cerrar() {
    fondo.remove();
    document.removeEventListener("keydown", escapeParaCerrar);
  }
  function escapeParaCerrar(evento) {
    if (evento.key === "Escape") cerrar();
  }
}
