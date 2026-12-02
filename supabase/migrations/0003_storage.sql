-- Storage buckets.
--
-- Both are public and CDN-served: renders are shown on public share pages and
-- inside lead emails, and thumbnails are shown on public configurators. Neither
-- holds anything private.
--
-- All writes go through server routes using the service role, which validates
-- type and size and converts to webp first. There are therefore no client-side
-- insert policies: the browser can read these buckets and nothing else.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('renders', 'renders', true, 10485760, array['image/webp', 'image/png', 'image/jpeg']),
  ('thumbnails', 'thumbnails', true, 2097152, array['image/webp', 'image/png', 'image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists renders_public_read on storage.objects;
create policy renders_public_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'renders');

drop policy if exists thumbnails_public_read on storage.objects;
create policy thumbnails_public_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'thumbnails');
