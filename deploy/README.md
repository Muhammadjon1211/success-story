# Deploy (VPS)

Live at **http://187.53.134.187:8150** (admin at `/admin`). Two containers, compose project `success-stories`:

- `app`: the built site + API (Node 24), publishes 8150 → 3201
- `db`: PostgreSQL 18, data in the `success-stories_db` volume (not reachable from outside)

Server folder: `~/apps/success-stories` of user `raspiNim`. Photos are in its `uploads/` (bind mount).

## Redeploy

Commit first, then from the repo root:

```bash
bash deploy/redeploy.sh
```

It ships `git HEAD` (uncommitted changes are not deployed), rebuilds the image on the VPS and checks `/api/students`.

## Server-only `deploy/.env`

Not in git. Created once on the server (mode 600):

```
POSTGRES_PASSWORD=...
ADMIN_NICKNAME=admin
ADMIN_PASSWORD=...
COOKIE_SECURE=false
```

Changing `ADMIN_PASSWORD` and redeploying (or `docker compose up -d` in `deploy/`) updates the password and signs everyone out.
Set `COOKIE_SECURE=true` once the site is behind HTTPS.

## Backup

```bash
ssh raspiNim@187.53.134.187 'cd apps/success-stories/deploy && docker compose exec -T db pg_dump -U success_stories success_stories' > backup.sql
```

Keep `uploads/` too: the database only stores photo paths.
