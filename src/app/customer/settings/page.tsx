import type { Metadata } from 'next';
import { getServerSession } from 'next-auth';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AccountDeletionPanel } from '@/components/customer/AccountDeletionPanel';
import { SignOutButton } from '@/components/customer/SignOutButton';
import { authOptions } from '@/lib/auth';

export const metadata: Metadata = {
  title: 'Account Settings | Tayhlor Atelier',
  description: 'Manage your Tayhlor account and data deletion request.',
};

export default async function CustomerSettingsPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect('/auth?mode=login');
  }

  if (session.user.role !== 'CUSTOMER') {
    redirect('/');
  }

  return (
    <main className="min-h-screen bg-surface-container-low flex flex-col">
      <header className="border-b border-outline-variant bg-surface sticky top-0 z-10 shadow-soft">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          <Link
            href="/customer/dashboard"
            className="flex items-center gap-3 rounded-lg transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-on-primary font-display font-semibold text-xl shadow-soft">
              T
            </div>
            <div className="flex flex-col">
              <span className="font-display font-semibold text-fluid-brand text-primary leading-tight">
                Tayhlor
              </span>
              <span className="text-fluid-badge uppercase tracking-wider text-secondary font-medium">
                Customer Account Settings
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3 sm:gap-4">
            <Link
              href="/customer/dashboard"
              className="hidden sm:inline-flex py-2 px-3.5 rounded-lg border border-outline-variant bg-surface-container text-primary text-fluid-body-sm font-medium shadow-soft hover:bg-surface-container-high transition-colors"
            >
              Back to Dashboard
            </Link>
            <SignOutButton variant="secondary" />
          </div>
        </div>
      </header>

      <div className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
        <section className="space-y-2">
          <p className="text-fluid-badge uppercase tracking-wider font-semibold text-secondary">
            Privacy &amp; Account Control
          </p>
          <h1 className="font-display font-semibold text-fluid-headline-lg text-primary">
            Account Settings
          </h1>
          <p className="text-fluid-body-sm text-secondary max-w-2xl leading-relaxed">
            Review how your personal information is handled and submit a permanent account
            deletion request when you are ready.
          </p>
        </section>

        <AccountDeletionPanel />

        <div>
          <Link
            href="/"
            className="text-fluid-body-sm font-semibold text-primary hover:underline"
          >
            Return to Tayhlor home →
          </Link>
        </div>
      </div>
    </main>
  );
}
