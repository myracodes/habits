# Roadmap

Habit tracker for iPhone: an installable web app with gamification and dashboards.

Legend: ✅ done · 🚧 in progress · ⬜ to do · ❔ to decide

## Steps

| #     | Step                                                                                                                                                                                                                                                                    | Status |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 1     | Backend setup: Spring Boot project, first endpoint, first tests                                                                                                                                                                                                         | ✅     |
| 2     | Habit domain in pure Java: habits, frequencies, check-ins, progress                                                                                                                                                                                                     | ✅     |
| 3a    | Application layer: use cases, ports, idempotent writes, architecture tests                                                                                                                                                                                              | ✅     |
| 3b    | REST API: controllers, JSON, error handling, with temporary in-memory storage                                                                                                                                                                                           | ✅     |
| 3c    | PostgreSQL: Docker, Flyway, persistence adapter, integration tests                                                                                                                                                                                                      | ✅     |
| 4a    | Angular app: setup, theme, "Today" screen that reads the day from the API                                                                                                                                                                                               | ✅     |
| 4b    | Habits from the app: create, edit, delete, check in and undo, with optimistic UI                                                                                                                                                                                        | ✅     |
| 4c    | Offline: local cache and persistent sync queue (IndexedDB)                                                                                                                                                                                                              | ✅     |
| 5a    | Sign-in on the backend: Supabase tokens checked by Spring Security, data per user                                                                                                                                                                                       | ✅     |
| 5b    | Sign-in in the app: sign-in screen, token sent with each call, sign-out                                                                                                                                                                                                 | ✅     |
| 6a    | Streaks: periods in a row where the target was reached, on the server and on the phone                                                                                                                                                                                  | ✅     |
| 6b    | Experience points (XP) and levels, on the server and on the phone                                                                                                                                                                                                       | ✅     |
| 6c    | Badges for streaks and check-ins, on the server and on the phone, with a badges page                                                                                                                                                                                    | ✅     |
| 6d    | Celebration when a habit is completed: confetti, no vibration                                                                                                                                                                                                           | ✅     |
| 7a    | History API: check-ins day by day and the result of each period, over a range of days                                                                                                                                                                                   | ✅     |
| 7b    | Week dashboard, with a tab bar (Today, Week, Month, Year) and the history kept on the phone                                                                                                                                                                             | ✅     |
| 7c    | Month dashboard: calendar coloured by the completion of daily habits                                                                                                                                                                                                    | ✅     |
| 7d    | Year dashboard: one square per day                                                                                                                                                                                                                                      | ✅     |
| 8a    | Installable app (PWA): manifest, icons, app files kept on the phone by a service worker, new versions                                                                                                                                                                   | ✅     |
| 8b    | Backend ready for production: Docker image, JVM for 512 MB, CORS, tables hidden from Supabase's Data API                                                                                                                                                                | ✅     |
| 8c    | Deployment: Supabase database, API on Render, front end on GitHub Pages, install on the iPhone                                                                                                                                                                          | ✅     |
| 9     | Continuous integration: tests on every push, the API deployed only when they pass                                                                                                                                                                                       | ✅     |
| 10a   | French interface: texts, dates, screen readers, manifest                                                                                                                                                                                                                | ✅     |
| 10b   | Compact Today page: smaller date, icon buttons (level and badges, edit, new habit, account), lower habit rows, days left in the week or month                                                                                                                           | ✅     |
| 10c-1 | Habits on chosen weekdays, in the API: the days of a daily habit, stored and sent; only those days count for streaks, points and history                                                                                                                                | ✅     |
| 10c-2 | Habits on chosen weekdays, in the app: the days chosen in the form, Today without the habits not due, the phone's rules like the server's                                                                                                                               | ✅     |
| 10c-3 | Habits on chosen weekdays, in the dashboards: the days not due are neither done nor missed                                                                                                                                                                              | ✅     |
| 10d   | Softer, lighter look: rounded corners on buttons, inputs and cards, lower inputs and buttons                                                                                                                                                                            | ✅     |
| 10e   | Clearer weekday picker in the habit form: the days chosen and not chosen told apart at a glance                                                                                                                                                                         | ✅     |
| 10f   | Other days on Today: arrows to the days before and after, to check in a forgotten day or in advance                                                                                                                                                                     | ✅     |
| 10g-1 | Categories in the API: made by the user, with a name, a colour and a place; given with the day overview                                                                                                                                                                 | ✅     |
| 10g-2 | The category of a habit, in the API: one at most; deleting a category keeps its habits, in none                                                                                                                                                                         | ✅     |
| 10g-3 | Categories in the app: a page to create, rename, recolour, order and delete them                                                                                                                                                                                        | ✅     |
| 10g-4 | Categories on Today: chosen in the habit form, a coloured edge on each row, habits grouped by category, a legend                                                                                                                                                        | ✅     |
| 10h-1 | Archived habits, in the API: archived after a day and restored, history up to that day, points and badges kept                                                                                                                                                          | ✅     |
| 10h-2 | Archived habits, in the app: archived from the form, hidden from Today, a page to restore them, dashboards up to the archive                                                                                                                                            | ✅     |
| 10i   | Demo account: filled every night through the API, so its habits always have check-ins up to today                                                                                                                                                                       | ✅     |
| 10j-1 | Account deletion, in the API: the user's data, then their Supabase account; the demo account is kept                                                                                                                                                                    | ✅     |
| 10j-2 | Account deletion, in the app: a red window that says what is lost, and deletes only once the account's e-mail is typed                                                                                                                                                  | ✅     |
| 10k   | The day shown on Today: a green check on the ring of a habit checked in that day, even before its week or month is complete; undo removes a check-in of that day only                                                                                                   | ✅     |
| 10l   | Settings page instead of the account, behind a cog icon: a list like the iPhone's Settings (account, categories, archived habits, information), each row opening its own page                                                                                           | ✅     |
| 10m   | The same header on every page: today's date, then home, the level and badges, a new habit and the settings, the one of the page shown marked; on Today, the day shown between the arrows and the edit button under the list; "Annuler" under "Enregistrer" in the forms | ✅     |
| 10n-1 | Holidays and sick days, in the API: pauses stored, changed and deleted, given with the day overview; a period missed during a pause no longer breaks a streak                                                                                                           | ✅     |
| 10n-2 | Holidays and sick days, in the app: a "Pauses de série" page in the settings to add, change and delete them, the phone's streaks like the server's, an icon next to the day on Today                                                                                    | ✅     |
| 10n-3 | Holidays and sick days, in the dashboards: their days in the colour of "all done", with a letter, "v" or "m"; a holiday in the demo account                                                                                                                             | ✅     |
| 10o   | Yearly habits: N times per year, with their streaks, badges and dashboards; pauses do not protect a year                                                                                                                                                                | ✅     |
| 10p   | Archived habits deleted for good from their page, without restoring them first; a deleted habit leaves no trace, on the phone either                                                                                                                                    | ✅     |
| 10q-1 | Months of a yearly habit, in the API: e.g. from February to April, stored and sent; they change nothing to what counts                                                                                                                                                  | ✅     |
| 10q-2 | Months of a yearly habit, in the app: chosen in the form, shown on Today from the first month until it is done, late after the last one                                                                                                                                 | ✅     |
| 10r   | A category created from the habit form, with the habit it is for: one more option in the list, then its name and its colour                                                                                                                                             | ✅     |
| 10s   | "Mes habitudes", a page with every habit followed and what it asks for, to change any of them, behind a pencil in the header of every page; Today only checks in                                                                                                        | ✅     |
| 10t   | The level and the badges can be hidden: a switch in the settings takes their button out of the header, kept on the phone; nothing is lost                                                                                                                               | ✅     |
| 10u-1 | Preferences of a user, in the API: whether the level and the badges are shown, given with the day overview, deleted with the account                                                                                                                                    | ✅     |
| 10u-2 | Preferences of a user, in the app: hiding the level and the badges follows the account on every phone, even when it is changed offline                                                                                                                                  | ✅     |
| 11    | Backups                                                                                                                                                                                                                                                                 | ❔     |
| 12    | Reminders                                                                                                                                                                                                                                                               | ⬜     |
| 13    | CV showcase: final polish                                                                                                                                                                                                                                               | ⬜     |

