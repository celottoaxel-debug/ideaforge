-- ============ IdeaForge — « Mon business » ============
-- Appliqué au projet Supabase IdeaForge le 2026-12-14 (migration mon_business_tables), après accord d'Axel.

-- 1) Un business = une idée que l'utilisateur lance pour de vrai, avec SES hypothèses.
create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  idea_id text references public.ideas(id) on delete set null,   -- idée de départ (peut disparaître)
  name text not null check (char_length(name) between 1 and 120),
  market text,                                   -- ville ou marché visé
  price numeric(10,2) check (price >= 0),        -- son prix (€)
  fixed_costs numeric(10,2) check (fixed_costs >= 0), -- coûts fixes mensuels (€)
  budget numeric(12,2) check (budget >= 0),      -- budget de départ (€)
  target_clients integer check (target_clients >= 0), -- objectif de clients actifs à 12 mois
  launch_date date,
  assumptions jsonb not null default '{}',       -- autres hypothèses ajustées (churn, CAC, marge…) pour engine.ts
  status text not null default 'active' check (status in ('active', 'paused', 'archived')),
  priorities jsonb,                              -- 3 priorités de la semaine écrites par l'IA (cache)
  priorities_at timestamptz,                     -- date du dernier calcul (limite 1×/semaine pour l'accès à vie)
  last_digest_at timestamptz,                    -- dernier point hebdo envoyé (évite les doublons)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists businesses_user_idx on public.businesses (user_id);

-- 2) Les chiffres réels : une ligne par business et par semaine.
create table if not exists public.business_metrics (
  id bigserial primary key,
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  week_start date not null,                      -- lundi de la semaine
  active_clients integer not null default 0 check (active_clients >= 0),
  new_clients integer not null default 0 check (new_clients >= 0),
  revenue numeric(12,2) not null default 0 check (revenue >= 0),   -- chiffre d'affaires de la semaine (€)
  expenses numeric(12,2) not null default 0 check (expenses >= 0), -- dépenses de la semaine (€)
  note text check (char_length(note) <= 1000),
  created_at timestamptz not null default now(),
  unique (business_id, week_start)               -- re-saisir la même semaine = corriger, pas doubler
);
create index if not exists business_metrics_business_idx on public.business_metrics (business_id, week_start);
create index if not exists business_metrics_user_idx on public.business_metrics (user_id);

-- 3) Sécurité : chacun ne voit et ne modifie que ses lignes ; rien pour les visiteurs non connectés.
alter table public.businesses enable row level security;
alter table public.business_metrics enable row level security;
revoke all on public.businesses from anon;
revoke all on public.business_metrics from anon;

create policy "businesses_select_own" on public.businesses for select to authenticated
  using (user_id = (select auth.uid()));
create policy "businesses_insert_own" on public.businesses for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "businesses_update_own" on public.businesses for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "businesses_delete_own" on public.businesses for delete to authenticated
  using (user_id = (select auth.uid()));

-- Les chiffres : propriétaire de la ligne ET du business (on ne peut pas écrire dans le business d'un autre).
create policy "metrics_select_own" on public.business_metrics for select to authenticated
  using (user_id = (select auth.uid()));
create policy "metrics_insert_own" on public.business_metrics for insert to authenticated
  with check (user_id = (select auth.uid())
    and exists (select 1 from public.businesses b where b.id = business_id and b.user_id = (select auth.uid())));
create policy "metrics_update_own" on public.business_metrics for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid())
    and exists (select 1 from public.businesses b where b.id = business_id and b.user_id = (select auth.uid())));
create policy "metrics_delete_own" on public.business_metrics for delete to authenticated
  using (user_id = (select auth.uid()));

-- Limites selon l'offre (nombre de business, IA) : vérifiées côté serveur, réglages dans un seul fichier.
