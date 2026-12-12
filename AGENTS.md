# Guidelines for AI agents

Rules for this project, updated as we go. Steps and features: [ROADMAP.md](ROADMAP.md).

## Project context

- Habit tracker for iPhone, used as an installable web app (PWA) from the home screen. Personal use for now.
- Built to **learn Java** (the user starts from zero in Java) and to **showcase on a CV**: the code must be clean, tested and easy to read.
- Stack: Java 25, Spring Boot 4 and Maven in `backend/`; Angular in `frontend/` (coming); PostgreSQL and Supabase Auth.
- **No paid dependency**: prefer free tiers and free tools. Ask before adding anything that may cost money.

## How to work with the user

- Work step by step, following [ROADMAP.md](ROADMAP.md). One step at a time: do not start the next step without a go-ahead.
- At every step, explain in the conversation, in French:
  - **what** we do,
  - **why** we do it this way, and the alternatives when relevant,
  - **how** it works, including basic concepts. Assume no Java or Spring knowledge; Angular, TypeScript and web basics are known.
- Link new concepts to what the user already knows: TypeScript, Angular, npm, React, Supabase.
- Before asking permission for a terminal command, explain in one line what it does and how it is built.
- Update [ROADMAP.md](ROADMAP.md) when a step or a feature is done.

## Language

- Everything in the repository is in English: code, identifiers, comments, docs, commit messages, branch names, API messages.
- The conversation with the user is in French.

## Architecture: hexagonal (ports and adapters)

Code is organised by feature, then by layer:

```
io.github.myracodes.habits.<feature>
├── domain/                business rules, pure Java
├── application/           use cases, and ports (interfaces the use cases need)
└── adapter/
    ├── in/web/            REST controllers, which call the use cases
    └── out/persistence/   database access, which implements the ports
```

- Dependencies point inwards: `adapter` → `application` → `domain`, never the other way.
- `domain` is pure Java: no Spring, JPA or Jackson annotations, no framework import. It is tested without starting anything.
- Use cases are plain classes. Output ports are interfaces in `application`, implemented in `adapter/out`.
- Stay pragmatic: no interface, layer or abstraction without a current use.

## Java code

- Use modern Java (25): records, enums, switch expressions, pattern matching, `java.time`.
- Value objects (no identity, immutable) are records. Entities (with an identity) are classes whose equality is based on their id.
- Validate in constructors and factory methods: an object that exists is always valid.
- The domain works with `LocalDate`, the user's local day. Time zones are handled in the adapters.
- No magic numbers for weekdays or months: use `DayOfWeek` and `Month`.
- Explicit names, no opaque abbreviations.
- Comments explain *why*, not what the code already says.
- 4-space indentation (see `.editorconfig`).

## Tests

- Every domain rule has a unit test (JUnit 5 and AssertJ), without Spring.
- Test names describe the expected behaviour, e.g. `rejectsBlankName`.
- Run `./mvnw test` in `backend/` before each commit: all tests must pass.

## Git

- One branch per step or feature: `feat/<short-name>`, `fix/<short-name>`, `docs/<short-name>`.
- Conventional Commits, in English, lowercase, with a scope: `feat(backend): ...`, `docs(global): ...`.
- The agent may commit on the working branch. It never pushes or merges: the user does.
- Never commit secrets: passwords, API keys, `.env` files.

## Front end (later)

Rules carried over from the user's other projects, for when the Angular app starts:

- No inline styles.
- Accessible colours: aim for WCAG AAA contrast (at least 7:1 for text), and use theme tokens instead of hard-coded colours.