Showcase items (tests, CI, README) are added along the way; step 13 is the final polish.

## Features

### Habits

- [x] A habit has a name and a frequency: N times per day, per week, per month or per year
- [x] Check in a habit on a given day
- [x] Progress over the current period, e.g. 2 out of 3 today, 1 out of 1 this week
- [x] Create, edit and delete habits through the API
- [x] Undo a check-in
- [x] See today's habits and their progress in the app, in light or dark mode like the phone
- [x] Interface in French
- [x] Compact Today page: as many habits as possible visible without scrolling, icon buttons for the level and badges, editing, a new habit and the settings
- [x] Days left to complete a weekly, monthly or yearly habit
- [x] Create, edit and delete habits from the app
- [x] Check in and undo from the app
- [x] Habits on chosen weekdays, e.g. vitamins on Sunday: not shown, nor due, on the other days
- [x] Clearer weekday picker in the habit form: a chosen day and a day not chosen look clearly different, and the days chosen are written under them
- [x] Months of a yearly habit, e.g. the dentist between February and April: hidden from Today before, late after, out of the way once done. Whole months, quicker to choose than dates, and a reminder only: done in any other month, it counts for its year all the same
- [x] Check in on another day than today: arrows on Today, like in the dashboards, to the days before (a check-in forgotten) and after (in advance, e.g. vitamins taken on Saturday for Sunday)
- [x] Categories made by the user, e.g. Leisure or Health: one per habit, habits grouped by category
- [x] Create a category from the habit form, without leaving it: "Enregistrer" creates both, "Annuler" neither
- [x] Archive a habit without losing its history
- [x] Delete a habit for good, followed or archived: unlike an archive, nothing is kept
- [ ] Icon or colour per habit
- [x] See whether a weekly or monthly habit was checked in on the day shown: a green check on its ring, while the ring stays violet until the target of the period is reached. The ring's colour tells the period, the check tells the day; screen readers hear it in words ("fait aujourd'hui", "fait ce jour-là")
- [x] Undo a check-in of the day shown: the undo arrow only shows on a day with a check-in, and removes that day's, never one of another day of the period

