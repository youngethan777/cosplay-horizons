# Cosplay Horizons admin API: V2 additions

Notes for the private admin API additions that shipped with V2, in
the same style as the connector doc. All routes live under
`/api/admin/`, use the same secret auth as V1 (`x-admin-secret`
header or `Authorization: Bearer`, env `COSPLAY_ADMIN_SECRET`), fail
closed with 503 when the secret is unset and 401 when it is wrong,
and use the Supabase service role on the server.

The admin helper (`admin.py` in the custom connector) knows these
commands as of Dec 13, 2026: check-queue, check-pass, check-fail,
armory-check-pass, armory-check-fail, pending-edits, approve-edit,
reject-edit, claims, resolve-claim, badge-watch, restore-account, export.

## Post check queue (account posts)

Account posts go live in real time and wait here for the regular
check. Guest submissions are not here; they use the V1 submissions
queue.

- `GET /api/admin/cosplays/check-queue`
  Returns `{ ok, cosplays, armoryPosts }`: cosplays and Armory posts
  with post_check_status 'pending'.
- `POST /api/admin/cosplays/<id>/check-pass`
  Marks the look passed. It stays live.
- `POST /api/admin/cosplays/<id>/check-fail` with JSON `{ "reason": "..." }`
  Hides the look, marks it failed, and sends the account a message
  with the reason. The reason is required.
- `POST /api/admin/armory/<id>/check-pass`
- `POST /api/admin/armory/<id>/check-fail` with JSON `{ "reason": "..." }`
  The same pair for Armory posts.

## Pending edits (cover and credit changes)

Small account edits go live at once. Cover photo changes and credit
changes wait in `pending_changes` on the cosplay row.

- `GET /api/admin/pending-edits`
  Returns `{ ok, cosplays }`: every look with pending changes,
  including the pending values.
- `POST /api/admin/cosplays/<id>/approve-edit`
  Applies the pending photo order and credit fields, clears them,
  and messages the account that the edit is live.
- `POST /api/admin/cosplays/<id>/reject-edit` with optional JSON
  `{ "reason": "..." }`
  Clears the pending changes without applying them and messages the
  account, with the reason when given.

## Claims

- `GET /api/admin/claims?status=contested`
  Lists claim requests. Status defaults to contested, the ones
  waiting for manual review. Other values: pending, approved,
  rejected.
- `POST /api/admin/claims/<id>/resolve` with JSON
  `{ "action": "approve" | "reject", "note": "..." }`
  Approve: the claimant profile goes public again and its looks that
  were hidden by the contest go back up. Reject: the claimed looks
  go back to being guest entries, the profile loses the claimed
  social link, and the profile goes public again. Either way the
  account gets a message.

## Badge watch

- `GET /api/admin/badge-watch`
  Returns `{ ok, notes }`: accounts one step away from a new badge
  tier, meaning exactly 2 variants of one theme (approaching 3), or
  exactly 2 or 4 unique characters from one series (approaching 3 and 5).
  Ethan asked for this so new tiers can be created before anyone
  hits the gap.

## Account restore

- `POST /api/admin/accounts/<profile-id>/restore`
  Restores a soft deleted account inside its 30 day window, with the
  same behavior as the holder facing restore: 'delete-all' accounts
  get their looks, Armory posts, articles, and group photos from the
  deletion moment back; 'leave' accounts get their profile features
  back (their looks stayed public as guest entries and are not
  reattached). Returns 410 when the window has passed.

## Backup export

- `GET /api/admin/export`
  Returns every row of every application table, per table counts, a
  photo inventory of the cosplay-photos bucket, and every public photo
  URL referenced by cosplay and Armory rows. The weekly backup job
  saves this JSON off site. Added Dec 15, 2026.

## Extended V1 route

- `PATCH /api/admin/cosplays/<id>` now also accepts `description`
  (string or null) and `is_oc` (true or false), so a look's public
  description and original character flag can be fixed without
  touching the database. This is also how Ray Cro Glamor can be
  flagged if the migration update was not run.
