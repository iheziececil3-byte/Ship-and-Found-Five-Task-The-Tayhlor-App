The agent does not run these commands. The owner runs them.

# Run sheet: Add account deletion fields

Status: **PENDING OWNER RUN**. Do not mark as applied until the owner runs it.

## Change

Adds `User.scheduledForDeletionAt` (nullable `TIMESTAMP(3)`) and `User.isAnonymised` (`BOOLEAN NOT NULL DEFAULT false`). These fields support the customer deletion request flow: immediate anonymisation, a 30-day grace period, and idempotent daily purge processing. No table, column, or constraint is dropped or renamed.

Owner decision recorded for this change: after the grace period the job purges personal data but keeps the anonymised `User` row as a tombstone. Statutory order, payment, fitting, and append-only audit records stay attached to that row. This resolves the apparent conflict with `DAT-13` and `PRV-08` without deleting protected records.

## Classification

**NOT RISKY** under DB-06. The migration only adds a nullable column and a boolean column with a safe default. No existing value is rewritten and no object is dropped. A backup is not required for this classification, though the owner may take one.

Rules applied:

- DB-01, DB-05: the change is version-controlled and the owner applies it by hand.
- DAT-04, DAT-13, PRV-08: personal profile data is anonymised while financial, order, fitting and audit records remain attached to the anonymised user row.
- PRV-12: the 30-day period is an owner-specified legal process input; formal statutory retention periods still require the owner's legal review before a real-customer pilot.
- DAT-06, DAT-07, ENV-01, ENV-02: the v1 environments share one database; the purge job filters by `recordEnvironment` so test activity does not purge live records.
- JOB-02: the purge job clears `scheduledForDeletionAt` after a successful purge, so a second run does not repeat the work.

## Step 0 - Mandatory read-only precheck

- Command the owner runs by hand (read-only SQL in the selected environment's database console):

  ```sql
  SELECT column_name
  FROM information_schema.columns
  WHERE table_name = 'User'
    AND column_name IN ('scheduledForDeletionAt', 'isAnonymised');
  ```

- Target environment: the environment selected under ENV-01 and ENV-02. All v1 environments share one PostgreSQL database, so use that environment's own configuration and do not mix test and production credentials.
- Expected result: zero rows. If either column already exists, stop and reconcile the schema before applying this migration.
- Read-only check: the `SELECT` above is itself the check. No write SQL is used in this step.

## Step 1 - Apply the migration

- Command the owner runs by hand:
  `npx prisma migrate deploy --schema prisma/schema.prisma`
  with the direct, unpooled connection string (`POSTGRES_URL_NON_POOLING`) set for the selected environment. Do not use a pooled runtime connection for migrations.
- Target environment: the same environment as Step 0.
- Expected result: Prisma reports `20261130120000_add_account_deletion_fields` as applied with no SQL errors. No existing table is dropped or recreated.
- Read-only check the owner runs after the command:
  `npx prisma migrate status --schema prisma/schema.prisma`
  Expected result: `20261130120000_add_account_deletion_fields` is listed as applied, and no migration is reported as pending or modified.

### Alternative - run the SQL by hand

- Command the owner runs by hand: execute `migration.sql` against the same direct, unpooled connection, then record it with
  `npx prisma migrate resolve --applied 20261130120000_add_account_deletion_fields --schema prisma/schema.prisma`
- Target environment: the same environment as Step 1.
- Expected result: `migrate resolve` reports the migration as applied.
- Read-only check the owner runs after the command:
  `npx prisma migrate status --schema prisma/schema.prisma`
  Expected result: the migration is listed as applied. Do not run both this alternative and Step 1; pick one.

## Step 2 - Verify the new columns

- Command the owner runs by hand (read-only SQL in the selected environment's database console):

  ```sql
  SELECT column_name, data_type, is_nullable, column_default
  FROM information_schema.columns
  WHERE table_name = 'User'
    AND column_name IN ('scheduledForDeletionAt', 'isAnonymised')
  ORDER BY column_name;
  ```

- Target environment: the same environment as Step 1.
- Expected result: `scheduledForDeletionAt` is `timestamp without time zone`, nullable `YES`, with no default; `isAnonymised` is `boolean`, nullable `NO`, with default `false`.
- Read-only check: the `SELECT` above is itself the read-only check. No write SQL is used in this step.

## Step 3 - Regenerate the Prisma client

- Command the owner runs by hand: `npx prisma generate`
- Target environment: the local development machine. This command reads `prisma/schema.prisma` only and does not connect to the database.
- Expected result: `Generated Prisma Client` is reported, and `scheduledForDeletionAt` and `isAnonymised` are available on the `User` model in application code.
- Read-only check the owner runs after the command: `npx prisma validate`
  Expected result: the schema is reported as valid.

## After the migration

Deploy the application after the migration is applied. The deletion request route and the purge job code are already in the repository but remain inactive for users until the new columns exist.

The daily purge job is invoked with `npm run purge:deleted-users`. Scheduling it in Vercel or another hosting timer is a separate hosting change that requires owner approval under JOB-08; the agent has not changed any hosting schedule.

## If you must undo

Only while the new columns are unused, and only if you accept losing any scheduled deletion dates recorded since the migration:

```sql
ALTER TABLE "User" DROP COLUMN IF EXISTS "scheduledForDeletionAt";
ALTER TABLE "User" DROP COLUMN IF EXISTS "isAnonymised";
```

Then remove the migration folder from version control and run `npx prisma migrate resolve --rolled-back 20261130120000_add_account_deletion_fields --schema prisma/schema.prisma` so Prisma's history matches the database.
