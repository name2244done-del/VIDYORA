-- VIDYORA realistic course-book covers. Uses the existing courses.thumbnail_path column.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('course-covers', 'course-covers', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
set public = true, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "VIDYORA admins upload course book covers" on storage.objects;
drop policy if exists "VIDYORA admins update course book covers" on storage.objects;
drop policy if exists "VIDYORA admins delete course book covers" on storage.objects;

create policy "VIDYORA admins upload course book covers"
on storage.objects for insert to authenticated
with check (bucket_id = 'course-covers' and (select app_private.is_admin()));

create policy "VIDYORA admins update course book covers"
on storage.objects for update to authenticated
using (bucket_id = 'course-covers' and (select app_private.is_admin()))
with check (bucket_id = 'course-covers' and (select app_private.is_admin()));

create policy "VIDYORA admins delete course book covers"
on storage.objects for delete to authenticated
using (bucket_id = 'course-covers' and (select app_private.is_admin()));
