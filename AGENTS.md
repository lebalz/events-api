# Repository Guidelines

## Project Structure & Module Organization

Events API is the backend of a school event planner (events, event groups, semesters, registration periods, Untis timetables and iCal subscriptions), built with Express, Prisma (PostgreSQL), Socket.io, better-auth and TypeScript. The frontend is [events-app](https://github.com/lebalz/events-app) (Docusaurus, React, MobX); its `docs/10-dev/` documents the architecture of both.

```
.
├── bin                    - one-off scripts (Untis fetch and sync, db cleanup, user import)
├── prisma
│   ├── schema.prisma      - data model, including the database views
│   ├── migrations         - applied migrations, never edited afterwards
│   ├── view-migrations    - SQL source of the views and the generator for their migrations
│   └── generated          - generated Prisma client (not committed)
├── src
│   ├── app.ts             - express app: middlewares, session, route guard, error handler
│   ├── server.ts          - entry point: http server and Socket.io
│   ├── auth.ts, auth/     - better-auth configuration and the route guard
│   ├── routes             - router, access matrix (`authConfig.ts`), Socket.io events and their types
│   ├── controllers        - request handlers: call a model, set the notifications, send the response
│   ├── models             - business logic and permissions per record; `*.helpers.ts` hold pure functions
│   ├── services           - imports, Untis sync, ics export, affected lessons, mail notifications
│   ├── jobs               - scheduled worker jobs, started by `bree-runner.ts`
│   └── utils              - errors, logger, configuration
└── tests
    ├── unit/__tests__     - models, helpers and services (`*.test.ts`)
    ├── integration        - http endpoints (`*.spec.ts`)
    ├── factories          - `generate*` functions for test records
    ├── helpers            - shared test helpers
    └── config             - jest setup: module mocks, truncating the database
```

### Request flow

1. `src/app.ts` loads the session user into `req.user`, then the route guard checks the role against the access matrix in `src/routes/authConfig.ts`.
2. The controller (`src/controllers/`) passes `req.user` as `actor` to the model.
3. The model (`src/models/`) checks the permissions on the record, sanitizes the input, queries the database and returns the api representation (`prepare*`). It throws an `HTTP4xxError` when something is not allowed.
4. The controller sets `res.notifications` and sends the response. Once a successful response is finished, the notification middleware emits them over Socket.io.
5. Errors passed to `next(error)` are turned into a response by the error handler in `src/app.ts`.

## Instructions

You're an expert in the following areas:

- TypeScript and Node.js (ES modules)
- Express
- Prisma and PostgreSQL (including SQL views)
- Socket.io
- better-auth
- Jest and Supertest

## Build, Test, and Development Commands

Use Node.js 24.16 or newer (`engines` in `package.json`) and Yarn (classic, `yarn.lock` v1). Run commands from the repository root. See the README for the environment variables and the database setup.

- `yarn install`: install dependencies.
- `yarn prisma generate`: generate the Prisma client, after installing and after each change to `schema.prisma`.
- `yarn dev`: start the api with reload on changes.
- `yarn typecheck --noEmit`: run TypeScript checks (without `--noEmit`, the output is written to `dist/`).
- `yarn format:check` / `yarn format`: check or apply Prettier formatting.
- `yarn unit` / `yarn integration`: run the tests. **Read the next section first.**

### Protect the development database

**The tests delete all records of the database in `DATABASE_URL` after each test.** In the dev container, `DATABASE_URL` points to the development database `events_api`, so a plain `yarn test`, `yarn unit` or `yarn integration` wipes it. `dotenv -e .test.env -- …` does not help there: it does not override variables that are already set.

Always set `DATABASE_URL` to the test database explicitly, in the same command:

```bash
# once: create the test database
psql -U postgres -h localhost -c 'create database events_api_test;'

export TEST_DB="postgresql://postgres:postgres@localhost:5432/events_api_test?schema=public"
# after each new migration
DATABASE_URL="$TEST_DB" yarn prisma migrate deploy
DATABASE_URL="$TEST_DB" yarn unit
DATABASE_URL="$TEST_DB" yarn integration
```

Never run `yarn db:reset`, `yarn db:cleanup` or `prisma migrate reset`, and never confirm a reset proposed by `prisma migrate dev`, unless the user asked for it.

## General Guidelines

- Use early returns for readability.
- Emphasize type safety and static analysis.
- Humans review all the code: always write code that is easy to read and review, following the [`code-style` skill](.agents/skills/code-style/SKILL.md).
- Every code change comes with a test, see [Testing Guidelines](#testing-guidelines).

Follow existing TypeScript patterns and `.prettierrc`: four-space indentation, single quotes, semicolons, no trailing commas, and a 110-character print width. Markdown, JSON and `.js` files are excluded from Prettier checks; format them consistently by hand.

The project uses native ES modules: imports of project files need the `.js` extension, also for TypeScript sources (`src/prisma.js`, `./event.helpers.js`). Use the `src/…` and `prisma/…` aliases or relative paths, following the surrounding file.

### Dates and times

Event dates are stored as local wall-clock time in UTC: 08:00 at school is stored as `08:00Z`. The frontend converts them.

- Never shift event dates by a timezone offset. Read their parts with the `getUTC*` methods, or format them with the helpers in `src/services/helpers/time.ts`.
- Other timestamps (`createdAt`, `updatedAt`, …) are real points in time.

### Permissions

The backend is the only place where permissions are enforced; the checks in the frontend only decide what to show. There are two levels, and both are needed:

- **Role per route:** `accessMatrix` and `PUBLIC_ROUTES` in `src/routes/authConfig.ts`. A path also matches the rules of its parent paths, and the longest matching path wins. A new route without its own entry therefore inherits the parent's rule: add an entry when it needs a stricter one.
- **Access per record:** the model method, which receives the `actor` as first argument.

Never pass `req.body` to Prisma directly. Whitelist the editable fields with `createDataExtractor`, and check the ids of related records the actor wants to connect.

### API contract

[events-app](https://github.com/lebalz/events-app) mirrors the response types, routes and Socket.io events (`src/api/`, `src/stores/IoEventTypes.ts`). Renaming or removing a field, route, status code or event breaks the deployed frontend: prefer additive changes, and name the necessary events-app change in the pull request.

### Database migrations

- Change `prisma/schema.prisma`, then create the migration with `yarn prisma migrate dev -n <name> --create-only`. Review the SQL before applying it with `yarn prisma migrate dev`. Never edit an applied migration.
- A migration must work on the production data: give new required columns a default or fill them in the migration.
- Views: edit `prisma/view-migrations/views/<view>.sql`, then run `yarn db:migrate-view <view>`, which also recreates the dependent views configured in `migrate.config.yml`. Do not edit the generated migration. Update the `view` block in `schema.prisma` when columns change.
- A column used by a view cannot be changed without recreating the view in the same deployment.

### Adding a record type

A new record type (e.g. a room) touches every layer. Do all the steps in the same change:

1. **Database:** model in `schema.prisma` and its migration.
2. **Model** (`src/models/<record>.ts`): permissions, whitelisted fields and, when the api representation differs from the database record, a `prepare<Record>` function in `<record>.helpers.ts`.
3. **Controller** (`src/controllers/<records>.ts`): the handlers with their notifications.
4. **Routes:** `src/routes/router.ts` and the access matrix in `src/routes/authConfig.ts`.
5. **Real-time updates:** `RecordType` and `TypeRecordMap` in `src/routes/socketEventTypes.ts`.
6. **Tests:** a factory, unit tests for the model, integration tests for the routes, and the new table in `truncate` (`tests/helpers/db.ts`).
7. **events-app:** api, model, store and `RecordStoreMap` (separate repository, separate pull request).

## Skills

Task-specific instructions live in skills, following the [Agent Skills](https://agentskills.io) format. Read the matching `SKILL.md` before starting one of these tasks. Claude Code looks for skills in `.claude/skills`, which is not committed: link it once with `mkdir -p .claude && ln -s ../.agents/skills .claude/skills`.

- [`code-style`](.agents/skills/code-style/SKILL.md) - Write or modify code that humans can easily review
- [`testing`](.agents/skills/testing/SKILL.md) - Write the tests that belong to every code change, and run them safely
- [`design-reviewer`](.agents/skills/design-reviewer/SKILL.md) - Keep one model per concern and justify new complexity, for tasks that add a mechanism and before each pull request

### Design review

Review with [`design-reviewer`](.agents/skills/design-reviewer/SKILL.md) before reporting back to the user:

- After a task that adds a new mechanism (record type, service, background job, socket event, permission rule, error reporting or dependency), review the task's full diff. When working on several tasks in parallel, run the review once all of them are complete.
- Before opening a pull request, always review the whole branch.

Run each review in a fresh context with a subagent that follows the skill; it reports findings and does not edit files.

1. Implement the resulting changes in the main agent, following [`code-style`](.agents/skills/code-style/SKILL.md) and [`testing`](.agents/skills/testing/SKILL.md).
2. Rerun the validation commands.
3. Do not implement findings that need an owner decision, such as larger migrations, frontend (events-app) changes or changed requirements. Report them to the user with concrete options.

## Testing Guidelines

**Every code change comes with a test in the same change**, following the [`testing` skill](.agents/skills/testing/SKILL.md):

- New behavior: tests for the expected result, the denied access and the invalid input.
- Bug fix: a regression test that fails without the fix.
- Refactoring: existing tests must cover the code. If they do not, add them before refactoring.

Only changes that do not affect the running code (documentation, comments, formatting, development tooling) need no test. If something cannot reasonably be tested, tell the user why instead of skipping it silently.

A task is done when `yarn typecheck --noEmit`, `yarn format:check`, `yarn unit` and `yarn integration` pass (the tests on the test database).

## Commit & Pull Request Guidelines

Recent commits use short, imperative subjects, sometimes with a prefix such as `feature:` (e.g. `cascade user deletion to event subscriptions`). Follow that style and keep commits focused. Commit only when the user asks for it.

In pull requests, describe the behavior change, link relevant issues, and report the validation commands. Mention migrations, new environment variables and required events-app changes. Ensure that the CI checks pass (`.github/workflows/`: unit tests, integration tests, Prettier). Add a postfix `(AI-Assisted)` to the PR title if AI tools were used to generate code or content.

## Configuration & Secrets

Document new environment variables in the README and in `example.env`. Keep credentials (`.env`, `.test.env`) and personal data (database dumps, exports from Untis) out of commits, tests and logs.

## Agent delegation

For complex tasks, delegate independent work to subagents:

- Use a subagent to investigate relevant code and existing patterns (and the events-app, when the api contract matters).
- Use a subagent with a fresh context to run the [design review](#design-review) on the completed changes.
- The main agent implements changes and runs validation.
- Avoid having multiple agents edit the same files or run the tests at the same time: they share the test database.
- Keep simple tasks in the main agent.
