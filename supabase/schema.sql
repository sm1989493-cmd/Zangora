-- Zangora — schéma de base de données Supabase
-- À coller dans Supabase > SQL Editor > New query, puis "Run".
-- Une seule fois. Ensuite, l'application fonctionne avec la clé anon
-- et les règles de sécurité RLS ci-dessous.

create extension if not exists pgcrypto;

-- ============ TABLES ============

create table if not exists public.restaurants (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  owner_email text,
  name text not null,
  owner_name text,
  whatsapp text,                       -- contact du restaurant, ex. +22670000000
  country text not null default 'Burkina Faso',
  city text not null default 'Ouagadougou',
  quartier text,
  address text,
  description text,
  photo_url text,                      -- petite image (data URL) ou lien https
  plan text not null default 'essentiel'
    check (plan in ('essentiel','choice','premium')),
  plan_status text not null default 'actif'
    check (plan_status in ('actif','en_attente','suspendu')),
  is_active boolean not null default true,
  delivery_fee integer not null default 0,       -- FCFA
  delivery_enabled boolean not null default true,
  hours jsonb not null default '{}'::jsonb,      -- {"1":{"open":"08:00","close":"22:00","closed":false},...} 1=lundi
  force_open boolean,                            -- true/false = forcer aujourd'hui, null = horaires normaux
  force_date date,
  created_at timestamptz not null default now()
);

create table if not exists public.dishes (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  name text not null,
  description text,
  price integer not null check (price >= 0),     -- FCFA
  old_price integer check (old_price is null or old_price > price),
  category text not null default 'Plats',
  photo_url text,                      -- couverture obligatoire du plat
  video_url text,                      -- lien public Storage (voir video.sql), jamais de data URL
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  order_code text not null unique,               -- code court montré au client, ex. ZG-8K2P
  customer_name text not null,
  customer_phone text not null,
  mode text not null default 'retrait' check (mode in ('retrait','livraison')),
  address text,
  note text,
  subtotal integer not null default 0,           -- FCFA
  delivery_fee integer not null default 0,       -- FCFA
  total integer not null default 0,              -- FCFA, payé directement au restaurant
  status text not null default 'nouvelle'
    check (status in ('nouvelle','acceptee','en_preparation','prete','terminee','annulee')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  dish_id uuid references public.dishes(id) on delete set null,
  dish_name text not null,
  unit_price integer not null,
  quantity integer not null check (quantity > 0)
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  dish_id uuid references public.dishes(id) on delete set null,
  author_name text not null,
  rating integer not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now()
);

create index if not exists idx_dishes_restaurant on public.dishes(restaurant_id);
create index if not exists idx_orders_restaurant on public.orders(restaurant_id, created_at desc);
create index if not exists idx_orders_code on public.orders(order_code);
create index if not exists idx_reviews_restaurant on public.reviews(restaurant_id);

-- ============ SÉCURITÉ (RLS) ============
-- Principe : tout le monde peut VOIR les restaurants actifs, les plats publiés
-- et les avis. Seul le propriétaire connecté peut modifier son restaurant
-- et ses plats. Les clients commandent sans compte, mais ne peuvent relire
-- une commande qu'avec son code exact + leur numéro (fonction ci-dessous).
-- Le patron de Zangora (email admin) voit tout : remplace l'email plus bas.

alter table public.restaurants enable row level security;
alter table public.dishes enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.reviews enable row level security;

-- >>> REMPLACE par l'email Gmail d'Aziz (le même que ADMIN_EMAIL dans config.js)
create or replace function public.is_admin() returns boolean
language sql stable as $$
  select coalesce(auth.jwt() ->> 'email', '') = 'sm1989493@gmail.com'
$$;

-- Restaurants
drop policy if exists "restaurants lecture publique" on public.restaurants;
create policy "restaurants lecture publique" on public.restaurants
  for select using (is_active = true or owner_id = auth.uid() or public.is_admin());
drop policy if exists "restaurants creation proprietaire" on public.restaurants;
create policy "restaurants creation proprietaire" on public.restaurants
  for insert with check (owner_id = auth.uid());
drop policy if exists "restaurants modification proprietaire" on public.restaurants;
create policy "restaurants modification proprietaire" on public.restaurants
  for update using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());
drop policy if exists "restaurants suppression proprietaire" on public.restaurants;
create policy "restaurants suppression proprietaire" on public.restaurants
  for delete using (owner_id = auth.uid() or public.is_admin());

-- Plats
drop policy if exists "plats lecture publique" on public.dishes;
create policy "plats lecture publique" on public.dishes
  for select using (
    is_published = true
    or exists (select 1 from public.restaurants r
               where r.id = restaurant_id and r.owner_id = auth.uid())
    or public.is_admin()
  );
drop policy if exists "plats ecriture proprietaire" on public.dishes;
create policy "plats ecriture proprietaire" on public.dishes
  for all using (
    exists (select 1 from public.restaurants r
            where r.id = restaurant_id and r.owner_id = auth.uid())
    or public.is_admin()
  ) with check (
    exists (select 1 from public.restaurants r
            where r.id = restaurant_id and r.owner_id = auth.uid())
    or public.is_admin()
  );

