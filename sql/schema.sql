-- =====================================================
-- API Biblioteca - Esquema para Supabase (SQL Editor)
-- =====================================================

create table categorias (
  id bigint generated always as identity primary key,
  nombre text not null unique,
  descripcion text
);

create table autores (
  id bigint generated always as identity primary key,
  nombre text not null,
  nacionalidad text
);

create table libros (
  id bigint generated always as identity primary key,
  titulo text not null,
  isbn text not null unique,
  anio_publicacion int check (anio_publicacion between 1000 and 2100),
  ejemplares_disponibles int not null default 1 check (ejemplares_disponibles >= 0),
  categoria_id bigint not null references categorias(id),
  autor_id bigint not null references autores(id),
  created_at timestamptz not null default now()
);

create table socios (
  id bigint generated always as identity primary key,
  nombre text not null,
  correo text not null unique,
  telefono text,
  created_at timestamptz not null default now()
);

create table prestamos (
  id bigint generated always as identity primary key,
  libro_id bigint not null references libros(id),
  socio_id bigint not null references socios(id),
  fecha_prestamo date not null default current_date,
  fecha_devolucion date,
  estado text not null default 'activo' check (estado in ('activo','devuelto'))
);

-- Seguridad: con RLS activo y sin políticas, solo la API (llave secreta) puede leer/escribir
alter table categorias enable row level security;
alter table autores    enable row level security;
alter table libros     enable row level security;
alter table socios     enable row level security;
alter table prestamos  enable row level security;

-- Datos de prueba
insert into categorias (nombre, descripcion) values
  ('Programación', 'Desarrollo de software'),
  ('Redes', 'Infraestructura y comunicaciones');

insert into autores (nombre, nacionalidad) values
  ('Robert C. Martin', 'Estados Unidos'),
  ('Andrew S. Tanenbaum', 'Países Bajos');

insert into libros (titulo, isbn, anio_publicacion, ejemplares_disponibles, categoria_id, autor_id) values
  ('Clean Code', '9780132350884', 2008, 3, 1, 1),
  ('Clean Architecture', '9780134494166', 2017, 2, 1, 1),
  ('Redes de Computadoras', '9786073205825', 2012, 2, 2, 2),
  ('Sistemas Operativos Modernos', '9786073205801', 2009, 1, 2, 2);

insert into socios (nombre, correo, telefono) values
  ('Socio de Prueba', 'socio@correo.com', '9999-0000');
