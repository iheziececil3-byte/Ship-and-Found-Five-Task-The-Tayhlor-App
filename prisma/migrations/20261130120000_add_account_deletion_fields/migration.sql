-- Adds account-deletion scheduling and anonymisation markers to User.
-- Additive only: one nullable timestamp and one boolean with a false default.
-- No existing row is rewritten and no object is dropped or renamed.

-- AlterTable
ALTER TABLE "User"
  ADD COLUMN "scheduledForDeletionAt" TIMESTAMP(3),
  ADD COLUMN "isAnonymised" BOOLEAN NOT NULL DEFAULT false;
