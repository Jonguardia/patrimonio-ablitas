// Panel "Conectar QGIS": informacion para Marta y Sandra sobre como
// conectar QGIS de escritorio directamente a la misma base de datos
// que usa la web (Supabase/Postgres+PostGIS). Los empleados del
// Ayuntamiento no necesitan esto, pero no molesta que el boton este
// visible para todo el que tenga acceso a la web.
export function iniciarQgisInfo() {
  document.getElementById("btn-conexion-qgis")?.addEventListener("click", abrirQgisInfo);
}

function abrirQgisInfo() {
  document.getElementById("modal-qgis-info")?.remove();

  const fondo = document.createElement("div");
  fondo.id = "modal-qgis-info";
  fondo.className = "modal-fondo";
  fondo.addEventListener("click", (evento) => {
    if (evento.target === fondo) cerrar();
  });

  const tarjeta = document.createElement("div");
  tarjeta.className = "modal-tarjeta modal-tarjeta-qgis";

  const cabecera = document.createElement("div");
  cabecera.className = "modal-cabecera";
  const titulo = document.createElement("h2");
  titulo.textContent = "Conectar QGIS a la base de datos";
  const botonCerrar = document.createElement("button");
  botonCerrar.type = "button";
  botonCerrar.className = "modal-cerrar";
  botonCerrar.setAttribute("aria-label", "Cerrar");
  botonCerrar.textContent = "×";
  botonCerrar.addEventListener("click", cerrar);
  cabecera.appendChild(titulo);
  cabecera.appendChild(botonCerrar);

  const cuerpo = document.createElement("div");
  cuerpo.className = "modal-qgis-cuerpo";
  cuerpo.innerHTML = `
    <p class="nota-qgis">Esto es solo para quien vaya a usar <strong>QGIS de escritorio</strong>
    conectado directamente a esta misma base de datos (Marta y Sandra). Los empleados
    del Ayuntamiento no necesitan nada de esto: la web ya lo hace todo.</p>

    <p>Supabase no es más que Postgres con PostGIS, así que se puede conectar
    sin pasar por la API: en QGIS, <strong>Capa → Añadir capa → Añadir capa PostgreSQL…</strong>
    y creáis una conexión nueva con estos datos (los sacáis de Supabase →
    <em>Project Settings → Database</em>):</p>

    <ul>
      <li><strong>Host:</strong> <code>db.&lt;ref-del-proyecto&gt;.supabase.co</code>,
      o el host del <em>connection pooler</em> si preferís uno que admita más conexiones a la vez.</li>
      <li><strong>Puerto:</strong> <code>5432</code> (conexión directa) o <code>6543</code>
      (pooler, modo <em>transaction</em> — recomendado si varias personas tendréis QGIS
      abierto a la vez).</li>
      <li><strong>Base de datos:</strong> <code>postgres</code>.</li>
      <li><strong>Usuario:</strong> <code>postgres</code>.</li>
      <li><strong>Contraseña:</strong> la contraseña de la base de datos que ya tenéis
      (no hace falta tocarla).</li>
    </ul>

    <p>Una vez conectados veréis <code>patrimonio_arqueologico</code>,
    <code>patrimonio_religioso</code> y <code>patrimonio_civil</code> como capas normales,
    con su columna <code>geom</code>, que QGIS reconoce automáticamente por PostGIS.</p>

    <h3>Dos cosas a tener en cuenta</h3>
    <ol>
      <li><strong>Edición en paralelo con la web.</strong> Marta y Sandra podéis editar
      directamente esas tablas desde QGIS, a la vez que los empleados editan desde la web:
      los dos caminos leen y escriben las mismas tablas, así que los cambios se ven en
      ambos sitios. Lo único que no heredan las ediciones hechas desde QGIS son las
      "ayudas" que solo viven en el formulario web (por ejemplo, la sugerencia automática
      de sigla de documentación) — no rompe nada, simplemente esa ayuda concreta no se activa.</li>
      <li><strong>Límite de conexiones.</strong> El plan gratuito de Supabase admite menos
      conexiones simultáneas por el puerto directo (5432) que por el pooler (6543). Si vais
      a tener QGIS abierto mucho rato, usad el pooler para no competir por conexiones con la web.</li>
    </ol>
  `;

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
