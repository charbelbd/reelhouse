# Reelhouse

A movie discovery and social platform for the **Web2 CCE project**: browse and rate films, keep a
watchlist, follow friends, plan movie nights and **watch films together in live, synced screenings
with a real-time chat**.

Built with **Laravel 12 (PHP)** micro-services, a **React** frontend and **MySQL**, all running in **Docker**.

---

## 1. Start it (first time)

You need **Docker Desktop** running.

```bash
cd Reelhouse
copy .env.example .env        # Windows   (Mac/Linux: cp .env.example .env)
docker compose up --build
```

The first start downloads images and installs packages, so it takes **5 to 10 minutes**.
It is ready when you see `[main-api] ready.` and `[chat-ws] ready.` in the logs.

Open **http://localhost:8080**

The catalog starts empty. Log in as the administrator and add films in **Admin → Movies**
(upload a poster and a video) or click **Import from TMDB** (needs `TMDB_API_KEY`).

| Account | Email | Password |
|---|---|---|
| Administrator | admin@reelhouse.test | Admin1234 |
| Member | maya@reelhouse.test | Password1 |
| Other members | karim / lea / omar / nour @reelhouse.test | Password1 |

Next times: `docker compose up`. After you **pull new code**, use `docker compose up --build` so the
website is rebuilt. Stop with `Ctrl+C` or `docker compose down`.

### Other tools (open in the browser)

| URL | What |
|---|---|
| http://localhost:8080 | The website |
| http://localhost:8081 | phpMyAdmin (user `reelhouse`, password `reelhouse`) |
| http://localhost:8025 | Mailpit: every email the app sends (password reset) |
| MySQL Workbench | host `127.0.0.1`, port `3307`, user `reelhouse` / `reelhouse` |

### API keys (optional, all free)

Put them in the `.env` file next to `docker-compose.yml`, then `docker compose up -d` again.
Without them the app still works, the feature just shows a message.

| Feature | Where to get it | Variable |
|---|---|---|
| TMDB movies (Discover page, imports) | themoviedb.org → Settings → API | `TMDB_API_KEY` |
| Login with Google | console.cloud.google.com → Credentials → OAuth client (Web). Redirect URI: `http://localhost:8080/api/auth/google/callback` | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` |
| Login with GitHub | github.com/settings/developers → New OAuth App. Callback: `http://localhost:8080/api/auth/github/callback` | `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` |

Weather (Open-Meteo) and maps (OpenStreetMap) need **no key**.

---

## 2. Architecture

```
                         Browser  http://localhost:8080
                                     │
                       ┌─────────────▼──────────────┐
                       │  gateway  (nginx)          │  the only public entry
                       └──┬──────┬───────┬──────┬───┘
            /             │      │/api   │      │/chat-api        /app (WebSocket)
   ┌────────▼───────┐     │ ┌────▼─────┐ │ ┌────▼─────────┐   ┌──────────────┐
   │ React app      │     │ │ main-api │ │ │ chat-service │──▶│ chat-ws      │
   │ React (built)  │     │ │ Laravel  │ │ │ Laravel      │   │ Laravel      │
   └────────────────┘     │ └──┬───┬───┘ │ └──────┬───────┘   │ Reverb       │
                 /media ──┘    │   │     │        │           └──────────────┘
                (videos)       │   │     │        └── asks main-api: "whose token is this?
                               │   │     │                           can they enter this room?"
              ┌────────────────┘   └─────┼──────────────┐
     ┌────────▼──────────┐      ┌────────▼─────────────┐│
     │ sentiment-service │      │ recommendation-service││
     │ Laravel (no DB)   │      │ Laravel (no DB)       ││
     └───────────────────┘      └───────────────────────┘│
                                                          │
      MySQL:  reelhouse (main-api)   reelhouse_chat (chat-service)
```

| Service | Folder | Job |
|---|---|---|
| **main-api** | `services/main-api` | Accounts, movies, TMDB, reviews, watchlist, lists, follows, feed, movie nights, screenings, weather/maps/calendar, admin |
| **chat-service** | `services/chat-service` | Chat rooms, viewers, emoji reactions. Own database. |
| **chat-ws** | same code | WebSocket server (Laravel Reverb) |
| **recommendation-service** | `services/recommendation-service` | Scores movies for a user (content-based) and finds similar movies |
| **sentiment-service** | `services/sentiment-service` | Labels review text positive / neutral / negative |
| **frontend** | `frontend` | React single-page app (built inside the gateway image and served by nginx) |
| **gateway** | `gateway/` | nginx: routes every request to the right service and serves the website |

Every Laravel service follows **MVC**: `routes/api.php` → `app/Http/Controllers` → `app/Models` (Eloquent) → JSON.
The "view" is the React app.

