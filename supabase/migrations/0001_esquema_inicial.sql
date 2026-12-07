-- Plataforma de Obra · esquema inicial (BORRADOR para revisar con Claude Code antes de aplicar)
-- Regla: toda tabla lleva estudio_id y RLS por pertenencia al estudio.

create extension if not exists "pgcrypto";

-- ---------- estudios y miembros ----------
create table estudios (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  created_at timestamptz not null default now()
);

create table miembros (
  estudio_id uuid not null references estudios(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rol text not null default 'admin' check (rol in ('admin','editor','consultor')),
  created_at timestamptz not null default now(),
  primary key (estudio_id, user_id)
);

create or replace function es_miembro(e uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from miembros where estudio_id = e and user_id = auth.uid());
$$;

create or replace function puede_editar(e uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from miembros where estudio_id = e and user_id = auth.uid() and rol in ('admin','editor'));
$$;

-- Crea el estudio del usuario logueado y lo hace admin (onboarding)
create or replace function crear_estudio(p_nombre text) returns uuid
language plpgsql security definer set search_path = public as $$
declare nuevo uuid;
begin
  insert into estudios(nombre) values (p_nombre) returning id into nuevo;
  insert into miembros(estudio_id, user_id, rol) values (nuevo, auth.uid(), 'admin');
  return nuevo;
end $$;

-- ---------- obras y consultores ----------
create table obras (
  id uuid primary key default gen_random_uuid(),
  estudio_id uuid not null references estudios(id) on delete cascade,
  nombre text not null,
  codigo text not null,
  ubicacion text,
  superficie_m2 numeric,
  inicio date,
  gg_pct numeric not null default 15,
  beneficio_pct numeric not null default 10,
  iva_pct numeric not null default 21,
  indice_base numeric,
  indice_actual numeric,
  created_at timestamptz not null default now(),
  unique (estudio_id, codigo)
);

create table consultores (
  id uuid primary key default gen_random_uuid(),
  estudio_id uuid not null references estudios(id) on delete cascade,
  nombre text not null,
  empresa text,
  disciplina text,
  email text,
  telefono text,
  user_id uuid references auth.users(id), -- si se lo invita a entrar
  created_at timestamptz not null default now()
);

-- ---------- documentos ----------
create table planos (
  id uuid primary key default gen_random_uuid(),
  estudio_id uuid not null references estudios(id) on delete cascade,
  obra_id uuid not null references obras(id) on delete cascade,
  codigo text not null,
  titulo text not null,
  disciplina text not null check (disciplina in ('ARQ','EST','SAN','ELE','TER','GAS','INC')),
  escala text,
  estado text not null default 'elab' check (estado in ('elab','rev','obs','apr','cons')),
  created_at timestamptz not null default now(),
  unique (obra_id, codigo)
);

create table revisiones (
  id uuid primary key default gen_random_uuid(),
  estudio_id uuid not null references estudios(id) on delete cascade,
  plano_id uuid not null references planos(id) on delete cascade,
  rev text not null,
  fecha date not null default current_date,
  nota text,
  archivo_path text, -- ruta en Storage: {estudio_id}/{obra_id}/{plano_id}/{rev}.pdf
  created_at timestamptz not null default now(),
  unique (plano_id, rev)
);

create table observaciones (
  id uuid primary key default gen_random_uuid(),
  estudio_id uuid not null references estudios(id) on delete cascade,
  plano_id uuid not null references planos(id) on delete cascade,
  rev text not null,
  consultor_id uuid references consultores(id) on delete set null,
  texto text not null,
  fecha date not null default current_date,
  estado text not null default 'abierta' check (estado in ('abierta','cerrada')),
  respuesta text
);

create table transmittals (
  id uuid primary key default gen_random_uuid(),
  estudio_id uuid not null references estudios(id) on delete cascade,
  obra_id uuid not null references obras(id) on delete cascade,
  numero int not null,
  fecha date not null default current_date,
  consultor_id uuid references consultores(id) on delete set null,
  motivo text not null,
  unique (obra_id, numero)
);

create table transmittal_items (
  transmittal_id uuid not null references transmittals(id) on delete cascade,
  estudio_id uuid not null references estudios(id) on delete cascade,
  plano_id uuid not null references planos(id) on delete cascade,
  rev text not null,
  primary key (transmittal_id, plano_id)
);

-- ---------- costos ----------
create table rubros (
  id uuid primary key default gen_random_uuid(),
  estudio_id uuid not null references estudios(id) on delete cascade,
  obra_id uuid not null references obras(id) on delete cascade,
  nombre text not null,
  orden int not null default 0
);

create table items (
  id uuid primary key default gen_random_uuid(),
  estudio_id uuid not null references estudios(id) on delete cascade,
  rubro_id uuid not null references rubros(id) on delete cascade,
  descripcion text not null default '',
  unidad text not null default 'm²',
  cantidad numeric not null default 0,
  materiales numeric not null default 0,
  mano_obra numeric not null default 0,
  equipos numeric not null default 0,
  avance_pct numeric not null default 0 check (avance_pct between 0 and 100),
  orden int not null default 0
);

create table certificados (
  id uuid primary key default gen_random_uuid(),
  estudio_id uuid not null references estudios(id) on delete cascade,
  obra_id uuid not null references obras(id) on delete cascade,
  numero int not null,
  fecha date not null default current_date,
  avance_pct numeric not null,
  monto_cd numeric not null, -- a costo directo; se muestra a precio actualizado
  unique (obra_id, numero)
);

-- ---------- planificación ----------
create table actividades (
  id uuid primary key default gen_random_uuid(),
  estudio_id uuid not null references estudios(id) on delete cascade,
  obra_id uuid not null references obras(id) on delete cascade,
  orden int not null,
  nombre text not null,
  rubro_id uuid references rubros(id) on delete set null,
  duracion int not null default 5 check (duracion >= 0), -- días hábiles; 0 = hito
  predecesoras text, -- notación "2", "2+5", "2-3" por número de orden
  avance_pct numeric not null default 0 check (avance_pct between 0 and 100),
  base_inicio int, -- línea base, en días hábiles desde el inicio de obra
  base_fin int
);

create table feriados (
  fecha date primary key,
  nombre text not null
); -- tabla común (sin estudio_id): solo lectura para usuarios

-- ---------- tareas ----------
create table tareas (
  id uuid primary key default gen_random_uuid(),
  estudio_id uuid not null references estudios(id) on delete cascade,
  obra_id uuid not null references obras(id) on delete cascade,
  titulo text not null,
  responsable text,
  vence date,
  rubro_id uuid references rubros(id) on delete set null,
  prioridad text not null default 'normal' check (prioridad in ('normal','alta')),
  estado text not null default 'pend' check (estado in ('pend','curso','bloq','hecha')),
  created_at timestamptz not null default now()
);

-- ---------- seguridad (RLS) ----------
alter table estudios enable row level security;
alter table miembros enable row level security;
alter table feriados enable row level security;

create policy "ver mi estudio" on estudios for select using (es_miembro(id));
create policy "editar mi estudio" on estudios for update using (puede_editar(id));
create policy "ver miembros de mi estudio" on miembros for select using (es_miembro(estudio_id));
create policy "feriados lectura" on feriados for select using (auth.role() = 'authenticated');

do $$
declare t text;
begin
  foreach t in array array['obras','consultores','planos','revisiones','observaciones','transmittals',
    'transmittal_items','rubros','items','certificados','actividades','tareas'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "leer" on %I for select using (es_miembro(estudio_id))', t);
    execute format('create policy "escribir" on %I for all using (puede_editar(estudio_id)) with check (puede_editar(estudio_id))', t);
  end loop;
end $$;
-- Nota: en la etapa 11 (consultores invitados) agregar políticas para que un consultor
-- solo lea planos de sus obras y pueda insertar observaciones.

-- ---------- storage de planos ----------
insert into storage.buckets (id, name, public) values ('planos', 'planos', false)
on conflict (id) do nothing;

create policy "planos leer" on storage.objects for select
  using (bucket_id = 'planos' and es_miembro(((storage.foldername(name))[1])::uuid));
create policy "planos subir" on storage.objects for insert
  with check (bucket_id = 'planos' and puede_editar(((storage.foldername(name))[1])::uuid));
