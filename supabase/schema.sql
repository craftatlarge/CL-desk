-- C@L Desk database setup.
-- Run once in Supabase: SQL Editor → New query → paste all of this → Run.
-- Safe to run again: it only creates what is missing.

create extension if not exists pgcrypto;

-- Who may use C@L Desk. Only emails in this list can see or change any data.
create table if not exists public.members (
  email text primary key check (email = lower(email)),
  added_at timestamptz not null default now()
);

create or replace function public.is_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.members
    where email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- PROGRAMS: workshops, open studios, courses, meetups, showcases, editions.
create table if not exists public.programs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  season text,                       -- e.g. 'Fall 2024'
  mode text not null default 'other' check (mode in ('workshop','open studio','course','meetup','event','other')),
  start_date date,
  end_date date,
  status text not null default 'past' check (status in ('idea','planning','upcoming','active','past')),
  summary text,
  url text,
  created_at timestamptz not null default now()
);

-- PLACES: partner organizations, venues, sites.
create table if not exists public.places (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text,                          -- e.g. 'Community organization', 'Venue'
  borough text,
  address text,
  relationship text not null default 'partner' check (relationship in ('partner','venue','prospect','home base','other')),
  notes text,
  created_at timestamptz not null default now()
);

-- PEOPLE: collaborators, members, mentors, co-authors. Private by design.
create table if not exists public.people (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text,                          -- e.g. 'Art therapist', 'Weaver', 'PhD student'
  organization text,
  skills text[] not null default '{}',
  email text,
  phone text,
  how_met text,
  consent_to_contact boolean not null default false,
  notes text,
  created_at timestamptz not null default now()
);

-- PRODUCTS: what comes out of the work. Artifacts, papers, exhibits, tools.
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text not null default 'artifact' check (kind in ('artifact','paper','poster','exhibit','tool','media','proposal','other')),
  year int,
  summary text,
  url text,
  created_at timestamptz not null default now()
);

-- LINKS: connects any two items, e.g. a program held at a place, a person who made a product.
create table if not exists public.links (
  id uuid primary key default gen_random_uuid(),
  from_kind text not null check (from_kind in ('program','place','person','product')),
  from_id uuid not null,
  to_kind text not null check (to_kind in ('program','place','person','product')),
  to_id uuid not null,
  role text,
  created_at timestamptz not null default now(),
  unique (from_kind, from_id, to_kind, to_id)
);

-- TASKS: to-dos, optionally tied to an item.
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  due date,
  done boolean not null default false,
  related_kind text check (related_kind in ('program','place','person','product')),
  related_id uuid,
  created_at timestamptz not null default now()
);

-- NOTES: field notes, observations, quotes.
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  body text not null,
  kind text not null default 'note' check (kind in ('note','quote','idea','photo','voice')),
  tags text[] not null default '{}',
  consent_to_share boolean not null default false,
  related_kind text check (related_kind in ('program','place','person','product')),
  related_id uuid,
  created_at timestamptz not null default now()
);

-- PRIVACY: turn on row level security everywhere; only members get access.
alter table public.members  enable row level security;
alter table public.programs enable row level security;
alter table public.places   enable row level security;
alter table public.people   enable row level security;
alter table public.products enable row level security;
alter table public.links    enable row level security;
alter table public.tasks    enable row level security;
alter table public.notes    enable row level security;

drop policy if exists "members see themselves" on public.members;
create policy "members see themselves" on public.members
  for select using (email = lower(coalesce(auth.jwt() ->> 'email', '')));

do $$
declare t text;
begin
  foreach t in array array['programs','places','people','products','links','tasks','notes'] loop
    execute format('drop policy if exists "members only" on public.%I', t);
    execute format(
      'create policy "members only" on public.%I for all using (public.is_member()) with check (public.is_member())', t);
  end loop;
end $$;

create index if not exists links_from_idx on public.links (from_kind, from_id);
create index if not exists links_to_idx on public.links (to_kind, to_id);
create index if not exists tasks_open_idx on public.tasks (done, due);
create index if not exists programs_dates_idx on public.programs (start_date);

-- Allow 'proposal' (grant and funding proposals) as a product type on databases created before it existed.
alter table public.products drop constraint if exists products_kind_check;
alter table public.products add constraint products_kind_check
  check (kind in ('artifact','paper','poster','exhibit','tool','media','proposal','other'));
