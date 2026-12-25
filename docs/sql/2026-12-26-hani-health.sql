-- Phone health sync. Applied to production 2026-12-26 with the owner's approval.
-- Only the hani-health-sync function (service_role) touches these tables; apps cannot reach them directly.
begin;

create table public.hani_health_links (
  user_id uuid primary key references auth.users (id) on delete cascade,
  code_hash text,
  code_expires_at timestamptz,
  key_hash text unique,
  linked_at timestamptz,
  last_seen_at timestamptz
);

-- A short-lived hand-over shelf: rows older than 60 days are removed by the function.
create table public.hani_health_daily (
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  steps integer check (steps between 1 and 100000),
  weight numeric(5,2) check (weight between 30 and 250),
  fat numeric(4,1) check (fat between 2 and 70),
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);

alter table public.hani_health_links enable row level security;
alter table public.hani_health_daily enable row level security;
revoke all on public.hani_health_links, public.hani_health_daily from public, anon, authenticated;
grant select, insert, update, delete on public.hani_health_links, public.hani_health_daily to service_role;

commit;

-- Undo: drop table public.hani_health_daily; drop table public.hani_health_links;
