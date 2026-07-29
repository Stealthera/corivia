# Corivia — end-to-end platform

Register → login → profile → browse jobs → apply → employer sees application
→ shortlist → candidate sees status. All backed by Supabase.

## Architecture rule
No component talks to Supabase directly. **Every** database call goes through
`src/lib/db.js`. Components import functions from there and nothing else.

```
src/
  main.jsx        session gate (logged out -> Auth, logged in -> App)
  Auth.jsx        register + login
  App.jsx         candidate + employer dashboards (all data via db.js)
  lib/supabase.js the single Supabase client
  lib/db.js       THE ONLY FILE THAT TOUCHES SUPABASE
```

## ONE-TIME SETUP

### 1. Get your anon key
Supabase → Project Settings → API → copy the **anon public** key.
(Project URL is already filled in: https://okefogwkbslnoqdzjuzi.supabase.co)

### 2. Local env
```bash
cp .env.example .env
# open .env and paste your anon key
npm install
npm run dev          # http://localhost:5173
```

### 3. Turn OFF email confirmation (required, one click)
Supabase → Authentication → Sign In / Providers → Email →
turn **OFF "Confirm email"** → Save.
Without this a new signup cannot log in immediately and registration appears to hang.

### 4. Push to GitHub  (do this once — it ends all manual file uploading)
```bash
git init
git add .
git commit -m "Corivia: end-to-end platform"
git branch -M main
git remote add origin https://github.com/<your-username>/corivia.git
git push -u origin main
```
Create the empty repo first at https://github.com/new (name it `corivia`, do NOT
add a README/gitignore — this project already has them).

### 5. Connect Vercel to the repo (this is the auto-sync)
1. vercel.com → **Add New… → Project** → Import your `corivia` repo.
2. Framework preset: **Vite** (auto-detected).
3. Expand **Environment Variables** and add BOTH:
   - `VITE_SUPABASE_URL`  = https://okefogwkbslnoqdzjuzi.supabase.co
   - `VITE_SUPABASE_ANON_KEY` = your anon public key
4. Deploy.

**From now on:** `git add . && git commit -m "..." && git push` →
Vercel rebuilds and redeploys automatically. No more uploading files by hand.

## TEST THE FULL PIPELINE
1. Register as **Hospital / employer** → Job posts → Post a role.
2. Log out. Register as **Nurse / worker** → Jobs for me → the role is there → Apply.
3. Log out. Log back in as the employer → Applicants → the nurse is listed → **Shortlist**.
4. Log out. Log back in as the nurse → Applications → status now reads **Shortlisted**.

If step 4 shows "Shortlisted", the end-to-end pipeline works.

## ADMIN / OWNER CONSOLE

Registration only creates nurse or hospital accounts. To make yourself owner:

1. Register a **new** account in the app (any role, e.g. `owner@corivia.com`).
   Don't use your existing test accounts — you'd lose that test data.
2. In Supabase -> SQL Editor, run one line:
   ```sql
   select public.promote_to_admin('owner@corivia.com');
   ```
3. Log out, log back in -> you land in the **Operator console**.

The console gives you: platform KPIs, a pipeline-stage breakdown, a verification
queue (verify Aadhaar / approve council registration / clear police check), a
hospital approval list, and read-only views of all jobs and applications.

**These verification actions are not cosmetic** — they write to the database and
directly change what each candidate qualifies for in the eligibility engine.

## ROUTING (new)
```
Not logged in : Landing (public site) -> "Get started"/"Log in" -> Auth
Logged in     : candidate -> nurse dashboard
                employer  -> hospital dashboard
                admin     -> operator console
```

## SECURITY (v4 — now enforced)

Row Level Security is **ON** for all tables, plus Storage policies.
Verified by impersonating each role:

| Viewer | Sees |
|---|---|
| Candidate | only their own record, their own applications |
| Employer  | only candidates who applied to their roles |
| Anonymous | **nothing** — `permission denied` |

The anon key in your JS bundle is now safe to expose: it grants nothing
without a valid login. **Do not disable RLS again.**

Documents live in a **private** Storage bucket at `{user_id}/{file}`.
Links are signed and expire in 5 minutes. Max 10 MB, JPG/PNG/PDF only.

## Before inviting users — 3 Supabase settings
1. **Authentication → URL Configuration → Site URL** = your Vercel URL
   (password-reset links break without this).
2. **Authentication → Email** → keep "Confirm email" OFF for the invited
   pilot, ON before public launch.
3. **Project → Settings → Add a paid plan or accept pausing** — free projects
   pause after ~1 week idle and your app will show connection errors.

## v5 — added
- **Notifications** — bell + unread badge. Fired server-side by DB triggers:
  employers on new applications, candidates on status changes. Works across devices.
- **Invite-code signup** — registration now requires a code. Manage in Supabase:
  `select * from public.invite_codes;` — seeded codes: CORIVIA-NURSE,
  CORIVIA-HOSPITAL, CORIVIA2026. Change `uses_left` to control volume.
- **Job search & filters** — candidates can search + filter by state + "eligible only".
- **Reject / withdraw**, profile editing, password reset, error boundary, mobile
  layout (from v4).

## Deliberately NOT built (and why)
- Interview scheduling, calendar sync, video — no demand at pilot scale; add when a
  recruiter asks.
- Analytics dashboards — you have <5 users; there is nothing to analyse yet.
- Bulk actions, saved searches, advanced matching — premature at <100 candidates.
- Email/SMS delivery of notifications — needs a provider (Resend/MSG91). In-app first;
  add delivery once people are actually returning.

## Original list continues below
### Not built yet (deliberately)
Payments, messaging, document upload, security policies (RLS is currently OFF
for prototype speed — **must be enabled before promotion / real users**).
