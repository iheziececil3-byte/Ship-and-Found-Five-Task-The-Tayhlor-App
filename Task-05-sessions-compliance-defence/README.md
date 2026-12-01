# Task 5: Sessions, Compliance, and Defence

## What this task was
Task 5 was the final task, focusing on holding a secure session, deleting accounts legally without breaking financial records, and documenting every decision for a technical interviewer. It combined backend security (sessions and deletion) with deep written documentation (the handbook, the retention matrix, and primary research).

## What I built
1.  **Secure Sessions:** Switched from JWT to database sessions. Every login generates a fresh, cryptographically secure token. The token is hashed in the database, and the cookie uses `HttpOnly`, `SameSite=Lax`, and `Secure` (in production).
2.  **Gating Strategy:** Chose **Hard Gating** (users cannot access the dashboard until they verify their email) and implemented the **Soft Gate** on a separate branch to prove I could do both.
3.  **Login Flow:** Enforced 8 specific security requirements, including Zod validation, email normalisation, generic error messages (to prevent enumeration), and a strict check that blocks unverified users.
4.  **Logout Edge Case:** Fixed a critical defect where a network failure during logout caused a "false logout" (the UI said logged out, but the database session remained active).
5.  **Account Deletion:** Built a full legal deletion process with a 30-day grace period. The user is anonymised immediately, sessions are revoked, and a scheduled job purges remaining personal data after 30 days while keeping the financial tombstone.
6.  **Protected Route (Tailor):** Created a protected `/tailor/dashboard` that requires the `TAILOR` role. Proved via the Copied-Link test that a Customer is blocked with a 403 Forbidden.
7.  **State Management:** Implemented a feature where the login form carries the user's email to the forgot-password form using local React state (avoiding a heavy library).
8.  **Compliance Documents:** Wrote the Retention Matrix, Privacy Policy, and the 7-section Technical Handbook.

## What I decided
*   **Hard Gating vs. Soft Gating:** I shipped Hard Gating because Tayhlor handles money and measurements. I want every active account to be tied to a verified email address. I accepted the trade-off of a higher signup drop-off rate.
*   **Anonymisation over Deletion:** The NDPA "right to be forgotten" conflicts with tax laws requiring financial records. I chose to anonymise the User record (keeping the ID but deleting the name/email) so the payment records don't break, while the person is legally erased.
*   **No State Management Library:** I deliberately did not use Redux or TanStack Query. Local React state was sufficient for the email carry-over, and adding a heavy library would have been overkill.

## What I got wrong
*   **The Logout Illusion:** I initially built the logout to clear the frontend cookie immediately. I didn't realize that if the network failed, the server session would stay active. I had to reproduce the network failure and fix the code to wait for a server confirmation before redirecting.
*   **The Tailor Account Trap:** I assumed I could just sign up as a Tailor through the UI. I learned that the system hardcodes everyone as a `CUSTOMER` for security. I had to manually promote my account in Prisma Studio to test the Tailor dashboard.
*   **Two Users, One Browser:** I misunderstood how cookies work across tabs. I thought logging in as a second user would break the app, but I learned that the browser simply updates the cookie, and the middleware correctly attaches the new user's data.

## Evidence Summary
*   `01-two-session-ids.txt`: Proof of fresh tokens.
*   `02-cookie-flags.png`: Proof of `HttpOnly` and `SameSite` flags.
*   `03a-c...`: Soft Gating flow.
*   `04a-c...`: Hard Gating flow.
*   `05-generic-errors-both-cases.png`: Proof of indistinguishable errors.
*   `06-two-users-one-browser.txt`: Proof of session isolation.
*   `07-session-row-present.png` & `08-session-row-deleted.png`: Proof of database logout.
*   `09-logout-network-failure.txt` & `10-logout-edge-case-fixed.png`: Proof of the edge case fix.
*   `12-deletion-request-locks-account.png`: Proof of anonymisation.
*   `13-scheduled-job-run-one.txt` & `14-scheduled-job-run-two.txt`: Proof the purge job is safe to run twice.
*   `15-state-management-working.mp4`: Proof of the email carry-over.
*   `16-admin-route-refused.png`: Proof of the Copied-Link test.
*   `17-published-article-screenshot.png`: Proof of the published LinkedIn/Medium article.