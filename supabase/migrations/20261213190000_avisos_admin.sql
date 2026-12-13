-- ABB, FJBB y JLBB avisan en el chat general.
-- La tienda no los ve ni les escribe en privado. Ellos sí ven a la tienda.
-- Pega este archivo en Supabase → SQL Editor → Run, una vez.

create or replace function es_admin_aviso(p_nombre text)
returns boolean
language sql
stable
as $$
  select upper(regexp_replace(coalesce(p_nombre, ''), '[^A-Za-z0-9]', '', 'g'))
    in ('ABB', 'FJBB', 'JLBB');
$$;

create or replace function yo_es_admin_aviso()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from empleados
    where id = auth.uid() and es_admin_aviso(nombre)
  );
$$;

create or replace function destinatario_es_aviso(p_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from empleados
    where id = p_id and es_admin_aviso(nombre)
  );
$$;

drop policy if exists empleados_ver on empleados;
create policy empleados_ver on empleados
  for select to authenticated
  using (
    id = auth.uid()
    or (
      yo_es_admin_aviso()
      and (activo or es_admin())
    )
    or (
      not es_admin_aviso(nombre)
      and (activo or es_admin())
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
      or (
        exists (
          select 1 from empleados d
          where d.id = destinatario_id and d.activo and d.id <> auth.uid()
        )
        and (yo_es_admin_aviso() or not destinatario_es_aviso(destinatario_id))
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

revoke all on function es_admin_aviso(text) from public, anon, authenticated;
revoke all on function yo_es_admin_aviso() from public, anon, authenticated;
revoke all on function destinatario_es_aviso(uuid) from public, anon, authenticated;
grant execute on function es_admin_aviso(text) to authenticated, service_role;
grant execute on function yo_es_admin_aviso() to authenticated, service_role;
grant execute on function destinatario_es_aviso(uuid) to authenticated, service_role;