### Look

- [x] Pastel palette and gradients, soft shadows, white cards with a coloured top edge, inspired by calendor
- [x] Rounded corners on buttons, inputs, cards and the weekday picker, instead of square ones
- [x] Smaller controls: lower inputs and buttons, while taps stay easy
- [x] The same header on every page: today's date, a link to Today too, then home, the level and badges, a new habit, my habits and the settings, always in the same order, the one of the page shown marked. "Retour" only in the settings, where the page before is not one tap away; "Annuler" under "Enregistrer" in the forms
- [x] Today's title is the day shown, between its arrows ("Aujourd'hui", "Vendredi 11 déc."); the house and the date bring it back to today
- [x] "Mes habitudes": every habit followed, whatever the day, by category, with what it asks for; each opens its form. Chosen over an edit mode on Today, which a button on every page could not open clearly

### Fluid UI and offline sync

The app never waits for the server: the server may be asleep (a minute or two to wake up on Render's free plan) or the network may be missing.

- [x] Optimistic UI: a check-in shows at once, before the server answers
- [x] The last known data is stored on the phone (IndexedDB) and shown as soon as the app opens
- [x] Pending changes wait in a queue stored on the phone (outbox), so they survive closing the app, and are sent as soon as the server answers
- [x] Idempotent API: each check-in gets an id generated on the phone, so a check-in sent twice is counted once
- [x] The check-in date is the phone's local day at the time of the tap, not the time the server receives it
- [x] When the server answers, its data replaces the local data
- [x] Discreet indicator while changes are waiting to be sent

### Gamification

- [x] Streaks: number of periods in a row where the target was reached
- [x] Experience points (XP) for each check-in, and levels
- [x] Badges, e.g. 7 days in a row, 100 glasses of water
- [x] Celebration when a habit is completed: confetti, no vibration

### Holidays and sick days

Both are pauses, with the same rules: only the icon differs, a palm tree for a holiday, a mask for a sick day. One rule everywhere: during a pause, what is done counts as usual, and what is missed is skipped, neither done nor missed.

- [x] A "Pauses de série" page in the settings: the list of the holidays and sick days, each with its first and last day, to add, change or delete. Chosen over an on/off switch, easily forgotten on the way out or back: dates can be set in advance, or afterwards for a holiday not declared in time. The past ones are kept, as the streaks and the calendars need them
- [x] Streaks paused, on the server: a day missed during a pause does not break the streak, a day done still adds to it. Points and badges keep their rules
- [x] The same on the phone, before the server answers. A pause added, changed or deleted shows at once; the streaks it repairs or breaks follow as soon as the server has it
- [x] Weekly and monthly habits: a week or a month with at least one day of pause does not break the streak. Chosen over half of the period, simpler to understand
- [x] Yearly habits: a pause does not protect a missed year. Nearly every year has a holiday: the streak could never break
- [x] Month and year calendars: every day of a pause in the colour of "all done", with a letter ("v" for a holiday, "m" for a sick day, easier to read than an icon), even when habits were missed; the same for the weeks and months of the other habits. A pause still to come only has the letter
- [x] The days counted above the calendars ("20/22 jours") stay true: a day missed during a pause is left out of the count
- [x] Week dashboard: the rings show what was really done; a day of pause without any check-in has the icon instead of an empty ring
- [x] Today keeps its rules (checks, rings, counts): only a small icon next to the day tells that it is in a pause

### Dashboards

- [x] Day: today's habits with progress rings
- [x] Week: 7-day grid, a ring per day, and how the week went; the weeks before too
- [x] Month: calendar coloured by the completion of daily habits; weekly and monthly habits shown apart, as one day does not tell whether they succeed
- [x] Year: a small calendar per month, one square per day, coloured the same way; the other habits apart, a square per week, per month or for the year
- [x] Tab bar at the bottom of the screen: Today, Week, Month, Year

### Settings

- [x] A settings page instead of the account page, opened from a cog icon on Today
- [x] A list like the iPhone's Settings, each row opening its own page under "Retour": Compte, Catégories, Habitudes archivées, Infos, each with an icon on a pastel disc. Chosen over tabs, which leave no room for the sections to come (password, export, notifications), and accordions, which make the page jump as they open and close
- [x] The links to the categories and to the archived habits leave Today
- [x] Hide the level and the badges, for those who do not care about them: a switch in the list, on by default. They are still earned, and come back with the switch. Kept with the account, on the server: chosen once for every phone. On the phone only was simpler, but signing out lost it
- [x] Information: the app's version and the search for an update, and what the admin can see

### Account and security

- [x] Sign-in with Supabase Auth (email and password)
- [x] Sign out from an account page, which shows the e-mail and forgets everything kept on the phone
- [x] The backend checks Supabase tokens (OAuth2 resource server)
- [x] Each user only sees their own data
- [x] Habit tables are not exposed by Supabase's auto-generated API: they live in their own schema, `habits`, not in `public`; the app goes through the Java backend
- [x] CORS: browsers may only call the API from the app's site
- [x] Delete my account and all my data, from the account page: confirmed by typing the account's e-mail
- [ ] Choose my own password: invitation by email, or password change in the app, so that the admin never knows it
- [x] A short note in the app saying what the admin can see (habit names, check-ins, email), on the Infos page of the settings
- [x] Decide whether to encrypt habit data on the phone (end-to-end): not for now. Habit names and check-ins are not very sensitive; they are encrypted in transit (HTTPS) and on Supabase's disks, hidden from Supabase's Data API, and each user only sees their own. End-to-end encryption would cost a lot: a forgotten password would lose the data, and the server could no longer compute streaks and statistics
- [x] Secrets in environment variables, never in git: the database password is only in Render's dashboard

### Data and backups

- [x] Local development: PostgreSQL in Docker
- [x] Development data: the demo's scenario, sent to the local API by `npm run dev-data`, for the account typed in, one's own included; `reset-local-database.sh` empties the local database first, if needed
- [x] Production: Supabase PostgreSQL (free plan: 500 MB, paused after 7 days without activity, no automatic backups), through its session pooler, with the API's own role
- [ ] Scheduled export of the database (e.g. GitHub Actions and `pg_dump`), stored privately and encrypted, never in a public repository. To decide: a nightly export to a private repository, a manual export now and then, or none for now
- [ ] Export my data (JSON or CSV)

### Reminders

- [ ] Web push notifications (iOS 16.4 or later, app added to the home screen)
- [ ] Reminder times per habit, e.g. water at 9:00, 13:00 and 18:00
- [ ] A notification when the months of a yearly habit begin, and before they end
- [ ] Sent by the server at the chosen times: needs a server awake at those times, or an external scheduler that wakes it up

### Deployment (free tiers only)

- [x] Front end on GitHub Pages, published by GitHub Actions after each push of a front-end change
- [x] Backend on Render's free plan, deployed from `render.yaml` after each push of a backend change: no card, 512 MB, asleep after 15 minutes without requests, a minute or two to wake up. Chosen over Koyeb (card, uncertain future), Cloud Run (card, charges beyond the free tier) and Oracle Cloud (card, a server to run)
- [x] Docker image, JVM tuned for low memory: about 180 MB used out of 512, and an AOT cache made at build time, which starts the API in 70 seconds instead of 110 on a tenth of a processor
- [x] PWA: manifest, icons, app files cached by a service worker so the app opens without network; a new version is used when the app comes back to the screen

### CV showcase

- [ ] README with screenshots, architecture diagram and design decisions
- [x] Continuous integration: GitHub Actions runs the tests on every push, and Render deploys the API only once they pass
- [ ] API documentation (OpenAPI)
- [x] Architecture tests (ArchUnit)
- [x] Integration tests with a real database (Testcontainers)
- [x] Live demo with a demo account, filled every night by `.github/workflows/demo.yml`: the same check-ins on every run, computed from each day, and most of today left to tick

## Later ideas

- Holidays: a name for each one (e.g. "Italy"), habits that stay due during them (e.g. medicine), habits hidden from Today during them, no reminders
- Setting for the first day of the week
- Habits on chosen days of the month, e.g. the 1st
- Months from one year to the next for a yearly habit, e.g. from November to February: its year would no longer be the calendar year
- Native iOS app with Capacitor, home-screen widgets in Swift
- App Store release: developer account (about €99 a year), Apple review, privacy policy, in-app account deletion
- Sign in with Apple
- Encrypt habit names on the phone (end-to-end): the server would still compute streaks and statistics from the dates
- Android
