-- أملاك | Amlak property management schema
create extension if not exists pgcrypto;

-- ---------- settings ----------
create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  org_name text not null default 'أملاك',
  owner_name text,
  currency text not null default 'AED',
  whatsapp_number text,
  reminder_days_before int not null default 2,
  demo_mode boolean not null default true,
  ai_enabled boolean not null default false,
  updated_at timestamptz not null default now()
);
insert into public.settings (id) values (1) on conflict (id) do nothing;

-- ---------- profiles / single admin ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'admin' check (role in ('admin','staff')),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)), 'admin')
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin');
$$;

-- ---------- portfolio ----------
create table if not exists public.buildings (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  city text,
  area text,
  address text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.units (
  id uuid primary key default gen_random_uuid(),
  building_id uuid not null references public.buildings(id) on delete cascade,
  code text not null,
  floor int,
  bedrooms int,
  size_sqm numeric(8,2),
  monthly_rent numeric(10,2),
  status text not null default 'occupied' check (status in ('occupied','vacant','maintenance')),
  listing_visible boolean not null default false,
  listing_title text,
  listing_notes text,
  created_at timestamptz not null default now(),
  unique (building_id, code)
);

create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references public.units(id) on delete cascade,
  code text not null,
  capacity int not null default 1,
  monthly_rent numeric(10,2) not null default 0,
  status text not null default 'occupied' check (status in ('occupied','vacant','maintenance')),
  listing_visible boolean not null default false,
  listing_title text,
  listing_notes text,
  created_at timestamptz not null default now(),
  unique (unit_id, code)
);

create table if not exists public.tenants (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  full_name text not null,
  phone text not null,
  email text,
  emirates_id text,
  nationality text,
  occupants int not null default 1,
  contract_start date not null,
  contract_end date not null,
  rent_amount numeric(10,2) not null,
  due_day int not null default 1 check (due_day between 1 and 28),
  deposit numeric(10,2) default 0,
  status text not null default 'active' check (status in ('active','ended')),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  period_month date not null,
  due_date date not null,
  amount numeric(10,2) not null,
  paid_amount numeric(10,2) not null default 0,
  paid_on date,
  method text,
  status text not null default 'unpaid' check (status in ('paid','partial','unpaid','late','void')),
  receipt_no text,
  notes text,
  created_at timestamptz not null default now(),
  unique (tenant_id, period_month)
);

-- ---------- maintenance ----------
create table if not exists public.vendors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact_name text,
  phone text,
  email text,
  specialty text,
  notes text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.work_orders (
  id uuid primary key default gen_random_uuid(),
  code text unique,
  building_id uuid references public.buildings(id) on delete set null,
  unit_id uuid references public.units(id) on delete set null,
  room_id uuid references public.rooms(id) on delete set null,
  vendor_id uuid references public.vendors(id) on delete set null,
  title text not null,
  description text,
  priority text not null default 'normal' check (priority in ('low','normal','urgent')),
  status text not null default 'new' check (status in ('new','assigned','in_progress','done','cancelled')),
  reported_at timestamptz not null default now(),
  scheduled_for date,
  completed_at timestamptz,
  cost numeric(10,2) default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.work_order_updates (
  id uuid primary key default gen_random_uuid(),
  work_order_id uuid not null references public.work_orders(id) on delete cascade,
  note text not null,
  status text,
  created_at timestamptz not null default now()
);

-- ---------- money out ----------
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  building_id uuid references public.buildings(id) on delete set null,
  unit_id uuid references public.units(id) on delete set null,
  vendor_id uuid references public.vendors(id) on delete set null,
  category text not null default 'other' check (category in ('maintenance','utilities','cleaning','management','other')),
  amount numeric(10,2) not null,
  spent_on date not null default current_date,
  description text,
  work_order_id uuid references public.work_orders(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------- whatsapp ----------
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) on delete cascade,
  invoice_id uuid references public.invoices(id) on delete set null,
  kind text not null default 'custom' check (kind in ('due_soon','overdue','custom','receipt')),
  body text not null,
  scheduled_for timestamptz,
  sent_at timestamptz,
  status text not null default 'queued' check (status in ('queued','sent','failed','skipped')),
  wa_link text,
  created_at timestamptz not null default now()
);

