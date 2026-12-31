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
  "Paleolítico",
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

const CAMPOS_COMUNES_EDIFICADO = [
  { key: "clasificacion_cultural", label: "Clasificación cultural", type: "text" },
  { key: "grado_conservacion", label: "Grado de conservación", type: "percent" },
  { key: "grado_proteccion", label: "Grado de protección", type: "text" },
  { key: "tipo_suelo", label: "Tipo de suelo", type: "text" },
  { key: "descripcion", label: "Descripción", type: "textarea" },
  { key: "restauraciones", label: "Restauraciones", type: "textarea" },
  { key: "observaciones", label: "Observaciones", type: "textarea" },
];

export const CAMPOS_POR_CATEGORIA = {
  arqueologico: [
    { key: "codigo_yacimiento", label: "Código de yacimiento", type: "text" },
    { key: "tipo_suelo", label: "Tipo de suelo", type: "text" },
    { key: "extension_m2", label: "Extensión (m²)", type: "number" },
    {
      key: "clasificacion_cultural",
      label: "Clasificación cultural",
      type: "multiselect",
      opciones: TERMINOS_CLASIFICACION_ARQUEOLOGICA,
    },
    { key: "tipologia", label: "Tipología", type: "text" },
    { key: "grado_conservacion", label: "Grado de conservación", type: "percent" },
    { key: "sigla_documentacion", label: "Sigla de documentación", type: "text" },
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
