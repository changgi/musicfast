-- 0002_music_tracks.sql — MusicFast full catalog (1,100+ tracks) in Supabase
--
-- The catalog is generated from every AiM source on disk (aimchart-1000 ·
-- aimchart-100 · kayo · christmas-eve · christmas-series · tunee) and is
-- mirrored here so the full 1,100-track catalog is queryable/searchable in
-- SQL. The app's build-time catalog (src/data/catalog.json) is produced from
-- the same pipeline (deliverables/musicfast/_work/bulk/build_catalog.py).
--
-- Storage layout (project oxmahiukcsptjjrufuaz):
--   musicfast-audio     (private)  audio/<id>.mp3       — full MP3, signed URL only
--   musicfast-covers    (public)   covers/<id>.jpg      — 640×640 JPEG cover
--   musicfast-previews  (public)   previews/<id>.mp3    — 42 s preview clip
--
-- Track ids of the original 24 demo tracks are preserved
-- (e.g. 0001-saebyeok-du-siui-piano) so music_unlocks / music_downloads rows
-- keep pointing at the same songs.

create table if not exists public.music_tracks (
  id text primary key,
  no text not null,
  series text not null,
  series_label text not null,
  volume smallint,
  sort_order integer not null,
  title text not null,
  artist text not null default 'AiM',
  genre text not null default '',
  genre_label text not null default '',
  categories jsonb not null default '[]'::jsonb,
  vocal text not null default '',
  duration_sec integer not null default 0,
  accent text not null default '#8296d2',
  description text not null default '',
  lyrics text not null default '',
  lrc text not null default '',
  hashtags jsonb not null default '[]'::jsonb,
  free boolean not null default false,
  coin_price integer not null default 30,
  chart_rank integer,
  audio_storage_path text not null,
  preview_storage_path text not null,
  cover_storage_path text not null,
  cover_url text not null,
  preview_url text not null,
  search_text text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists music_tracks_series_order_idx on public.music_tracks (series, sort_order);
create index if not exists music_tracks_volume_idx on public.music_tracks (volume);
create index if not exists music_tracks_genre_idx on public.music_tracks (genre);
create index if not exists music_tracks_free_idx on public.music_tracks (free);
create index if not exists music_tracks_chart_rank_idx on public.music_tracks (chart_rank) where chart_rank is not null;
create index if not exists music_tracks_search_tsv_idx
  on public.music_tracks using gin (to_tsvector('simple', search_text));

alter table public.music_tracks enable row level security;

drop policy if exists "music_tracks_select_all" on public.music_tracks;
create policy "music_tracks_select_all"
  on public.music_tracks for select
  to anon, authenticated
  using (true);

revoke insert, update, delete, truncate on public.music_tracks from anon, authenticated;
grant select on public.music_tracks to anon, authenticated;

-- kept current by the content pipeline (service role upsert)
create or replace function public.music_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists music_tracks_touch_updated_at on public.music_tracks;
create trigger music_tracks_touch_updated_at
  before update on public.music_tracks
  for each row execute function public.music_touch_updated_at();