-- ---------- RLS ----------
do $$
declare t text;
begin
  foreach t in array array['settings','profiles','buildings','units','rooms','tenants','invoices','vendors','work_orders','work_order_updates','expenses','messages']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists admin_all on public.%I', t);
    execute format('create policy admin_all on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

revoke all on all tables in schema public from anon;

-- ---------- views ----------
create or replace view public.v_tenant_account as
select
  t.id as tenant_id, t.full_name, t.phone, t.contract_start, t.contract_end, t.rent_amount,
  t.due_day, t.status as tenant_status, t.room_id,
  r.code as room_code, u.code as unit_code, u.id as unit_id,
  b.id as building_id, b.name as building_name, b.area, b.city,
  coalesce(sum(i.amount - i.paid_amount) filter (where i.status in ('unpaid','partial','late')), 0) as outstanding,
  max(i.due_date) filter (where i.status in ('unpaid','partial','late')) as oldest_due
from public.tenants t
join public.rooms r on r.id = t.room_id
join public.units u on u.id = r.unit_id
join public.buildings b on b.id = u.building_id
left join public.invoices i on i.tenant_id = t.id
group by t.id, r.code, u.code, u.id, b.id, b.name, b.area, b.city;

create or replace view public.v_monthly_cash as
with months as (
  select date_trunc('month', d)::date as month
  from generate_series(date_trunc('month', current_date) - interval '11 months', date_trunc('month', current_date), interval '1 month') d
),
rent as (
  select date_trunc('month', coalesce(paid_on, due_date))::date as month, sum(paid_amount) as total
  from public.invoices where status in ('paid','partial') and paid_amount > 0 group by 1
),
exp as (
  select date_trunc('month', spent_on)::date as month, sum(amount) as total
  from public.expenses group by 1
)
select m.month,
  coalesce(r.total,0) as rent_in,
  coalesce(e.total,0) as expenses_out,
  coalesce(r.total,0) - coalesce(e.total,0) as net
from months m
left join rent r on r.month = m.month
left join exp e on e.month = m.month
order by m.month;

-- ---------- public listings (anon, no personal data) ----------
create or replace function public.public_listings()
returns table (
  kind text, id uuid, title text, description text, area text, city text,
  building_name text, bedrooms int, size_sqm numeric, rent numeric, period text, available boolean
)
language sql stable security definer set search_path = public as $$
  select 'unit'::text, u.id, coalesce(u.listing_title, 'شقة ' || u.code),
         u.listing_notes, b.area, b.city, b.name, u.bedrooms, u.size_sqm, u.monthly_rent, 'month'::text,
         (u.status = 'vacant')
  from public.units u join public.buildings b on b.id = u.building_id
  where u.listing_visible and u.monthly_rent is not null
  union all
  select 'room'::text, r.id, coalesce(r.listing_title, 'غرفة ' || r.code),
         r.listing_notes, b.area, b.city, b.name, null::int, null::numeric, r.monthly_rent, 'month'::text,
         (r.status = 'vacant')
  from public.rooms r
  join public.units u on u.id = r.unit_id
  join public.buildings b on b.id = u.building_id
  where r.listing_visible and r.monthly_rent > 0
  order by 1, 10;
$$;

grant execute on function public.public_listings() to anon, authenticated;

create or replace function public.public_settings()
returns table (org_name text, whatsapp_number text)
language sql stable security definer set search_path = public as $$
  select org_name, whatsapp_number from public.settings where id = 1;
$$;
grant execute on function public.public_settings() to anon, authenticated;
