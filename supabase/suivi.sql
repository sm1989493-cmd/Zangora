-- Zangora — suivi de commande tolérant (à exécuter une fois dans
-- Supabase > SQL Editor > New query, puis "Run").
-- Idempotent : on peut le relancer sans casser ce qui existe déjà.
--
-- Problème corrigé : la commande est enregistrée avec l'indicatif
-- (+226...), mais le client tape souvent son numéro local
-- (8 chiffres au Burkina Faso, par exemple 70 00 00 00).
-- Avant, la comparaison exacte ne trouvait pas la commande.
-- Maintenant on compare les derniers chiffres significatifs :
--   Burkina Faso / Togo : 8 derniers chiffres
--   Côte d'Ivoire       : 10 derniers chiffres
-- Le code est aussi insensible à la casse et aux espaces
-- (zg-ab12, ZGAB12 et ZG-AB12 trouvent la même commande).
-- Le site essaie déjà les variantes du numéro côté client, donc
-- le suivi marche même avant l'exécution de ce fichier ; ce SQL
-- rend la fonction elle-même tolérante, pour tous les cas.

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
