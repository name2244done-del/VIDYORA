
create or replace function app_private.resolve_plan_payment_referral()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_affiliate_id uuid;
  v_plan_price numeric(12,2);
begin
  new.transaction_id := btrim(new.transaction_id);
  new.referral_code := upper(btrim(new.referral_code));

  select al.affiliate_id, pp.price_inr
    into v_affiliate_id, v_plan_price
    from public.affiliate_links al
    join public.affiliate_profiles ap on ap.user_id = al.affiliate_id
    join public.premium_packages pp on pp.id = new.plan_id and pp.active = true
   where upper(al.code) = new.referral_code
     and al.active = true
     and ap.status = 'approved'
   limit 1;

  if v_affiliate_id is null or v_plan_price is null then
    raise exception using errcode = 'P0001', message = 'Choose an active plan and use a valid active VIDYORA affiliate link.';
  end if;
  if auth.uid() is not null and auth.uid() = v_affiliate_id then
    raise exception using errcode = 'P0001', message = 'You cannot purchase through your own affiliate link.';
  end if;

  new.amount_inr := v_plan_price;
  new.affiliate_id := v_affiliate_id;
  new.user_id := null;
  new.status := 'pending';
  new.admin_note := null;
  new.reviewed_by := null;
  new.reviewed_at := null;
  new.activated_at := null;
  new.assigned_course_count := 0;
  return new;
end;
$function$;

create or replace function app_private.attach_plan_request_from_signup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_token_text text;
begin
  v_token_text := new.raw_user_meta_data ->> 'payment_request_token';
  if v_token_text ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' then
    update public.plan_payment_requests
       set user_id = new.id,
           affiliate_id = case when affiliate_id = new.id then null else affiliate_id end,
           updated_at = now()
     where request_token = v_token_text::uuid
       and user_id is null
       and upper(referral_code) = upper(coalesce(new.raw_user_meta_data ->> 'affiliate_code',''));
  end if;
  return new;
end;
$function$;
