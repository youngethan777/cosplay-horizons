# Cosplay Horizons V2 deploy notes

What has to happen, in order, when V2 goes live. The V2 code is
written to fail safe before these steps: pages fall back to the
seeded preview data, account routes return 503, and reads of the new
columns default cleanly. Writes of new data need the migration.

## 1. Run the SQL migration

In the Supabase dashboard for project `sjnkknkmbwkjayclqsnp`:
SQL Editor, New query, paste the whole of
`supabase/migration-2026-12-13-v2-accounts.sql`, Run.

It adds:

- New columns on `cosplays`: owner_id, description, is_oc,
  flare_first, flare_favorite, pending_changes, post_check_status,
  deleted_at.
- New columns on `submissions`: owner_id, description, is_oc.
- New tables: profiles, account_messages, claim_requests,
  group_photos, armory_posts, articles, with row level security and
  public read policies for profiles, group photos, Armory posts, and
  articles only. account_messages and claim_requests have no public
  policies on purpose.
- It also flags Ray Cro Glamor as an original character in cosplays
  and submissions.

`supabase/schema.sql` already matches this end state for any future
fresh install. Do not run schema.sql against the live project.

## 2. Supabase Auth settings (dashboard)

Accounts use Supabase Auth with email and password. In the dashboard,
under Authentication:

- Providers: Email provider enabled (it is by default).
- Sign up: decide whether email confirmation is on. The site handles
  both. With confirmation on, a new holder confirms by email, then
  logs in and finishes their profile on the account page. With it
  off, they go straight in. For a small community launch, leaving
  confirmation on is the safer default.
- Password policy: set the minimum length to 10 to match the site
  rule (at least 10 characters, one uppercase, one lowercase, one
  number). The site validates the full rule in the browser and shows
  plain messages; the dashboard setting is the backstop.
- URL configuration: add the site URLs so auth emails point at the
  right place. Site URL: https://www.cosplayhorizons.com
  Redirect URLs: https://www.cosplayhorizons.com/** and, for
  previews, https://cosplay-horizons.vercel.app/**

## 3. Environment variables

No new environment variables are needed. V2 uses the same three
Supabase values and the same COSPLAY_ADMIN_SECRET as V1. Accounts
will not work until NEXT_PUBLIC_SUPABASE_URL,
NEXT_PUBLIC_SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY are set,
which they already are in production.

## 4. Storage

No new bucket. V2 uploads reuse the public `cosplay-photos` bucket
with new prefixes: avatars/, banners/, group-photos/, armory/
(cosplay photos still use submissions/). The existing public read
policy covers them.

## 5. Deploy the code

Push to GitHub and let Vercel build, the same flow as V1. Order
matters only in that the migration (step 1) should run before the
new code starts taking account sign ups.

## 6. After deploy checks

- Create a test account, finish the profile, post a cosplay, and
  confirm it appears in the gallery right away.
- Confirm the test look appears in the admin check queue
  (GET /api/admin/cosplays/check-queue) and that check-fail hides it
  and lands a message in the account.
- Post a guest submission and confirm it still waits for review.
- Claim test: get a bio code from the account settings, verify with
  a social link that matches a guest look, confirm the look links.
- Check /badges, /faq, /armory, /cosplayers, and one profile page.

## 7. Things to know

- Badge icons are a DRAFT awaiting Ethan's approval. The Badges page
  has an icon preview section at the bottom showing every icon in
  earned and locked versions for that review. See BADGES.md.
- The bio code claim cannot literally read a bio on Instagram or the
  other platforms; there is no approved API for that. The code works
  as a signed declaration, plus a contested claim check against other
  verified accounts. A contested claim hides the claiming profile and
  its looks and waits for manual review through the admin claims
  endpoints. See ADMIN_API_V2_NOTES.md.
- Account deletion is soft for 30 days. After 30 days the rows are
  still in the database with deleted_at set; nothing purges them
  automatically yet. A purge job is a future task if Ethan wants one.
- The internal `notes` field on cosplays is no longer shown on the
  public detail page. The public description field is what visitors
  see, under the photos.
