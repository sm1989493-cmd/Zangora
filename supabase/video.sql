-- Zangora — vidéo courte des plats (30 secondes maximum, 8 Mo maximum)
-- À coller dans Supabase > SQL Editor > New query, puis "Run".
-- Idempotent : on peut le relancer sans casser ce qui existe déjà.
-- La vidéo n'est JAMAIS stockée dans la base : seul son lien public
-- est gardé dans dishes.video_url, le fichier vit dans Storage.

-- 1) Colonne du lien vidéo sur les plats
alter table public.dishes
  add column if not exists video_url text;

-- 2) Bucket public "dish-videos" : lecture publique, limite 8 Mo,
--    formats vidéo des téléphones seulement.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'dish-videos',
  'dish-videos',
  true,
  8388608,  -- 8 Mo en octets
  array['video/mp4', 'video/webm', 'video/quicktime', 'video/x-m4v', 'video/3gpp']
)
on conflict (id) do update
  set public = true,
      file_size_limit = 8388608,
      allowed_mime_types = array['video/mp4', 'video/webm', 'video/quicktime', 'video/x-m4v', 'video/3gpp'];

-- 3) Politiques Storage.
--    Chemin des fichiers : <restaurant_id>/<fichier>
--    Lecture : tout le monde (les clients voient la vidéo du plat).
--    Écriture : seulement le propriétaire du restaurant concerné,
--    ou l'admin de Zangora (sm1989493@gmail.com).
drop policy if exists "dish videos lecture publique" on storage.objects;
create policy "dish videos lecture publique" on storage.objects
  for select
  using (bucket_id = 'dish-videos');

drop policy if exists "dish videos depot proprietaire" on storage.objects;
create policy "dish videos depot proprietaire" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'dish-videos'
    and (
      coalesce(auth.jwt() ->> 'email', '') = 'sm1989493@gmail.com'
      or exists (
        select 1 from public.restaurants r
        where r.id::text = (storage.foldername(name))[1]
          and r.owner_id = auth.uid()
      )
    )
  );

drop policy if exists "dish videos modification proprietaire" on storage.objects;
create policy "dish videos modification proprietaire" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'dish-videos'
    and (
      coalesce(auth.jwt() ->> 'email', '') = 'sm1989493@gmail.com'
      or exists (
        select 1 from public.restaurants r
        where r.id::text = (storage.foldername(name))[1]
          and r.owner_id = auth.uid()
      )
    )
  )
  with check (
    bucket_id = 'dish-videos'
    and (
      coalesce(auth.jwt() ->> 'email', '') = 'sm1989493@gmail.com'
      or exists (
        select 1 from public.restaurants r
        where r.id::text = (storage.foldername(name))[1]
          and r.owner_id = auth.uid()
      )
    )
  );

drop policy if exists "dish videos suppression proprietaire" on storage.objects;
create policy "dish videos suppression proprietaire" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'dish-videos'
    and (
      coalesce(auth.jwt() ->> 'email', '') = 'sm1989493@gmail.com'
      or exists (
        select 1 from public.restaurants r
        where r.id::text = (storage.foldername(name))[1]
          and r.owner_id = auth.uid()
      )
    )
  );
