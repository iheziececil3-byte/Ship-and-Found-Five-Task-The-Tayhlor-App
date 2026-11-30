import { getServerSession } from 'next-auth';
import { NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getSessionCookieName, getSessionCookieOptions } from '@/lib/session-cookie';

const GRACE_PERIOD_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * FR-72: a verified customer deletion request immediately anonymises the
 * profile, signs the user out everywhere, and schedules the remaining personal
 * data purge for after the grace period. Statutory order, payment, fitting and
 * audit records stay attached to the anonymised user tombstone (DAT-13, PRV-08).
 */
export async function DELETE() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json(
      { error: 'You must be signed in to request account deletion.' },
      { status: 401 }
    );
  }

  if (session.user.role !== 'CUSTOMER') {
    return NextResponse.json(
      { error: 'Only customer accounts can be deleted through this request.' },
      { status: 403 }
    );
  }

  const userId = session.user.id;
  const scheduledForDeletionAt = new Date(Date.now() + GRACE_PERIOD_MS);

  try {
    await prisma.$transaction(async (tx) => {
      await tx.session.deleteMany({ where: { userId } });

      await tx.user.update({
        where: { id: userId },
        data: {
          fullName: 'Deleted User',
          email: `deleted-${userId}@tayhlor.com`,
          phone: null,
          passwordHash: null,
          googleSubject: null,
          verificationCode: null,
          verificationExpires: null,
          scheduledForDeletionAt,
          isAnonymised: true,
        },
      });
    });

    const response = NextResponse.json({
      ok: true,
      message:
        'Your account has been scheduled for deletion. Your personal details have been anonymised and you have been signed out.',
      scheduledForDeletionAt: scheduledForDeletionAt.toISOString(),
    });

    response.cookies.set({
      ...getSessionCookieOptions(),
      name: getSessionCookieName(),
      value: '',
      expires: new Date(0),
      maxAge: 0,
    });

    return response;
  } catch (error) {
    console.error(
      'Account deletion request failed:',
      error instanceof Error ? error.name : 'UnknownError'
    );
    return NextResponse.json(
      { error: 'We could not process your deletion request. Please try again.' },
      { status: 500 }
    );
  }
}
