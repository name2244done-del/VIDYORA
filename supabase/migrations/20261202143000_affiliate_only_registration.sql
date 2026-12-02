create table if not exists app_private.referral_attributions (
  new_user_id uuid primary key references auth.users(id) on delete cascade,
  affiliate_id uuid not null references public.affiliate_profiles(user_id),
  affiliate_link_id uuid not null references public.affiliate_links(id),
  course_id uuid references public.courses(id),
  created_at timestamptz not null default now()
);

revoke all on table app_private.referral_attributions from public, anon, authenticated;

create or replace function app_private.enforce_affiliate_signup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_code text;
  v_link_id uuid;
begin
  v_code := upper(btrim(coalesce(new.raw_user_meta_data ->> 'affiliate_code', '')));

  if v_code = '' then
    raise exception using
      errcode = 'P0001',
      message = 'A valid VIDYORA affiliate link is required to create an account.';
  end if;

  select al.id
    into v_link_id
    from public.affiliate_links al
    join public.affiliate_profiles ap on ap.user_id = al.affiliate_id
   where upper(al.code) = v_code
     and al.active = true
     and ap.status = 'approved'
   limit 1;

  if v_link_id is null then
    raise exception using
      errcode = 'P0001',
      message = 'This affiliate link is invalid, inactive, or not approved.';
  end if;

  return new;
end;
$function$;

create or replace function app_private.capture_affiliate_signup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_code text;
  v_affiliate_id uuid;
  v_link_id uuid;
  v_course_id uuid;
begin
  v_code := upper(btrim(coalesce(new.raw_user_meta_data ->> 'affiliate_code', '')));

  select al.affiliate_id, al.id, al.course_id
    into v_affiliate_id, v_link_id, v_course_id
    from public.affiliate_links al
    join public.affiliate_profiles ap on ap.user_id = al.affiliate_id
   where upper(al.code) = v_code
     and al.active = true
     and ap.status = 'approved'
   limit 1;

  if v_link_id is not null then
    insert into app_private.referral_attributions
      (new_user_id, affiliate_id, affiliate_link_id, course_id)
    values
      (new.id, v_affiliate_id, v_link_id, v_course_id)
    on conflict (new_user_id) do nothing;
  end if;

  return new;
end;
$function$;

drop trigger if exists vidyora_require_affiliate_link on auth.users;
create trigger vidyora_require_affiliate_link
before insert on auth.users
for each row execute function app_private.enforce_affiliate_signup();

drop trigger if exists vidyora_capture_affiliate_attribution on auth.users;
create trigger vidyora_capture_affiliate_attribution
after insert on auth.users
for each row execute function app_private.capture_affiliate_signup();
