# Respiratory 2003 Members: Next.js + Supabase

A members-only study site for the Respiratory System 2003 course, behind email-and-password accounts. (It started as the Cardiovascular System 2002 site; that edition was removed in December 2026.)

- `/signup` and `/login`: validation, clear errors, show/hide password, return to the page you wanted
- `/study`: the full study site (questions, flashcards, exams, notes). **Only signed-in users can open it**
- Progress is saved to your account, so it follows you from phone to laptop
- `/leaderboard`: everyone is on it, ranked by points and shown by nickname only
- `/account`: nickname, level and points. **A nickname is required before the study page opens**
- **Log out** in the navbar and in the study page's top bar

Passwords are never stored by this code: Supabase Auth keeps them hashed. Session cookies are httpOnly (`lib/supabase/cookie-options.ts`).

## 0. Upgrading from the Locomotor version

This version carries the new Cardiovascular System 2002 content. Replace the project files as before (keep `.env.local`). No new SQL is needed. Accounts and nicknames stay, but **points and progress restart for everyone**, because the question ids are new (the server drops ids it does not know).

## 1. Upgrading from the first version (login only)

1. Unzip this one into a **new folder**.
2. Copy your old `.env.local` into it.
3. In Supabase, **SQL Editor → New query**: paste `supabase/migrations/0002_study_progress.sql` and **Run**, then paste `supabase/migrations/0003_leaderboard_for_everyone.sql` and **Run**. (`0001` must have been run before; all three are safe to run twice, and must be run in order.)
4. In the new folder: `npm install`, then `npm run dev`, then open <http://localhost:3000>.

Starting from nothing instead? Create a Supabase project, run `0001_profiles.sql`, `0002_study_progress.sql` and `0003_leaderboard_for_everyone.sql` in that order, copy `.env.example` to `.env.local`, fill in the URL and publishable key, and follow the same steps. In Supabase: **Authentication → URL Configuration**: Site URL `http://localhost:3000`, Redirect URL `http://localhost:3000/auth/confirm`.

## 2. Putting it online (Vercel is the easiest)

The app has to be online for your classmates to use it; right now it only runs on your Mac.

1. Put this folder in a GitHub repository. Make sure the **`private/` folder is included** (it holds the questions) and `.env.local` is **not** (the `.gitignore` already handles that). No GitHub? Running `npx vercel` inside the folder uploads it directly; it skips what `.gitignore` lists.
2. On <https://vercel.com>: **Add New → Project**, pick the repository. Framework: Next.js (detected automatically).
3. Under **Environment Variables** add the same three values as in `.env.local`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `SITE_URL` (your site address, e.g. `https://cerrahpasamed.com`; the older name `NEXT_PUBLIC_SITE_URL` also works). Deploy.
4. In Supabase, **Authentication → URL Configuration**: set **Site URL** to the same address, and add `https://YOUR-ADDRESS/auth/confirm` to **Redirect URLs**.
5. Supabase's built-in email sender is rate-limited (a few emails per hour). If many people sign up, add your own SMTP provider under Authentication settings.

## 3. How the members-only part works

| Path | What it does |
| --- | --- |
| `private/study.html`, `private/data.json`, `private/img/` | The study site: page, questions/cards/notes, and the 6 pictures. This folder is **outside `public/`**, so the web server never hands it out by itself. |
| `app/study/route.ts` | Sends `study.html` to signed-in users. Everyone else gets a redirect to `/login` (from `proxy.ts`) or a 401 (this route checks too). |
| `app/study-files/[...path]/route.ts` | Sends `data.json` and the pictures, to signed-in users only. Only those two kinds of file can be asked for; file names are checked so `../` tricks fail. |
| `public/study-runtime/sync.js` | Runs in the browser before the study page starts. Loads your saved progress, then sends changes to the server a moment after you make them. Shows "Saving… / Saved" in the top bar. |
| `app/api/progress/route.ts` | Reads and saves your progress. The server drops unknown ids, clamps numbers, and works out your points itself. |
| `app/account`, `app/leaderboard`, `app/actions/profile.ts` | Nickname (required), ranking. `app/study/route.ts` sends anyone without a nickname to `/account` first. |
| `supabase/migrations/0002_study_progress.sql`, `0003_leaderboard_for_everyone.sql` | `study_progress` table, nickname rules, the leaderboard function (0003 removes the opt-in switch and lists everyone with a nickname, with 0 points if they have not studied yet). Row-level security: you can only read and write your own progress, and a nickname can be changed but never removed. |
| `lib/study/progress.ts` | The points formula and the progress checks (pure code, unit-tested). |

