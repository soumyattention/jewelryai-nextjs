# JewelryAI — ring designer, jeweler accounts, lead capture

A free multi-tenant ring configurator. A jeweler signs up, curates their own
version of the form, and gets a link. Their customers design a ring on it; the
jeweler gets the lead in their inbox with a photorealistic render.

**The product is free.** There is no billing, no plan, and no pricing UI
anywhere. The limits in §Fair-use exist to stop abuse and are never presented as
something to upgrade past.

## Where things live

```
src/app/(rc)/                    every route in this product, one shared layout
  ringbuilder/                   marketing page for jewelers
  login/  onboarding/            unified JewelryAI account
  app/                           dashboard: overview, leads, builder, settings
  d/[slug]/  embed/[slug]/       the public configurator
  r/[shareId]/                   public share page
src/app/api/                     generate, events, leads, upload, qr, cron, public/form
src/app/auth/callback/           magic-link and OAuth landing
src/lib/supabase/                browser / server / service clients + DB types
src/lib/ringbuilder/             config schema, hashing, form config, imagegen, quota
src/components/ringbuilder/      wizard, builder, dashboard, marketing
src/emails/                      the lead email
supabase/migrations/             schema, RLS, storage, isolation test notes
```

Two files outside this product were touched: `tailwind.config.ts` (the `rb-*`
tokens) and `src/proxy.ts` (see *Two auth systems* below).

## Accounts

`jewelers` is the **JewelryAI account row** — one business per login — not a
ring-builder-specific record. Future products read the same row rather than
inventing their own account model. Auth is Supabase: magic link and Google, no
passwords.

### Two auth systems, on purpose

`/suite` still runs on Clerk with its own Neon tables and Dodo billing. It is
live and paid, so this upgrade did not migrate it. `src/proxy.ts` dispatches by
path — Clerk owns `/suite` and `/api/suite`, Supabase owns `/app`,
`/onboarding` and the lead APIs — and the matchers are disjoint, so neither sees
the other's requests. To unify later: move `suite_users.clerk_user_id` to
`auth.users.id`, then delete the Clerk branch from `proxy.ts`.

## Tenant isolation

**RLS is the boundary, not application filtering.** Every tenant table has RLS
on, and policies key off `current_jeweler_id()`, which resolves the caller's
jeweler from their JWT. Dashboard queries filter by jeweler for clarity; even
with no `where` clause they would return only the caller's rows.

The service role bypasses RLS and is used in exactly three places, all of them
requests with no signed-in user: the public configurator reading a form by slug,
`/api/generate`, and the digest cron. `src/lib/supabase/service.ts` imports
`server-only`, so importing it from a client component is a build error.

### Verifying it yourself

`supabase/migrations/0004_rls_test.sql` is a comment block with the exact SQL.
The short version, in the Supabase SQL editor:

```sql
begin;
select set_config('request.jwt.claims',
  json_build_object('sub','<USER_A_ID>','role','authenticated')::text, true);
set local role authenticated;

select count(*) from leads;        -- only A's leads
select count(*) from jewelers;     -- exactly 1
update leads set status = 'closed_won'
  where jeweler_id = '<B_JEWELER_ID>';   -- UPDATE 0
rollback;
```

This was run against the live project during the build: account A saw 1 of 2
leads, 0 of B's, and every cross-tenant update, delete and insert affected 0
rows. Anonymous saw 0 rows in every tenant table.

And the key never reaches the browser:

```bash
npm run build && grep -r "service_role\|SUPABASE_SERVICE_ROLE_KEY" .next/static/
# prints nothing; the anon key appearing there is expected and safe
```

## Setup

The Supabase project is already created: **`jewelryai-platform`**
(`cyayyiomlwhcliuukwdm`, region ap-south-1). All four migrations are applied.

```bash
npm install
# .env.local already has the URL and anon key. Add the rest:
#   SUPABASE_SERVICE_ROLE_KEY  — dashboard > Project Settings > API > service_role
#   GEMINI_API_KEY, GEMINI_IMAGE_MODEL
#   RESEND_API_KEY
#   CRON_SECRET
npm run dev          # http://localhost:3000/ringbuilder
```

Optional demo tenant (needs the service role key):

```bash
npm run ringbuilder:seed     # creates /d/demo with a full default form
```

### Auth providers

In the Supabase dashboard, **Authentication > URL Configuration**:

- Site URL: `https://jewelryai.app` (or `http://localhost:3000` locally)
- Redirect URLs: add `https://jewelryai.app/auth/callback` and
  `http://localhost:3000/auth/callback`

