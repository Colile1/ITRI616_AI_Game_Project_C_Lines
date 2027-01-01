# Plan 006: optional accounts, if they become necessary

Written 1 January 2027. **Not started, on purpose.** Prices and rules below were checked on that date; check them again before starting.

## When to start

Start when at least one of these is true. Until then [moving progress by link](005-move-my-progress.md) is enough.

| Sign | Measured by |
|---|---|
| Players ask for the same progress on all devices | At least 10 different people ask |
| A feature needs to know who somebody is | Live games, rankings or friend lists are chosen as the next plan |
| A customer, such as a school or company, requires it | A written request |

## What stays true

- Playing never needs an account. Signing in only adds syncing.
- The game keeps working without a connection. The device's copy is the working copy and the server holds another.
- No passwords are stored or seen by this project.
- Each person can reach only their own row, and the database enforces that, not the page.

## Choice of service

| Option | For | Against |
|---|---|---|
| **Supabase (preferred)** | Ready-made sign-in. Ordinary PostgreSQL, so the data can move elsewhere. Access rules are SQL that can be tested | The free plan pauses after a week without use and has no backups. A serious launch needs Pro, from $25 a month |
| Firebase | Large free plan, no pausing known | Own database type, harder to leave |
| Own server | Full control | Security updates, backups and monitoring become a job |

The free plan covers 50,000 active users a month and 500 MB. One player needs a few kilobytes, so size is not the limit. Pausing is.

## How it would work

1. The page shows "Keep my progress on all devices" on the Your progress page.
2. The person signs in with an emailed link or with Google. No password exists.
3. The page downloads the saved progress, joins it with the device's own by the rules of plan 005, and saves the result in both places.
4. After each finished game or puzzle the page saves again. Without a connection it waits and tries later.
5. "Sign out" leaves the progress on the device. "Delete my account" removes the row and the sign-in.

Two devices saving at once cannot lose anything: the joining rules give the same answer in any order, and a version number makes the slower one join again.

## The database

One table. The progress is the same text that plan 005 puts in a link, so there is one format to test.

```sql
create table public.progress (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  packed     text not null check (length(packed) <= 8000),
  version    integer not null default 1,
  updated_at timestamptz not null default now()
);

alter table public.progress enable row level security;
revoke all on public.progress from anon, authenticated;
grant select, insert, update, delete on public.progress to authenticated;

create policy "read own"   on public.progress for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "add own"    on public.progress for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "change own" on public.progress for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "delete own" on public.progress for delete to authenticated
  using ((select auth.uid()) = user_id);
```

The page holds only the publishable key. The secret key bypasses every rule above and must never be in the page or the repository. Deleting the sign-in itself needs that key, so it runs in one small server function that deletes only the caller.

## What could go wrong

| Risk | Protection |
|---|---|
| One person reads another's progress | The policies above, and an automatic test in which user B tries to read, change and delete user A's row, and a visitor without an account tries the same |
| A forgotten policy on a new table | The test lists every table and fails when one has no protection |
| Somebody else's script steals the sign-in | The site's content security policy allows only its own code and the one service address |
| Sign-in emails used for spam | The service's rate limits, plus a human check on the form |
| Sending links to a wrong address | The link expires, and the page shows the address before sending |
| A made-up record | Possible, because games are played on the device. Harmless for personal progress. Rankings would need games checked on the server |
| The service stops or changes price | Weekly export. Progress also stays on every device |

## Privacy duties

Not legal advice. Have a professional check this step.

| Duty under POPIA, South Africa's privacy law | What it means here |
|---|---|
| Register an Information Officer | For a one-person project, normally the owner. Register before going live |
| Collect as little as possible | Email address and progress. No name, birthday or phone number |
| Say what is kept and why | Update the privacy page before launch |
| Let people see, correct and delete | Download and delete buttons, without needing to write to anyone |
| Report a leak | To the Regulator and the people affected, as soon as reasonably possible |
| Children | Under 18 needs a parent's or guardian's consent, or another legal ground. Simplest: accounts for 18 and older, and everybody else plays without one |
| Data outside South Africa | Allowed under conditions. Choose the region and record the ground for it |

Players in Europe add the GDPR, which has similar duties.

## Steps

| Step | What | Finished when | Rough size |
|---|---|---|---|
| 1 | Check triggers, prices and law again | The decision and its reason are recorded | Small |
| 2 | Test project, table and policies, kept as migration files | The cross-user tests pass in CI | Medium |
| 3 | Sign-in by emailed link, then Google | Works in Chromium, Firefox and Safari's engine | Medium |
| 4 | Syncing with the joining rules of plan 005 | Two browsers, one offline for a while, end with the same numbers | Medium |
| 5 | Download and delete, and the privacy page | Nothing is left in the database after deleting | Small |
| 6 | Security review by someone who did not build it | Findings are fixed | Medium |
| 7 | Ten invited people for two weeks | No lost progress | Waiting time |
| 8 | Paid plan, backups, alarm when it is down | A backup has been restored once as a test | Small |
| 9 | Open to everyone, with a switch to turn it off | Turning it off leaves the game fully playable | Small |

## Undoing it

Turn off the switch. The page returns to saving on the device, where the progress already is. Email everyone a date, then delete the project.

## Left out

Passwords, profile pictures, chat and public names. Each adds duties and risk without helping anyone keep their progress.

## Sources

- [Supabase prices](https://supabase.com/pricing)
- [Supabase row level security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [POPIA, the Information Regulator](https://inforegulator.org.za/popia/) and [section 22 on leaks](https://popia.co.za/section-22-notification-of-security-compromises/)
