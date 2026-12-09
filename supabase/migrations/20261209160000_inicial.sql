-- 3B Mensajería
-- Pega este archivo en Supabase → SQL Editor → Run, una vez.
-- Crea empleados, mensajes y fotos privadas. Cierra la tabla vieja de Streamlit.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tablas
-- ---------------------------------------------------------------------------

create table if not exists empleados (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 80),
  puesto text not null default 'Tienda' check (char_length(puesto) between 1 and 40),
  admin boolean not null default false,
  activo boolean not null default true,
  pin_hash text not null,
  creado_at timestamptz not null default now()
);

create table if not exists mensajes (
  id uuid primary key default gen_random_uuid(),
  remitente_id uuid not null references empleados (id) on delete restrict,
  destinatario_id uuid references empleados (id) on delete restrict,
  mensaje text not null default '' check (char_length(mensaje) <= 2000),
  imagen_path text,
  expira_at timestamptz,
  creado_at timestamptz not null default now(),
  constraint mensajes_contenido check (
    char_length(trim(mensaje)) > 0 or imagen_path is not null
  ),
  constraint mensajes_no_yo check (
    destinatario_id is null or destinatario_id <> remitente_id
  )
);

create index if not exists mensajes_creado_idx on mensajes (creado_at desc);
create index if not exists mensajes_par_idx
  on mensajes (remitente_id, destinatario_id, creado_at desc);

create table if not exists lecturas (
  usuario_id uuid not null references empleados (id) on delete cascade,
  chat_clave text not null,
  leido_hasta timestamptz not null default now(),
  primary key (usuario_id, chat_clave)
);

create table if not exists pin_intentos (
  id uuid primary key default gen_random_uuid(),
  ip text not null,
  creado_at timestamptz not null default now()
);

create index if not exists pin_intentos_ip_idx on pin_intentos (ip, creado_at desc);

-- ---------------------------------------------------------------------------
-- Funciones de servidor (la clave service_role). El navegador no las ejecuta.
-- ---------------------------------------------------------------------------

create or replace function es_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from empleados
    where id = auth.uid() and admin and activo
  );
$$;

create or replace function pin_en_uso(p_pin text, p_excepto uuid)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if p_pin !~ '^[0-9]{4}$' then
    return false;
  end if;
  return exists (
    select 1 from empleados
    where (p_excepto is null or id <> p_excepto)
      and pin_hash = crypt(p_pin, pin_hash)
  );
end;
$$;

create or replace function buscar_por_pin(p_pin text)
returns table (id uuid, email text)
language plpgsql
security definer
set search_path = public, extensions, auth
as $$
begin
  if p_pin !~ '^[0-9]{4}$' then
    return;
  end if;
  return query
  select e.id, u.email::text
  from empleados e
  join auth.users u on u.id = e.id
  where e.activo
    and e.pin_hash = crypt(p_pin, e.pin_hash)
  limit 2;
end;
$$;

create or replace function registrar_empleado(
  p_id uuid,
  p_nombre text,
  p_puesto text,
  p_admin boolean,
  p_pin text
) returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_nombre text := trim(p_nombre);
  v_puesto text := coalesce(nullif(trim(p_puesto), ''), 'Tienda');
begin
  if p_pin !~ '^[0-9]{4}$' then
    raise exception 'PIN invalido';
  end if;
  if v_nombre is null or char_length(v_nombre) = 0 or char_length(v_nombre) > 80 then
    raise exception 'Nombre invalido';
  end if;
  if char_length(v_puesto) > 40 then
    raise exception 'Puesto invalido';
  end if;
  if pin_en_uso(p_pin, null) then
    raise exception 'PIN en uso';
  end if;
  insert into empleados (id, nombre, puesto, admin, activo, pin_hash)
  values (
    p_id,
    v_nombre,
    v_puesto,
    coalesce(p_admin, false),
    true,
    crypt(p_pin, gen_salt('bf'))
  );
end;
$$;

