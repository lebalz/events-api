---
name: code-style
description: How to structure code so that humans can review it. Use whenever you write or modify code (controllers, models, services, jobs, migrations, scripts, tests), before writing it.
---

# Code style

Humans review all the code of this repository: write code that is easy to read and understand, even if it requires introducing intermediate abstractions.

## Structure code as a tree

Readers should see the high-level behavior first and follow implementation details only when needed.

- Keep controllers thin: call the model, set `res.notifications`, send the response. Business logic and permission checks belong in the model, longer workflows (imports, syncs, exports, mails) in a service.
- Keep public model methods focused on their main responsibility. Delegate substantial implementation details to well-named helper functions.
- Keep each function at a consistent level of abstraction. Leave short checks and straightforward transformations inline; extract details when naming them makes the overall flow easier to understand.
- Use early returns and early throws for guards (not found, not authorized, invalid input), so the main flow stays easy to follow.
- Prefer placing an orchestration function before its supporting functions when introducing a new flow. Preserve the existing structure of a file, and keep in mind that `const` functions must be defined before module-level code calls them.
- Keep extracted code close to its owner: pure functions and api types of a record in `src/models/<record>.helpers.ts`, helpers of the services in `src/services/helpers/`.
- Define one model or controller per file.
- Prefix model methods that skip the permission checks or return the raw database record with `_` (`_findRawModel`, `_forceDestroy`), and call them only from models.
- Share a repeated Prisma `include` as a constant next to the record's helpers (like `DEFAULT_INCLUDE` in `subscription.helpers.ts`) instead of copying it into another method.

For example, `updateModel` of the `Semesters` model reads as a list of guards followed by the main flow once its date checks are extracted into a function (`assertValidPeriod`, illustrative):

```ts
async updateModel(actor: User, id: string, data: Prisma.SemesterUncheckedUpdateInput) {
    if (actor.role !== Role.ADMIN) {
        throw new HTTP403Error('Not authorized');
    }
    const semester = await this.findModel(id);
    /** remove fields not updatable*/
    const sanitized = getData(data);
    assertValidPeriod({ ...semester, ...sanitized });

    return await db.update({ where: { id: id }, data: sanitized });
}
```

## Make the intent explicit

- Use well-named intermediate variables and functions to name what a piece of code computes, instead of long expressions or comments.
- Name permission rules (`const isAuthor = …`, `const isGroupMember = …`) instead of combining the checks in one condition.
- Group related lines together with line breaks, and use `{}` blocks when it helps.
- Prefer pure functions, that compute a result from their arguments, over functions with side effects. They are also the easiest to test: separate computing a result from querying the database, writing files or sending mails.

## Types

- Use the generated Prisma types (`prisma/generated/client.js`) and derive from them (`Omit`, `Pick`, `Prisma.<Model>GetPayload`) instead of redeclaring records.
- Type the body, parameters and query of a handler through `RequestHandler<Params, ResBody, ReqBody, Query>`.
- Do not add new `any` or `as unknown as`. When a cast is unavoidable, keep it at the boundary (request body, raw query, third-party data) and comment the reason if it is not obvious.
- Use the enums (`Role.ADMIN`, `EventState.DRAFT`, `RecordType.Event`, `IoRoom.ALL`), not their string values.
- Declare class fields explicitly. Do not use TypeScript constructor parameter properties (`public`, `protected`, `private` or `readonly` on constructor parameters).

## Asynchronous code

- Await every promise. When the work is meant to continue after the response (ics creation, mails), say so in a short comment and handle the rejection with `.catch(…)` and `Logger.error`: an unhandled rejection can end the process.
- Wrap writes that belong together in a `prisma.$transaction`.
- Avoid a query per item in a loop: load the records with one `findMany` and look them up in a `Map`.
- Write raw SQL only when Prisma cannot express the query, and always with `Prisma.sql` or the tagged `$queryRaw`, so that values are passed as parameters.

## Comments

- Don't comment code that is self-explanatory: when the names, the signature or the code already say it, add no comment.
- Comment the code that is weird, unexpected or surprising (a workaround, a non-obvious constraint, an order that matters): that's where readers need one.
- Keep comments short, one line when possible. Point to the details instead of writing them out: link the issue, PR, documentation or upstream bug that explains them.

```ts
// Jest ESM cannot spy on named exports here, so keep a writable seam for tests.
```

## Readability over micro-optimizations

Unless the code is on a hot path where performance matters, favor readability over micro-optimizations and clever one-liners. Iterating over a list several times with well-named steps is fine when the list is small. The number of database queries, however, matters.

## Imports

- Import project files with the `.js` extension, through the `src/…` and `prisma/…` aliases or relative paths, following the surrounding file.
- Use `import type` when only types are imported in a new import statement.
- Remove imports your change made unused. Do not reorder the other imports: the repository has no import sorter, so reordering only adds noise to the diff.

## Keep the diff small

- Change only what the task needs. Report unrelated problems instead of fixing them along the way.
- Remove leftover debug output. Use `Logger` for messages that should stay, without personal data or secrets.
- Run `yarn format` on the result.

Each code change also needs a test: continue with the [`testing`](../testing/SKILL.md) skill.
