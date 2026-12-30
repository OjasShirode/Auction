# Auction Desk — Player Uploader & Auto BG Remover

Compact web app to upload auction players (with automatic browser-side background removal), manage auction sets, select base prices (₹30L – ₹2 Cr), enter optional cricket career stats, and store everything in **Supabase** for retrieval inside your auction game.

## Features

- **Player Name only required** — all other fields (image, set, role, base price, and all 12 stats) are optional so debut/uncapped players can be added quickly.
- **Automatic Background Removal** — runs locally in the browser using `@imgly/background-removal` as soon as you pick an image, trims excess transparent margins, shows a checkerboard transparency preview, and offers a **Cutout / Original** toggle.
- **Set Creation & Dropdown** — create sets (`Set 1`, `Set 2`, etc.) with categories (`Batter`, `Bowler`, `AR`, `WK`, `Marquee`, `Uncapped`, or custom). Newly created sets appear immediately in the dropdown and stay selected for rapid bulk entry.
- **Base Price Selector** — one-click pills covering `₹30L`, `₹40L`, `₹50L`, `₹75L`, `₹1 Cr`, `₹1.25 Cr`, `₹1.5 Cr`, `₹2 Cr`.
- **Compact 7-Stat Grid** — Batting: `Matches`, `Runs`, `Strike Rate`, `Average` · Bowling: `Wickets`, `Economy`, `Best`.
- **Live Auction Card Preview** — preview how each cutout & stat line will look in your auction game.
- **Supabase Sync + Local Demo Mode** — works immediately in Local Demo Mode, and syncs live to Supabase once connected via `.env` or the in-app **Connect Supabase** button.
- **Export JSON** — download all players & sets as JSON anytime.

## Setup Supabase

1. Open your Supabase project → **SQL Editor**.
2. Paste and run [`supabase/schema.sql`](./supabase/schema.sql).
   This creates:
   - `public.auction_sets` table
   - `public.players` table
   - `public.players_with_set` view (easy single query for your auction game)
   - `player-images` public storage bucket for transparent player PNG cutouts
3. Copy `.env.example` to `.env` and fill in your credentials (or click **Connect Supabase** in the app header):
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   ```

## Retrieving Players in Your Auction Game

```ts
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Fetch all players with set name & category in auction order
const { data: players } = await supabase
  .from('players_with_set')
  .select('*');
```

## Run Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```
