# Habits

A habit tracker for iPhone (installable web app), with gamification and daily, weekly, monthly and yearly dashboards.

Side project built to learn Java.

## Stack

- **Backend:** Java 25, Spring Boot 4, Maven
- **Frontend:** Angular (coming soon)
- **Database and sign-in:** PostgreSQL and Supabase Auth (coming soon)

## Project structure

```
habits/
├── backend/    REST API (Java, Spring Boot)
└── frontend/   Web app (Angular), coming soon
```

## Run the backend

Prerequisite: Java 25. Maven does not need to be installed: the `mvnw` script downloads it.

```bash
cd backend
./mvnw spring-boot:run   # starts the API on http://localhost:8080
./mvnw test              # runs the tests
```

Then open http://localhost:8080/api/hello?name=Alice
