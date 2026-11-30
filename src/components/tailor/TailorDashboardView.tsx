'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { acceptOrder } from '@/app/tailor/dashboard/actions';
import { SignOutButton } from '@/components/customer/SignOutButton';

interface IncomingOrder {
  id: string;
  garmentType: string;
  description: string;
  createdAt: string;
  customerName: string;
  customerEmail: string;
}

interface TailorDashboardViewProps {
  user: {
    name?: string | null;
    email?: string | null;
  };
  orders: IncomingOrder[];
}

type Feedback = { kind: 'success' | 'error'; message: string };

function formatReceivedAt(value: string): string {
  return new Intl.DateTimeFormat('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  }).format(new Date(value));
}

export function TailorDashboardView({ user, orders }: TailorDashboardViewProps) {
  const router = useRouter();
  const [submittingOrderId, setSubmittingOrderId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Record<string, Feedback>>({});

  async function handleAccept(
    event: FormEvent<HTMLFormElement>,
    orderId: string
  ): Promise<void> {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);
    const quotedTotalNaira = String(formData.get('quotedTotalNaira') ?? '');
    const proposedCompletionDate = String(formData.get('proposedCompletionDate') ?? '');

    setSubmittingOrderId(orderId);
    setFeedback((current) => {
      const next = { ...current };
      delete next[orderId];
      return next;
    });

    try {
      const result = await acceptOrder({
        orderId,
        quotedTotalNaira,
        proposedCompletionDate,
      });

      setFeedback((current) => ({
        ...current,
        [orderId]: {
          kind: result.ok ? 'success' : 'error',
          message: result.message,
        },
      }));

      if (result.ok) {
        form.reset();
        router.refresh();
      }
    } catch {
      setFeedback((current) => ({
        ...current,
        [orderId]: {
          kind: 'error',
          message: 'Network error. Could not accept the order. Please try again.',
        },
      }));
    } finally {
      setSubmittingOrderId(null);
    }
  }

  return (
    <div className="min-h-screen bg-surface-container-low flex flex-col">
      <header className="border-b border-outline-variant bg-surface sticky top-0 z-10 shadow-soft">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-lg transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <div
              aria-hidden="true"
              className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-on-primary font-display font-semibold text-xl shadow-soft"
            >
              T
            </div>
            <div className="flex flex-col">
              <span className="font-display font-semibold text-fluid-brand text-primary leading-tight">
                Tayhlor
              </span>
              <span className="text-fluid-badge uppercase tracking-wider text-secondary font-medium">
                Atelier Tailor Portal
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3 sm:gap-4">
            <div className="text-right hidden sm:block">
              <span className="text-fluid-body-sm font-semibold text-primary block leading-tight">
                {user.name || user.email}
              </span>
              <span className="text-fluid-badge uppercase font-medium text-secondary tracking-wider">
                Tailor
              </span>
            </div>
            <SignOutButton variant="secondary" />
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
        <section className="space-y-2">
          <p className="text-fluid-badge uppercase tracking-wider font-semibold text-secondary">
            Order review
          </p>
          <h1 className="font-display font-semibold text-fluid-headline-lg text-primary">
            Incoming orders
          </h1>
          <p className="text-fluid-body-sm text-secondary max-w-2xl leading-relaxed">
            Set the exact quoted total and proposed completion date before accepting. Accepting
            an order unlocks the customer&apos;s 70% deposit and records an audit entry.
          </p>
        </section>

        {orders.length === 0 ? (
          <section className="rounded-2xl border border-outline-variant bg-surface p-8 shadow-soft text-center space-y-2">
            <h2 className="font-display font-semibold text-fluid-title text-primary">
              No orders awaiting acceptance
            </h2>
            <p className="text-fluid-body-sm text-secondary">
              Newly submitted orders will appear here for review.
            </p>
          </section>
        ) : (
          <section className="grid gap-6" aria-label="Submitted orders">
            {orders.map((order) => {
              const orderFeedback = feedback[order.id];
              const isSubmitting = submittingOrderId === order.id;

              return (
                <article
                  key={order.id}
                  className="rounded-2xl border border-outline-variant bg-surface p-6 shadow-soft space-y-5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <h2 className="font-display font-semibold text-fluid-title text-primary">
                          {order.garmentType}
                        </h2>
                        <span className="px-2.5 py-1 rounded-full bg-primary-container text-on-primary-container text-fluid-badge font-semibold uppercase tracking-wide">
                          Submitted
                        </span>
                      </div>
                      <p className="text-fluid-body-sm text-secondary">
                        {order.customerName} · {order.customerEmail}
                      </p>
                      <p className="text-fluid-badge text-secondary">
                        Received {formatReceivedAt(order.createdAt)} (UTC)
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl bg-surface-container-low border border-outline-variant p-4">
                    <p className="text-fluid-badge uppercase tracking-wider font-semibold text-secondary mb-1">
                      Customer description
                    </p>
                    <p className="text-fluid-body-sm text-primary whitespace-pre-wrap leading-relaxed">
                      {order.description}
                    </p>
                  </div>

                  {orderFeedback ? (
                    <p
                      role="status"
                      aria-live="polite"
                      className={`text-fluid-body-sm font-medium rounded-lg px-4 py-3 border ${
                        orderFeedback.kind === 'success'
                          ? 'bg-success-container border-success text-[var(--color-on-success-container)]'
                          : 'bg-error-container border-error text-[var(--color-on-error-container)]'
                      }`}
                    >
                      {orderFeedback.message}
                    </p>
                  ) : null}

                  <form
                    onSubmit={(event) => handleAccept(event, order.id)}
                    className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto] lg:items-end"
                  >
                    <div className="space-y-1.5">
                      <label
                        htmlFor={`quoted-total-${order.id}`}
                        className="block text-fluid-label font-semibold text-primary"
                      >
                        Quoted total (NGN)
                      </label>
                      <input
                        id={`quoted-total-${order.id}`}
                        name="quotedTotalNaira"
                        type="number"
                        min="0.01"
                        step="0.01"
                        inputMode="decimal"
                        required
                        placeholder="25000.00"
                        className="w-full rounded-lg border border-outline bg-surface px-3.5 py-2.5 text-fluid-body-sm text-primary placeholder:text-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor={`completion-date-${order.id}`}
                        className="block text-fluid-label font-semibold text-primary"
                      >
                        Proposed completion date
                      </label>
                      <input
                        id={`completion-date-${order.id}`}
                        name="proposedCompletionDate"
                        type="date"
                        required
                        className="w-full rounded-lg border border-outline bg-surface px-3.5 py-2.5 text-fluid-body-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="inline-flex items-center justify-center rounded-lg bg-primary text-on-primary font-semibold text-fluid-label px-5 py-2.5 shadow-soft hover:opacity-95 transition-opacity disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      {isSubmitting ? 'Accepting...' : 'Accept Order'}
                    </button>
                  </form>
                </article>
              );
            })}
          </section>
        )}

        <div>
          <Link href="/" className="text-fluid-body-sm font-semibold text-primary hover:underline">
            Return to Tayhlor home →
          </Link>
        </div>
      </main>
    </div>
  );
}
