-- Extrait du dépôt privé yumaneo-backend : supabase/migrations/20261213183411_create_applications.sql

-- Pas de statut « Appel proposé » ni « Mission réalisée » : il se lit dans missions.status.
create type public.application_status as enum ('sent', 'seen', 'selected', 'rejected', 'withdrawn');

-- proposal : proposition de mission par l'établissement.
create type public.application_origin as enum ('applied', 'proposal');

-- Supprimée avec le compte du remplaçant (cascade, RGPD).
create table public.applications (
  id uuid primary key default gen_random_uuid(),
  mission_id uuid not null references public.missions (id) on delete cascade,
  remplacant_id uuid not null references public.remplacant_profiles (id) on delete cascade,
  origin public.application_origin not null default 'applied',
  status public.application_status not null default 'sent',
  seen_at timestamptz,
  selected_at timestamptz,
  rejected_at timestamptz,
  withdrawn_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Nommée : postgrestErrorToApiErrorCode la traduit en APPLICATION_ALREADY_EXISTS (2 appels simultanés).
  constraint applications_mission_id_remplacant_id_key unique (mission_id, remplacant_id)
);

-- Sa traduction en MISSION_ALREADY_FILLED arrive avec la retenue.
create unique index applications_one_selected_per_mission on public.applications (mission_id) where status = 'selected';

create index applications_remplacant_id_status_idx on public.applications (remplacant_id, status);

create trigger applications_set_updated_at
  before update on public.applications
  for each row execute function public.set_updated_at();

-- security definer : la policy des membres lit l'établissement de la mission sans dépendre de la RLS de missions.
create function public.mission_establishment_id(p_mission_id uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select establishment_id from public.missions where id = p_mission_id
$$;

revoke execute on function public.mission_establishment_id(uuid) from public, anon;
grant execute on function public.mission_establishment_id(uuid) to authenticated;

alter table public.applications enable row level security;

create policy remplacant_ou_membre_lit_les_candidatures on public.applications
  for select to authenticated
  using (
    remplacant_id = (select auth.uid())
    or public.is_establishment_member(public.mission_establishment_id(mission_id))
  );

-- Écritures par les RPC seulement (apply_to_mission, withdraw_application). revoke all retire aussi
-- TRUNCATE, que la RLS ne filtre pas.
revoke all on table public.applications from anon, authenticated;
grant select on table public.applications to authenticated;
