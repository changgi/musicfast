-- 0001_music_init.sql — MusicFast schema (shared shipfast-ai Supabase project)
--
-- Every object is prefixed `music_` so it can live next to the shipfast-ai /
-- drama_ / club_ tables in project oxmahiukcsptjjrufuaz.
--
-- Tables
--   music_wallets               — one row per user: paid_coins, bonus_coins, pass_expires_at
--   music_coin_ledger           — append-only coin movements (paid / bonus), idempotent by (user_id, ref)
--   music_pass_grants           — 30/365-day all-access pass grants (idempotent by (user_id, ref))
--   music_unlocks               — tracks unlocked with coins or an active pass
--   music_downloads             — download log (license use record)
--   music_polar_events          — Polar webhook idempotency (service role only)
--   music_user_playlists        — listener-made playlists (owner CRUD via RLS)
--   music_user_playlist_items   — tracks inside those playlists (owner CRUD via RLS)
--
-- All tables have RLS enabled:
--   * wallet tables     → SELECT own rows only, no write policies
--     (writes happen exclusively through SECURITY DEFINER RPCs granted to service_role)
--   * music_polar_events → no policies at all (service role only)
--   * playlist tables   → owner-only CRUD for authenticated users

-- ---------------------------------------------------------------------------
-- Wallet, ledger, pass, unlocks, downloads
-- ---------------------------------------------------------------------------
create table if not exists public.music_wallets (
  user_id uuid primary key references auth.users (id) on delete cascade,
  paid_coins integer not null default 0 check (paid_coins >= 0),
  bonus_coins integer not null default 0 check (bonus_coins >= 0),
  pass_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.music_coin_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  bucket text not null check (bucket in ('paid', 'bonus')),
  amount integer not null check (amount <> 0),
  reason text not null,
  ref text,
  created_at timestamptz not null default now()
);

create index if not exists music_coin_ledger_user_created_idx
  on public.music_coin_ledger (user_id, created_at desc);

create unique index if not exists music_coin_ledger_user_ref_uidx
  on public.music_coin_ledger (user_id, ref)
  where ref is not null;

create table if not exists public.music_pass_grants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  days integer not null check (days > 0),
  reason text not null,
  ref text not null,
  created_at timestamptz not null default now()
);

create unique index if not exists music_pass_grants_user_ref_uidx
  on public.music_pass_grants (user_id, ref);

create table if not exists public.music_unlocks (
  user_id uuid not null references auth.users (id) on delete cascade,
  track_id text not null,
  unlocked_via text not null default 'coins' check (unlocked_via in ('coins', 'pass', 'free', 'promo')),
  cost integer not null default 0,
  created_at timestamptz not null default now(),
  primary key (user_id, track_id)
);

create index if not exists music_unlocks_user_idx
  on public.music_unlocks (user_id, created_at desc);

create table if not exists public.music_downloads (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  track_id text not null,
  created_at timestamptz not null default now()
);

