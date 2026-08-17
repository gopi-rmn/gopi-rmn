-- RoutePilot cloud schema — Build Bible Chapter 04 §3.
-- Rule to repeat to any AI tool: every `create table` in `public` must be
-- followed by `grant` statements, then `enable row level security`, then
-- policies — in that order. RLS alone is not enough; without grants the
-- app gets a permission error.

-- ── roles ────────────────────────────────────────────────────────────────
create type public.app_role as enum ('driver', 'dispatcher');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);

grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create policy "own roles readable" on public.user_roles
  for select to authenticated using (user_id = auth.uid());

-- ── profiles ─────────────────────────────────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  vehicle text not null default '',
  home_base_label text,
  home_base_lat double precision,
  home_base_lng double precision,
  onboarded boolean not null default false,
  theme text not null default 'system',
  learning jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "own profile" on public.profiles
  for all to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- ── routes ───────────────────────────────────────────────────────────────
create table public.routes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  status text not null default 'draft',           -- draft|optimized|in_progress|complete
  start_label text, start_lat double precision, start_lng double precision,
  end_label text,   end_lat double precision,   end_lng double precision,
  preferences jsonb not null default '{}'::jsonb,
  health jsonb not null default '[]'::jsonb,
  summary jsonb,
  optimization jsonb,
  drop_stop_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

grant select, insert, update, delete on public.routes to authenticated;
grant all on public.routes to service_role;
alter table public.routes enable row level security;
create policy "own routes" on public.routes
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "dispatchers read routes" on public.routes
  for select to authenticated using (public.has_role(auth.uid(), 'dispatcher'));

-- ── stops ────────────────────────────────────────────────────────────────
create table public.stops (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references public.routes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  seq integer not null,
  address text not null,
  town text not null default '',
  postal text not null default '',
  province text,
  lat double precision not null,
  lng double precision not null,
  place_id text,
  formatted_address text,
  address_verification text default 'manual',     -- verified|needs_review|manual
  kind text not null default 'delivery',          -- delivery|pickup
  linked_delivery_stop_id uuid,
  status text not null default 'pending',         -- pending|delivered|failed|skipped
  failure_reason text,
  arrived_at timestamptz,
  completed_at timestamptz,
  window_start text, window_end text,
  unit text, alias text, phone text, note text,
  priority text default 'normal',
  zone_id uuid, position_id uuid,
  custom_color text,
  service_time_min integer,
  recurring_weekdays smallint[],
  added_mid_route boolean not null default false,
  proof_photo boolean not null default false,
  proof_signature boolean not null default false,
  client_updated_at timestamptz not null default now(),   -- drives conflict resolution
  unique (route_id, seq) deferrable initially deferred
);

grant select, insert, update, delete on public.stops to authenticated;
grant all on public.stops to service_role;
alter table public.stops enable row level security;
create policy "own stops" on public.stops
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create index stops_route_seq_idx on public.stops (route_id, seq);

-- ── packages ─────────────────────────────────────────────────────────────
create table public.packages (
  id uuid primary key default gen_random_uuid(),
  stop_id uuid not null references public.stops(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  tracking_id text not null default '',
  size text not null default 'M',
  weight_kg numeric not null default 0,
  priority boolean not null default false,
  colour text, colour_label text,
  zone_id uuid, position_id uuid,
  note text
);

grant select, insert, update, delete on public.packages to authenticated;
grant all on public.packages to service_role;
alter table public.packages enable row level security;
create policy "own packages" on public.packages
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ── zones / positions / templates ────────────────────────────────────────
create table public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null, colour text not null, label text not null,
  basis text not null default 'manual', match text
);
create table public.vehicle_positions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null, colour text not null, label text not null
);
create table public.organizer_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null, group_by text not null,
  created_at timestamptz not null default now()
);

grant select, insert, update, delete on public.delivery_zones, public.vehicle_positions,
  public.organizer_templates to authenticated;
grant all on public.delivery_zones, public.vehicle_positions,
  public.organizer_templates to service_role;
alter table public.delivery_zones enable row level security;
alter table public.vehicle_positions enable row level security;
alter table public.organizer_templates enable row level security;
create policy "own zones" on public.delivery_zones
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own positions" on public.vehicle_positions
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own templates" on public.organizer_templates
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ── proofs ───────────────────────────────────────────────────────────────
create table public.proofs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  route_id uuid not null references public.routes(id) on delete cascade,
  stop_id uuid not null references public.stops(id) on delete cascade,
  kind text not null,                    -- photo|signature
  storage_path text not null,            -- proofs/<user_id>/<route_id>/<file>
  size_kb integer not null default 0,
  created_at timestamptz not null default now(),
  uploaded_at timestamptz
);

grant select, insert, update, delete on public.proofs to authenticated;
grant all on public.proofs to service_role;
alter table public.proofs enable row level security;
create policy "own proofs" on public.proofs
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ── learning ─────────────────────────────────────────────────────────────
create table public.delivery_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  route_id uuid, stop_id uuid,
  address_key text, place_id text,
  kind text not null, at timestamptz not null, weekday smallint not null,
  seq_at_event integer, seq_before integer, seq_after integer,
  dwell_ms integer, followed_optimized_order boolean
);
create table public.recurring_stops (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  address_key text not null, address text not null,
  town text, postal text, province text,
  lat double precision not null, lng double precision not null, place_id text,
  weekdays smallint[] not null default '{}',
  package_count integer not null default 1,
  service_time_min integer not null default 5,
  alias text, note text,
  paused boolean not null default false,
  dismissed_on date,
  created_at timestamptz not null default now()
);
create table public.location_pings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  at timestamptz not null, lat double precision not null, lng double precision not null,
  accuracy_m numeric, source text not null default 'foreground'
);

grant select, insert, update, delete on public.delivery_events, public.recurring_stops,
  public.location_pings to authenticated;
grant all on public.delivery_events, public.recurring_stops,
  public.location_pings to service_role;
alter table public.delivery_events enable row level security;
alter table public.recurring_stops enable row level security;
alter table public.location_pings enable row level security;
create policy "own events" on public.delivery_events
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own recurring" on public.recurring_stops
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own pings" on public.location_pings
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "dispatchers read pings" on public.location_pings
  for select to authenticated using (public.has_role(auth.uid(), 'dispatcher'));

-- ── storage ──────────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public) values ('proofs', 'proofs', false)
  on conflict (id) do nothing;

create policy "read own proofs" on storage.objects
  for select to authenticated using (bucket_id = 'proofs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "write own proofs" on storage.objects
  for insert to authenticated with check (bucket_id = 'proofs' and (storage.foldername(name))[1] = auth.uid()::text);
