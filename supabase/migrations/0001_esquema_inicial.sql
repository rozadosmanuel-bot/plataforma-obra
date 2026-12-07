-- Plataforma de Obra · esquema inicial (revisado)
-- Reglas:
--   · Toda tabla lleva estudio_id y RLS por pertenencia al estudio.
--   · Cada registro hijo apunta a su padre con (id, estudio_id): la base impide
--     mezclar datos de estudios distintos aunque alguien conozca un id ajeno.
--   · Los números correlativos (código de plano, TR-001, certificado N°) los genera la base.

create extension if not exists "pgcrypto";

-- =====================================================================
-- estudios y miembros
-- =====================================================================
create table estudios (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (length(trim(nombre)) > 0),
  created_at timestamptz not null default now()
);

create table miembros (
  estudio_id uuid not null references estudios(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rol text not null default 'admin' check (rol in ('admin','editor','consultor')),
  created_at timestamptz not null default now(),
  primary key (estudio_id, user_id)
);
create index miembros_user_idx on miembros(user_id);

-- Funciones de permiso (security definer: leen miembros sin pasar por RLS)
create or replace function es_miembro(e uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from miembros where estudio_id = e and user_id = (select auth.uid()));
$$;

create or replace function puede_editar(e uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from miembros where estudio_id = e and user_id = (select auth.uid())
                 and rol in ('admin','editor'));
$$;

create or replace function es_admin(e uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from miembros where estudio_id = e and user_id = (select auth.uid())
                 and rol = 'admin');
$$;

-- Onboarding: crea el estudio del usuario logueado y lo hace admin
create or replace function crear_estudio(p_nombre text) returns uuid
language plpgsql security definer set search_path = public as $$
declare nuevo uuid;
begin
  if auth.uid() is null then raise exception 'Hay que iniciar sesión'; end if;
  if coalesce(trim(p_nombre), '') = '' then raise exception 'El nombre del estudio es obligatorio'; end if;
  insert into estudios(nombre) values (trim(p_nombre)) returning id into nuevo;
  insert into miembros(estudio_id, user_id, rol) values (nuevo, auth.uid(), 'admin');
  return nuevo;
end $$;

revoke execute on function crear_estudio(text) from public, anon;
grant execute on function crear_estudio(text) to authenticated;

-- =====================================================================
-- obras y consultores
-- =====================================================================
create table obras (
  id uuid primary key default gen_random_uuid(),
  estudio_id uuid not null references estudios(id) on delete cascade,
  nombre text not null,
  codigo text not null check (codigo ~ '^[A-Z0-9]{1,8}$'),
  ubicacion text,
  superficie_m2 numeric check (superficie_m2 > 0),
  inicio date,
  gg_pct numeric not null default 15,
  beneficio_pct numeric not null default 10,
  iva_pct numeric not null default 21,
  indice_base numeric,
  indice_actual numeric,
  created_at timestamptz not null default now(),
  unique (estudio_id, codigo),
  unique (id, estudio_id)
);

create table consultores (
  id uuid primary key default gen_random_uuid(),
  estudio_id uuid not null references estudios(id) on delete cascade,
  nombre text not null,
  empresa text,
  disciplina text,
  email text,
  telefono text,
  user_id uuid references auth.users(id) on delete set null, -- si se lo invita a entrar (etapa 11)
  created_at timestamptz not null default now(),
  unique (id, estudio_id)
);

-- =====================================================================
-- documentos
-- =====================================================================
create table planos (
  id uuid primary key default gen_random_uuid(),
  estudio_id uuid not null,
  obra_id uuid not null,
  codigo text not null, -- si llega vacío lo completa el trigger: {OBRA}-{DISC}-{NNN}
  titulo text not null,
  disciplina text not null check (disciplina in ('ARQ','EST','SAN','ELE','TER','GAS','INC')),
  escala text,
  estado text not null default 'elab' check (estado in ('elab','rev','obs','apr','cons')),
  created_at timestamptz not null default now(),
  unique (obra_id, codigo),
  unique (id, estudio_id),
  foreign key (obra_id, estudio_id) references obras(id, estudio_id) on delete cascade
);

create table revisiones (
  id uuid primary key default gen_random_uuid(),
  estudio_id uuid not null,
  plano_id uuid not null,
  rev text not null check (rev ~ '^(0|[A-Z]{1,2})$'), -- 0, A, B, C…
  fecha date not null default current_date,
  nota text,
  archivo_path text, -- ruta en Storage: {estudio_id}/{obra_id}/{plano_id}/{rev}.pdf
  created_at timestamptz not null default now(),
  unique (plano_id, rev),
  foreign key (plano_id, estudio_id) references planos(id, estudio_id) on delete cascade
);

create table observaciones (
  id uuid primary key default gen_random_uuid(),
  estudio_id uuid not null,
  plano_id uuid not null,
  rev text not null,
  consultor_id uuid,
  autor_id uuid default auth.uid() references auth.users(id) on delete set null,
  texto text not null,
  fecha date not null default current_date,
  estado text not null default 'abierta' check (estado in ('abierta','cerrada')),
  respuesta text,
  fecha_cierre date,
  created_at timestamptz not null default now(),
  foreign key (plano_id, estudio_id) references planos(id, estudio_id) on delete cascade,
  foreign key (consultor_id, estudio_id) references consultores(id, estudio_id) on delete set null (consultor_id)
);
create index observaciones_plano_idx on observaciones(plano_id);

create table transmittals (
  id uuid primary key default gen_random_uuid(),
  estudio_id uuid not null,
  obra_id uuid not null,
  numero int not null, -- si llega vacío lo completa el trigger (correlativo por obra)
  fecha date not null default current_date,
  consultor_id uuid,
  motivo text not null check (motivo in ('revision','aprobacion','construccion','informacion')),
  created_at timestamptz not null default now(),
  unique (obra_id, numero),
  unique (id, estudio_id),
  foreign key (obra_id, estudio_id) references obras(id, estudio_id) on delete cascade,
  foreign key (consultor_id, estudio_id) references consultores(id, estudio_id) on delete set null (consultor_id)
);

create table transmittal_items (
  transmittal_id uuid not null,
  estudio_id uuid not null,
  plano_id uuid not null,
  rev text not null, -- revisión vigente al momento del envío
  primary key (transmittal_id, plano_id),
  foreign key (transmittal_id, estudio_id) references transmittals(id, estudio_id) on delete cascade,
  foreign key (plano_id, estudio_id) references planos(id, estudio_id) on delete cascade
);
create index transmittal_items_plano_idx on transmittal_items(plano_id);

-- =====================================================================
-- costos
-- =====================================================================
create table rubros (
  id uuid primary key default gen_random_uuid(),
  estudio_id uuid not null,
  obra_id uuid not null,
  nombre text not null,
  orden int not null default 0,
  unique (id, estudio_id),
  foreign key (obra_id, estudio_id) references obras(id, estudio_id) on delete cascade
);
create index rubros_obra_idx on rubros(obra_id);

create table items (
  id uuid primary key default gen_random_uuid(),
  estudio_id uuid not null,
  rubro_id uuid not null,
  descripcion text not null default '',
  unidad text not null default 'm²',
  cantidad numeric not null default 0,
  materiales numeric not null default 0,
  mano_obra numeric not null default 0,
  equipos numeric not null default 0,
  avance_pct numeric not null default 0 check (avance_pct between 0 and 100),
  orden int not null default 0,
  foreign key (rubro_id, estudio_id) references rubros(id, estudio_id) on delete cascade
);
create index items_rubro_idx on items(rubro_id);

-- Certificado: guarda los valores del momento de emisión para que no cambien
-- si después se actualiza el índice CAC o el coeficiente de pase.
create table certificados (
  id uuid primary key default gen_random_uuid(),
  estudio_id uuid not null,
  obra_id uuid not null,
  numero int not null, -- si llega vacío lo completa el trigger
  fecha date not null default current_date,
  avance_pct numeric not null check (avance_pct between 0 and 100),
  cd_acumulado numeric not null, -- costo directo ejecutado acumulado a la fecha
  monto_cd numeric not null,     -- del período = cd_acumulado − certificados anteriores
  coef_pase numeric not null,    -- (1+GG)(1+B)(1+IVA) vigente al emitir
  ajuste_indice numeric not null default 1, -- índice actual / índice base al emitir
  created_at timestamptz not null default now(),
  unique (obra_id, numero),
  foreign key (obra_id, estudio_id) references obras(id, estudio_id) on delete cascade
);

-- =====================================================================
-- planificación
-- =====================================================================
create table actividades (
  id uuid primary key default gen_random_uuid(),
  estudio_id uuid not null,
  obra_id uuid not null,
  orden int not null,
  nombre text not null,
  rubro_id uuid,
  duracion int not null default 5 check (duracion >= 0), -- días hábiles; 0 = hito
  avance_pct numeric not null default 0 check (avance_pct between 0 and 100),
  base_inicio date, -- línea base (fechas reales: no se corren si cambia el inicio de obra)
  base_fin date,
  unique (id, estudio_id),
  foreign key (obra_id, estudio_id) references obras(id, estudio_id) on delete cascade,
  foreign key (rubro_id, estudio_id) references rubros(id, estudio_id) on delete set null (rubro_id)
);
create index actividades_obra_idx on actividades(obra_id);

-- Vínculos entre actividades. La pantalla los muestra como "2", "2+5", "2-3";
-- acá se guardan por id, así reordenar no los rompe. demora < 0 = solape.
create table actividad_vinculos (
  estudio_id uuid not null,
  actividad_id uuid not null,   -- la sucesora
  predecesora_id uuid not null,
  tipo text not null default 'FC' check (tipo in ('FC','CC','FF')), -- CC y FF: más adelante
  demora int not null default 0,
  primary key (actividad_id, predecesora_id),
  check (actividad_id <> predecesora_id),
  foreign key (actividad_id, estudio_id) references actividades(id, estudio_id) on delete cascade,
  foreign key (predecesora_id, estudio_id) references actividades(id, estudio_id) on delete cascade
);
create index actividad_vinculos_pred_idx on actividad_vinculos(predecesora_id);

-- Tabla común (sin estudio_id): solo lectura para usuarios.
-- Se carga en una migración aparte, verificada contra el calendario oficial.
create table feriados (
  fecha date primary key,
  nombre text not null
);

-- =====================================================================
-- tareas
-- =====================================================================
create table tareas (
  id uuid primary key default gen_random_uuid(),
  estudio_id uuid not null,
  obra_id uuid not null,
  titulo text not null,
  responsable text,
  vence date,
  rubro_id uuid,
  prioridad text not null default 'normal' check (prioridad in ('normal','alta')),
  estado text not null default 'pend' check (estado in ('pend','curso','bloq','hecha')),
  created_at timestamptz not null default now(),
  foreign key (obra_id, estudio_id) references obras(id, estudio_id) on delete cascade,
  foreign key (rubro_id, estudio_id) references rubros(id, estudio_id) on delete set null (rubro_id)
);
create index tareas_obra_idx on tareas(obra_id);

-- =====================================================================
-- correlativos automáticos (con bloqueo por obra para evitar duplicados)
-- =====================================================================
create or replace function trg_plano_codigo() returns trigger
language plpgsql set search_path = public as $$
declare cod_obra text; n int;
begin
  if coalesce(new.codigo, '') = '' then
    perform pg_advisory_xact_lock(hashtextextended('planos:' || new.obra_id::text, 0));
    select codigo into cod_obra from obras where id = new.obra_id;
    if cod_obra is null then raise exception 'La obra no existe o no tenés acceso'; end if;
    select coalesce(max(substring(codigo from '(\d+)$')::int), 0) + 1 into n
      from planos where obra_id = new.obra_id and disciplina = new.disciplina;
    new.codigo := cod_obra || '-' || new.disciplina || '-' || lpad(n::text, 3, '0');
  end if;
  return new;
end $$;
create trigger planos_codigo before insert on planos
  for each row execute function trg_plano_codigo();

create or replace function trg_numero_por_obra() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.numero is null then
    perform pg_advisory_xact_lock(hashtextextended(tg_table_name || ':' || new.obra_id::text, 0));
    execute format('select coalesce(max(numero), 0) + 1 from %I where obra_id = $1', tg_table_name)
      into new.numero using new.obra_id;
  end if;
  return new;
end $$;
create trigger transmittals_numero before insert on transmittals
  for each row execute function trg_numero_por_obra();
create trigger certificados_numero before insert on certificados
  for each row execute function trg_numero_por_obra();

-- =====================================================================
-- seguridad (RLS)
-- =====================================================================
alter table estudios enable row level security;
alter table miembros enable row level security;
alter table feriados enable row level security;

create policy "ver mi estudio" on estudios for select using (es_miembro(id));
create policy "editar mi estudio" on estudios for update using (es_admin(id)) with check (es_admin(id));

create policy "ver miembros de mi estudio" on miembros for select using (es_miembro(estudio_id));
create policy "admin gestiona miembros" on miembros for all
  using (es_admin(estudio_id)) with check (es_admin(estudio_id));

create policy "feriados lectura" on feriados for select to authenticated using (true);

-- Tablas comunes: leer si sos miembro; escribir si sos admin o editor.
do $$
declare t text;
begin
  foreach t in array array['obras','consultores','planos','observaciones','transmittals',
    'transmittal_items','rubros','items','certificados','actividades','actividad_vinculos','tareas'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create index if not exists %I on %I(estudio_id)', t || '_estudio_idx', t);
    execute format('create policy "leer" on %I for select using (es_miembro(estudio_id))', t);
    execute format('create policy "escribir" on %I for all using (puede_editar(estudio_id)) with check (puede_editar(estudio_id))', t);
  end loop;
end $$;

-- Revisiones: nunca se borran (sin política de delete).
alter table revisiones enable row level security;
create index revisiones_estudio_idx on revisiones(estudio_id);
create policy "leer" on revisiones for select using (es_miembro(estudio_id));
create policy "crear" on revisiones for insert with check (puede_editar(estudio_id));
create policy "editar" on revisiones for update using (puede_editar(estudio_id)) with check (puede_editar(estudio_id));

-- Nota: en la etapa 11 (consultores invitados) agregar políticas para que un consultor
-- solo lea planos de sus obras y pueda insertar observaciones.

-- =====================================================================
-- storage de planos (PDF)  ·  ruta: {estudio_id}/{obra_id}/{plano_id}/{rev}.pdf
-- =====================================================================
insert into storage.buckets (id, name, public) values ('planos', 'planos', false)
on conflict (id) do nothing;

-- Devuelve el estudio de una ruta, o null si la ruta no empieza con un uuid válido
create or replace function estudio_de_ruta(ruta text) returns uuid
language sql immutable set search_path = public as $$
  select case when split_part(ruta, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
              then split_part(ruta, '/', 1)::uuid end;
$$;

create policy "planos leer" on storage.objects for select
  using (bucket_id = 'planos' and es_miembro(estudio_de_ruta(name)));
create policy "planos subir" on storage.objects for insert
  with check (bucket_id = 'planos' and puede_editar(estudio_de_ruta(name)));
create policy "planos reemplazar" on storage.objects for update
  using (bucket_id = 'planos' and puede_editar(estudio_de_ruta(name)))
  with check (bucket_id = 'planos' and puede_editar(estudio_de_ruta(name)));
create policy "planos borrar (solo admin)" on storage.objects for delete
  using (bucket_id = 'planos' and es_admin(estudio_de_ruta(name)));
