
create or replace function app_private.track_affiliate_click(p_code text)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_link public.affiliate_links%rowtype;
begin
  select al.* into v_link
    from public.affiliate_links al
    join public.affiliate_profiles ap on ap.user_id = al.affiliate_id
   where upper(al.code) = upper(btrim(coalesce(p_code,'')))
     and al.active = true
     and ap.status = 'approved'
   limit 1;
  if found then
    insert into public.referral_clicks (affiliate_id, affiliate_link_id, course_id)
    values (v_link.affiliate_id, v_link.id, v_link.course_id);
  end if;
end;
$function$;

create or replace function public.track_affiliate_click(p_code text)
returns void
language sql
security invoker
set search_path = ''
as $function$
  select app_private.track_affiliate_click(p_code);
$function$;

grant execute on function app_private.track_affiliate_click(text) to anon, authenticated;
grant execute on function public.track_affiliate_click(text) to anon, authenticated;
