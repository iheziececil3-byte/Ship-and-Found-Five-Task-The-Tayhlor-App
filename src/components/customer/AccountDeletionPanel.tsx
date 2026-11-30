'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

interface DeletionConfirmationModalProps {
  isOpen: boolean;
  isSubmitting: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: () => void;
}

function DeletionConfirmationModal({
  isOpen,
  isSubmitting,
  error,
  onClose,
  onConfirm,
}: DeletionConfirmationModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousActiveElementRef = useRef<HTMLElement | null>(null);
  const isSubmittingRef = useRef(isSubmitting);

  useEffect(() => {
    isSubmittingRef.current = isSubmitting;
  }, [isSubmitting]);

  const requestClose = useCallback(() => {
    if (!isSubmittingRef.current) {
      onClose();
    }
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;

    previousActiveElementRef.current = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';

    const focusableSelector =
      'button:not([disabled]), a[href]:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

    const getFocusableElements = (): HTMLElement[] => {
      if (!dialogRef.current) return [];
      return Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(focusableSelector)
      ).filter((el) => el.offsetParent !== null || el.getClientRects().length > 0);
    };

    const focusTimer = setTimeout(() => {
      const focusables = getFocusableElements();
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        dialogRef.current?.focus();
      }
    }, 50);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        requestClose();
        return;
      }

      if (event.key !== 'Tab') return;

      const focusables = getFocusableElements();
      if (focusables.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
      previousActiveElementRef.current?.focus();
    };
  }, [isOpen, requestClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-account-modal-title"
      aria-describedby="delete-account-modal-description"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      <div
        className="fixed inset-0 backdrop-blur-sm"
        style={{ backgroundColor: 'var(--color-scrim)', opacity: 0.6 }}
        aria-hidden="true"
        onClick={requestClose}
      />

      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative z-10 w-full max-w-lg rounded-2xl border border-error bg-surface shadow-hard focus:outline-none animate-in fade-in zoom-in-95 duration-150"
      >
        <div className="px-6 py-5 border-b border-outline-variant bg-surface-container-low">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 flex-shrink-0 rounded-full bg-error-container text-error flex items-center justify-center">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
              </svg>
            </span>
            <div>
              <h2
                id="delete-account-modal-title"
                className="font-display font-semibold text-fluid-title text-primary"
              >
                Delete my account?
              </h2>
              <p className="mt-1 text-fluid-badge uppercase tracking-wider font-semibold text-error">
                This cannot be undone
              </p>
            </div>
          </div>
        </div>

        <div id="delete-account-modal-description" className="px-6 py-5 space-y-4">
          <p className="text-fluid-body-sm text-secondary leading-relaxed">
            If you continue, your name, email address, phone number, password and Google link
            will be anonymised immediately, and you will be signed out of every device.
          </p>
          <p className="text-fluid-body-sm text-secondary leading-relaxed">
            Your account then enters a <strong className="text-primary">30-day grace period</strong>.
            After that window, a scheduled job purges the remaining personal data. Order, payment,
            fitting and audit records are kept under the shop&apos;s legal recordkeeping rules.
          </p>

          <div className="rounded-xl border border-error bg-error-container px-4 py-3">
            <p className="text-fluid-body-sm font-semibold text-[var(--color-on-error-container)]">
              You will not be able to sign in again after confirming.
            </p>
          </div>

          {error ? (
            <p role="alert" className="text-fluid-body-sm font-medium text-error">
              {error}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col sm:flex-row justify-end gap-3 px-6 py-5 border-t border-outline-variant bg-surface">
          <button
            type="button"
            onClick={requestClose}
            disabled={isSubmitting}
            className="py-2.5 px-4 rounded-lg border border-outline-variant bg-surface text-primary text-fluid-label font-medium shadow-soft hover:bg-surface-container transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className="py-2.5 px-5 rounded-lg bg-error text-on-error text-fluid-label font-semibold shadow-soft hover:opacity-95 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <span
                  aria-hidden="true"
                  className="w-4 h-4 border-2 border-[color:var(--color-on-error)] border-t-transparent rounded-full animate-spin motion-reduce:animate-none"
                />
                <span>Scheduling deletion...</span>
              </>
            ) : (
              'Yes, delete my account'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export function AccountDeletionPanel() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const closeModal = useCallback(() => {
    setIsModalOpen(false);
    setError(null);
  }, []);

  const handleConfirm = async () => {
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/user/delete-request', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };

      if (!response.ok) {
        setError(
          data.error ||
            'We could not schedule your account deletion. Please try again.'
        );
        setIsSubmitting(false);
        return;
      }

      // The API clears the session cookie on success. A full navigation makes
      // the client session provider re-fetch instead of showing stale auth state.
      window.location.assign('/?accountDeletion=scheduled');
    } catch {
      setError(
        'Network error. We could not schedule your account deletion. Please try again.'
      );
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <section
        aria-labelledby="danger-zone-title"
        className="rounded-2xl border border-error bg-surface p-6 sm:p-8 shadow-soft"
      >
        <div className="flex items-start gap-4">
          <span className="w-11 h-11 flex-shrink-0 rounded-full bg-error-container text-error flex items-center justify-center">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            </svg>
          </span>
          <div className="space-y-2">
            <p className="text-fluid-badge uppercase tracking-wider font-semibold text-error">
              Danger Zone
            </p>
            <h2
              id="danger-zone-title"
              className="font-display font-semibold text-fluid-title text-primary"
            >
              Delete My Account
            </h2>
            <p className="text-fluid-body-sm text-secondary max-w-2xl leading-relaxed">
              Request permanent deletion of your Tayhlor account. Your personal details are
              anonymised immediately, followed by a 30-day grace period before the remaining
              personal data is purged.
            </p>
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="mt-2 py-2.5 px-4 rounded-lg border border-error bg-error-container text-error text-fluid-label font-semibold shadow-soft hover:opacity-95 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error"
            >
              Delete My Account
            </button>
          </div>
        </div>
      </section>

      <DeletionConfirmationModal
        isOpen={isModalOpen}
        isSubmitting={isSubmitting}
        error={error}
        onClose={closeModal}
        onConfirm={handleConfirm}
      />
    </>
  );
}
