import type { Metadata } from 'next';
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { TailorDashboardView } from '@/components/tailor/TailorDashboardView';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const metadata: Metadata = {
  title: 'Tailor Dashboard | Tayhlor Atelier',
  description: 'Review incoming orders and set acceptance terms.',
};

export default async function TailorDashboardPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect('/auth?mode=login&callbackUrl=/tailor/dashboard');
  }

  // SEC-02, FR-04: the page performs its own role check in addition to the
  // middleware guard. A customer is never served tailor data.
  if (session.user.role !== 'TAILOR') {
    redirect('/customer/dashboard');
  }

  const tailor = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { recordEnvironment: true },
  });

  if (!tailor) {
    redirect('/auth?mode=login');
  }

  const orders = await prisma.order.findMany({
    where: {
      status: 'SUBMITTED',
      recordEnvironment: tailor.recordEnvironment,
    },
    include: {
      customer: {
        select: { fullName: true, email: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <TailorDashboardView
      user={{
        name: session.user.name,
        email: session.user.email,
      }}
      orders={orders.map((order) => ({
        id: order.id,
        garmentType: order.garmentType,
        description: order.description,
        createdAt: order.createdAt.toISOString(),
        customerName: order.customer.fullName,
        customerEmail: order.customer.email,
      }))}
    />
  );
}
