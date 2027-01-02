// Conversion de coordenadas geograficas (lat/lng, grados decimales) a
// UTM (Universal Transversal Mercator), que es el sistema que se usa
// habitualmente en Navarra/IDENA-SITNA en vez de grados decimales.
// Formulas estandar de proyeccion Transversa de Mercator elipsoidica
// (elipsoide GRS80/WGS84, practicamente identico a efectos de esta
// precision). Ablitas cae en el huso 30 (hemisferio norte).

const a = 6378137; // semieje mayor del elipsoide (metros)
const f = 1 / 298.257223563; // achatamiento
const k0 = 0.9996; // factor de escala en el meridiano central
const e2 = f * (2 - f);
const ePrime2 = e2 / (1 - e2);

export function convertirAUtm(lat, lng) {
  const huso = Math.floor((lng + 180) / 6) + 1;
  const lonOrigen = (huso - 1) * 6 - 180 + 3;

  const latRad = (lat * Math.PI) / 180;
  const lngRad = (lng * Math.PI) / 180;
  const lonOrigenRad = (lonOrigen * Math.PI) / 180;

  const N = a / Math.sqrt(1 - e2 * Math.sin(latRad) ** 2);
  const T = Math.tan(latRad) ** 2;
  const C = ePrime2 * Math.cos(latRad) ** 2;
  const A = Math.cos(latRad) * (lngRad - lonOrigenRad);

  const M =
    a *
    ((1 - e2 / 4 - (3 * e2 ** 2) / 64 - (5 * e2 ** 3) / 256) * latRad -
      ((3 * e2) / 8 + (3 * e2 ** 2) / 32 + (45 * e2 ** 3) / 1024) * Math.sin(2 * latRad) +
      ((15 * e2 ** 2) / 256 + (45 * e2 ** 3) / 1024) * Math.sin(4 * latRad) -
      ((35 * e2 ** 3) / 3072) * Math.sin(6 * latRad));

  const x =
    k0 *
      N *
      (A +
        ((1 - T + C) * A ** 3) / 6 +
        ((5 - 18 * T + T ** 2 + 72 * C - 58 * ePrime2) * A ** 5) / 120) +
    500000;

  let y =
    k0 *
    (M +
      N *
        Math.tan(latRad) *
        ((A ** 2) / 2 +
          ((5 - T + 9 * C + 4 * C ** 2) * A ** 4) / 24 +
          ((61 - 58 * T + T ** 2 + 600 * C - 330 * ePrime2) * A ** 6) / 720));

  const hemisferio = lat >= 0 ? "N" : "S";
  if (lat < 0) y += 10000000; // convenio UTM para el hemisferio sur

  return { huso, hemisferio, x, y };
}

// Con 2 decimales y coma (no punto), igual que en la tabla de Marta,
// para no perder la precision original de la medicion sobre el terreno
// (redondear al metro entero, como se hacia antes, perdia los
// centimetros que sí vienen en los datos originales).
export function formatoNumeroEs(numero, decimales = 2) {
  return numero.toFixed(decimales).replace(".", ",");
}

// Texto listo para mostrar, ej. "Huso 30N — X: 612345,67 m, Y: 4654321,89 m"
export function formatoUtm(lat, lng) {
  const { huso, hemisferio, x, y } = convertirAUtm(lat, lng);
  return `Huso ${huso}${hemisferio} — X: ${formatoNumeroEs(x)} m, Y: ${formatoNumeroEs(y)} m`;
}

// Version corta, sin "Huso..." ni "m", pensada para copiar y pegar tal
// cual en otra hoja de calculo o programa GIS, ej. "X: 612345,67, Y: 4654321,89"
export function formatoUtmCopiar(lat, lng) {
  const { x, y } = convertirAUtm(lat, lng);
  return `X: ${formatoNumeroEs(x)}, Y: ${formatoNumeroEs(y)}`;
}

// Conversion inversa (UTM -> lat/lng), para poder escribir las
// coordenadas X/Y en el formulario y guardar el punto correspondiente.
// Ablitas cae entera en el huso 30, hemisferio norte, asi que se fija
// por defecto (no hace falta pedirselo al usuario).
export function convertirDeUtm(x, y, huso = 30, hemisferio = "N") {
  const yCorregido = hemisferio === "S" ? y - 10000000 : y;
  const lonOrigenRad = (((huso - 1) * 6 - 180 + 3) * Math.PI) / 180;

  const M = yCorregido / k0;
  const mu = M / (a * (1 - e2 / 4 - (3 * e2 ** 2) / 64 - (5 * e2 ** 3) / 256));

  const e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));

  const phi1 =
    mu +
    ((3 * e1) / 2 - (27 * e1 ** 3) / 32) * Math.sin(2 * mu) +
    ((21 * e1 ** 2) / 16 - (55 * e1 ** 4) / 32) * Math.sin(4 * mu) +
    ((151 * e1 ** 3) / 96) * Math.sin(6 * mu) +
    ((1097 * e1 ** 4) / 512) * Math.sin(8 * mu);

  const N1 = a / Math.sqrt(1 - e2 * Math.sin(phi1) ** 2);
  const T1 = Math.tan(phi1) ** 2;
  const C1 = ePrime2 * Math.cos(phi1) ** 2;
  const R1 = (a * (1 - e2)) / (1 - e2 * Math.sin(phi1) ** 2) ** 1.5;
  const D = (x - 500000) / (N1 * k0);

  const latRad =
    phi1 -
    ((N1 * Math.tan(phi1)) / R1) *
      (D ** 2 / 2 -
        ((5 + 3 * T1 + 10 * C1 - 4 * C1 ** 2 - 9 * ePrime2) * D ** 4) / 24 +
        ((61 + 90 * T1 + 298 * C1 + 45 * T1 ** 2 - 252 * ePrime2 - 3 * C1 ** 2) * D ** 6) / 720);

  const lngRad =
    lonOrigenRad +
    (D -
      ((1 + 2 * T1 + C1) * D ** 3) / 6 +
      ((5 - 2 * C1 + 28 * T1 - 3 * C1 ** 2 + 8 * ePrime2 + 24 * T1 ** 2) * D ** 5) / 120) /
      Math.cos(phi1);

  return { lat: (latRad * 180) / Math.PI, lng: (lngRad * 180) / Math.PI };
}
