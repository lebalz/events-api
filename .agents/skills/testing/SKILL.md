---
name: testing
description: How to write and run the tests of the Events API. Use for every code change (feature, bug fix, refactoring, migration), since each one needs a test, and before running any test command, since the tests wipe the configured database.
---

# Testing

Every code change comes with a test in the same change. The tests run with Jest against a real PostgreSQL database.

## Run the tests safely

**After each test, all records of the database in `DATABASE_URL` are deleted** (`tests/config/db-cleaner.ts`). In the dev container this variable points to the development database. Set it to the test database in each command; see "Protect the development database" in [`AGENTS.md`](../../../AGENTS.md) for the setup.

```bash
export TEST_DB="postgresql://postgres:postgres@localhost:5432/events_api_test?schema=public"

# a single file
DATABASE_URL="$TEST_DB" yarn unit tests/unit/__tests__/semesters.test.ts
DATABASE_URL="$TEST_DB" yarn integration tests/integration/semester.spec.ts
# only the tests matching a name (works with `yarn integration` only)
DATABASE_URL="$TEST_DB" yarn integration tests/integration/semester.spec.ts -t 'GET'
```

- Shell variables may not persist between the commands of an agent: set `TEST_DB` in the same command, or write the url out.
- After a new migration, run `DATABASE_URL="$TEST_DB" yarn prisma migrate deploy` first.
- Do not run two test commands at the same time: they share the database.

## Choose the test

Test a behavior at the lowest level that can show it, and each endpoint at least once through http.

| Change | Test | Where |
| --- | --- | --- |
| Pure function (`*.helpers.ts`, `src/services/helpers/`) | input and output, without database records | `tests/unit/__tests__/` (`helpers.test.ts` or the file of the record) |
| Model method | result, stored record, thrown `HTTP4xxError` | `tests/unit/__tests__/<records>.test.ts` |
| Route, controller, access matrix | status code, body, notifications, for each kind of user | `tests/integration/<record>.spec.ts` |
| Service (import, sync, ics) | resulting records or files, from a small stub | `tests/unit/__tests__/services.test.ts`, stubs in `tests/integration/stubs/` |
| Database view | records which must and must not appear in the view | the test of the model or service that queries it |
| Migration with constraints or cascades | the rejected write or the cascaded deletion | the test of the record |
| Socket.io request (`socketEvents.ts`) | the service function it calls | `tests/unit/__tests__/services.test.ts` |
| Mail notification | recipients and displayed properties, extracted into functions (`notifiableUsers`, `getChangedProps`) | `tests/unit/__tests__/services.test.ts` |

## What to cover

**New behavior**

1. The expected result, checked on the response *and* on the stored record.
2. Denied access, for each kind of user that applies: not logged in (401), another user, a group member, an admin. Check that the record was not changed.
3. Invalid input and missing records (400, 404).
4. The notifications: event, record and recipients (`to`), and that a failed request sends none. A draft must not be sent to users who are not allowed to see it.

**Bug fix**

Write the regression test first and see it fail for the expected reason, then fix the bug. If the fix was written first, undo it temporarily to see the test fail.

**Refactoring**

The existing tests must pass unchanged. When no test covers the code, add one before refactoring. A refactoring that needs changed assertions changes the behavior: name it as such.

## Write the test

Follow the existing files: `describe` per endpoint (`` describe(`PUT ${API_URL}/semesters/:id`, …) ``) or per model method, and an `it`/`test` name that states the behavior (`'prevents users to modify others event groups'`).

```ts
import request from 'supertest';
import { jest } from '@jest/globals';
import app, { API_URL } from '../../src/app.js';
import prisma from 'src/prisma.js';
import { Role } from 'src/models/user.js';
import { notify } from '../../src/middlewares/notify.nop.js';
import { generateSemester } from '../factories/semester.js';
import { generateUser } from '../factories/user.js';

const mNotification = <jest.Mock<typeof notify>>notify;

describe(`PUT ${API_URL}/semesters/:id`, () => {
    it('prevents users to update a semester', async () => {
        const user = await prisma.user.create({ data: generateUser({ role: Role.USER }) });
        const semester = await prisma.semester.create({ data: generateSemester({ name: 'HS26' }) });

        const result = await request(app)
            .put(`${API_URL}/semesters/${semester.id}`)
            .set('authorization', JSON.stringify({ email: user.email }))
            .send({ data: { name: 'FOO' } });

        expect(result.statusCode).toEqual(403);
        await expect(prisma.semester.findUnique({ where: { id: semester.id } })).resolves.toEqual(semester);
        expect(mNotification).toHaveBeenCalledTimes(0);
    });
});
```

- **Records:** create them with the factories in `tests/factories/` and set the properties that matter for the test explicitly, since the other values are random. Extend a factory instead of building records by hand.
- **Logged-in user:** the header `authorization: JSON.stringify({ email })` replaces the session; it only works in the test environment.
- **Dates:** use fixed dates when the result depends on them, otherwise the test fails one day. For the current time in the event model, mock `eventTime.getCurrentDate` with `jest.spyOn` and restore it.
- **Independence:** each test creates its own records, since the database is emptied after each one. Do not rely on the order of the tests or of records returned without `orderBy`.
- **New table:** add it to `truncate` in `tests/helpers/db.ts`.

### Mocks

- Mock only the boundaries: Untis (`fetchUntis`), Socket.io (`notify`, `notifyChangedRecord`) and the clock. These modules are already mocked in `tests/config/jest.env.ts`, and mails are not sent in the test environment. Do not mock Prisma or the project's models.
- The tests run as ES modules: `jest.mock` has no effect on imports and named exports cannot be spied on. Add a module mock to `tests/config/jest.env.ts` with `jest.unstable_mockModule`, or pass the dependency as a parameter, like the `fetchUntis` argument of `syncUntis2DB`.
- Do not add a `process.env.NODE_ENV !== 'test'` branch to avoid testing something: the code that runs in production would stay untested.

### Pitfalls

- Importing a helper such as `createUser` from a `*.test.ts` file also runs the tests of that file again. Put new shared helpers into `tests/factories/` or `tests/helpers/`.
- Compare dates of a JSON response after converting them (`prepareRecord` in `tests/helpers/prepareRecord.ts`).
- Await each `expect(…).resolves` and `.rejects`; otherwise the test passes without checking anything.
- Do not loosen an assertion, skip a test or add `istanbul ignore` to make the checks pass. Fix the code, or report the conflict to the user.

## Before reporting back

Run `yarn typecheck --noEmit`, `yarn format:check`, and both test suites on the test database. Report which tests you added and the results, including failures.