### Two devices

Every save says which version of your progress it was based on. If another device saved first, the second save is **refused** and the top bar says "This account was updated on another device" with a **Reload** button, so one device can never silently overwrite the other. Practical advice: use one device at a time, and press Reload if you see that message. Changes made on the stale device while the clash was happening are not kept.

If you study offline, the progress stays on that device and is sent next time you open the site online. If another device saved in the meantime, that newer save wins and the top bar tells you so.

### The leaderboard

- Everyone is on it. Each account must choose a nickname (3 to 24 characters, no `@`, unique) before the study page opens; existing accounts are asked on their next visit. Other people see only the nickname and the points, never the email. Anyone who has not chosen a nickname yet is simply not listed.
- **Points come from the browser, so a technically skilled classmate could fake them.** The server limits what is possible (it only accepts real question ids and recomputes the total, so nobody can invent more points than the question bank can give), but it cannot prove someone really answered a question. That is fine for friends, not for a prize.
- Points use the same formula as the study page: 10 per correct question (15 for hard ones), 5 per correct exam answer plus 100 for 80% or more, 3 per flashcard marked "Got it".

### Who can get in

**Anyone who signs up can read the questions.** There is no invite code. If you want to limit it to your class, tell me and I will add an invite code or an allow-list of email addresses (a small change in `app/actions/auth.ts`).

### Changing the study content

`private/` is a generated copy of the study site. When the questions or the design change, ask for a fresh `private/` folder and replace the old one; nothing else in the project needs to change. Your Design-type page with the public version is unaffected by this app.

### Password rules and protecting more pages

At least 8 characters, one letter, one number, at most 72 bytes. Change them in `lib/validation.ts`, and set the same minimum in Supabase's email sign-in settings.

Everything is protected by default (`proxy.ts`). To make a page public, add its path to `PUBLIC_PATHS` in `lib/supabase/proxy.ts`. A new protected page should start with `const user = await requireUser();`.

## 4. Before you share it widely

- `SITE_URL` and Supabase's Site URL / Redirect URLs must be your real address (step 2).
- Consider turning on CAPTCHA (Supabase → Authentication → Attack protection) to slow down bots.
- Never put the `service_role` / secret key in this project or in any `NEXT_PUBLIC_` variable.
- The study page loads its React runtime from jsDelivr and fonts from Google Fonts, so it needs internet access to those two.
- Next.js 15 or older: rename `proxy.ts` to `middleware.ts` and the function `proxy` to `middleware`.

## 5. Tests

```bash
npm test            # 34 unit tests (Node 22.6+): validation, redirects, errors, nicknames, points, file access
npm run typecheck
```

## What was verified, and what was not

This was written in a workspace with no access to the npm registry, so **`npm install`, `next build` and the Next.js pages have not been run by me.** What was checked:

- **Unit tests** pass: validation, redirect safety, error messages, nicknames, the points formula and progress checks, and the private-file reader (including `../` attacks) running against the real `private/` folder.
- **SQL:** all three migrations were run on a real PostgreSQL 16 (fresh, upgrading from the first version, and run twice) with checks that people see and edit only their own rows, that the leaderboard lists every account with a nickname (and no one without), that a nickname can be changed but not removed, and that email-derived names are cleared.
- **Study page in a real browser** (Chromium), against a stand-in server that serves the same `private/` files and runs the same progress-checking code as the real routes, with an in-memory table in place of Supabase. 47 checks, all passing: signed-out visitors are refused, all pictures load, points on the page equal the points the server computes (including the 80% exam bonus), a second device receives the progress, a different account on the same browser never sees the first one's progress, the two-device clash is refused with a Reload button, server errors and an unreachable server are handled and recover, and logout works. The earlier regression scripts for the study page itself were also run against the members version and gave the same results, apart from the top bar making the page 42 px taller and one scenario (a new browser holding old local progress, signing in to an account that already has saved progress) where the saved copy wins, by design.
- **TypeScript** was compiled against stand-in type definitions for React, Next.js and Supabase. That catches mistakes in this project's own logic, not mismatches with the real libraries.

**Not checked:** the real Next.js routes and pages (`app/**`, including the nickname step before the study page), the real Supabase login and row-level security through the Supabase client, the confirmation-email flow, and anything on Vercel. If `npm run dev` or `npm run build` reports an error, it is most likely a small version mismatch; send me the message and I will fix it.