Then **Authentication > Providers > Google**: enable it and paste the client id
and secret from a Google Cloud OAuth client whose authorized redirect URI is
`https://cyayyiomlwhcliuukwdm.supabase.co/auth/v1/callback`. Magic link works
with no extra setup.

### Email deliverability — do not skip this

Lead emails are the product for most jewelers. Without SPF and DKIM they go to
spam and the jeweler concludes the tool does not work.

1. In Resend, add the domain `mail.jewelryai.app`.
2. Add the DNS records Resend gives you at your registrar:
   - `TXT mail.jewelryai.app` → `v=spf1 include:amazonses.com ~all`
   - `CNAME resend._domainkey.mail...` → the DKIM value Resend shows
   - `TXT _dmarc.mail.jewelryai.app` → `v=DMARC1; p=none;`
3. Wait for Resend to show the domain verified, then set `RESEND_FROM`.

Emails set `reply-to` to the **customer**, so a jeweler replying in their mail
client reaches the customer directly.

### Vercel

Add every variable from `.env.example`. `vercel.json` already registers the
digest cron at 03:00 UTC daily; set `CRON_SECRET` and Vercel sends it as a
bearer token. `/api/generate` and `/api/cron/digest` declare `maxDuration = 60`.

## The FormConfig

Customization is **curation of the master option tree** in
`lib/ringbuilder/config/options.ts` — deliberately not a drag-and-drop builder.
Whatever a jeweler publishes is something the prompt builder already knows how
to render.

- A step switched off is fixed to its `defaultOption` and still included in the
  RingConfig, so the render is always complete.
- `enabledOptions: []` means *all* options — a jeweler who never opens a panel
  automatically picks up options added later.
- At least 3 steps must stay on, and every enabled step needs an option.
- Publishing writes a **new `form_configs` row** and flips `is_live`. Live
  configs are never mutated, and leads store `form_config_version`, so a lead
  from three months ago still resolves against the form that captured it.

`/api/generate` re-validates every submission against the jeweler's live config,
so a hand-crafted request containing a disabled option is rejected with a 422.

## Render cache

The cache key is `sha256(config_hash + ':' + asset_namespace)`.

`asset_namespace` is `default` unless the jeweler has uploaded their own
thumbnail for one of the selected options, in which case it is `jeweler:{id}`.
Two jewelers using stock thumbnails share one render for the same ring; a
jeweler with their own photographs gets their own, and cannot poison anyone
else's. `engraving` is excluded from the hash — it never reaches the model.

`npm run ringbuilder:test` covers the hashing rules.

## Fair-use limits

Abuse protection on a free product. Never framed as an upsell anywhere in the UI.

- **300 renders per jeweler per calendar month** (`MONTHLY_RENDER_QUOTA`).
  Checked only on a cache miss, since a cache hit costs nothing.
- **5 generations per IP per hour** (`RATE_LIMIT_PER_HOUR`), IP hashed with a
  daily salt. The slot is consumed only once an image exists, so a provider
  outage costs the visitor nothing.
- **Uploads**: 2MB, jpg/png/webp, converted to webp, 200 images per jeweler.

When the monthly cap is reached the customer still completes the form, the lead
is still stored and still emailed — only the render is skipped, replaced by a
spec card reading *"Your design details have been sent to {business name}."*
The jeweler sees a dashboard notice with the reset date and a mailto link.

## Thumbnails

Option thumbnails live at `/public/ringbuilder/options/{folder}/{optionId}.webp`.
Missing files fall back to line art or a typeset tile, so everything works with
none of them present.

```bash
npm run ringbuilder:thumbnail-prompts   # writes scripts/thumbnail-prompts.json
```

Each entry carries the exact prompt and the exact path to save the image as. The
`shape/`, `setting/` and `shank/` images matter most: they are also sent to the
image model as geometry references, replaced by a jeweler's own uploads when
they have them.

## Known gaps

- **The hero mini-configurator does not generate a render.** It is a three-step
  taste of the real wizard that ends in the sign-up CTA. Wiring it to a cached
  render needs a seeded cache; the demo tenant is the place to start.
- **`src/emails/NewLeadEmail.ts` is an HTML template, not TSX.** Next's App
  Router refuses to bundle `react-dom/server`, so the email is built as an
  escaped HTML string. Every interpolation goes through `esc()`.
- **Phase 2 stubs**: `delivery/whatsapp.ts` holds the WhatsApp Business API
  interface, unimplemented. A jeweler self-serve API and multi-user accounts
  (`jewelers.unique(user_id)` is the current ceiling) are not built.
