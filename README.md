# Expense Tracker

A personal expense tracker for everyday spending and trips. Amounts can be typed and shown in NPR
or INR.

Next.js (App Router), Neon Postgres, Tailwind CSS and [shadcn/ui](https://ui.shadcn.com), deployed on Vercel.

## How it works

- **Sign in with GitHub**, then set a 4-digit PIN. GitHub keeps you signed in for 30 days; the
  PIN is asked for again each time the browser is closed, or when you press Lock.
- Five wrong PINs lock the account for 15 minutes.
- **Overview** shows one month: the total against last month, what is left of its limit, a calendar shaded by
  what each day cost (tap a day for its expenses), the money left in every bank, spending by type, limits by
  type, and your latest trip.
- **Monthly limit**: set it on the overview to see what's left and how much that is per day. It covers all main
  tracker spending, linked trips included, and carries on every month. Past months keep the limit they had.
- **Budget** shows a month the way a budgeting sheet does: income, a plan with what is done, what is left after the
  plan and in hand, card bills, personal spending, savings, investments and money exchanged through other people. It
  only shows for now. Its rows often have no day, so they stay out of the calendar and Expenses.
- **Limits by type** work the same way for a single type, such as Food or Shopping.
- **Expenses** lists everything by day, with search and filters. Tap a line to edit or delete it.
- **Trips** are separate trackers for spending you want to follow in detail. Each has its own banks,
  balances and expenses, and nothing in it touches the main tracker (Overview, Expenses and Banks).
  Link a trip and the main tracker shows it as one line that always equals the trip's total and
  opens its details; main bank balances don't change. New accounts start with a Kathmandu trip, not
  linked. Removing a trip deletes its banks and expenses, after a warning.
- **Banks** hold an initial balance for one tracker, the main one or a trip. Removing one also
  deletes its expenses, after a warning. **Add money** tops a bank up and keeps a dated record; it
  raises the balance and never counts as spending. Cash is a bank too: **Move money** records an ATM
  withdrawal or any move between two banks of the same tracker, which isn't spending either.
- **Adding an expense** suggests names used before and fills in the type each had. **Save and add
  another** keeps the bank and date for the next one.
- **Badges** colour every type and bank. Related types share a colour, and a new bank gets one that the
  fewest banks in its tracker have (`lib/tones.ts`).
- **Money is coloured**: red is spent or overspent, green is there to use. A hidden or zero amount has no
  colour, and the words beside it always say the same.
- **Currency:** Settings, in the account menu, holds your default currency for every device. The
  NPR/INR switch shows the other one until the next unlock. Amounts are stored in NPR and
  converted at Nepal's fixed rate, 1 INR = 1.6 NPR (`lib/constants.ts`). Budget amounts are stored in
  the currency they were typed in, so a month adds up to the paisa.

- **Hide balances**, the eye next to that switch, shows every bank amount as `****` on this device until you
  press it again. Spending stays visible.

## Code layout

- `app/(app)/`: the pages behind the PIN. `app/actions.ts`: every write.
- `lib/data.ts`: every read. Both check the signed-in user in the query itself.
- `components/ui/`: shadcn/ui source, themed by the variables in `app/globals.css`.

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

## Import a budgeting sheet

`scripts/import-budget.mjs` reads a saved `.xlsx` and a map that says which cells hold what
(`scripts/budget/map.example.json`). Keep both files out of this repository.

```sh
node scripts/import-budget.mjs budget.xlsx map.json                         # compares every total, writes nothing
node scripts/import-budget.mjs budget.xlsx map.json --user <login> --write  # stores it, replacing its last import
node scripts/import-budget.mjs --remove <source> --user <login> --write     # takes all of it out again
```

Writing needs `DATABASE_URL`, and the user must have signed in once. It is one transaction, so a run that fails
leaves the last import as it was.
