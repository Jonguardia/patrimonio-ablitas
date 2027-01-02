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

// Texto listo para mostrar, ej. "Huso 30N — X: 612345 m, Y: 4654321 m"
export function formatoUtm(lat, lng) {
  const { huso, hemisferio, x, y } = convertirAUtm(lat, lng);
  return `Huso ${huso}${hemisferio} — X: ${Math.round(x)} m, Y: ${Math.round(y)} m`;
}
