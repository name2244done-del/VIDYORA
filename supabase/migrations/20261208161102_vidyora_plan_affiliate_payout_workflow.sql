
alter table public.affiliate_links alter column course_id drop not null;

update public.premium_packages
set price_inr = 300
where price_inr = 500;

update public.premium_packages
set affiliate_percent = 30, vidyora_percent = 70
where active = true;

update public.premium_packages
set course_count = 1
where price_inr = 300;

update public.premium_packages
set course_count = 5
where price_inr = 1500;

create table if not exists public.plan_payment_requests (
  id uuid primary key default gen_random_uuid(),
  request_token uuid not null unique default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  plan_id uuid not null references public.premium_packages(id),
  amount_inr numeric(12,2) not null check (amount_inr > 0),
  customer_name text not null check (length(trim(customer_name)) between 2 and 100),
  mobile_number text not null check (mobile_number ~ '^[0-9+() -]{8,20}$'),
  transaction_id text not null,
  referral_code text not null,
  affiliate_id uuid references public.affiliate_profiles(user_id) on delete set null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  admin_note text,
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  activated_at timestamptz,
  assigned_course_count integer not null default 0 check (assigned_course_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists plan_payment_requests_transaction_id_unique
  on public.plan_payment_requests (lower(trim(transaction_id)));
create index if not exists plan_payment_requests_user_created_idx
  on public.plan_payment_requests (user_id, created_at desc);
create index if not exists plan_payment_requests_status_created_idx
  on public.plan_payment_requests (status, created_at desc);

alter table public.commissions
  add column if not exists plan_payment_request_id uuid
  references public.plan_payment_requests(id) on delete set null;

create unique index if not exists commissions_plan_request_payee_unique
  on public.commissions (plan_payment_request_id, payee_id)
  where plan_payment_request_id is not null;

create table if not exists public.plan_course_assignments (
  id uuid primary key default gen_random_uuid(),
  purchase_request_id uuid not null references public.plan_payment_requests(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete restrict,
  assigned_at timestamptz not null default now(),
  unique (purchase_request_id, course_id)
);
create index if not exists plan_course_assignments_user_idx
  on public.plan_course_assignments (user_id, assigned_at desc);
create unique index if not exists enrollments_user_course_unique
  on public.enrollments (user_id, course_id);

alter table public.payout_requests
  add column if not exists upi_id text,
  add column if not exists account_holder_name text,
  add column if not exists bank_account_number text,
  add column if not exists ifsc_code text,
  add column if not exists payment_reference text,
  add column if not exists paid_at timestamptz,
  add column if not exists reviewed_by uuid references public.profiles(id);

create table if not exists public.platform_payment_settings (
  singleton boolean primary key default true check (singleton = true),
  payee_name text not null default '',
  upi_id text not null default '',
  qr_image_url text not null default '',
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now()
);
insert into public.platform_payment_settings (singleton)
values (true)
on conflict (singleton) do nothing;

create or replace function app_private.resolve_plan_payment_referral()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_affiliate_id uuid;
begin
  new.transaction_id := btrim(new.transaction_id);
  new.referral_code := upper(btrim(new.referral_code));
  select al.affiliate_id
    into v_affiliate_id
    from public.affiliate_links al
    join public.affiliate_profiles ap on ap.user_id = al.affiliate_id
   where upper(al.code) = new.referral_code
     and al.active = true
     and ap.status = 'approved'
   limit 1;
  if v_affiliate_id is null then
    raise exception using errcode = 'P0001', message = 'A valid active VIDYORA affiliate link is required.';
  end if;
  if auth.uid() is not null and auth.uid() = v_affiliate_id then
    raise exception using errcode = 'P0001', message = 'You cannot purchase through your own affiliate link.';
  end if;
  new.affiliate_id := v_affiliate_id;
  return new;
end;
$function$;

drop trigger if exists plan_payment_requests_resolve_referral on public.plan_payment_requests;
create trigger plan_payment_requests_resolve_referral
before insert on public.plan_payment_requests
for each row execute function app_private.resolve_plan_payment_referral();

create or replace function app_private.activate_user_plan(p_request_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_course_count integer;
  v_status text;
  v_existing_user uuid;
  v_referral_code text;
begin
  select r.status, r.user_id, p.course_count
    into v_status, v_existing_user, v_course_count
    from public.plan_payment_requests r
    join public.premium_packages p on p.id = r.plan_id
   where r.id = p_request_id
   for update of r;
  if not found or v_status <> 'approved' then
    raise exception using errcode = 'P0001', message = 'The plan payment must be approved before activation.';
  end if;
  if v_existing_user is not null and v_existing_user <> p_user_id then
    raise exception using errcode = 'P0001', message = 'This payment request is already linked to another account.';
  end if;

  update public.plan_payment_requests
     set user_id = p_user_id, updated_at = now()
   where id = p_request_id;

  if not exists (select 1 from public.user_roles ur where ur.user_id = p_user_id and ur.role = 'affiliate') then
    insert into public.user_roles (user_id, role) values (p_user_id, 'affiliate');
  end if;

  insert into public.affiliate_profiles (user_id, status)
  values (p_user_id, 'approved')
  on conflict (user_id) do update set status = 'approved', updated_at = now();

  select ap.referral_code into v_referral_code
    from public.affiliate_profiles ap where ap.user_id = p_user_id;

  if v_referral_code is not null and not exists (
    select 1 from public.affiliate_links al where upper(al.code) = upper(v_referral_code)
  ) then
    insert into public.affiliate_links (affiliate_id, course_id, code, active)
    values (p_user_id, null, v_referral_code, true);
  end if;

  insert into public.plan_course_assignments (purchase_request_id, user_id, course_id)
  select p_request_id, p_user_id, c.id
    from public.courses c
   where c.status = 'published'
     and c.is_approved = true
     and not exists (
       select 1 from public.enrollments e
        where e.user_id = p_user_id and e.course_id = c.id
     )
   order by c.published_at desc nulls last, c.created_at desc
   limit greatest(coalesce(v_course_count, 0), 0)
  on conflict (purchase_request_id, course_id) do nothing;

  insert into public.enrollments (user_id, course_id)
  select p_user_id, a.course_id
    from public.plan_course_assignments a
   where a.purchase_request_id = p_request_id
  on conflict (user_id, course_id) do nothing;

  update public.plan_payment_requests
     set activated_at = coalesce(activated_at, now()),
         assigned_course_count = (
           select count(*)::integer from public.plan_course_assignments a
            where a.purchase_request_id = p_request_id
         ),
         updated_at = now()
   where id = p_request_id;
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
  v_request_id uuid;
begin
  v_token_text := new.raw_user_meta_data ->> 'payment_request_token';
  if v_token_text ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' then
    update public.plan_payment_requests
       set user_id = new.id,
           affiliate_id = case when affiliate_id = new.id then null else affiliate_id end,
           updated_at = now()
     where request_token = v_token_text::uuid
       and user_id is null
     returning id into v_request_id;
  end if;
  return new;
end;
$function$;

drop trigger if exists vidyora_z_attach_plan_request_after_signup on auth.users;
create trigger vidyora_z_attach_plan_request_after_signup
after insert on auth.users
for each row execute function app_private.attach_plan_request_from_signup();

create or replace function app_private.attach_plan_payment_request(p_request_token uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_request_id uuid;
begin
  if v_user_id is null then
    raise exception using errcode = '42501', message = 'Sign in before linking a payment request.';
  end if;
  update public.plan_payment_requests
     set user_id = v_user_id,
         affiliate_id = case when affiliate_id = v_user_id then null else affiliate_id end,
         updated_at = now()
   where request_token = p_request_token
     and (user_id is null or user_id = v_user_id)
   returning id into v_request_id;
  if v_request_id is null then
    raise exception using errcode = 'P0001', message = 'This payment request could not be linked to your account.';
  end if;
  return true;
end;
$function$;

create or replace function public.attach_plan_payment_request(p_request_token uuid)
returns boolean
language sql
security invoker
set search_path = ''
as $function$
  select app_private.attach_plan_payment_request(p_request_token);
$function$;

grant usage on schema app_private to authenticated;
grant execute on function app_private.attach_plan_payment_request(uuid) to authenticated;
grant execute on function public.attach_plan_payment_request(uuid) to authenticated;

create or replace function app_private.admin_approve_plan_payment(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_request public.plan_payment_requests%rowtype;
begin
  if not app_private.is_admin() then
    raise exception using errcode = '42501', message = 'Administrator access required.';
  end if;
  select * into v_request
    from public.plan_payment_requests
   where id = p_request_id
   for update;
  if not found or v_request.status <> 'pending' then
    raise exception using errcode = 'P0001', message = 'Only pending payment requests can be approved.';
  end if;
  if v_request.user_id is null then
    raise exception using errcode = 'P0001', message = 'The customer must create or sign in to their account before approval.';
  end if;
  update public.plan_payment_requests
     set status = 'approved', reviewed_by = auth.uid(), reviewed_at = now(), updated_at = now()
   where id = p_request_id;
  if v_request.affiliate_id is not null and v_request.affiliate_id <> v_request.user_id then
    insert into public.commissions
      (payee_id, plan_payment_request_id, commission_type, amount_inr, status)
    values
      (v_request.affiliate_id, p_request_id, 'affiliate', round(v_request.amount_inr * 0.30, 2), 'approved')
    on conflict (plan_payment_request_id, payee_id) where plan_payment_request_id is not null do nothing;
  end if;
  perform app_private.activate_user_plan(p_request_id, v_request.user_id);
end;
$function$;

create or replace function public.admin_approve_plan_payment(p_request_id uuid)
returns void
language sql
security invoker
set search_path = ''
as $function$
  select app_private.admin_approve_plan_payment(p_request_id);
$function$;

grant execute on function app_private.admin_approve_plan_payment(uuid) to authenticated;
grant execute on function public.admin_approve_plan_payment(uuid) to authenticated;

create or replace function app_private.admin_reject_plan_payment(p_request_id uuid, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if not app_private.is_admin() then
    raise exception using errcode = '42501', message = 'Administrator access required.';
  end if;
  update public.plan_payment_requests
     set status = 'rejected',
         admin_note = left(coalesce(nullif(btrim(p_note), ''), 'Payment could not be verified.'), 500),
         reviewed_by = auth.uid(),
         reviewed_at = now(),
         updated_at = now()
   where id = p_request_id and status = 'pending';
  if not found then
    raise exception using errcode = 'P0001', message = 'Only pending payment requests can be rejected.';
  end if;
end;
$function$;

create or replace function public.admin_reject_plan_payment(p_request_id uuid, p_note text default null)
returns void
language sql
security invoker
set search_path = ''
as $function$
  select app_private.admin_reject_plan_payment(p_request_id, p_note);
$function$;

grant execute on function app_private.admin_reject_plan_payment(uuid, text) to authenticated;
grant execute on function public.admin_reject_plan_payment(uuid, text) to authenticated;

create or replace function app_private.request_affiliate_payout(
  p_amount numeric,
  p_method text,
  p_upi_id text default null,
  p_account_holder_name text default null,
  p_bank_account_number text default null,
  p_ifsc_code text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_earned numeric(12,2);
  v_reserved numeric(12,2);
  v_available numeric(12,2);
  v_request_id uuid;
begin
  if v_user_id is null then
    raise exception using errcode = '42501', message = 'Sign in before requesting a withdrawal.';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception using errcode = 'P0001', message = 'Enter a withdrawal amount greater than zero.';
  end if;
  if not exists (select 1 from public.affiliate_profiles ap where ap.user_id = v_user_id and ap.status = 'approved') then
    raise exception using errcode = '42501', message = 'Affiliate withdrawals are available after plan activation.';
  end if;
  if p_method = 'upi' then
    if coalesce(btrim(p_upi_id), '') !~ '^[A-Za-z0-9._-]{2,}@[A-Za-z0-9.-]{2,}$' then
      raise exception using errcode = 'P0001', message = 'Enter a valid UPI ID.';
    end if;
  elsif p_method = 'bank_transfer' then
    if length(btrim(coalesce(p_account_holder_name, ''))) < 2
       or btrim(coalesce(p_bank_account_number, '')) !~ '^[0-9]{6,24}$'
       or upper(btrim(coalesce(p_ifsc_code, ''))) !~ '^[A-Z]{4}0[A-Z0-9]{6}$' then
      raise exception using errcode = 'P0001', message = 'Enter valid bank account holder, account number and IFSC details.';
    end if;
  else
    raise exception using errcode = 'P0001', message = 'Choose UPI or bank transfer.';
  end if;

  perform 1 from public.profiles p where p.id = v_user_id for update;
  select coalesce(sum(c.amount_inr), 0)::numeric(12,2)
    into v_earned
    from public.commissions c
   where c.payee_id = v_user_id and c.status in ('approved','paid');
  select coalesce(sum(pr.amount_inr), 0)::numeric(12,2)
    into v_reserved
    from public.payout_requests pr
   where pr.user_id = v_user_id and pr.status in ('requested','under_review','approved','paid');
  v_available := v_earned - v_reserved;
  if p_amount > v_available then
    raise exception using errcode = 'P0001', message = 'Withdrawal amount exceeds your available balance.';
  end if;

  insert into public.payout_requests
    (user_id, amount_inr, payout_method, status, upi_id, account_holder_name, bank_account_number, ifsc_code)
  values
    (v_user_id, round(p_amount,2), p_method, 'requested',
     case when p_method='upi' then btrim(p_upi_id) else null end,
     case when p_method='bank_transfer' then btrim(p_account_holder_name) else null end,
     case when p_method='bank_transfer' then btrim(p_bank_account_number) else null end,
     case when p_method='bank_transfer' then upper(btrim(p_ifsc_code)) else null end)
  returning id into v_request_id;
  return v_request_id;
end;
$function$;

create or replace function public.request_affiliate_payout(
  p_amount numeric,
  p_method text,
  p_upi_id text default null,
  p_account_holder_name text default null,
  p_bank_account_number text default null,
  p_ifsc_code text default null
)
returns uuid
language sql
security invoker
set search_path = ''
as $function$
  select app_private.request_affiliate_payout(p_amount, p_method, p_upi_id, p_account_holder_name, p_bank_account_number, p_ifsc_code);
$function$;

grant execute on function app_private.request_affiliate_payout(numeric,text,text,text,text,text) to authenticated;
grant execute on function public.request_affiliate_payout(numeric,text,text,text,text,text) to authenticated;

create or replace function app_private.admin_mark_payout_paid(p_request_id uuid, p_reference text)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if not app_private.is_admin() then
    raise exception using errcode = '42501', message = 'Administrator access required.';
  end if;
  if length(btrim(coalesce(p_reference,''))) < 4 then
    raise exception using errcode = 'P0001', message = 'Enter the payment UTR or reference number.';
  end if;
  update public.payout_requests
     set status = 'paid',
         payment_reference = left(btrim(p_reference), 120),
         paid_at = now(),
         reviewed_by = auth.uid(),
         updated_at = now()
   where id = p_request_id and status in ('requested','under_review','approved');
  if not found then
    raise exception using errcode = 'P0001', message = 'This withdrawal is no longer awaiting payment.';
  end if;
end;
$function$;

create or replace function public.admin_mark_payout_paid(p_request_id uuid, p_reference text)
returns void
language sql
security invoker
set search_path = ''
as $function$
  select app_private.admin_mark_payout_paid(p_request_id, p_reference);
$function$;

grant execute on function app_private.admin_mark_payout_paid(uuid,text) to authenticated;
grant execute on function public.admin_mark_payout_paid(uuid,text) to authenticated;

create or replace function app_private.admin_reject_payout(p_request_id uuid, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if not app_private.is_admin() then
    raise exception using errcode = '42501', message = 'Administrator access required.';
  end if;
  update public.payout_requests
     set status = 'rejected',
         note = left(coalesce(nullif(btrim(p_note), ''), 'Withdrawal request rejected.'), 500),
         reviewed_by = auth.uid(),
         updated_at = now()
   where id = p_request_id and status in ('requested','under_review','approved');
  if not found then
    raise exception using errcode = 'P0001', message = 'This withdrawal is no longer awaiting review.';
  end if;
end;
$function$;

create or replace function public.admin_reject_payout(p_request_id uuid, p_note text default null)
returns void
language sql
security invoker
set search_path = ''
as $function$
  select app_private.admin_reject_payout(p_request_id, p_note);
$function$;

grant execute on function app_private.admin_reject_payout(uuid,text) to authenticated;
grant execute on function public.admin_reject_payout(uuid,text) to authenticated;

drop policy if exists "Users request own payouts" on public.payout_requests;
drop policy if exists "Users read own payout requests" on public.payout_requests;
drop policy if exists "Admins manage payout requests" on public.payout_requests;
create policy "Users and admins read payout requests"
on public.payout_requests for select to authenticated
using (user_id = (select auth.uid()) or (select app_private.is_admin()));
create policy "Admins manage payout requests"
on public.payout_requests for update to authenticated
using ((select app_private.is_admin()))
with check ((select app_private.is_admin()));

revoke insert on public.payout_requests from anon, authenticated;
grant select, update on public.payout_requests to authenticated;

alter table public.plan_payment_requests enable row level security;
alter table public.plan_course_assignments enable row level security;
alter table public.platform_payment_settings enable row level security;

drop policy if exists "Users read own plan payment requests" on public.plan_payment_requests;
drop policy if exists "Admins read all plan payment requests" on public.plan_payment_requests;
drop policy if exists "Public submit plan payment requests" on public.plan_payment_requests;
drop policy if exists "Admins update plan payment requests" on public.plan_payment_requests;

create policy "Users and admins read plan payment requests"
on public.plan_payment_requests for select to authenticated
using (user_id = (select auth.uid()) or (select app_private.is_admin()));
create policy "Public submit plan payment requests"
on public.plan_payment_requests for insert to anon, authenticated
with check (user_id is null and status = 'pending' and reviewed_by is null and activated_at is null);
create policy "Admins update plan payment requests"
on public.plan_payment_requests for update to authenticated
using ((select app_private.is_admin()))
with check ((select app_private.is_admin()));

create policy "Users and admins read plan course assignments"
on public.plan_course_assignments for select to authenticated
using (user_id = (select auth.uid()) or (select app_private.is_admin()));

create policy "Public read payment instructions"
on public.platform_payment_settings for select to anon, authenticated
using (singleton = true);
create policy "Admins update payment instructions"
on public.platform_payment_settings for update to authenticated
using ((select app_private.is_admin()))
with check ((select app_private.is_admin()));

grant insert, select on public.plan_payment_requests to anon, authenticated;
grant select on public.plan_course_assignments to authenticated;
grant select on public.platform_payment_settings to anon, authenticated;
grant update on public.platform_payment_settings to authenticated;

