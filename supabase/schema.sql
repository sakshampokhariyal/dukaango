-- Dukaango database schema.
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to run again: it creates what is missing and refreshes functions and policies.
--
-- Security model: the browser only ever holds the publishable key, so every rule
-- that matters is enforced here with Row Level Security, grants and triggers.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  role       text not null default 'student' check (role in ('student', 'vendor', 'admin')),
  full_name  text not null default '' check (char_length(full_name) <= 80),
  created_at timestamptz not null default now()
);

create table if not exists public.shops (
  id                  text primary key default gen_random_uuid()::text,
  -- Null for shops added by the admin team that no vendor account owns yet.
  owner_id            uuid references auth.users (id) on delete set null,
  name                text not null check (char_length(name) between 1 and 120),
  category            text not null,
  short_description   text not null default '',
  description         text not null default '',
  image_url           text check (char_length(image_url) <= 500000),
  area_note           text not null default '',
  lat                 double precision check (lat between -90 and 90),
  lng                 double precision check (lng between -180 and 180),
  -- Built from the pin, so it can never hold an arbitrary link.
  maps_url            text generated always as (
    'https://www.google.com/maps/search/?api=1&query=' || lat::text || ',' || lng::text
  ) stored,
  contact_number      text,
  whatsapp_number     text,
  hours               jsonb not null default '[]'::jsonb check (jsonb_typeof(hours) = 'array'),
  price_unit          text,
  -- The vendor's own switch: false means temporarily closed, whatever the hours say.
  is_open             boolean not null default true,
  is_student_friendly boolean not null default false,
  student_offer       text,
  tags                text[] not null default '{}',
  status              text not null default 'pending' check (status in ('pending', 'live', 'rejected', 'draft')),
  status_note         text,
  verification_tier   text not null default 'none' check (verification_tier in ('none', 'simulated', 'verified')),
  verified_at         timestamptz,
  created_by          text not null default 'vendor' check (created_by in ('seed', 'vendor', 'admin')),
  is_demo             boolean not null default false,
  prices_updated_at   timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index if not exists shops_owner_id_idx on public.shops (owner_id);
create index if not exists shops_status_idx on public.shops (status);

-- The PriceBoard: one row per priced service.
create table if not exists public.listings (
  shop_id  text not null references public.shops (id) on delete cascade,
  id       text not null,
  name     text not null check (char_length(name) between 1 and 120),
  price    numeric(10, 2) not null check (price >= 0),
  unit     text,
  position integer not null default 0,
  primary key (shop_id, id)
);

-- WhatsApp hand-offs. A row means a student opened WhatsApp with this order;
-- it does not prove the message was sent or that the vendor accepted it.
create table if not exists public.quick_orders (
  id         uuid primary key default gen_random_uuid(),
  student_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  shop_id    text references public.shops (id) on delete set null,
  shop_name  text not null,
  items      jsonb not null check (jsonb_typeof(items) = 'array'),
  total      numeric(10, 2) not null check (total >= 0),
  note       text check (char_length(note) <= 240),
  created_at timestamptz not null default now()
);

create index if not exists quick_orders_student_id_idx on public.quick_orders (student_id);
create index if not exists quick_orders_shop_id_idx on public.quick_orders (shop_id);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- SECURITY DEFINER so policies can check the role without recursing into the
-- policies on profiles.
create or replace function public.has_role(wanted text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles where id = (select auth.uid()) and role = wanted
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.has_role('admin');
$$;

-- ---------------------------------------------------------------------------
-- New accounts get a profile
-- ---------------------------------------------------------------------------

-- raw_user_meta_data comes from the browser, so it may only choose between
-- student and vendor. Anything else, including 'admin', becomes a student.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, role, full_name)
  values (
    new.id,
    case when new.raw_user_meta_data ->> 'role' = 'vendor' then 'vendor' else 'student' end,
    left(coalesce(trim(new.raw_user_meta_data ->> 'full_name'), ''), 80)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Nobody can give themselves a role
-- ---------------------------------------------------------------------------

-- The grants below already keep API users away from this column. This holds even
-- if a wider grant or policy is added later by mistake.
create or replace function public.guard_profile_role()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  -- The SQL editor and the sign-up trigger run as trusted server-side roles.
  if current_user not in ('anon', 'authenticated') then
    return new;
  end if;
  if tg_op = 'INSERT' or new.role is distinct from old.role then
    raise exception 'Roles can only be changed by the project owner' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists guard_profile_role on public.profiles;
create trigger guard_profile_role
  before insert or update on public.profiles
  for each row execute function public.guard_profile_role();

-- ---------------------------------------------------------------------------
-- What a vendor may not change on their own shop
-- ---------------------------------------------------------------------------

-- RLS decides which rows a vendor can write; this decides which values. Without
-- it a vendor could publish or verify their own shop.
create or replace function public.guard_shop_write()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  -- The SQL editor and other server-side roles, and admins, are trusted.
  if current_user not in ('anon', 'authenticated') or public.is_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.status := 'pending';
    new.status_note := null;
    new.verification_tier := 'none';
    new.verified_at := null;
    new.created_by := 'vendor';
    new.is_demo := false;
    new.created_at := now();
    return new;
  end if;

  new.id := old.id;
  new.owner_id := old.owner_id;
  new.verification_tier := old.verification_tier;
  new.verified_at := old.verified_at;
  new.created_by := old.created_by;
  new.is_demo := old.is_demo;
  new.created_at := old.created_at;
  -- The only status change open to a vendor is resubmitting a rejected shop.
  if old.status = 'rejected' and new.status = 'pending' then
    new.status_note := null;
  else
    new.status := old.status;
    new.status_note := old.status_note;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_shop_write on public.shops;
create trigger guard_shop_write
  before insert or update on public.shops
  for each row execute function public.guard_shop_write();

-- ---------------------------------------------------------------------------
-- Grants: the most each API role could do. RLS below narrows this per row.
-- ---------------------------------------------------------------------------

revoke all on public.profiles, public.shops, public.listings, public.quick_orders from anon, authenticated;

grant select on public.shops, public.listings to anon, authenticated;
grant insert, update, delete on public.shops, public.listings to authenticated;
grant select on public.profiles to authenticated;
-- Only the name: a user must never be able to change their own role.
grant update (full_name) on public.profiles to authenticated;
grant select, insert on public.quick_orders to authenticated;

grant all on public.profiles, public.shops, public.listings, public.quick_orders to service_role;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.shops enable row level security;
alter table public.listings enable row level security;
alter table public.quick_orders enable row level security;

-- profiles
drop policy if exists "Read own profile, admins read all" on public.profiles;
create policy "Read own profile, admins read all" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "Update own profile" on public.profiles;
create policy "Update own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- shops
drop policy if exists "Read live, own or all as admin" on public.shops;
create policy "Read live, own or all as admin" on public.shops
  for select to anon, authenticated
  using (status = 'live' or owner_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "Vendors add their own shop" on public.shops;
create policy "Vendors add their own shop" on public.shops
  for insert to authenticated
  with check (owner_id = (select auth.uid()) and (select public.has_role('vendor')));

drop policy if exists "Vendors update their own shop" on public.shops;
create policy "Vendors update their own shop" on public.shops
  for update to authenticated
  using (owner_id = (select auth.uid()) and (select public.has_role('vendor')))
  with check (owner_id = (select auth.uid()));

drop policy if exists "Admins manage all shops" on public.shops;
create policy "Admins manage all shops" on public.shops
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- listings
drop policy if exists "Read listings of readable shops" on public.listings;
create policy "Read listings of readable shops" on public.listings
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.shops s
      where s.id = shop_id
        and (s.status = 'live' or s.owner_id = (select auth.uid()) or (select public.is_admin()))
    )
  );

drop policy if exists "Owning vendor or admin writes listings" on public.listings;
create policy "Owning vendor or admin writes listings" on public.listings
  for all to authenticated
  using (
    (select public.is_admin())
    or ((select public.has_role('vendor'))
        and exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = (select auth.uid())))
  )
  with check (
    (select public.is_admin())
    or ((select public.has_role('vendor'))
        and exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = (select auth.uid())))
  );

-- quick_orders
drop policy if exists "Students read own orders, admins read all" on public.quick_orders;
create policy "Students read own orders, admins read all" on public.quick_orders
  for select to authenticated
  using (student_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "Students record their own orders" on public.quick_orders;
create policy "Students record their own orders" on public.quick_orders
  for insert to authenticated
  with check (
    student_id = (select auth.uid())
    and (select public.has_role('student'))
    and exists (select 1 from public.shops s where s.id = shop_id and s.status = 'live')
  );

-- ---------------------------------------------------------------------------
-- Making someone an admin
-- ---------------------------------------------------------------------------
-- There is no admin sign-up, and this file never promotes anyone by itself.
-- 1. Create the user yourself under Authentication → Users → Add user, so nobody
--    else can register the address first.
-- 2. Run the statement below once in the SQL Editor, without the leading dashes.
--    It must return one row. No row means there is no confirmed user with that e-mail.
--
-- insert into public.profiles (id, role)
-- select id, 'admin' from auth.users
-- where email = 'saksham_pokhariyal@outlook.com' and email_confirmed_at is not null
-- on conflict (id) do update set role = 'admin'
-- returning id, role;
