# Habits

[![Tests](https://github.com/myracodes/habits/actions/workflows/tests.yml/badge.svg)](https://github.com/myracodes/habits/actions/workflows/tests.yml)

A habit tracker for iPhone (installable web app), with gamification and daily, weekly, monthly and yearly dashboards.

Side project built to learn Java.

Live at https://myracodes.github.io/habits/ (accounts by invitation only): open it in Safari on an iPhone, then Share, Add to Home Screen.

## Stack

- **Backend:** Java 25, Spring Boot 4, Maven
- **Frontend:** Angular 22 (signals, zoneless), SCSS, Vitest
- **Database:** PostgreSQL, plain SQL with Spring's `JdbcClient`, schema managed by Flyway
- **Sign-in:** Supabase Auth; the API checks its tokens with Spring Security (OAuth2 resource server)

## Project structure

```
habits/
├── backend/    REST API (Java, Spring Boot)
└── frontend/   Web app (Angular)
```

## Run the backend

Prerequisites: Java 25 and Docker (running). Maven does not need to be installed: the `mvnw` script downloads it.

The API accepts the users of the project's Supabase project, whose address is in `application.properties` (it is not a secret). To use another project, set the `SUPABASE_URL` environment variable.

```bash
cd backend
./mvnw spring-boot:run   # starts the local database and the API on http://localhost:8080; Ctrl+C stops both
./mvnw test              # runs the tests, on their own throwaway database
```

While the API runs, it restarts by itself in about a second whenever its compiled code changes (Spring Boot DevTools). VS Code compiles Java files on save; elsewhere, run `./mvnw compile`.

The local PostgreSQL database is described in `compose.yaml`. Spring Boot starts it with Docker Compose when the API starts, and stops it when the API stops; its data is kept between runs. To fill it with test data, or empty it, see [Local data](#local-data).

## Production image

The API ships as a Docker image, built from `backend/Dockerfile`, for a small free server: 512 MB of memory and a tenth of a processor.

- Two stages: Maven builds the jar with the full JDK, and the image only keeps a Java runtime and the unpacked app.
- The JVM is set for little memory (`JDK_JAVA_OPTIONS`): the simplest garbage collector, the quick compiler only, 60% of the memory for the heap. The API uses about 180 MB.
- An AOT cache, made when the image is built: a training run starts the app and records the classes it loads, which later starts read ready to use. On a tenth of a processor, the API starts in about 70 seconds instead of 110.
- The app runs as an unprivileged user.

Settings come from environment variables:

| Variable | What it sets | Default |
|---|---|---|
| `PORT` | The port to listen to | `8080` |
| `DATABASE_URL` | The database, as a JDBC URL | the local database |
| `DATABASE_USERNAME`, `DATABASE_PASSWORD` | Its user and password: secrets, never in git | the local ones |
| `SUPABASE_URL` | The Supabase project whose users may sign in | the project's |
| `ALLOWED_ORIGINS` | The sites whose pages may call the API from a browser (CORS), separated by commas | `https://myracodes.github.io` |

Try it with the local database started (`docker compose up -d`):

```bash
cd backend
docker build -t habits-api .
docker run --rm -p 127.0.0.1:8080:8080 --memory=512m --cpus=0.1 \
  -e DATABASE_URL=jdbc:postgresql://host.docker.internal:5432/habits habits-api
```

The tables live in their own schema, `habits`, not in `public`: Supabase publishes the `public` schema to every browser through its Data API, and the app must go through this API.

## Deployment

| Part | Where | Deployed |
|---|---|---|
| App | GitHub Pages: https://myracodes.github.io/habits/ | by `.github/workflows/deploy-app.yml`, after each push of a front-end change on `main` |
| API | Render's free plan: https://myracodes-habits.onrender.com | by Render, from `render.yaml`, after each push of a backend change on `main`, once the tests pass |
| Database and sign-in | Supabase's free plan | the API's migrations run when it starts |

Every push on `main` runs all the tests on GitHub Actions (`.github/workflows/tests.yml`): the backend's, with a throwaway PostgreSQL, and the front end's, with its production build. All of them are free, without a card. The API falls asleep after 15 minutes without calls, and takes a minute or two to wake up: the app does not wait for it.

Set up once:

1. **Supabase, the database.** In the SQL editor, create the API's own role, which owns the `habits` schema and nothing else (choose a long password, kept for Render only):

    ```sql
    create role habits_api with login password 'a long password';
    grant habits_api to postgres;  -- lets the admin give the schema to the role
    create schema habits authorization habits_api;
    ```

    The API connects through the session pooler (Connect, Session pooler), as the direct connection is IPv6 only on the free plan.

2. **Render, the API.** New, Blueprint, this repository: Render reads `render.yaml` and asks for the secrets:
    - `DATABASE_URL`: `jdbc:postgresql://<the session pooler's host>:5432/postgres?sslmode=require`;
    - `DATABASE_USERNAME`: `habits_api.<the project's id>`;
    - `DATABASE_PASSWORD`: the role's password.

3. **GitHub Pages, the app.** Settings, Pages, Source: GitHub Actions. Then run the "Deploy the app" workflow, or push a change of the front end.

4. **Supabase, sign-in.** Authentication, URL Configuration: the Site URL is the app's address, so that the emails Supabase sends lead to it.

## Run the frontend

Prerequisites: Node 24. The backend must be running: the app gets its data from it.

```bash
cd frontend
npm install       # once, and after each change of package.json
npm start         # starts the app on http://localhost:4200
npm test          # runs the tests
```

In development, the app calls `/api/...` on its own address, and `ng serve` forwards these calls to the backend on port 8080 (`proxy.conf.json`). The production build calls the API on Render (`src/app/shared/api-url.ts`).

### Sign-in

Users sign in with their email and password, checked by Supabase Auth; the app then sends Supabase's token with each call to the API. There is no sign-up: accounts are created in the Supabase dashboard (Authentication, Users, Add user).

The Supabase project is set in `src/app/auth/supabase-project.ts`: its URL and its publishable key. Both are public, every browser receives them; a secret key never goes in the app.

The session is kept on the phone: the app opens without signing in again, even offline. Signing out forgets everything on the phone, including the changes not sent yet (the app asks first).

### Offline first

The app never waits for the server, which may be asleep or out of reach:

- the last known habits are saved on the phone (IndexedDB) and shown as soon as the app opens;
- every change is shown at once, then sent by an outbox: saved on the phone, sent one at a time and in order, and tried again until the server can be reached, even after the app was closed;
- what is shown is the server's last answer, plus the changes it confirmed since, plus the changes still waiting. Each change can be applied twice without being counted twice;
- the phone applies the server's rules too, streaks, points and badges included: a check-in that completes the day adds one to the streak, its points to the level and a badge if one is reached, at once;
- the dashboards show the server's last answer for each range of days, also saved on the phone, with the current period of each habit taken from the phone: a check-in shows there at once, even offline;
- the app itself is kept on the phone by a service worker: once installed on the home screen, it opens without network. A new version is downloaded in the background and used the next time the app comes back to the screen.

## Local data

The local database starts empty. `npm run dev-data` fills it with the live demo's data: a dozen habits in four categories, with a year of check-ins, which show the app's features (habits on chosen weekdays, weekly, monthly and yearly ones, one without a category, an archived one, streaks, holidays and sick days). It writes them through the API, as the app would, for the account it signs in with: your own, or the demo account.

```bash
cd backend
./mvnw spring-boot:run   # the API and its database must run

# in another terminal
cd frontend
npm run dev-data         # asks for the account's email and password: the password is neither shown nor kept
npm start                # then sign in to the app with that account
```

The script only writes to the local API, never to Render's: development and production share their accounts (one Supabase project), so a real account never gets the demo's habits. Every write is idempotent: running it again adds the days up to today, and puts back what was changed in its habits, without doubling anything.

To start again from an empty database, while the API runs:

```bash
cd backend
sh scripts/reset-local-database.sh   # asks first, then deletes every account's habits, categories, check-ins, pauses and preferences
```

The tables and the migrations stay. To delete the database itself, the API stopped: `docker compose down -v`, in `backend/`; the migrations make it again when the API starts.

The demo's habits, and what is done each day, are in `frontend/scripts/demo/scenario.ts`. The same scenario fills the live demo account every night (`.github/workflows/demo.yml`).

## API

Every call needs the Supabase token of a signed-in user, in an `Authorization: Bearer <token>` header; without a valid token, the API answers 401. Each user only sees their own habits: another user's habit answers as if it did not exist. Browsers may only call the API from the app's site (CORS).

Ids are generated by the client, so that a request made offline can be sent again safely: every write is idempotent.

| Method and path | What it does | Answers |
|---|---|---|
| `GET /api/habits/{habitId}` | Gives a habit | 200 with the habit, 404 if it does not exist |
| `PUT /api/habits/{habitId}` | Creates or updates a habit | 200 with the habit |
| `DELETE /api/habits/{habitId}` | Deletes a habit and its check-ins | 204 |
| `PUT /api/check-ins/{checkInId}` | Checks in a habit on a day | 200 with the check-in, 404 if the habit does not exist, 409 if the id is reused for another check-in |
| `DELETE /api/check-ins/{checkInId}` | Undoes a check-in | 204 |
| `PUT /api/pauses/{pauseId}` | Creates or updates a pause, a holiday or sick days: its reason (`HOLIDAY`, `SICKNESS`), its first and last days | 200 with the pause, 400 if it ends before it starts or is longer than 366 days |
| `DELETE /api/pauses/{pauseId}` | Deletes a pause | 204 |
| `PUT /api/preferences` | Replaces the user's preferences: whether the app shows the level and the badges (`badgesShown`, true until told otherwise) | 200 with the preferences |
| `GET /api/days/{date}` | All habits with their progress on that day, the check-ins of their current period, their streak, best streak, number of check-ins, points and badges, the user's experience and level, their categories, their pauses and their preferences | 200 |
| `GET /api/history?from={date}&to={date}` | All habits with what they did over at most a year: their check-ins day by day, and the result of each period (day, week, month or year) | 200, 400 if the range ends before it starts or is longer than 366 days |

Gamification rules:

- A habit's **streak** is the number of periods in a row (days, weeks, months or years) where its target was reached. The current period counts once completed; until then, it does not break the streak, as there is still time.
- During a **pause** (a holiday, sick days), a period missed is skipped: it does not break the streak. A period completed counts as usual. One day of pause protects a whole week or month, but not a year: nearly every year has a holiday, so no missed year would ever break a streak. A pause may be declared afterwards: the streak is repaired.
- Each check-in brings 10 **experience points** (XP), up to the target of its period; reaching the target brings 20 more. Each **level** needs 100 points more than the one before: level 2 starts at 100 points, level 3 at 300, level 4 at 600.
- Each habit earns **badges**: for its best streak (7, 30, 100 and 365 days in a row; 4, 12, 26 and 52 weeks; 3, 6, 12 and 24 months; 2, 3, 5 and 10 years) and for its number of check-ins (the first one, then 10, 50, 100, 500 and 1,000). A badge earned is kept when the streak breaks, as it depends on the best streak.
- All of them are computed from the check-ins and the pauses, never stored: an undo takes them back, and a deleted habit takes its points and badges with it. Past periods are judged with the habit's current frequency.
- In the app, the tap that completes a habit's period throws confetti, once per period. No vibration, and no animation when the phone asks for reduced motion.
- A habit's **history** starts with the period of its first check-in: earlier periods are left out, as the habit was not followed yet, rather than counted as missed. A period is always counted whole, even when it starts before the range asked for.
- In the app, the month and year calendars colour each day by the share of the daily habits completed that day: none, some, half or more, all. Weekly, monthly and yearly habits are shown apart, period by period, as one day does not tell whether they succeed; on the year, each week, month or year is coloured the same way, by the share of its target done. A pause has the colour of all done, with a letter ("v" for a holiday, "m" for a sick day), even when habits were missed; those days are left out of the counts.

Errors use the standard [problem details](https://www.rfc-editor.org/rfc/rfc9457) format: `{"status": 400, "title": "Bad Request", "detail": "name must not be blank"}`.

Try it while the server runs, with a user of the Supabase project:

```bash
# The project's address and publishable key: public values, also in the app
SUPABASE_URL=https://wrauevlvweylsuiidsut.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_ShgLQPl_5Zlc2XaSLVA09w_wFAChnd_

# Sign in with Supabase, and keep the token (valid for an hour)
read -rs PASSWORD   # type the password: it is neither shown nor kept in the shell history
TOKEN=$(curl -s "$SUPABASE_URL/auth/v1/token?grant_type=password" \
  -H "apikey: $SUPABASE_PUBLISHABLE_KEY" \
  -H 'Content-Type: application/json' \
  -d "{\"email\": \"you@example.com\", \"password\": \"$PASSWORD\"}" | jq -r .access_token)

# Create a habit: piano, every day
curl -X PUT http://localhost:8080/api/habits/0b9e2a3c-6f1d-4a8e-9c2b-1f2e3d4c5b6a \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"name": "Piano", "frequency": {"times": 1, "cadence": "DAILY"}}'

# Check it in
curl -X PUT http://localhost:8080/api/check-ins/7d1f4b2e-3a5c-4e6f-8a9b-0c1d2e3f4a5b \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"habitId": "0b9e2a3c-6f1d-4a8e-9c2b-1f2e3d4c5b6a", "date": "2026-12-12"}'

# See the progress of the day
curl http://localhost:8080/api/days/2026-12-12 -H "Authorization: Bearer $TOKEN"

# See the history of a week
curl "http://localhost:8080/api/history?from=2026-12-07&to=2026-12-13" -H "Authorization: Bearer $TOKEN"
```
