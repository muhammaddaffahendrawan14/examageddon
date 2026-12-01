# EXAMAGEDDON — 2D School Exam Survival Arcade Game

EXAMAGEDDON is a modular HTML5 Canvas 2D arcade survival game built with plain static HTML5, CSS3, and Vanilla ES Modules JavaScript, featuring original 2D cartoon arcade visual and audio assets.

## Running Locally

Because the game uses ES Modules (`<script type="module">`) and fetches `assets/manifest.json`, serve the project directory with any static HTTP server:

```bash
# Node.js
npx serve .

# Or Python 3
python -m http.server 8080
```

Then open `http://localhost:8080` in your browser.

## Asset Configuration

All visual and audio assets are configured centrally in `assets/manifest.json` and `src/config/assetManifest.js`:

- **Backgrounds:** `assets/images/bg_gameplay.png`, `assets/images/bg_menu.png`
- **Student Character Poses:** `assets/images/player/` (`player_idle.png`, `player_move_left.png`, `player_move_right.png`, `player_catch.png`, `player_hit.png`)
- **Falling Objects:** `assets/images/objects/` (`obj_golden_exam.png`, `obj_pencil.png`, `obj_notebook.png`, `obj_calculator.png`, `obj_study_notes.png`, `obj_perfect_badge.png`, `obj_failed_exam.png`, `obj_homework_stack.png`, `obj_broken_alarm.png`, `obj_red_warning.png`, `obj_unexpected_exam.png`)
- **UI & Life Icons:** `assets/images/ui/` (`ui_life_full.png`, `ui_life_empty.png`, `ui_button_primary.png`, `ui_button_secondary.png`, `ui_score_badge.png`, `ui_gameover_banner.png`)
- **Visual Effects:** `assets/images/fx/` (`fx_sparkle.png`, `fx_hit_burst.png`)
- **Audio:** `assets/audio/` (`bgm.wav`, `catch.wav`, `negative_hit.wav`, `game_over.wav`, `ui_click.wav`)

## Configuring the Online Leaderboard (Supabase)

1. Create a Supabase project at [supabase.com](https://supabase.com).
2. Run this SQL in the Supabase SQL Editor to create the leaderboard table and RLS policies:

```sql
create table public.examageddon_leaderboard (
  id bigint generated always as identity primary key,
  username text not null check (char_length(trim(username)) between 2 and 20),
  score integer not null check (score > 0 and score <= 10000000),
  created_at timestamptz not null default now()
);

alter table public.examageddon_leaderboard enable row level security;

create policy "Allow public leaderboard read"
  on public.examageddon_leaderboard
  for select
  to anon
  using (true);

create policy "Allow public leaderboard insert"
  on public.examageddon_leaderboard
  for insert
  to anon
  with check (
    char_length(trim(username)) between 2 and 20
    and score > 0
    and score <= 10000000
  );
```

3. Open `src/config/supabaseConfig.js` and fill in your project's public `url` and `anonKey`:

```js
export const SUPABASE_CONFIG = {
  url: 'https://YOUR-PROJECT-ID.supabase.co',
  anonKey: 'YOUR-SUPABASE-ANON-KEY',
  table: 'examageddon_leaderboard'
};
```
