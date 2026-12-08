# Santa's Workshop Rush

Live Christmas team drawing game (19 players, 3 teams, ~1 hour, 6 rounds). Each team draws one shared picture on a shared canvas. Brushes, colours, guide outlines and stamps are **locked** until the team answers questions correctly - the first correct answer from any teammate unlocks the next item for the whole team. After the timer, everyone votes (not for their own team); the Game Master can override and awards points (5 per round, 10 in the final round).

Stack: Next.js 15, Neon Postgres, Vercel. Same hosting setup as the Halloween game.

## Deploy
1. New GitHub repo, push this folder (never commit `private/` or `.env*`).
2. New Neon database (or branch). In its SQL editor run `sql/schema.sql`.
3. Locally: `npm install`, then `node scripts/seed.mjs`. This creates `private/seed.sql` and `private/PARTICIPANT_PINS.txt`. Run `private/seed.sql` in the Neon SQL editor, hand each player their PIN.
4. New Vercel project from the repo with env vars `DATABASE_URL`, `HOST_PASSWORD`, `SESSION_SECRET` (see `.env.example`; Production + Preview).
5. Open the site, log in as Game Master with `HOST_PASSWORD`.

Tip: log in as a participant in a different browser/profile than the Game Master (one session cookie per browser).

## Run of show
Intro/welcome (Play welcome, props) -> Ready -> Open round (timer starts, default 5 min, adjustable 1-15) -> Voting -> Results -> Award -> Next. Use Reset to start over.

Answer sheet: `HOST_ANSWER_SHEET.md` (host only). The host also sees each team's current question and hint live.
