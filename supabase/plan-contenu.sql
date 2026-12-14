-- ============ IdeaForge — « Mon plan de contenu » ============
-- Appliqué au projet Supabase IdeaForge le 2026-12-14 (migration plan_contenu_tables), après accord d'Axel.
-- Aucune publication automatique : aucune table ne stocke de jeton ou d'accès aux réseaux sociaux.

-- 1) Un plan = un calendrier de 30 jours pour un business.
create table if not exists public.content_plans (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  start_date date not null,                          -- 1er jour des 30 jours
  networks text[] not null check (networks <@ array['instagram','tiktok','linkedin','facebook']::text[] and cardinality(networks) >= 1),
  hours_per_week smallint not null check (hours_per_week in (1, 3, 5)),  -- 1 h, 3 h, 5 h et plus
  focus text check (focus in ('vente', 'visibilite', 'equilibre')), -- mix choisi d'après les chiffres (manque de clients → vente…)
  locale text not null default 'fr',                 -- langue du contenu généré
  created_at timestamptz not null default now()
);
create index if not exists content_plans_business_idx on public.content_plans (business_id, start_date desc);
create index if not exists content_plans_user_idx on public.content_plans (user_id);

-- 2) Un contenu du calendrier (réel, carrousel, story, post LinkedIn…).
create table if not exists public.content_items (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.content_plans(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,                                 -- jour prévu
  time time,                                         -- heure locale conseillée (12–13 h ou 18–21 h)
  network text not null check (network in ('instagram','tiktok','linkedin','facebook')),
  format text not null check (format in ('reel','carrousel','story','post')),
  goal text not null check (goal in ('visibilite','confiance','vente')),
  title text not null check (char_length(title) <= 200),  -- le sujet en une phrase
  angle text check (char_length(angle) <= 500),           -- l'idée de hook / l'angle
  status text not null default 'a_faire' check (status in ('a_faire','tourne','publie')),
  detail jsonb,                                      -- détail à la demande : hooks, script minuté, slides, légende, hashtags
  detail_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists content_items_plan_idx on public.content_items (plan_id, day);
create index if not exists content_items_user_day_idx on public.content_items (user_id, day);

-- 3) Compteur d'appels IA, pour les limites par offre et « ce qu'il te reste ce mois-ci ».
create table if not exists public.content_ai_usage (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('plan','detail','regen')),
  item_id uuid references public.content_items(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists content_ai_usage_user_idx on public.content_ai_usage (user_id, created_at);
create index if not exists content_ai_usage_item_idx on public.content_ai_usage (item_id);

-- 4) Sécurité : chacun ne voit que son contenu ; rien pour les visiteurs non connectés.
alter table public.content_plans enable row level security;
alter table public.content_items enable row level security;
alter table public.content_ai_usage enable row level security;
revoke all on public.content_plans from anon;
revoke all on public.content_items from anon;
revoke all on public.content_ai_usage from anon;

-- Plans : lecture et suppression par le propriétaire ; création seulement sur SON business.
create policy "cplans_select_own" on public.content_plans for select to authenticated using (user_id = (select auth.uid()));
create policy "cplans_insert_own" on public.content_plans for insert to authenticated
  with check (user_id = (select auth.uid())
    and exists (select 1 from public.businesses b where b.id = business_id and b.user_id = (select auth.uid())));
create policy "cplans_delete_own" on public.content_plans for delete to authenticated using (user_id = (select auth.uid()));

-- Contenus : lecture / modification (statut, détail) / suppression par le propriétaire ; création seulement dans SON plan.
create policy "citems_select_own" on public.content_items for select to authenticated using (user_id = (select auth.uid()));
create policy "citems_insert_own" on public.content_items for insert to authenticated
  with check (user_id = (select auth.uid())
    and exists (select 1 from public.content_plans p where p.id = plan_id and p.user_id = (select auth.uid())));
create policy "citems_update_own" on public.content_items for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "citems_delete_own" on public.content_items for delete to authenticated using (user_id = (select auth.uid()));

-- Compteur : l'utilisateur peut LIRE le sien (pour afficher ce qu'il reste) ; seul le serveur écrit (clé admin),
-- sinon on pourrait effacer son compteur pour contourner les limites.
create policy "cusage_select_own" on public.content_ai_usage for select to authenticated using (user_id = (select auth.uid()));
revoke insert, update, delete on public.content_ai_usage from authenticated;