create index if not exists music_downloads_user_created_idx
  on public.music_downloads (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Polar webhook idempotency
-- ---------------------------------------------------------------------------
create table if not exists public.music_polar_events (
  event_id text primary key,
  type text not null,
  status text not null default 'received',
  processed_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Listener playlists
-- ---------------------------------------------------------------------------
create table if not exists public.music_user_playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists music_user_playlists_user_idx
  on public.music_user_playlists (user_id, created_at desc);

create table if not exists public.music_user_playlist_items (
  playlist_id uuid not null references public.music_user_playlists (id) on delete cascade,
  track_id text not null,
  position integer not null default 0,
  added_at timestamptz not null default now(),
  primary key (playlist_id, track_id)
);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.music_wallets enable row level security;
alter table public.music_coin_ledger enable row level security;
alter table public.music_pass_grants enable row level security;
alter table public.music_unlocks enable row level security;
alter table public.music_downloads enable row level security;
alter table public.music_polar_events enable row level security;
alter table public.music_user_playlists enable row level security;
alter table public.music_user_playlist_items enable row level security;

drop policy if exists "music_wallets_select_own" on public.music_wallets;
create policy "music_wallets_select_own"
  on public.music_wallets for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "music_coin_ledger_select_own" on public.music_coin_ledger;
create policy "music_coin_ledger_select_own"
  on public.music_coin_ledger for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "music_pass_grants_select_own" on public.music_pass_grants;
create policy "music_pass_grants_select_own"
  on public.music_pass_grants for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "music_unlocks_select_own" on public.music_unlocks;
create policy "music_unlocks_select_own"
  on public.music_unlocks for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "music_downloads_select_own" on public.music_downloads;
create policy "music_downloads_select_own"
  on public.music_downloads for select
  to authenticated
  using (auth.uid() = user_id);

-- No write policies on wallet tables: a signed-in user can never grant
-- themselves coins, pass days or unlocks. Writes go through the SECURITY
-- DEFINER functions below (execute granted to service_role only).

revoke insert, update, delete, truncate on
  public.music_wallets,
  public.music_coin_ledger,
  public.music_pass_grants,
  public.music_unlocks,
  public.music_downloads,
  public.music_polar_events
from anon, authenticated;

-- Listener playlists: owner-only CRUD through RLS
drop policy if exists "music_user_playlists_select_own" on public.music_user_playlists;
create policy "music_user_playlists_select_own"
  on public.music_user_playlists for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "music_user_playlists_insert_own" on public.music_user_playlists;
create policy "music_user_playlists_insert_own"
  on public.music_user_playlists for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "music_user_playlists_update_own" on public.music_user_playlists;
create policy "music_user_playlists_update_own"
  on public.music_user_playlists for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "music_user_playlists_delete_own" on public.music_user_playlists;
create policy "music_user_playlists_delete_own"
  on public.music_user_playlists for delete
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "music_user_playlist_items_select_own" on public.music_user_playlist_items;
create policy "music_user_playlist_items_select_own"
  on public.music_user_playlist_items for select
  to authenticated
  using (
    exists (
      select 1 from public.music_user_playlists p
       where p.id = playlist_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "music_user_playlist_items_insert_own" on public.music_user_playlist_items;
create policy "music_user_playlist_items_insert_own"
  on public.music_user_playlist_items for insert
  to authenticated
  with check (
    exists (
      select 1 from public.music_user_playlists p
       where p.id = playlist_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "music_user_playlist_items_delete_own" on public.music_user_playlist_items;
create policy "music_user_playlist_items_delete_own"
  on public.music_user_playlist_items for delete
  to authenticated
  using (
    exists (
      select 1 from public.music_user_playlists p
       where p.id = playlist_id and p.user_id = auth.uid()
    )
  );

revoke all on public.music_user_playlists from anon;
revoke all on public.music_user_playlist_items from anon;
grant select, insert, update, delete on public.music_user_playlists to authenticated;
grant select, insert, delete on public.music_user_playlist_items to authenticated;

-- ---------------------------------------------------------------------------
-- Trigger: every new auth user gets an empty wallet
-- ---------------------------------------------------------------------------
create or replace function public.music_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.music_wallets (user_id)
  values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists music_on_auth_user_created on auth.users;
create trigger music_on_auth_user_created
  after insert on auth.users
  for each row execute function public.music_handle_new_user();

-- ---------------------------------------------------------------------------
-- music_find_user_by_email — resolve a Polar customer email to a user id
-- ---------------------------------------------------------------------------
create or replace function public.music_find_user_by_email(p_email text)
returns uuid
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select id
    from auth.users
   where lower(email) = lower(p_email)
   order by created_at
   limit 1;
$$;

revoke all on function public.music_find_user_by_email(text) from public;
revoke all on function public.music_find_user_by_email(text) from anon;
revoke all on function public.music_find_user_by_email(text) from authenticated;
grant execute on function public.music_find_user_by_email(text) to service_role;

-- ---------------------------------------------------------------------------
-- music_grant_coins — add paid and/or bonus coins (idempotent on p_ref)
-- ---------------------------------------------------------------------------
create or replace function public.music_grant_coins(
  p_user_id uuid,
  p_paid integer,
  p_bonus integer,
  p_reason text,
  p_ref text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_paid integer := coalesce(p_paid, 0);
  v_bonus integer := coalesce(p_bonus, 0);
  v_wallet record;
begin
  if p_user_id is null then
    raise exception 'p_user_id is required' using errcode = '22004';
  end if;
  if v_paid < 0 or v_bonus < 0 then
    raise exception 'coin amounts must be >= 0' using errcode = '22023';
  end if;
  if p_ref is null or length(btrim(p_ref)) = 0 then
    raise exception 'p_ref is required' using errcode = '22023';
  end if;
  if v_paid = 0 and v_bonus = 0 then
    return jsonb_build_object('ok', true, 'status', 'noop');
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 7));

  if exists (
    select 1 from public.music_coin_ledger
     where user_id = p_user_id and ref in (p_ref || ':paid', p_ref || ':bonus')
  ) then
    select paid_coins, bonus_coins, pass_expires_at into v_wallet
      from public.music_wallets where user_id = p_user_id;
    return jsonb_build_object(
      'ok', true,
      'status', 'duplicate',
      'wallet', jsonb_build_object(
        'paid', coalesce(v_wallet.paid_coins, 0),
        'bonus', coalesce(v_wallet.bonus_coins, 0),
        'passExpiresAt', v_wallet.pass_expires_at
      )
    );
  end if;

  insert into public.music_wallets (user_id)
  values (p_user_id)
  on conflict (user_id) do nothing;

  if v_paid > 0 then
    insert into public.music_coin_ledger (user_id, bucket, amount, reason, ref)
    values (p_user_id, 'paid', v_paid, p_reason, p_ref || ':paid');
  end if;
  if v_bonus > 0 then
    insert into public.music_coin_ledger (user_id, bucket, amount, reason, ref)
    values (p_user_id, 'bonus', v_bonus, p_reason, p_ref || ':bonus');
  end if;

  update public.music_wallets
     set paid_coins = paid_coins + v_paid,
         bonus_coins = bonus_coins + v_bonus,
         updated_at = now()
   where user_id = p_user_id
  returning paid_coins, bonus_coins, pass_expires_at into v_wallet;

  return jsonb_build_object(
    'ok', true,
    'status', 'granted',
    'wallet', jsonb_build_object(
      'paid', v_wallet.paid_coins,
      'bonus', v_wallet.bonus_coins,
      'passExpiresAt', v_wallet.pass_expires_at
    )
  );
end;
$$;

revoke all on function public.music_grant_coins(uuid, integer, integer, text, text) from public;
revoke all on function public.music_grant_coins(uuid, integer, integer, text, text) from anon;
revoke all on function public.music_grant_coins(uuid, integer, integer, text, text) from authenticated;
grant execute on function public.music_grant_coins(uuid, integer, integer, text, text) to service_role;

-- ---------------------------------------------------------------------------
-- music_grant_pass — extend the all-access pass by p_days (idempotent on p_ref)
-- ---------------------------------------------------------------------------
create or replace function public.music_grant_pass(
  p_user_id uuid,
  p_days integer,
  p_reason text,
  p_ref text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_expires timestamptz;
begin
  if p_user_id is null then
    raise exception 'p_user_id is required' using errcode = '22004';
  end if;
  if p_days is null or p_days <= 0 then
    raise exception 'p_days must be > 0' using errcode = '22023';
  end if;
  if p_ref is null or length(btrim(p_ref)) = 0 then
    raise exception 'p_ref is required' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 7));

  if exists (
    select 1 from public.music_pass_grants
     where user_id = p_user_id and ref = p_ref
  ) then
    select pass_expires_at into v_expires from public.music_wallets where user_id = p_user_id;
    return jsonb_build_object('ok', true, 'status', 'duplicate', 'passExpiresAt', v_expires);
  end if;

  insert into public.music_wallets (user_id)
  values (p_user_id)
  on conflict (user_id) do nothing;

  update public.music_wallets
     set pass_expires_at = greatest(coalesce(pass_expires_at, now()), now()) + make_interval(days => p_days),
         updated_at = now()
   where user_id = p_user_id
  returning pass_expires_at into v_expires;

  insert into public.music_pass_grants (user_id, days, reason, ref)
  values (p_user_id, p_days, p_reason, p_ref);

  return jsonb_build_object('ok', true, 'status', 'granted', 'passExpiresAt', v_expires);
end;
$$;

revoke all on function public.music_grant_pass(uuid, integer, text, text) from public;
revoke all on function public.music_grant_pass(uuid, integer, text, text) from anon;
revoke all on function public.music_grant_pass(uuid, integer, text, text) from authenticated;
grant execute on function public.music_grant_pass(uuid, integer, text, text) to service_role;

-- ---------------------------------------------------------------------------
-- music_unlock_track — unlock one track: active pass → free, coins otherwise
-- (bonus coins are spent first, then paid coins)
-- ---------------------------------------------------------------------------
create or replace function public.music_unlock_track(
  p_user_id uuid,
  p_track_id text,
  p_cost integer,
  p_free boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_wallet record;
  v_cost integer := greatest(coalesce(p_cost, 0), 0);
  v_bonus_use integer;
  v_paid_use integer;
  v_pass boolean;
begin
  if p_user_id is null then
    raise exception 'p_user_id is required' using errcode = '22004';
  end if;
  if p_track_id is null or length(btrim(p_track_id)) = 0 then
    raise exception 'p_track_id is required' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 7));

  insert into public.music_wallets (user_id)
  values (p_user_id)
  on conflict (user_id) do nothing;

  select paid_coins, bonus_coins, pass_expires_at
    into v_wallet
    from public.music_wallets
   where user_id = p_user_id
     for update;

  if coalesce(p_free, false) then
    insert into public.music_unlocks (user_id, track_id, unlocked_via, cost)
    values (p_user_id, p_track_id, 'free', 0)
    on conflict (user_id, track_id) do nothing;
    return jsonb_build_object(
      'ok', true, 'status', 'free', 'cost', 0,
      'wallet', jsonb_build_object('paid', v_wallet.paid_coins, 'bonus', v_wallet.bonus_coins, 'passExpiresAt', v_wallet.pass_expires_at)
    );
  end if;

  if exists (
    select 1 from public.music_unlocks
     where user_id = p_user_id and track_id = p_track_id
  ) then
    return jsonb_build_object(
      'ok', true, 'status', 'already', 'cost', 0,
      'wallet', jsonb_build_object('paid', v_wallet.paid_coins, 'bonus', v_wallet.bonus_coins, 'passExpiresAt', v_wallet.pass_expires_at)
    );
  end if;

  v_pass := v_wallet.pass_expires_at is not null and v_wallet.pass_expires_at > now();
  if v_pass then
    insert into public.music_unlocks (user_id, track_id, unlocked_via, cost)
    values (p_user_id, p_track_id, 'pass', 0)
    on conflict (user_id, track_id) do nothing;
    return jsonb_build_object(
      'ok', true, 'status', 'pass', 'cost', 0,
      'wallet', jsonb_build_object('paid', v_wallet.paid_coins, 'bonus', v_wallet.bonus_coins, 'passExpiresAt', v_wallet.pass_expires_at)
    );
  end if;

  if v_cost < 1 then
    return jsonb_build_object('ok', false, 'status', 'invalid_cost', 'cost', v_cost);
  end if;

  if (v_wallet.paid_coins + v_wallet.bonus_coins) < v_cost then
    return jsonb_build_object(
      'ok', false, 'status', 'insufficient_coins', 'cost', v_cost,
      'wallet', jsonb_build_object('paid', v_wallet.paid_coins, 'bonus', v_wallet.bonus_coins, 'passExpiresAt', v_wallet.pass_expires_at)
    );
  end if;

  v_bonus_use := least(v_wallet.bonus_coins, v_cost);
  v_paid_use := v_cost - v_bonus_use;

  if v_bonus_use > 0 then
    insert into public.music_coin_ledger (user_id, bucket, amount, reason, ref)
    values (p_user_id, 'bonus', -v_bonus_use, 'unlock:' || p_track_id, 'unlock:' || p_track_id || ':bonus');
  end if;
  if v_paid_use > 0 then
    insert into public.music_coin_ledger (user_id, bucket, amount, reason, ref)
    values (p_user_id, 'paid', -v_paid_use, 'unlock:' || p_track_id, 'unlock:' || p_track_id || ':paid');
  end if;

  update public.music_wallets
     set bonus_coins = bonus_coins - v_bonus_use,
         paid_coins = paid_coins - v_paid_use,
         updated_at = now()
   where user_id = p_user_id
  returning paid_coins, bonus_coins, pass_expires_at into v_wallet;

  insert into public.music_unlocks (user_id, track_id, unlocked_via, cost)
  values (p_user_id, p_track_id, 'coins', v_cost)
  on conflict (user_id, track_id) do nothing;

  return jsonb_build_object(
    'ok', true, 'status', 'unlocked', 'cost', v_cost,
    'wallet', jsonb_build_object('paid', v_wallet.paid_coins, 'bonus', v_wallet.bonus_coins, 'passExpiresAt', v_wallet.pass_expires_at)
  );
end;
$$;

revoke all on function public.music_unlock_track(uuid, text, integer, boolean) from public;
revoke all on function public.music_unlock_track(uuid, text, integer, boolean) from anon;
revoke all on function public.music_unlock_track(uuid, text, integer, boolean) from authenticated;
grant execute on function public.music_unlock_track(uuid, text, integer, boolean) to service_role;

-- ---------------------------------------------------------------------------
-- music_log_download — append one download row (license use record)
-- ---------------------------------------------------------------------------
create or replace function public.music_log_download(
  p_user_id uuid,
  p_track_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if p_user_id is null or p_track_id is null then
    raise exception 'p_user_id and p_track_id are required' using errcode = '22004';
  end if;
  insert into public.music_downloads (user_id, track_id)
  values (p_user_id, p_track_id);
  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.music_log_download(uuid, text) from public;
revoke all on function public.music_log_download(uuid, text) from anon;
revoke all on function public.music_log_download(uuid, text) from authenticated;
grant execute on function public.music_log_download(uuid, text) to service_role;
