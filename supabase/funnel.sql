-- Étapes du funnel de conversion (appliqué le 2026-12-13).
-- Écrit uniquement côté serveur avec la clé admin : RLS activée, aucune politique publique.
create table if not exists public.funnel_events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  event text not null check (event in ('quiz_start','quiz_done','email','signup','free_unlock','buy_click','checkout_start','paid')),
  visitor text,
  source text,
  path text,
  plan text,
  user_id uuid,
  ref text,
  is_admin boolean not null default false,
  meta jsonb
);
create index if not exists funnel_events_event_created_idx on public.funnel_events (event, created_at desc);
create unique index if not exists funnel_events_event_ref_uniq on public.funnel_events (event, ref) where ref is not null;
alter table public.funnel_events enable row level security;
