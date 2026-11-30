import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const JOB_NAME = 'purge-deleted-users';

/**
 * The v1 database is shared across environments (DAT-06), so a job run only
 * handles records carrying the environment marker of the job's own process.
 */
function getRecordEnvironment() {
  const configured = process.env.RECORD_ENVIRONMENT;
  return configured === 'TEST' || configured === 'PREVIEW' ? configured : 'LIVE';
}

function errorType(error) {
  return error instanceof Error ? error.name : 'UnknownError';
}

async function main() {
  const startedAt = new Date();
  const recordEnvironment = getRecordEnvironment();
  let purgedCount = 0;
  let failedCount = 0;

  console.log(
    `[${JOB_NAME}] start ${startedAt.toISOString()} environment=${recordEnvironment}`
  );

  try {
    const dueUsers = await prisma.user.findMany({
      where: {
        isAnonymised: true,
        scheduledForDeletionAt: { lte: new Date() },
        recordEnvironment,
      },
      select: { id: true },
    });

    for (const user of dueUsers) {
      try {
        await prisma.$transaction(async (tx) => {
          // Sessions were removed at request time. Repeat here so a retry or
          // a session created before anonymisation cannot survive the purge.
          await tx.session.deleteMany({ where: { userId: user.id } });
          await tx.measurement.deleteMany({ where: { userId: user.id } });
          await tx.assistantMessage.deleteMany({ where: { userId: user.id } });

          // Keep the audit row and its attribution, but remove the personal
          // values captured by contact-detail edits.
          await tx.contactAudit.updateMany({
            where: { customerId: user.id },
            data: { previousValue: null, newValue: null },
          });

          // Clearing the schedule marks this tombstone as purged and keeps the
          // job idempotent. The User row stays for statutory foreign keys.
          await tx.user.update({
            where: { id: user.id },
            data: {
              verificationCode: null,
              verificationExpires: null,
              scheduledForDeletionAt: null,
            },
          });
        });

        purgedCount += 1;
      } catch (error) {
        failedCount += 1;
        console.error(
          `[${JOB_NAME}] error ${new Date().toISOString()} errorType=${errorType(error)}`
        );
      }
    }
  } finally {
    console.log(
      `[${JOB_NAME}] finish ${new Date().toISOString()} usersDeleted=0 usersPurged=${purgedCount} failed=${failedCount}`
    );
  }

  if (failedCount > 0) {
    process.exitCode = 1;
  }
}

main()
  .catch((error) => {
    console.error(
      `[${JOB_NAME}] fatal ${new Date().toISOString()} errorType=${errorType(error)}`
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
