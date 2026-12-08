
create or replace function app_private.is_valid_affiliate_link(p_code text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
      from public.affiliate_links al
      join public.affiliate_profiles ap on ap.user_id = al.affiliate_id
     where upper(al.code) = upper(btrim(coalesce(p_code,'')))
       and al.active = true
       and ap.status = 'approved'
  );
$function$;

create or replace function public.is_valid_affiliate_link(p_code text)
returns boolean
language sql
security invoker
set search_path = ''
as $function$
  select app_private.is_valid_affiliate_link(p_code);
$function$;

grant usage on schema app_private to anon, authenticated;
grant execute on function app_private.is_valid_affiliate_link(text) to anon, authenticated;
grant execute on function public.is_valid_affiliate_link(text) to anon, authenticated;
