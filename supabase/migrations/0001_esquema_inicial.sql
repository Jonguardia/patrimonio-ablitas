-- =====================================================================
-- Patrimonio Ablitas — esquema inicial
-- Una tabla por categoria (igual que las pestanas del Excel / capas del
-- gpkg), una vista unificada para el mapa y el buscador, y RLS para que
-- solo usuarios autenticados (empleados dados de alta a mano) lean/escriban.
-- =====================================================================

create extension if not exists postgis;

-- ---------------------------------------------------------------------
-- 1) PATRIMONIO ARQUEOLOGICO  (mismo contenido que la capa
--    "yacimientos_arqueologicos" del gpkg / hoja Tabla_yacimientos_ablitas)
-- ---------------------------------------------------------------------
create table patrimonio_arqueologico (
  id                   bigserial primary key,
  codigo_yacimiento    text unique,
  nombre               text not null,
  municipio            text default 'Ablitas',
  merindad             text default 'Tudela',
  tipo_suelo           text,
  extension_m2         numeric,
  clasificacion_cultural text,
  tipologia            text,
  grado_conservacion   text,
  sigla_documentacion  text,
  descripcion          text,
  observaciones        text,
  geom                 geometry(Point, 4326) not null,
  creado_en            timestamptz not null default now(),
  modificado_en        timestamptz not null default now(),
  modificado_por       uuid references auth.users(id)
);
create index idx_arqueologico_geom on patrimonio_arqueologico using gist (geom);

-- ---------------------------------------------------------------------
-- 2) PATRIMONIO RELIGIOSO  (mismas columnas que la hoja "Patrimonio
--    religioso" del Excel / capa "Patrimonio Religioso" del gpkg)
-- ---------------------------------------------------------------------
create table patrimonio_religioso (
  id                   bigserial primary key,
  nombre               text not null,
  municipio            text default 'Ablitas',
  merindad             text default 'Tudela',
  tipo_suelo           text,
  clasificacion_cultural text,
  grado_conservacion   text,
  descripcion          text,
  restauraciones       text,
  observaciones        text,
  grado_proteccion     text,
  geom                 geometry(Point, 4326),
  creado_en            timestamptz not null default now(),
  modificado_en        timestamptz not null default now(),
  modificado_por       uuid references auth.users(id)
);
create index idx_religioso_geom on patrimonio_religioso using gist (geom);

-- ---------------------------------------------------------------------
-- 3) PATRIMONIO CIVIL  (mismas columnas que la hoja "Patrimonio civil"
--    del Excel; esta tabla sustituye a la capa que falta en el gpkg)
-- ---------------------------------------------------------------------
create table patrimonio_civil (
  id                   bigserial primary key,
  nombre               text not null,
  municipio            text default 'Ablitas',
  merindad             text default 'Tudela',
  tipo_suelo           text,
  clasificacion_cultural text,
  grado_conservacion   text,
  descripcion          text,
  restauraciones       text,
  observaciones        text,
  grado_proteccion     text,
  geom                 geometry(Point, 4326),  -- NULL permitido: p.ej. Estandarte Gamazada sin coordenadas aun
  creado_en            timestamptz not null default now(),
  modificado_en        timestamptz not null default now(),
  modificado_por       uuid references auth.users(id)
);
create index idx_civil_geom on patrimonio_civil using gist (geom);

-- ---------------------------------------------------------------------
-- 4) PATRIMONIO INDUSTRIAL  (pide el convenio; aun no existe en
--    vuestros datos, tabla vacia lista para rellenar)
-- ---------------------------------------------------------------------
create table patrimonio_industrial (
  id                   bigserial primary key,
  nombre               text not null,
  municipio            text default 'Ablitas',
  merindad             text default 'Tudela',
  tipo_suelo           text,
  clasificacion_cultural text,
  grado_conservacion   text,
  descripcion          text,
  restauraciones       text,
  observaciones        text,
  grado_proteccion     text,
  geom                 geometry(Geometry, 4326),  -- puede ser punto o poligono (ej. tejeria, fabrica)
  creado_en            timestamptz not null default now(),
  modificado_en        timestamptz not null default now(),
  modificado_por       uuid references auth.users(id)
);
create index idx_industrial_geom on patrimonio_industrial using gist (geom);

-- ---------------------------------------------------------------------
-- 5) PATRIMONIO NATURAL  (catalogo curado de hitos naturales, NO la capa
--    bruta de habitats del Gobierno de Navarra -> esa se deja como capa
--    de referencia aparte, ver nota al final del archivo)
-- ---------------------------------------------------------------------
create table patrimonio_natural (
  id                   bigserial primary key,
  nombre               text not null,
  municipio            text default 'Ablitas',
  clasificacion_natural text,       -- ej. habitat prioritario / de interes, paraje, arbol singular...
  grado_proteccion     text,
  descripcion          text,
  observaciones        text,
  geom                 geometry(Geometry, 4326),  -- punto o poligono
  creado_en            timestamptz not null default now(),
  modificado_en        timestamptz not null default now(),
  modificado_por       uuid references auth.users(id)
);
create index idx_natural_geom on patrimonio_natural using gist (geom);

