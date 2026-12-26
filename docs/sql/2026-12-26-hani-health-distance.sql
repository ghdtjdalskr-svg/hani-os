-- Distance and strength training from the phone. Run before deploying the function that uses them.
-- Approved and applied on 2026-12-26.
begin;

alter table public.hani_health_daily
  add column km numeric(5,2) check (km between 0.01 and 200),
  add column strength boolean;

commit;

-- Undo: alter table public.hani_health_daily drop column km, drop column strength;
