# Success Stories

Interactive showcase of graduates and when they got hired. Two views (tabs in the sidebar; Office opens first, `#playground` in the URL opens the timeline):

- **Office**: a cutaway building, one floor per group (earliest cohort at the bottom), people working at desks; start on the street and scroll up, or ride the elevator panel. People pause their small animations while the building scrolls, and floors far off screen stay still, so scrolling stays smooth on phones. The city is Seoul: every office window looks out on the mountains, Namsan with N Seoul Tower and Lotte World Tower (`public/seoul-night.svg` / `seoul-day.svg`, made by `node tools/seoul-view.cjs public`), cherry trees line the street and an orange Seoul taxi drives by
- **Playground**: horizontal timeline of years and months, one avatar dot per person

The sun/moon switch flips the whole app between day and night (saved per browser). At night the building, monitors, street lamps and cars light up.

## Setup

People live in PostgreSQL. The API (`server/`, Express) serves them to the site and lets the admin manage them at `/admin`.

```bash
npm install
cp .env.example .env      # then set DATABASE_URL and the admin nickname/password
npm run db:create         # once: creates the DB user + database (asks for the postgres superuser password)
npm run dev:api           # API on :3201, creates tables and the admin account on start
npm run dev               # site on http://localhost:3200 (proxies /api and /uploads to the API)
```

- Admin: http://localhost:3200/admin, sign in with `ADMIN_NICKNAME` / `ADMIN_PASSWORD` from `.env` (default `admin` / `admin123`, change it before going online; changing it in `.env` and restarting the API updates the password and signs everyone out)
- Optional: `npm run db:seed-demo` fills an empty table with ~130 made-up people to try the UI
- Uploaded photos are stored in `uploads/` (gitignored); keep that folder when deploying
- Production: `npm run build` then `NODE_ENV=production npm start` serves the API and the built site from one port

## API

| Method | Path | Auth | |
|---|---|---|---|
| GET | `/api/students` | public | everyone, for the site |
| POST | `/api/admin/login` | | `{ nickname, password }`, sets a 7-day httpOnly cookie |
| POST | `/api/admin/logout` | admin | |
| GET | `/api/admin/me` | admin | |
| POST | `/api/admin/students` | admin | create |
| PUT | `/api/admin/students/:id` | admin | update |
| DELETE | `/api/admin/students/:id` | admin | delete (also removes their uploaded photo) |
| POST | `/api/admin/upload` | admin | multipart `photo` (JPG/PNG/WebP, 5 MB) → `{ url }` |

All validation (required fields, offers ≤ interviews, real dates, no future hire dates, one nickname per group) happens on the server.

## Controls

- Wheel / drag (with inertia) / ← → to move through time; click or drag the minimap at the bottom to jump
- `/` focuses search; Esc closes the profile
- Year and month filters collapse the timeline; group and name filters highlight matches and glide to the first one
- In the Office, people hired outside the chosen year/month leave their desks, unselected groups' floors go dark, and a search spotlights matches and rides the elevator to the lowest matching floor
- Office: wheel / drag / ↑ ↓ / PageUp PageDown to move between floors, elevator buttons to jump
