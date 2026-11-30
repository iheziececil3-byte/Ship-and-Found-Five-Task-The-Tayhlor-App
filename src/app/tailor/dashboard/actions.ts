'use server';

import { revalidatePath } from 'next/cache';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sendOrderAcceptedEmailInBackground } from '@/lib/email';

interface AcceptOrderInput {
  orderId: string;
  quotedTotalNaira: string;
  proposedCompletionDate: string;
}

interface AcceptOrderResult {
  ok: boolean;
  message: string;
}

class AcceptOrderError extends Error {}

function parseQuotedTotalToKobo(raw: string): number | null {
  const value = raw.trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(value)) {
    return null;
  }

  const [nairaPart, koboPart = ''] = value.split('.');
  const kobo = Number(nairaPart) * 100 + Number(koboPart.padEnd(2, '0'));

  return Number.isSafeInteger(kobo) && kobo > 0 ? kobo : null;
}

function parseCompletionDate(raw: string): Date | null {
  const value = raw.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    return null;
  }

  return date;
}

/**
 * FR-31, FR-33, FR-71, ORD-02, ORD-05: only a tailor may accept a SUBMITTED
 * order, and the exact quote and proposed date are recorded with an append-only
 * audit entry in the same transaction as the status change.
 */
export async function acceptOrder(input: AcceptOrderInput): Promise<AcceptOrderResult> {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return { ok: false, message: 'Your session has expired. Please sign in again.' };
  }

  if (session.user.role !== 'TAILOR') {
    return { ok: false, message: 'Only the tailor can accept orders.' };
  }

  const orderId = input.orderId?.trim();
  const quotedTotalKobo = parseQuotedTotalToKobo(input.quotedTotalNaira ?? '');
  const proposedCompletionDate = parseCompletionDate(input.proposedCompletionDate ?? '');

  if (!orderId) {
    return { ok: false, message: 'This order could not be identified. Please refresh and try again.' };
  }

  if (quotedTotalKobo === null) {
    return {
      ok: false,
      message: 'Enter a quoted total in NGN with no more than two decimal places.',
    };
  }

  if (!proposedCompletionDate) {
    return { ok: false, message: 'Enter a valid proposed completion date.' };
  }

  // v1 uses one database for every environment. The caller's environment is
  // therefore taken from the authenticated user, never from the form.
  const tailor = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, recordEnvironment: true },
  });

  if (!tailor) {
    return { ok: false, message: 'Your tailor account could not be found. Please sign in again.' };
  }

  let acceptedOrder: {
    id: string;
    garmentType: string;
    customer: { fullName: string; email: string };
  };

  try {
    acceptedOrder = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({
        where: {
          id: orderId,
          status: 'SUBMITTED',
          recordEnvironment: tailor.recordEnvironment,
        },
        select: {
          id: true,
          garmentType: true,
          customer: { select: { fullName: true, email: true } },
        },
      });

      if (!order) {
        throw new AcceptOrderError('This order is no longer awaiting acceptance.');
      }

      const update = await tx.order.updateMany({
        where: {
          id: orderId,
          status: 'SUBMITTED',
          recordEnvironment: tailor.recordEnvironment,
        },
        data: {
          status: 'ACCEPTED',
          quotedTotal: quotedTotalKobo,
          proposedCompletionDate,
        },
      });

      if (update.count !== 1) {
        throw new AcceptOrderError('This order is no longer awaiting acceptance.');
      }

      await tx.orderStatusAudit.create({
        data: {
          orderId: order.id,
          actorType: 'USER',
          actorId: tailor.id,
          previousStatus: 'SUBMITTED',
          newStatus: 'ACCEPTED',
          note: `Quoted total ${quotedTotalKobo} kobo; proposed completion date ${proposedCompletionDate
            .toISOString()
            .slice(0, 10)}.`,
          recordEnvironment: tailor.recordEnvironment,
        },
      });

      return order;
    });
  } catch (error) {
    if (error instanceof AcceptOrderError) {
      return { ok: false, message: error.message };
    }

    console.error('Order acceptance failed:', error instanceof Error ? error.name : 'UnknownError');
    return { ok: false, message: 'We could not accept this order. Please try again.' };
  }

  sendOrderAcceptedEmailInBackground({
    to: acceptedOrder.customer.email,
    fullName: acceptedOrder.customer.fullName,
    garmentType: acceptedOrder.garmentType,
    quotedTotalKobo,
    proposedCompletionDate,
  });

  revalidatePath('/tailor/dashboard');

  return {
    ok: true,
    message: `${acceptedOrder.garmentType} order accepted. The customer has been notified.`,
  };
}