-- Commandes : création par les clients sans compte, lecture par le restaurant
-- propriétaire et l'admin. Le suivi client passe par get_order_by_code().
drop policy if exists "commandes creation client" on public.orders;
create policy "commandes creation client" on public.orders
  for insert with check (true);
drop policy if exists "commandes lecture restaurant" on public.orders;
create policy "commandes lecture restaurant" on public.orders
  for select using (
    exists (select 1 from public.restaurants r
            where r.id = restaurant_id and r.owner_id = auth.uid())
    or public.is_admin()
  );
drop policy if exists "commandes modification restaurant" on public.orders;
create policy "commandes modification restaurant" on public.orders
  for update using (
    exists (select 1 from public.restaurants r
            where r.id = restaurant_id and r.owner_id = auth.uid())
    or public.is_admin()
  ) with check (
    exists (select 1 from public.restaurants r
            where r.id = restaurant_id and r.owner_id = auth.uid())
    or public.is_admin()
  );

drop policy if exists "lignes creation client" on public.order_items;
create policy "lignes creation client" on public.order_items
  for insert with check (true);
drop policy if exists "lignes lecture restaurant" on public.order_items;
create policy "lignes lecture restaurant" on public.order_items
  for select using (
    exists (select 1 from public.orders o
            join public.restaurants r on r.id = o.restaurant_id
            where o.id = order_id and r.owner_id = auth.uid())
    or public.is_admin()
  );

-- Avis : lecture publique, écriture publique avec nom (modération par l'admin)
drop policy if exists "avis lecture publique" on public.reviews;
create policy "avis lecture publique" on public.reviews for select using (true);
drop policy if exists "avis creation publique" on public.reviews;
create policy "avis creation publique" on public.reviews for insert with check (true);
drop policy if exists "avis suppression admin" on public.reviews;
create policy "avis suppression admin" on public.reviews
  for delete using (public.is_admin());

-- Suivi de commande sans compte : code + numéro, tolérant aux formats
-- (numéro local 8 chiffres contre +226 enregistré, code en minuscules).
-- Voir aussi supabase/suivi.sql pour les bases déjà créées.
create or replace function public.get_order_by_code(p_code text, p_phone text)
returns table (
  id uuid, order_code text, status text, mode text, total integer,
  subtotal integer, delivery_fee integer, created_at timestamptz,
  restaurant_name text, items jsonb
)
language sql security definer set search_path = public as $$
  with saisie as (
    select
      upper(regexp_replace(coalesce(p_code, ''), '[\s_-]+', '', 'g')) as code_brut,
      regexp_replace(coalesce(p_phone, ''), '\D', '', 'g') as tel_brut
  ),
  normalise as (
    select
      case
        when code_brut ~ '^[A-Z0-9]{4}$' then 'ZG-' || code_brut
        when code_brut ~ '^ZG[A-Z0-9]{4}$' then 'ZG-' || substr(code_brut, 3)
        else code_brut
      end as code,
      case when tel_brut like '00%' then substr(tel_brut, 3) else tel_brut end as tel
    from saisie
  )
  select o.id, o.order_code, o.status, o.mode, o.total, o.subtotal,
         o.delivery_fee, o.created_at, r.name,
         coalesce(jsonb_agg(jsonb_build_object(
           'dish_name', i.dish_name, 'unit_price', i.unit_price,
           'quantity', i.quantity)) filter (where i.id is not null), '[]'::jsonb)
  from public.orders o
  join public.restaurants r on r.id = o.restaurant_id
  left join public.order_items i on i.order_id = o.id
  cross join normalise n
  where upper(regexp_replace(o.order_code, '[\s_-]+', '', 'g'))
        = regexp_replace(n.code, '-', '', 'g')
    and (
      -- Même numéro complet, avec ou sans indicatif.
      regexp_replace(o.customer_phone, '\D', '', 'g') = n.tel
      -- Burkina Faso (+226) et Togo (+228) : 8 derniers chiffres.
      or (
        length(regexp_replace(o.customer_phone, '\D', '', 'g')) >= 8
        and length(n.tel) >= 8
        and right(regexp_replace(o.customer_phone, '\D', '', 'g'), 8)
            = right(n.tel, 8)
        and (
          -- On évite de confondre un numéro ivoirien de 10 chiffres
          -- avec un numéro burkinabè/togolais de 8 chiffres.
          length(n.tel) = 8
          or n.tel like '226%'
          or n.tel like '228%'
          or (length(n.tel) = 9 and n.tel like '0%')
        )
      )
      -- Côte d'Ivoire (+225) : 10 derniers chiffres.
      or (
        length(regexp_replace(o.customer_phone, '\D', '', 'g')) >= 10
        and length(n.tel) >= 10
        and right(regexp_replace(o.customer_phone, '\D', '', 'g'), 10)
            = right(n.tel, 10)
      )
    )
  group by o.id, r.name
$$;

grant execute on function public.get_order_by_code(text, text) to anon, authenticated;

-- Droits d'accès API (RLS reste actif par-dessus)
grant select on public.restaurants, public.dishes, public.reviews to anon, authenticated;
grant insert, update, delete on public.restaurants, public.dishes to authenticated;
grant insert on public.orders, public.order_items, public.reviews to anon, authenticated;
grant select, update on public.orders to authenticated;
grant select on public.order_items to authenticated;
