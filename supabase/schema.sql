-- ============================================================
-- Cricket Auction Admin — Supabase Schema
-- Run this entire script in your Supabase Dashboard > SQL Editor
-- ============================================================

-- 1. Auction Sets Table (Set 1, Set 2, Batter Set, Bowler Set, AR Set, etc.)
create table if not exists public.auction_sets (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'Batter',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint auction_sets_name_category_key unique (name, category)
);

-- 2. Players Table (Only `name` is required; all other fields are optional)
create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) > 0),
  image_url text,
  image_path text,
  set_id uuid references public.auction_sets(id) on delete set null,
  role text,
  country text,
  is_overseas boolean,
  stats_format text check (stats_format is null or stats_format in ('IPL', 'T20')),
  base_price_lakhs integer check (base_price_lakhs is null or (base_price_lakhs >= 30 and base_price_lakhs <= 200)),
  base_price_label text,

  -- Batting Stats (all optional)
  matches integer,           -- Matches
  runs integer,              -- Runs
  strike_rate numeric(7,2),  -- Strike Rate
  average numeric(7,2),      -- Average

  -- Bowling Stats (all optional)
  wickets integer,           -- Wickets
  economy numeric(6,2),      -- Economy
  best_bowling text,         -- Best (e.g. "4/18")

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes for fast retrieval and unique player names (case-insensitive)
create index if not exists idx_players_set_id on public.players(set_id);
create unique index if not exists idx_players_unique_name
  on public.players (lower(trim(name)));
create index if not exists idx_auction_sets_sort_order on public.auction_sets(sort_order, created_at);

-- Auto-update `updated_at` timestamp
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_players_updated_at on public.players;
create trigger trg_players_updated_at
  before update on public.players
  for each row execute function public.set_updated_at();

-- Convenient view for your auction game (single query with set details)
drop view if exists public.players_with_set;
create view public.players_with_set as
select
  p.*,
  s.name as set_name,
  s.category as set_category,
  s.sort_order as set_sort_order
from public.players p
left join public.auction_sets s on s.id = p.set_id
order by coalesce(s.sort_order, 9999), p.created_at desc;

-- 3. Enable Row Level Security (RLS) with open policies for personal/dev auction setup
-- NOTE: For production public deployments, restrict insert/update/delete to authenticated admins.
alter table public.auction_sets enable row level security;
alter table public.players enable row level security;

drop policy if exists "Allow public read auction_sets" on public.auction_sets;
drop policy if exists "Allow public write auction_sets" on public.auction_sets;
drop policy if exists "Allow public read players" on public.players;
drop policy if exists "Allow public write players" on public.players;

create policy "Allow public read auction_sets"
  on public.auction_sets for select using (true);

create policy "Allow public write auction_sets"
  on public.auction_sets for all using (true) with check (true);

create policy "Allow public read players"
  on public.players for select using (true);

create policy "Allow public write players"
  on public.players for all using (true) with check (true);

-- 4. Storage Bucket for Player Cutout Images (transparent PNGs)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'player-images',
  'player-images',
  true,
  10485760, -- 10 MB
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 10485760,
  allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp'];

drop policy if exists "Public read player images" on storage.objects;
drop policy if exists "Public upload player images" on storage.objects;
drop policy if exists "Public update player images" on storage.objects;
drop policy if exists "Public delete player images" on storage.objects;

create policy "Public read player images"
  on storage.objects for select
  using (bucket_id = 'player-images');

create policy "Public upload player images"
  on storage.objects for insert
  with check (bucket_id = 'player-images');

create policy "Public update player images"
  on storage.objects for update
  using (bucket_id = 'player-images')
  with check (bucket_id = 'player-images');

create policy "Public delete player images"
  on storage.objects for delete
  using (bucket_id = 'player-images');