---

## 3. Features → where the code is

| Requirement | Backend | Frontend page |
|---|---|---|
| 1. Auth, profile, password, social login | `AuthController`, `SocialAuthController` | `pages/Auth.jsx`, `Settings.jsx` |
| 2. Movie database, search, filter, sort | `MovieController@index/show` | `Browse.jsx`, `Movie.jsx` |
| 3. External movie API (TMDB) | `Services/TmdbService`, `TmdbController` | `Discover.jsx`, `TmdbMovie.jsx` |
| 4. Ratings & reviews + moderation | `ReviewController`, `Admin/ReviewController` | `Movie.jsx`, `admin/Reviews.jsx` |
| 5. Watchlist & history | `WatchlistController` | `Watchlist.jsx` |
| 6. Recommendations | `recommendation-service`, `RecommendationClient` | Home, Movie ("If you liked this") |
| 7. Weather / Maps / Sentiment / Calendar / Real-time | `WeatherService`, `CinemaService`, `sentiment-service`, `CalendarService`, `chat-service` | Home, `Cinemas.jsx`, `Chat.jsx` |
| 8. Custom lists | `MovieListController` | `Lists.jsx`, `ListDetail.jsx` |
| 9. Follow users, feed, privacy | `UserController` | `Feed.jsx`, `Profile.jsx`, `Settings.jsx` |
| 10. Movie night planner | `MovieNightController` | `Nights.jsx`, `Night.jsx` |
| 11. Admin dashboard | `Admin/*Controller` | `pages/admin/*` |
| Live screenings (our extra) | `ScreeningController`, `Admin/ScreeningController` | `Schedule.jsx`, `Screening.jsx` |

### How the live screening stays in sync
The server stores only the start time. Each browser asks the server for its clock (`/api/time`),
then the player position is always `server time now − start time`. Every second the player checks
the difference and corrects it if it is more than 1.5 s. Late viewers land at the right moment.

---

## 4. Useful commands

Run them with `docker compose exec <service> ...`:

```bash
docker compose exec main-api php artisan route:list --path=api        # all endpoints
docker compose exec main-api php artisan reelhouse:screening          # a live screening that starts in 1 minute
docker compose exec main-api php artisan reelhouse:screening 3 --in=5 # movie 3, in 5 minutes
docker compose exec main-api php artisan migrate:fresh --seed         # reset all data (genres + accounts, empty catalog)
docker compose exec main-api php artisan reelhouse:remove-demo-films  # delete the old made-up demo films
docker compose exec main-api php artisan tinker                       # play with the models
docker compose logs -f main-api                                       # see the logs of one service
```

**Postman**: import `postman/Reelhouse.postman_collection.json`, run *1. Auth → Login as Maya*
and *Login as admin* first (they save the tokens), then any request.

### Design system (UI)

- **Tokens** (colours, type scale, spacing, radius, shadows, motion, black + blue dark theme by default, light option): top of `frontend/src/styles.css`.
- **Components** (Button, Field, DataTable, Modal, useConfirm, Menu, Tabs, Skeleton, EmptyState, ErrorState, PageHeader…): `frontend/src/components/system/`. Import them from `components/Ui`.
- **Icons**: `lucide-react` only. **Font**: Inter (variable).
- Use `useConfirm()` for every destructive action, never `window.confirm`.
- The admin panel has its own layout (`pages/admin/AdminLayout.jsx`). Every change made there is written to the `admin_actions` table and shown in **Admin → Activity log**.

### Changing the React code

The site at :8080 shows the version **built inside the gateway image**. While you work on the React code:

```bash
cd frontend
npm install        # first time only (Node.js must be installed on your PC)
npm run dev        # http://localhost:5173 with instant reload (Docker must be running)
```

When you are happy, rebuild the gateway so :8080 shows it too:

```bash
docker compose up -d --build gateway
```

PHP code needs nothing: save the file and refresh, the services read it directly.

---

## 5. Problems?

| Problem | Fix |
|---|---|
| Port 8080 / 3307 already used | Change the left number in `docker-compose.yml` (e.g. `"8090:80"`) |
| Page says "server not reachable" or 502 right after start | Wait: the PHP packages are still installing (see `docker compose logs -f main-api`) |
| Warning about an "orphan" frontend container | Run `docker compose up --remove-orphans` once |
| Changed `composer.json` | `docker compose restart main-api` (it reinstalls) |
| Start from zero | `docker compose down -v` (deletes the database and installed packages) then `docker compose up --build` |
| Video does not play in a screening | Use Chrome, Edge or Firefox; check the movie has a video in Admin → Movies |
