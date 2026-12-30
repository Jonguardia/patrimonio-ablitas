# Manual rápido — Herramienta de Patrimonio Cultural de Ablitas

Guía para empleados del Ayuntamiento (y colaboradores del Gobierno de
Navarra) que necesiten consultar o actualizar el inventario de
patrimonio cultural, sin necesidad de usar QGIS ni Excel directamente.

## 1. Entrar

1. Abre esta dirección en el navegador (Chrome, Edge, Firefox…):
   **`https://patrimonio-ablitas.patrimonioculturalablitas.workers.dev`**
2. Escribe tu email y contraseña y pulsa **Entrar**.
3. Si no tienes cuenta todavía, pide que te den de alta (ver sección 7).

La web es privada: solo puede entrar quien tenga una cuenta creada a
mano. No es necesario instalar nada ni tener QGIS.

## 2. El mapa

Al entrar ves un mapa con todos los elementos de patrimonio como
puntos de colores:

- 🟤 Marrón = yacimientos arqueológicos
- 🟣 Morado = patrimonio religioso
- 🔵 Azul = patrimonio civil
- ⚪ Gris = patrimonio industrial
- 🟢 Verde = patrimonio natural
- 🟡 Amarillo = hitos turísticos

Puedes moverte con el ratón (arrastrar) y hacer zoom con la rueda o
los botones **+ / −**. Arriba a la derecha del mapa hay un icono de
capas para cambiar el mapa de fondo (OpenStreetMap, ortofoto del IGN,
catastro de IDENA/SITNA).

## 3. Buscar y filtrar

- En el panel de la izquierda, escribe en el buscador el nombre (o
  parte del nombre) de un elemento para que el mapa muestre solo las
  coincidencias.
- Marca o desmarca las casillas de categoría para mostrar u ocultar
  cada tipo de patrimonio.
- Ambos filtros se pueden combinar (por ejemplo: solo "Patrimonio
  civil" + buscar "castillo").

## 4. Ver la ficha de un elemento

Haz clic sobre cualquier punto del mapa. Se abre una pequeña ventana
con los datos principales y dos enlaces:

- **Ver ficha** → abre una página con todos los datos del elemento y
  un botón para **descargar un PDF** listo para imprimir o adjuntar a
  un informe.
- **Editar** → te lleva al formulario para corregir o completar sus
  datos (ver sección 5).

## 5. Dar de alta un elemento nuevo

1. Pulsa **"+ Nuevo elemento"** en la barra superior.
2. Elige la categoría (yacimiento arqueológico, patrimonio religioso,
   civil, industrial, natural, o hito turístico).
3. Rellena el nombre y los campos que conozcas (no hace falta
   rellenarlos todos).
4. Para marcar dónde está: haz clic en el mapa pequeño del formulario,
   en el punto exacto del elemento. Si todavía no sabéis la ubicación
   exacta, puedes dejarlo sin marcar y guardarlo igualmente.
5. Pulsa **Guardar**.

## 6. Editar o borrar un elemento existente

1. Haz clic en el punto en el mapa principal (o busca el elemento) y
   pulsa **Editar** en la ficha emergente.
2. Cambia lo que haga falta y pulsa **Guardar**.
3. Si necesitas eliminarlo por completo, pulsa **"Borrar elemento"**
   (pide confirmación, y no se puede deshacer — si tienes dudas,
   consulta antes con Sandra o Marta).

## 7. Dar de alta a una persona nueva (solo quien administre Supabase)

Esto no se hace desde la web, sino desde el panel de Supabase:
**Authentication → Users → Add user**, con su email y una contraseña
provisional (que puede cambiar luego). Sirve igual para alguien del
Ayuntamiento o del Gobierno de Navarra — la única diferencia es que
alguien del equipo técnico tiene que crearle la cuenta una vez.

## 8. Exportar o importar en Excel (para trabajo masivo)

En **"Importar / Exportar"** (barra superior):

- **Exportar a Excel**: descarga un archivo con una hoja por
  categoría, con todos los datos actuales. Útil para revisar muchos
  elementos a la vez, o para enviárselo a Marta.
- **Importar desde Excel**: sube un archivo con el mismo formato
  (recomendado: exportar primero, editar ese mismo archivo, y volver a
  subirlo). Si una fila tiene relleno el campo `id`, actualiza ese
  elemento ya existente; si no, crea uno nuevo. Las columnas `lat` y
  `lng` son las coordenadas (en el sistema WGS84, el mismo que usa
  Google Maps).

Para un volumen muy grande de datos nuevos (decenas o cientos de
filas), sigue siendo más cómodo este camino Excel que rellenar el
formulario uno a uno.

## Dudas o problemas

Si algo no funciona como se explica aquí, o ves un error en rojo en
pantalla, avisa al equipo técnico (Jon/Sandra) con una captura de
pantalla — ayuda mucho para solucionarlo rápido.
