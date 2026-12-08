
alter table public.courses add column if not exists pdf_path text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('course-materials', 'course-materials', false, 52428800, array['application/pdf'])
on conflict (id) do update
set public = false, file_size_limit = 52428800, allowed_mime_types = array['application/pdf'];

drop policy if exists "VIDYORA admins upload course PDFs" on storage.objects;
drop policy if exists "VIDYORA admins update course PDFs" on storage.objects;
drop policy if exists "VIDYORA admins delete course PDFs" on storage.objects;
drop policy if exists "VIDYORA enrolled learners read course PDFs" on storage.objects;

create policy "VIDYORA admins upload course PDFs"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'course-materials'
  and (select app_private.is_admin())
  and (storage.foldername(name))[1] <> ''
);

create policy "VIDYORA admins update course PDFs"
on storage.objects for update to authenticated
using (bucket_id = 'course-materials' and (select app_private.is_admin()))
with check (bucket_id = 'course-materials' and (select app_private.is_admin()));

create policy "VIDYORA admins delete course PDFs"
on storage.objects for delete to authenticated
using (bucket_id = 'course-materials' and (select app_private.is_admin()));

create policy "VIDYORA enrolled learners read course PDFs"
on storage.objects for select to authenticated
using (
  bucket_id = 'course-materials'
  and (
    (select app_private.is_admin())
    or exists (
      select 1
        from public.courses c
        join public.enrollments e on e.course_id = c.id
       where c.pdf_path = name
         and e.user_id = (select auth.uid())
    )
    or exists (
      select 1 from public.courses c
       where c.pdf_path = name and c.instructor_id = (select auth.uid())
    )
  )
);

create or replace function app_private.assign_new_course_to_active_plans()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_request record;
  v_assignment_id uuid;
begin
  if new.status <> 'published' or new.is_approved <> true then
    return new;
  end if;

  for v_request in
    select r.id as request_id, r.user_id, pp.course_count
      from public.plan_payment_requests r
      join public.premium_packages pp on pp.id = r.plan_id
     where r.status = 'approved'
       and r.user_id is not null
       and r.assigned_course_count < pp.course_count
     order by r.reviewed_at asc nulls last, r.created_at asc
  loop
    if not exists (
      select 1 from public.enrollments e
       where e.user_id = v_request.user_id and e.course_id = new.id
    ) then
      insert into public.plan_course_assignments (purchase_request_id, user_id, course_id)
      values (v_request.request_id, v_request.user_id, new.id)
      on conflict (purchase_request_id, course_id) do nothing
      returning id into v_assignment_id;

      if v_assignment_id is not null then
        insert into public.enrollments (user_id, course_id)
        values (v_request.user_id, new.id)
        on conflict (user_id, course_id) do nothing;

        update public.plan_payment_requests
           set assigned_course_count = (
             select count(*)::integer from public.plan_course_assignments a
              where a.purchase_request_id = v_request.request_id
           ),
               updated_at = now()
         where id = v_request.request_id;
      end if;
      v_assignment_id := null;
    end if;
  end loop;

  return new;
end;
$function$;

drop trigger if exists courses_assign_to_active_plans on public.courses;
create trigger courses_assign_to_active_plans
after insert or update of status, is_approved on public.courses
for each row execute function app_private.assign_new_course_to_active_plans();
