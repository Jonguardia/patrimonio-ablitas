// Definicion compartida de categorias, nombres de tabla y campos del
// formulario. Si se anade una columna nueva en el esquema SQL, hay que
// reflejarla aqui tambien para que aparezca en el formulario.

// Categorias que se muestran de verdad en la web (mapa, formulario,
// importar/exportar). Las demas (industrial, natural, turistico,
// equipamiento) se quedan definidas mas abajo por si se activan en el
// futuro, pero Marta ha confirmado que por ahora la Fase I solo cubre
// estas tres: arqueologico, religioso y civil.
export const CATEGORIAS_VISIBLES = ["arqueologico", "religioso", "civil"];

export const TABLA_POR_CATEGORIA = {
  arqueologico: "patrimonio_arqueologico",
  religioso: "patrimonio_religioso",
  civil: "patrimonio_civil",
  industrial: "patrimonio_industrial",
  natural: "patrimonio_natural",
  turistico: "hitos_turisticos",
  equipamiento: "equipamientos",
};

export const ETIQUETA_POR_CATEGORIA = {
  arqueologico: "Yacimiento arqueológico",
  religioso: "Patrimonio religioso",
  civil: "Patrimonio civil",
  industrial: "Patrimonio industrial",
  natural: "Patrimonio natural",
  turistico: "Hito turístico",
  equipamiento: "Equipamiento municipal",
};

// type: "text" | "textarea" | "number" | "checkbox" | "select" | "multiselect" | "percent"
// La merindad no se pide en el formulario: en Ablitas siempre es
// "Tudela" (asi lo guarda la base de datos por defecto).

// Periodos/culturas que aparecen en "clasificacion_cultural" de los
// yacimientos arqueologicos (confirmados por Marta/QGIS: son los mismos
// terminos que agrupan las capas "Edad Media y posterior", "Hierro",
// "Bronce", etc. del proyecto QGIS). Un yacimiento puede tener varios a
// la vez (ej. "Bronce-Hierro"), por eso es de seleccion multiple.
export const TERMINOS_CLASIFICACION_ARQUEOLOGICA = [
  "Paleolítico Medio",
  "Neolítico",
  "Eneolítico",
  "Bronce",
  "Hierro",
  "Romano",
  "Tardoantiguo",
  "Edad Media",
  "Moderno",
  "Contemporáneo",
];

// Tipo de suelo: revisados los datos reales (yacimientos, religioso y
// civil), solo existen estos dos valores en todo Ablitas.
export const TIPOS_DE_SUELO = ["Rústico", "Urbano"];

// Tipologias reales de los yacimientos arqueologicos de Ablitas, tal
// cual estan en la tabla de Marta (una sola por yacimiento).
export const TIPOLOGIAS_ARQUEOLOGICAS = [
  "Aire Libre",
  "Núcleo de Población",
  "Núcleo de Población- MONASTERIO-IGLESIA",
  "Villa-Caserío",
  "Villa-Caserío-transformación-HORNO",
  "Necrópolis",
  "Explotación-TEJERÍA",
  "Explotación-HORNO DE CAL",
  "Transformación-TALLER DE SÍLEX",
];

// clasificacion_cultural y grado_proteccion de patrimonio religioso y
// civil se dejan en texto libre a proposito: al revisar el Excel real
// son frases descriptivas ("Origen renacentista, la mayor parte del
// organo es de 1805"; "IPV, Inventario Arquitectonico, 1982,
// L96601E03"), no una lista cerrada de categorias, asi que convertirlas
// en desplegable perderia informacion real.
const CAMPOS_COMUNES_EDIFICADO = [
  { key: "clasificacion_cultural", label: "Clasificación cultural", type: "text" },
  { key: "grado_conservacion", label: "Grado de conservación", type: "percent" },
  { key: "grado_proteccion", label: "Grado de protección", type: "text" },
  { key: "tipo_suelo", label: "Tipo de suelo", type: "select", opciones: TIPOS_DE_SUELO },
  { key: "descripcion", label: "Descripción", type: "textarea" },
  { key: "restauraciones", label: "Restauraciones", type: "textarea" },
  { key: "observaciones", label: "Observaciones", type: "textarea" },
];

export const CAMPOS_POR_CATEGORIA = {
  arqueologico: [
    { key: "codigo_yacimiento", label: "Código de yacimiento", type: "text" },
    { key: "tipo_suelo", label: "Tipo de suelo", type: "select", opciones: TIPOS_DE_SUELO },
    { key: "extension_m2", label: "Extensión (m²)", type: "number" },
    {
      key: "clasificacion_cultural",
      label: "Clasificación cultural",
      type: "multiselect",
      opciones: TERMINOS_CLASIFICACION_ARQUEOLOGICA,
    },
    { key: "tipologia", label: "Tipología", type: "select", opciones: TIPOLOGIAS_ARQUEOLOGICAS },
    { key: "grado_conservacion", label: "Grado de conservación", type: "percent" },
    {
      key: "sigla_documentacion",
      label: "Sigla de documentación",
      type: "sigla",
      prefijo: "ABL",
      digitos: 4,
    },
    { key: "descripcion", label: "Descripción", type: "textarea" },
    { key: "observaciones", label: "Observaciones", type: "textarea" },
  ],
  religioso: CAMPOS_COMUNES_EDIFICADO,
  civil: CAMPOS_COMUNES_EDIFICADO,
  industrial: CAMPOS_COMUNES_EDIFICADO,
  natural: [
    { key: "clasificacion_natural", label: "Clasificación natural", type: "text" },
    { key: "grado_proteccion", label: "Grado de protección", type: "text" },
    { key: "descripcion", label: "Descripción", type: "textarea" },
    { key: "observaciones", label: "Observaciones", type: "textarea" },
  ],
  turistico: [
    { key: "tipo", label: "Tipo (ruta, mirador, villa visitable…)", type: "text" },
    { key: "descripcion", label: "Descripción", type: "textarea" },
    { key: "observaciones", label: "Observaciones", type: "textarea" },
    { key: "visitable", label: "Visitable", type: "checkbox" },
  ],
  equipamiento: [
    { key: "tipo", label: "Tipo (sala, archivo, salón de conferencias…)", type: "text" },
    { key: "capacidad", label: "Capacidad (personas)", type: "number" },
    { key: "descripcion", label: "Descripción", type: "textarea" },
    { key: "observaciones", label: "Observaciones", type: "textarea" },
  ],
};

// Campos comunes a TODAS las categorias, que van siempre al principio
// del formulario (antes de los campos especificos de CAMPOS_POR_CATEGORIA).
export const CAMPOS_INICIALES = [
  { key: "nombre", label: "Nombre", type: "text", requerido: true },
  { key: "municipio", label: "Municipio", type: "text" },
];

// Direccion de partida para los enlaces "Ir a" (Google Maps): el
// Ayuntamiento de Ablitas, en la Plaza de los Fueros. Se pasa como
// texto (no como coordenadas) para que sea Google Maps quien lo
// localice.
export const ORIGEN_AYUNTAMIENTO = "Ayuntamiento de Ablitas, Plaza de los Fueros, 31523 Ablitas, Navarra";

// Enlace a Google Maps con la ruta en coche desde el Ayuntamiento hasta
// unas coordenadas dadas.
export function enlaceIrA(lat, lng) {
  return (
    "https://www.google.com/maps/dir/?api=1" +
    `&origin=${encodeURIComponent(ORIGEN_AYUNTAMIENTO)}` +
    `&destination=${lat},${lng}` +
    "&travelmode=driving"
  );
}
