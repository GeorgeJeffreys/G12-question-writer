# G12++ Question Writer (MVP)

A throwaway v1 web app for **Alsama** to coordinate freelance question writers for
the **G12++** exam.

The core loop: an **admin** creates *items* (specs for needed questions), assigns
each to a **freelancer**, the freelancer uploads a written question (PDF/Word), the
admin reviews and either returns it with comments or approves it. Approved questions
land in a searchable **question bank**.

> This is a deliberately simple MVP — working software over abstraction. It will be
> rebuilt later.

## Stack

- **Next.js** (App Router, TypeScript)
- **Supabase** — Postgres, Auth, Storage, Row Level Security
- **Tailwind CSS**
- Deployable to **Vercel**
- `@supabase/ssr` for auth/session handling

## Roles

- **admin** (one) — full access: create/edit/delete items, assign, review, search the bank.
- **freelancer** (many) — sees only items assigned to them, uploads submissions, sees
  review comments, re-uploads.

Everything is enforced with **Supabase RLS** (see the migration), not just the UI.

---

## 1. Create a Supabase project

1. Create a project at [supabase.com](https://supabase.com).
2. From **Project Settings → API**, copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role** key → `SUPABASE_SERVICE_ROLE_KEY` (local/seed only — see below)

### Turn OFF email confirmation (recommended for the MVP)

So you can sign up and use the app immediately:

- **Authentication → Sign In / Providers → Email** → turn **"Confirm email"** OFF.

(If you leave it on, new users must click a confirmation link before signing in. This
app does not build an email-confirmation callback flow.)

## 2. Run the migration

Run the migrations in `supabase/migrations/` **in order**:

1. `0001_init.sql` — schema, enums, RLS policies, triggers, storage bucket.
2. `0002_messages.sql` — the per-item admin ⇄ writer conversation table + RLS.

Easiest path — **SQL Editor**:

1. Open your project's **SQL Editor**.
2. Paste the contents of `0001_init.sql` and run it, then do the same for `0002_messages.sql`.

Or with the **Supabase CLI** (if you've linked the project):

```bash
supabase db push
```

This also creates a private Storage bucket named **`submissions`** with policies so a
freelancer can read/write only their own files and the admin can read all.

## 3. Configure env vars

```bash
cp .env.example .env
```

Fill in `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and (for the seed
only) `SUPABASE_SERVICE_ROLE_KEY`.

> **Security:** `SUPABASE_SERVICE_ROLE_KEY` bypasses RLS. It is used **only** by the
> local seed script and is never imported into any client/server component or deployed
> to Vercel. Keep `.env` out of git (it's gitignored).

## 4. Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. Sign up — new accounts default to **freelancer**.

### Promote yourself to admin

After signing up with the account you want as admin, run this in the Supabase **SQL
Editor** (replace the email):

```sql
update profiles set role = 'admin' where email = 'you@example.com';
```

Sign out and back in; you'll land in the admin area.

## 5. Seed sample data (optional but handy)

```bash
npm run seed
```

This inserts a few skills, ensures a **demo freelancer** account exists
(`writer@example.com` / `password123`), and adds a couple of sample items (one
assigned to the demo writer, one left as a draft). Run it **after** promoting your
admin account so the sample items are attributed to you.

You can then sign in as `writer@example.com` to see the freelancer side, and as your
admin account to review.

## 6. Deploy to Vercel

1. Push this repo to GitHub and import it into [Vercel](https://vercel.com).
2. Add environment variables in **Vercel → Project → Settings → Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **Do NOT** add `SUPABASE_SERVICE_ROLE_KEY` — it's not needed at runtime.
3. Deploy. (Run the migration against your Supabase project as in step 2 if you
   haven't already.)

---

## Status flow

```
draft → assigned → submitted → (returned → submitted)* → approved
```

- Admin creates an item (**draft**); assigning a freelancer makes it **assigned**.
- Freelancer uploads → **submitted**.
- Admin reviews: **approve** → **approved** (a row is inserted into the question bank);
  **return** → **returned**, with comments.
- A returned item lets the freelancer upload a new version → back to **submitted**.

### How the status rules are enforced (notes for reviewers)

- Clients have **no privilege to write `items.status`** (column-level `GRANT`s exclude
  it) and **no write path to `questions`** at all.
- Status transitions and the question-bank insert happen only inside `SECURITY DEFINER`
  database triggers (`handle_item_status`, `after_new_submission`, `handle_review`).
- A freelancer's only write is **inserting a submission** for an item assigned to them
  that is in `assigned`/`returned`.

## Project structure

```
supabase/
  migrations/0001_init.sql   schema + enums + RLS + privileges + triggers + storage
  migrations/0002_messages.sql  per-item conversation table + RLS
  seed.ts                    local seed (service role)
src/
  app/
    login, signup, auth/     email auth
    admin/                   items (list/new/[id]/edit), bank, writers
    freelancer/              my items, item detail + upload
    messages/                sendMessage server action (conversation)
  components/                Sidebar, PageHeader, StatusBadge, Icon, Avatar,
                             ItemForm, Conversation, SubmissionViewer
  lib/supabase/              client (browser), server (SSR), admin (seed), types
  lib/format.ts              date / query-string helpers
middleware.ts                session refresh + route protection
```

## UI

The interface follows a design handoff from Claude Design: a sidebar + topbar
shell, dot status-pills, status count cards, panels, and a conversation thread
on each item. Admin reviews can preview submitted PDFs inline; Word files
download. Light theme only.
