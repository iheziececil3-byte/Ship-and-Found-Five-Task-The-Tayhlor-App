# Known Defects (Task 5)

The bootcamp requires honest documentation of defects. A perfect submission implies the project is trivial or misrepresented. Below are real defects found in the Tayhlor application during Task 5.

### 1. The Logout Network Failure (Fixed)
*   **File Location:** `src/components/customer/SignOutButton.tsx`
*   **Description:** If the network fails exactly when a user clicks "Sign Out," the frontend used to clear the cookie and redirect the user to the login page as if the logout succeeded. However, the server never received the request, so the session row remained active in the database.
*   **Production Cost:** The user believes they are logged out, but their session token is still valid. If an attacker had stolen that token, they would still have access to the account.
*   **Status:** Fixed. The frontend now waits for a `200 OK` response from the server before clearing the cookie. If the request fails, it shows an error message and keeps the user logged in.

### 2. Missing businessId Column
*   **File Location:** `prisma/schema.prisma`
*   **Description:** The PRD mentions scoping data by `businessId` for multi-tenancy, but the current schema does not have this column. The Tailor dashboard is currently scoped by the authenticated `TAILOR` role and `recordEnvironment` only.
*   **Production Cost:** If Tayhlor ever expands to host multiple tailoring shops on a single database (SaaS), a Tailor from Shop A could potentially see orders from Shop B because there is no `businessId` filter.
*   **Planned Fix:** Before launching as a multi-tenant SaaS, add a `businessId` column to all relevant tables (User, Order, Payment) and enforce row-level security filtering.

### 3. Verification Code Reuse (Tested, Not a Defect)
*   **File Location:** `src/app/api/auth/verify-email/route.ts`
*   **Description:** The bootcamp warned about a defect where a verification code could be reused after a successful verification. 
*   **Status:** **Not a defect in this build.** I tested this by successfully verifying a code, keeping the tab open, and attempting to use the exact same code again. The server correctly rejected it. The code is nullified in the database immediately after the first successful use.

### 4. Tailor Account Creation
*   **File Location:** `src/app/api/auth/register/route.ts`
*   **Description:** There is no public UI for creating a Tailor (Admin) account. The registration route hardcodes `role: 'CUSTOMER'` to prevent anyone from signing up as an admin. 
*   **Production Cost:** To onboard a new tailor, the owner must manually change the database role using Prisma Studio or a SQL script. This is not scalable for a real SaaS product.
*   **Planned Fix:** Implement a private invite-code signup flow or an owner-only admin page to promote verified users to the TAILOR role.