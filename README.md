# Expense Tracker

A personal expense tracker. It currently has one section, the Kathmandu trip; an overall
tracker is planned on top of the same data.

Next.js (App Router), Neon Postgres, Tailwind CSS, deployed on Vercel. Amounts are in NPR.

## How it works

- **Sign in with GitHub**, then set a 4-digit PIN. GitHub keeps you signed in for 30 days; the
  PIN is asked for again each time the browser is closed, or when you press Lock.
- Five wrong PINs lock the account for 15 minutes.
- **Banks** hold an initial balance. Removing one also deletes its expenses, after a warning.
- **Expenses** belong to a bank and, optionally, a trip (`expenses.trip_id`). An expense with no
  trip is an everyday one, ready for the overall tracker.

## Run it locally

1. Create a [GitHub OAuth app](https://github.com/settings/developers) with the callback URL
   `http://localhost:3000/api/auth/github/callback`.
2. `cp .env.example .env.local` and fill it in.
3. Run:

   ```sh
   npm install
   npm run db:migrate
   npm run dev
   ```

`npm test`, `npm run lint` and `npm run typecheck` check the code.

## Deploy

Import the repository in Vercel and set the variables from `.env.example`. Use a separate GitHub
OAuth app whose callback is `https://<your-domain>/api/auth/github/callback`. GitHub only
redirects to that address, so sign-in does not work on preview URLs. Run `npm run db:migrate`
against the production database whenever `db/schema.sql` changes.

## Forgotten PIN

Clear it in the Neon SQL editor. You'll be asked for a new one at the next visit:

```sql
UPDATE users SET pin_hash = NULL, pin_failed_attempts = 0, pin_locked_until = NULL
WHERE github_login = 'your-username';
```

## Agent toolkit

`.claude/` holds the Claude Code toolkit from [vibe-setup](https://github.com/iprime2/vibe-setup), installed at
project scope with the `pm-lite` and `memory` packs. Its review steps were removed on purpose: `/review`, the
`code-review-and-quality` and `doubt-driven-development` skills, the `code-reviewer` agent, the reviewer fan-out in
`/ship`, and the optional review in `pm-lite`. Re-running `bootstrap.sh` puts them back, so remove them again after
a refresh.