create or replace function aplicar_pin(p_id uuid, p_pin text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if p_pin !~ '^[0-9]{4}$' then
    raise exception 'PIN invalido';
  end if;
  if pin_en_uso(p_pin, p_id) then
    raise exception 'PIN en uso';
  end if;
  update empleados
  set pin_hash = crypt(p_pin, gen_salt('bf'))
  where id = p_id;
  if not found then
    raise exception 'Empleado no existe';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Lo que sí puede hacer un empleado ya entrado
-- ---------------------------------------------------------------------------

create or replace function resumen_chats()
returns table (
  chat_clave text,
  titulo text,
  subtitulo text,
  ultimo_mensaje text,
  ultimo_en timestamptz,
  no_leidos integer
)
language plpgsql
volatile
security invoker
set search_path = public
as $$
declare
  yo uuid := auth.uid();
begin
  if yo is null then
    return;
  end if;

  return query
  with general_last as (
    select m.mensaje, m.imagen_path, m.creado_at
    from mensajes m
    where m.destinatario_id is null
      and (m.expira_at is null or m.expira_at > now())
    order by m.creado_at desc
    limit 1
  )
  select
    'general'::text,
    'Chat general'::text,
    'Todos en la tienda'::text,
    (
      select case
        when g.imagen_path is not null and char_length(trim(g.mensaje)) = 0 then 'Foto'
        when g.imagen_path is not null then 'Foto · ' || left(g.mensaje, 80)
        else left(g.mensaje, 80)
      end
      from general_last g
    ),
    (select g.creado_at from general_last g),
    (
      select count(*)::integer
      from mensajes b
      where b.destinatario_id is null
        and (b.expira_at is null or b.expira_at > now())
        and b.remitente_id <> yo
        and b.creado_at > coalesce(
          (select l.leido_hasta from lecturas l
           where l.usuario_id = yo and l.chat_clave = 'general'),
          '-infinity'::timestamptz
        )
    );

  return query
  select
    e.id::text,
    e.nombre,
    e.puesto,
    case
      when lm.imagen_path is not null and char_length(trim(coalesce(lm.mensaje, ''))) = 0 then 'Foto'
      when lm.imagen_path is not null then 'Foto · ' || left(lm.mensaje, 80)
      else left(coalesce(lm.mensaje, ''), 80)
    end,
    lm.creado_at,
    (
      select count(*)::integer
      from mensajes b
      where (b.expira_at is null or b.expira_at > now())
        and (
          (b.remitente_id = e.id and b.destinatario_id = yo)
          or (b.remitente_id = yo and b.destinatario_id = e.id)
        )
        and b.remitente_id <> yo
        and b.creado_at > coalesce(
          (select l.leido_hasta from lecturas l
           where l.usuario_id = yo and l.chat_clave = e.id::text),
          '-infinity'::timestamptz
        )
    )
  from empleados e
  left join lateral (
    select m.mensaje, m.imagen_path, m.creado_at
    from mensajes m
    where (m.expira_at is null or m.expira_at > now())
      and (
        (m.remitente_id = e.id and m.destinatario_id = yo)
        or (m.remitente_id = yo and m.destinatario_id = e.id)
      )
    order by m.creado_at desc
    limit 1
  ) lm on true
  where e.activo and e.id <> yo;
end;
$$;

create or replace function borrar_mensaje(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public, storage
as $$
declare
  v_path text;
begin
  if not es_admin() then
    raise exception 'No autorizado';
  end if;
  select imagen_path into v_path from mensajes where id = p_id;
  if v_path is not null then
    delete from storage.objects
    where bucket_id = 'chat-fotos' and name = v_path;
  end if;
  delete from mensajes where id = p_id;
end;
$$;

create or replace function limpiar_expirados()
returns void
language plpgsql
security definer
set search_path = public, storage
as $$
begin
  delete from storage.objects o
  using mensajes m
  where o.bucket_id = 'chat-fotos'
    and o.name = m.imagen_path
    and m.expira_at is not null
    and m.expira_at <= now();

  delete from mensajes
  where expira_at is not null and expira_at <= now();
end;
$$;

create or replace function proteger_ultimo_admin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE' then
    if old.admin and old.activo and (not new.admin or not new.activo) then
      if not exists (
        select 1 from empleados
        where admin and activo and id <> old.id
      ) then
        raise exception 'Debe quedar al menos un administrador activo';
      end if;
    end if;
    return new;
  end if;

  if tg_op = 'DELETE' then
    if old.admin and not exists (
      select 1 from empleados where admin and id <> old.id
    ) then
      raise exception 'No puedes eliminar al unico administrador';
    end if;
    return old;
  end if;

  return new;
end;
$$;

drop trigger if exists empleados_proteger on empleados;
create trigger empleados_proteger
  before update or delete on empleados
  for each row execute function proteger_ultimo_admin();

-- ---------------------------------------------------------------------------
-- Permisos. Supabase otorga todo a anon por defecto: aquí se recorta.
-- ---------------------------------------------------------------------------

revoke all on empleados, mensajes, lecturas, pin_intentos from public, anon, authenticated;
grant select (id, nombre, puesto, admin, activo, creado_at) on empleados to authenticated;
grant select, insert on mensajes to authenticated;
grant select, insert, update on lecturas to authenticated;
grant all on empleados, mensajes, lecturas, pin_intentos to service_role;

revoke all on function es_admin() from public, anon, authenticated;
revoke all on function pin_en_uso(text, uuid) from public, anon, authenticated;
revoke all on function buscar_por_pin(text) from public, anon, authenticated;
revoke all on function registrar_empleado(uuid, text, text, boolean, text) from public, anon, authenticated;
revoke all on function aplicar_pin(uuid, text) from public, anon, authenticated;
revoke all on function resumen_chats() from public, anon, authenticated;
revoke all on function borrar_mensaje(uuid) from public, anon, authenticated;
revoke all on function limpiar_expirados() from public, anon, authenticated;
revoke all on function proteger_ultimo_admin() from public, anon, authenticated;

grant execute on function es_admin() to authenticated, service_role;
grant execute on function pin_en_uso(text, uuid) to service_role;
grant execute on function buscar_por_pin(text) to service_role;
grant execute on function registrar_empleado(uuid, text, text, boolean, text) to service_role;
grant execute on function aplicar_pin(uuid, text) to service_role;
grant execute on function resumen_chats() to authenticated;
grant execute on function borrar_mensaje(uuid) to authenticated;
grant execute on function limpiar_expirados() to authenticated;
grant execute on function proteger_ultimo_admin() to service_role;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table empleados enable row level security;
alter table mensajes enable row level security;
alter table lecturas enable row level security;
alter table pin_intentos enable row level security;

drop policy if exists empleados_ver on empleados;
create policy empleados_ver on empleados
  for select to authenticated
  using (activo or id = auth.uid() or es_admin());

drop policy if exists mensajes_ver on mensajes;
create policy mensajes_ver on mensajes
  for select to authenticated
  using (
    (expira_at is null or expira_at > now())
    and (
      destinatario_id is null
      or remitente_id = auth.uid()
      or destinatario_id = auth.uid()
    )
    and exists (
      select 1 from empleados e where e.id = auth.uid() and e.activo
    )
  );

drop policy if exists mensajes_enviar on mensajes;
create policy mensajes_enviar on mensajes
  for insert to authenticated
  with check (
    remitente_id = auth.uid()
    and exists (
      select 1 from empleados e where e.id = auth.uid() and e.activo
    )
    and (
      destinatario_id is null
      or exists (
        select 1 from empleados d
        where d.id = destinatario_id and d.activo and d.id <> auth.uid()
      )
    )
    and (
      imagen_path is null
      or (
        imagen_path like (auth.uid()::text || '/%')
        and expira_at is not null
        and expira_at > now()
        and expira_at <= now() + interval '24 hours'
      )
    )
  );

drop policy if exists lecturas_propias on lecturas;
create policy lecturas_propias on lecturas
  for all to authenticated
  using (usuario_id = auth.uid())
  with check (usuario_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Fotos privadas. La URL firmada caduca; a las 24 h se borra el archivo.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit)
values ('chat-fotos', 'chat-fotos', false, 5242880)
on conflict (id) do update
  set public = false, file_size_limit = 5242880;

drop policy if exists "chat_fotos_subir" on storage.objects;
drop policy if exists "chat_fotos_ver" on storage.objects;
drop policy if exists fotos_subir on storage.objects;
drop policy if exists fotos_ver on storage.objects;

create policy fotos_subir on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'chat-fotos'
    and name like (auth.uid()::text || '/%')
  );

create policy fotos_ver on storage.objects
  for select to authenticated
  using (
    bucket_id = 'chat-fotos'
    and exists (
      select 1 from public.mensajes m
      where m.imagen_path = name
    )
  );

-- ---------------------------------------------------------------------------
-- Realtime para mensajes nuevos
-- ---------------------------------------------------------------------------

alter table mensajes replica identity full;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'mensajes'
     ) then
    alter publication supabase_realtime add table public.mensajes;
  end if;
exception
  when others then
    raise notice 'Realtime no se activó solo. En Database → Publications marca la tabla mensajes.';
end $$;

-- ---------------------------------------------------------------------------
-- Cierra el chat viejo de Streamlit (clave anon, sin reglas)
-- ---------------------------------------------------------------------------

do $$
declare
  r record;
begin
  if to_regclass('public.mensajes_chat') is not null then
    for r in
      select policyname from pg_policies
      where schemaname = 'public' and tablename = 'mensajes_chat'
    loop
      execute format('drop policy if exists %I on public.mensajes_chat', r.policyname);
    end loop;
    alter table public.mensajes_chat enable row level security;
    revoke all on table public.mensajes_chat from anon, authenticated;
  end if;
end $$;
