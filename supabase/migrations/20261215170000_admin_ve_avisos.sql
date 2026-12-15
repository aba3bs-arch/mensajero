-- El administrador de la app ve a ABB, FJBB y JLBB.
-- La tienda sigue sin verlos.
-- Pega este archivo en Supabase → SQL Editor → Run, una vez.

create or replace function yo_es_admin_aviso()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from empleados
    where id = auth.uid()
      and activo
      and (admin or es_admin_aviso(nombre))
  );
$$;
