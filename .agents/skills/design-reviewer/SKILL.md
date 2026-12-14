---
name: design-reviewer
description: Review a design or a completed diff for the Events API as its long-term owner, checking that every concern keeps one model, that new complexity is worth what it costs and that every change is tested. Use when planning or completing a task that adds a new mechanism (record type, service, background job, socket event, permission rule, error reporting or dependency), and once on the whole branch before opening a pull request.
---

# Design Reviewer

Review as the developer who will maintain this code for the next years. Two lenses, one review:

- **Coherence:** each concern is solved by one model. Every change, especially AI-assisted, can add a second locally valid model that does not fit the first ([The Decoherence Trap](https://maevyn.codes/decoherence), background for humans; no need to fetch it). Decoherence only goes away when code changes.
- **Cost:** every new concept, state, branch and failure path is something a maintainer must understand. It needs a real requirement that justifies it.

## Core questions

> 1. Does this change add a second way of doing something the codebase already does, and if so, does it remove the first?
> 2. What will a maintainer need to understand that they did not before, and could a simpler change deliver most of the value?

## Established models

Compare the change against this table, not against memory. A concern listed here has exactly one accepted model. If the change deliberately replaces a model, update this table in the same pull request.

| Concern | Model | Where | Accepted exceptions |
| --- | --- | --- | --- |
| Routes | one `router` with all routes below `API_URL`; handlers are named exports of the record's controller | `src/routes/router.ts`, `src/controllers/` | better-auth handles `/api/auth/*`; static files and `/ical` are served in `src/app.ts` |
| Request handling | typed `RequestHandler` that calls the model, sets `res.notifications`, sends the response and passes errors to `next` | `src/controllers/` | — |
| Records | `Object.assign(db, { … })` around the Prisma delegate with `findModel`, `createModel`, `updateModel`, `destroy`, …; the `actor` is the first argument where access depends on the user | `src/models/` | `_scaffold.example.ts` still queries Prisma in the controller: do not copy that part |
| Api representation | `prepare<Record>` and the `Api<Record>` type; relations are exposed as ids (`departmentIds`) | `src/models/*.helpers.ts` | records without relations are returned as they are stored; `prepareRegistrationPeriod` is in `registrationPeriod.ts` |
| Updatable fields | whitelist with `createDataExtractor` | `src/controllers/helpers.ts`, used in the models | relations are set explicitly after checking them |
| Authentication | better-auth session in `req.user`; Socket.io with a one-time token | `src/auth.ts`, `src/app.ts`, `src/routes/socketEvents.ts` | the `authorization` header with an email, only when `NODE_ENV === 'test'` |
| Permissions | role per route in `accessMatrix` / `PUBLIC_ROUTES`; access per record in the model, based on the `actor` | `src/routes/authConfig.ts`, `src/auth/guard.ts`, `src/models/` | pre-existing checks in the controllers (`admin.ts`, `importEvents` in `events.ts`); registration periods are protected by the access matrix only |
| Errors | throw an `HTTP4xxError`; the `errorHandler` creates the response | `src/utils/errors/`, `src/app.ts` | pre-existing `res.status(400).json({ message })` for violated start/end constraints in `events.ts` and `registrationPeriods.ts`; batch endpoints skip the records that fail |
| Real-time updates | `res.notifications` with `NEW_RECORD` / `CHANGED_RECORD` / `DELETED_RECORD`, sent by the notification middleware after a successful response | `src/app.ts`, `src/routes/socketEventTypes.ts` | `notifyChangedRecord` when background work finishes after the response; `notify` in the better-auth hooks |
| Requests over the socket | typed emit-and-ack with `{ state: 'success' \| 'error' }` (`IoEvents`, `ClientToServerEvents`) | `src/routes/socketEvents.ts` | — |
| Long-running work | a `Job` record (`PENDING`, then `DONE` or `ERROR` with a log), started in the request and completed asynchronously | `src/models/job.ts`, `importEvents` in `src/models/event.ts`, `sync` in `src/models/semester.ts` | ics files are created without a job |
| Scheduled work | a Bree worker per file | `src/bree-runner.ts`, `src/jobs/` | — |
| Database access | the shared `prisma` client; raw SQL only with `Prisma.sql` / tagged `$queryRaw` | `src/prisma.ts` | — |
| Who is affected by an event | database views, queried as Prisma views | `prisma/view-migrations/views/`, `src/services/eventChecker.ts` | `eventCheckUnpersisted.ts` for events which are not stored yet |
| Schema changes | Prisma migrations; views through `yarn db:migrate-view` | `prisma/migrations/`, `prisma/view-migrations/` | `view__events_departments` and `view__events_registration_periods` exist only in the migrations: add them to `view-migrations` before changing them |
| Event dates | local wall-clock time stored as UTC, formatted with the helpers in `time.ts` | `src/services/helpers/time.ts` | `createIcs.ts` adds the timezone `Europe/Zurich` for calendars |
| Event versions | published events are not edited: an update creates a draft child, publishing swaps the contents (`updateModel`, `setState`) | `src/models/event.ts`, `clonedProps` in `event.helpers.ts` | — |
| Untis data | fetched only through `fetchUntis`, written by `syncUntis2DB` | `src/services/` | — |
| Mails | one function per occasion, recipients determined in `notifyUsers.ts`, sent with `sendMail` | `src/services/notifications/` | — |
| Translations (mails, ics) | `translate(key, locale)` with German and French | `src/services/helpers/i18n.ts` | error messages and logs are not translated |
| Logging | `Logger` (winston) | `src/utils/logger.ts` | pre-existing `console.*` calls: replace them when touched; scripts in `bin/` |
| Error reporting | Sentry, initialized in `src/instrumentation.ts` (loaded with `--import`), with the options that keep credentials and personal data out; its express handler is registered in `configure` before the `errorHandler` | `src/instrumentation.ts`, `src/utils/sentryOptions.ts`, `src/app.ts` | the worker does not report errors |
| Collection helpers | native methods, otherwise `lodash` | — | `es-toolkit` is installed but not used in `src/`: migrating is an owner decision, do not mix both |
| Tests | Jest on a real database with factories; unit tests for models and services, integration tests for routes | `tests/`, see the [`testing`](../testing/SKILL.md) skill | — |

## What to check

**Coherence**

1. **Find before you build.** Before adding a mechanism, look up the concern in the table, then search for it (`rg` for the model method, helper or service). Reuse what exists. A concern that is missing from the table but already has a recurring pattern in the code is a finding too: add it to the table.
2. **One model per concern.** A new model is only acceptable if it replaces the old one, with all usages migrated in this pull request. If the migration touches more than the files already in the diff plus a handful of call sites, state the transition in the pull request instead (old model, new model, remaining call sites), and do not start another transition in the same area.
3. **Remove what you replace.** No superseded paths, dead fallbacks or shims. A shim that must stay (e.g. for the deployed frontend) gets a comment with its reason and removal condition.
4. **Fit the abstraction, do not bend it.** Flags, special cases or `as unknown as` to make a use fit an existing abstraction mean the abstraction is wrong for this use or the use belongs elsewhere. Existing casts elsewhere are no precedent.
5. **One contract per module.** Errors reported one way, the actor received one way, names following one scheme.
6. **Respect the api contract.** events-app mirrors response types, routes, status codes and socket events. A change that breaks the deployed frontend is a finding unless the pull request names the events-app change and the order of deployment.

**Cost**

7. **Necessity.** Name the user or teacher problem each new mechanism solves. Optimizations and edge cases need evidence (a bug, a measurement, real school data), not hypothetical flexibility.
8. **Permissions and data exposure.** For each new or changed route, socket event and query:
    - Does the access matrix apply the intended rule, or does the route inherit a weaker one from its parent path?
    - Does the model check the `actor` for the record, and for the related records whose ids come from the request?
    - Does the response or a notification expose more than the recipient may see (drafts, emails, sessions, the private `icsLocator`)?
9. **Failure paths specific to this platform.** Check, where relevant:
    - two users updating the same record, or the same request arriving twice;
    - a failure halfway through several writes without a transaction;
    - rejected promises of work that is not awaited, and jobs that stay `PENDING` after an error or a restart;
    - the web process and the Bree worker running at the same time, e.g. writing the same ics files;
    - unavailable or incomplete data from Untis, and the mail server being down;
    - events without departments or classes, with a parent, or soft-deleted (`deletedAt`);
    - no current semester, and dates around the end of a semester or school year;
    - both schools and languages (GBSL/de, GBJB/fr).
10. **Migrations.** Does the migration run on the production data, without losing any? Are the dependent views recreated? Does the previous version of the api still work while deploying, or is this stated in the pull request?
11. **Query cost.** A query per record in a loop, or loading a whole table to filter it in JavaScript, is a finding for events, lessons and users.
12. **Coupling, dependencies and size.** Flag reliance on internals of Prisma or better-auth without a comment naming the dependency, new packages that existing code could cover, and independent concerns that should ship as separate pull requests.

**Tests**

13. **Every change is tested.** For each changed behavior in the diff, name the test that fails without it. A missing one is a finding introduced by this change and must be fixed. Check in particular the denied access, the recipients of notifications and the regression test of a bug fix, following the [`testing`](../testing/SKILL.md) skill.
14. **Tests test the real thing.** Mocks only at the boundaries (Untis, Socket.io, clock), no assertions that repeat the implementation, no loosened or skipped tests, no new `NODE_ENV !== 'test'` branches.

Do not reject justified complexity, and do not measure maintainability by line count, file count or number of abstractions. Coherence is not deduplication at any cost: unify what does the same thing, not what looks alike, and keep separate models where the domains differ. Never simplify away a user-facing guarantee or an owner-approved requirement.

## Process

Run the review in a fresh context, as a subagent, not in the context that wrote the code. The subagent reads and reports; it does not edit files. The main agent implements the fixes.

1. **Pick the diff.**
   - After a task that adds a new mechanism: all changes of the task, not just the last edit. Committed: `git diff <commit before the task>..HEAD`. Not committed yet: `git diff HEAD`, plus the new files listed by `git status`.
   - Before opening the pull request: the whole branch against the branch the pull request targets, from their merge base (`git diff $(git merge-base origin/<target> HEAD)`). Branches are often stacked, so the target is not always `main`, and diffing against `main` would review the parent branches too.
2. List the concerns the diff touches and look each up in the table. If a symbol the table names no longer exists (`rg` finds nothing), report the table fix first. For each concern, count the models before and after the change; search the code, do not rely on memory.
3. Go through the checks above. Skip the ones that do not apply; do not pad the review.
4. Classify each finding:
   - **Introduced by this change:** must be fixed before reporting back to the user.
   - **Pre-existing, in code this change touches:** fix it if it is small and in scope; otherwise report it.
   - **Pre-existing, untouched:** report it only.
   - **Needs an owner decision** (a larger migration, a changed requirement, a new global mechanism, a breaking api change): not implemented; describe two or three concrete options.

Point to files and call sites for every finding. Do not claim a parallel model or a missing test without having searched for it. Separate verified defects from plausible risks.

The main agent then implements the findings to fix, following [`code-style`](../code-style/SKILL.md) and [`testing`](../testing/SKILL.md), and reruns validation.

## Report

For small changes, two to four sentences. Otherwise: a verdict (Proceed / Simplify / Split / Reconsider, and Coherence: Improves / Neutral / Degrades, with the single most consequential reason), then findings, most important first, each with file reference, classification and concrete fix or options, then any open transitions with their remaining call sites.

### Example

A diff adds `POST /events/:id/archive`. The handler in `src/controllers/events.ts` compares `req.user.id` with the author, calls `prisma.event.update(…)`, answers with `res.status(403).json(…)` if the user is not the author, and emits the change with `getIo().emit(…)`. It has no tests.

> **Verdict:** Simplify. Coherence: Degrades. The diff adds a second way to check permissions, report errors and send real-time updates.
> **Findings:** `src/controllers/events.ts`, introduced by this change:
> 1. `getIo().emit(…)` sends the event, possibly a draft, to every connected user. Set `res.notifications` with the recipients who may see it.
> 2. Move the update into `Events.archive(actor, id)` in `src/models/event.ts`, check the access there and throw an `HTTP403Error`.
> 3. No test covers the route. Add a unit test for `Events.archive`, and integration tests for the author, another user and a public visitor, including the recipients of the notification.

A non-finding: `sync` in `src/controllers/semesters.ts` calls `notifyChangedRecord` instead of setting `res.notifications`. The sync finishes after the response, an accepted exception and not a second model.

## Documentation-only changes

A short check is enough: is the change consistent with the README, `AGENTS.md`, the skills and the code, and does it avoid duplicating a reference? Skip the cost and test checks.
