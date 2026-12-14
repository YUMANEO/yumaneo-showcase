-- Extrait du dépôt privé yumaneo-backend : supabase/migrations/20261203135035_create_matching_remplacants.sql

-- Rappelée par publish_mission et, plus tard, par « Élargir la diffusion ». Jamais par le mobile :
-- elle lit les positions et les disponibilités de tous les remplaçants.
-- Une liste vide (types, créneaux, jours) veut dire « pas de restriction » : un filtre
-- seul en @> ou && exclurait ces remplaçants.
create function public.matching_remplacants(p_mission_id uuid)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select remplacant.id
    from public.missions as mission
    join public.establishments as establishment on establishment.id = mission.establishment_id
    cross join public.remplacant_profiles as remplacant
    join public.profiles as profile on profile.id = remplacant.id
    where mission.id = p_mission_id
      and profile.onboarding_completed
      and remplacant.is_available
      and remplacant.mission_alerts
      and mission.profession = any (remplacant.professions)
      and (cardinality(remplacant.establishment_types) = 0 or establishment.type = any (remplacant.establishment_types))
      and remplacant.location is not null
      -- 1er filtre sur le seul rayon de la mission : une distance qui dépend de la ligne du remplaçant (least)
      -- empêche Postgres d'utiliser l'index gist de location, vérifié par explain.
      and extensions.st_dwithin(remplacant.location, establishment.location, mission.broadcast_radius_km * 1000)
      and extensions.st_dwithin(
        remplacant.location, establishment.location, least(mission.broadcast_radius_km, remplacant.radius_km) * 1000
      )
      -- Diplôme déclaré, non vérifié (provisoire).
      and (not mission.diploma_required or remplacant.diploma in ('dees', 'deme', 'deaes', 'deeje'))
      and exists (
        select 1 from public.mission_shifts as shift
          where shift.mission_id = mission.id
            and (cardinality(remplacant.time_slots) = 0 or shift.time_slots && remplacant.time_slots)
            -- Le jour compté est celui du début, à Paris ; isodow 1 = lundi, premier label de l'enum weekday.
            and (
              cardinality(remplacant.weekdays) = 0
              or (enum_range(null::public.weekday))[extract(isodow from shift.starts_at at time zone 'Europe/Paris')::integer]
                = any (remplacant.weekdays)
            )
      )
$$;

revoke execute on function public.matching_remplacants(uuid) from public, anon, authenticated;