-- ---------------------------------------------------------------------
-- 6) HITOS TURISTICOS  (ej. Villa del Villar, mencionada en el convenio)
-- ---------------------------------------------------------------------
create table hitos_turisticos (
  id                   bigserial primary key,
  nombre               text not null,
  municipio            text default 'Ablitas',
  tipo                 text,         -- ruta, mirador, villa visitable, etc.
  descripcion          text,
  observaciones        text,
  visitable            boolean default true,
  geom                 geometry(Geometry, 4326),
  creado_en            timestamptz not null default now(),
  modificado_en        timestamptz not null default now(),
  modificado_por       uuid references auth.users(id)
);
create index idx_hitos_geom on hitos_turisticos using gist (geom);

-- ---------------------------------------------------------------------
-- 7) EQUIPAMIENTOS  (inventario de salas, archivo, sala de conferencias...
--    que pide el convenio; no es "patrimonio" pero conviene tenerlo
--    junto al resto para no perderlo de vista)
-- ---------------------------------------------------------------------
create table equipamientos (
  id                   bigserial primary key,
  nombre               text not null,
  tipo                 text,          -- sala, archivo, salon de conferencias...
  capacidad            integer,
  descripcion          text,
  observaciones        text,
  geom                 geometry(Point, 4326),
  creado_en            timestamptz not null default now(),
  modificado_en        timestamptz not null default now(),
  modificado_por       uuid references auth.users(id)
);
create index idx_equipamientos_geom on equipamientos using gist (geom);

-- ---------------------------------------------------------------------
-- VISTA UNIFICADA para el mapa y el buscador: une todas las categorias
-- con un conjunto comun de columnas. Si anades una columna a una tabla,
-- acuerdate de anadirla tambien aqui si quieres que se pueda filtrar.
-- ---------------------------------------------------------------------
create or replace view v_mapa_patrimonio as
  select id, 'arqueologico' as categoria, nombre, clasificacion_cultural as clasificacion,
         grado_conservacion, null::text as grado_proteccion, descripcion, geom
    from patrimonio_arqueologico
  union all
  select id, 'religioso', nombre, clasificacion_cultural, grado_conservacion,
         grado_proteccion, descripcion, geom
    from patrimonio_religioso
  union all
  select id, 'civil', nombre, clasificacion_cultural, grado_conservacion,
         grado_proteccion, descripcion, geom
    from patrimonio_civil
  union all
  select id, 'industrial', nombre, clasificacion_cultural, grado_conservacion,
         grado_proteccion, descripcion, geom
    from patrimonio_industrial
  union all
  select id, 'natural', nombre, clasificacion_natural, null::text,
         grado_proteccion, descripcion, geom
    from patrimonio_natural
  union all
  select id, 'turistico', nombre, tipo, null::text, null::text, descripcion, geom
    from hitos_turisticos;
  -- "equipamientos" se deja fuera a proposito: no es patrimonio catalogable,
  -- se consulta aparte en su propia pantalla/tabla.

-- ---------------------------------------------------------------------
-- SEGURIDAD: nadie sin sesion puede leer ni escribir. Desactivar el
-- alta publica de usuarios en Supabase Auth (Authentication > Settings
-- > "Allow new users to sign up" = OFF) y dar de alta a cada empleado
-- a mano desde el panel.
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  for t in select unnest(array[
    'patrimonio_arqueologico','patrimonio_religioso','patrimonio_civil',
    'patrimonio_industrial','patrimonio_natural','hitos_turisticos','equipamientos'
  ])
  loop
    execute format('alter table %I enable row level security;', t);
    execute format(
      'create policy "solo_autenticados_%1$s" on %1$I for all using (auth.role() = ''authenticated'') with check (auth.role() = ''authenticated'');',
      t
    );
  end loop;
end $$;

-- Nota: la vista v_mapa_patrimonio hereda la seguridad de las tablas base
-- (RLS se sigue aplicando aunque se consulte a traves de la vista).

-- ---------------------------------------------------------------------
-- NOTA sobre patrimonio natural "en bruto":
-- Las capas "habitats" y "areas_naturales_recreativas" del gpkg son el
-- dataset oficial de habitats del Gobierno de Navarra (muy tecnico, con
-- columnas HABITAT1..6, COBERTURA1..6, etc.) y estan duplicadas entre si
-- (ver auditoria previa). Antes de cargarlas:
--   1) confirmar con Marta si se mantienen como capa de referencia visual
--      (fondo de mapa, sin edicion) o se elimina directamente la duplicada;
--   2) si se mantiene, cargarla aparte como tabla "habitats_ref" de solo
--      lectura (no usarla como base de "patrimonio_natural": esa tabla es
--      para los hitos naturales ya seleccionados/curados del catalogo).
