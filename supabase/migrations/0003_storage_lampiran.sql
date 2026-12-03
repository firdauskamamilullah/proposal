-- HIMTEKBI Workspace — Migrasi 0003: Storage Bucket Privat `lampiran`
-- Path: {kegiatan_id}/{jenis}/{uuid}.{ext}
-- Maksimal 5 MB, tipe file: JPG, PNG, PDF (BR-10)

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'lampiran',
  'lampiran',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'application/pdf']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "lampiran_storage_select"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'lampiran'
    and exists (
      select 1
      from public.kegiatan k
      where k.id::text = (storage.foldername(name))[1]
        and public.kegiatan_boleh_dilihat(k.id)
    )
  );

create policy "lampiran_storage_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'lampiran'
    and exists (
      select 1
      from public.kegiatan k
      where k.id::text = (storage.foldername(name))[1]
        and public.kegiatan_boleh_diedit(k.id)
    )
  );

create policy "lampiran_storage_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'lampiran'
    and exists (
      select 1
      from public.kegiatan k
      where k.id::text = (storage.foldername(name))[1]
        and public.kegiatan_boleh_diedit(k.id)
    )
  );

create policy "lampiran_storage_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'lampiran'
    and exists (
      select 1
      from public.kegiatan k
      where k.id::text = (storage.foldername(name))[1]
        and public.kegiatan_boleh_diedit(k.id)
    )
  );
