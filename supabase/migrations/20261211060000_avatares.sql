-- Foto de perfil. Pega este archivo en Supabase → SQL Editor → Run, una vez.

insert into storage.buckets (id, name, public, file_size_limit)
values ('avatares', 'avatares', false, 1048576)
on conflict (id) do update
  set public = false, file_size_limit = 1048576;

drop policy if exists avatares_subir on storage.objects;
create policy avatares_subir on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatares'
    and name = (auth.uid()::text || '/perfil.jpg')
  );

drop policy if exists avatares_cambiar on storage.objects;
create policy avatares_cambiar on storage.objects
  for update to authenticated
  using (
    bucket_id = 'avatares'
    and name = (auth.uid()::text || '/perfil.jpg')
  );

drop policy if exists avatares_ver on storage.objects;
create policy avatares_ver on storage.objects
  for select to authenticated
  using (bucket_id = 'avatares');

drop policy if exists avatares_borrar on storage.objects;
create policy avatares_borrar on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'avatares'
    and name = (auth.uid()::text || '/perfil.jpg')
  );
