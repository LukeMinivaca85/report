# Lukintosh SpeakUp

Serious, privacy-preserving misconduct reporting platform for `speakup.lukintosh.com`.

This build intentionally uses **no Next.js**. It is a Vite + React + TypeScript + Tailwind application served by a Cloudflare Worker. The Worker owns all sensitive API operations and talks to Supabase for database, auth and private evidence storage.

## Safety model

- Anonymous reporting is supported.
- Case IDs are random and non-sequential.
- Access keys are generated once, shown once, and stored only as salted hashes with an application pepper.
- The frontend never receives or imports the Supabase `service_role` key.
- Report text is not written to ordinary logs.
- Reporter messages and internal notes are separate tables and UI sections.
- Child safety concerns and immediate danger are visually escalated and stored as `CRITICAL` for human assessment.
- Reports are treated as allegations, not determinations of guilt.
- No marketing analytics, advertising trackers or pixels are included.

## Environment variables

Frontend build variables:

```bash
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
```

For local Vite development, copy `.env.example` to `.env` and fill only the two `VITE_` values. These are browser-visible and must never include the service role key.

Cloudflare Worker secrets:

```bash
wrangler secret put SUPABASE_URL
wrangler secret put SUPABASE_ANON_KEY
wrangler secret put SUPABASE_SERVICE_ROLE_KEY
wrangler secret put ACCESS_KEY_PEPPER
wrangler secret put ALLOWED_ORIGIN
```

Use `ALLOWED_ORIGIN=https://speakup.lukintosh.com` in production.

For local Worker development, copy `.dev.vars.example` to `.dev.vars`. Do not commit `.env` or `.dev.vars`.

## Supabase setup

1. Create a Supabase project.
2. Apply the migration:

```bash
supabase db push
```

or paste `supabase/migrations/202608080001_lukintosh_speakup.sql` into a controlled SQL migration flow.

3. Create admin users in Supabase Auth.
4. Insert authorized SpeakUp roles:

```sql
insert into admin_users (user_id, role)
values ('AUTH_USER_UUID', 'Administrator');
```

Roles:

- `Investigator`
- `Safeguarding Officer`
- `Compliance Officer`
- `Administrator`

## Local development

```bash
npm install
npm run dev
```

For Worker API testing:

```bash
npm run build
npm run worker:dev
```

## Validation

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

## Deploy to Cloudflare

Set secrets first, then deploy:

```bash
npm run deploy
```

Or use the guarded deploy helper:

```bash
bash scripts/deploy-cloudflare.sh
```

`wrangler.jsonc` is configured for the custom domain `speakup.lukintosh.com`. The domain must exist in the Cloudflare account and DNS must be delegated/configured for Cloudflare to attach the route.

## GitHub

Target repository:

```text
LukeMinivaca85/report
```

Publish flow without GitHub CLI:

1. Create the empty repository `LukeMinivaca85/report` in GitHub without adding a README, license or `.gitignore`.
2. Push the local `main` branch:

```bash
git push -u origin main
```

If SSH is not configured, switch the remote to HTTPS:

```bash
git remote set-url origin https://github.com/LukeMinivaca85/report.git
git push -u origin main
```
