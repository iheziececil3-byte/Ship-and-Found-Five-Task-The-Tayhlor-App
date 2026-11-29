# Login Flow

The login flow is the front door of the application. It must be secure, resilient to brute-force attacks, and provide clear feedback without leaking information to attackers.

## 1. Schema Validation
Every login request is validated using a Zod schema before it touches the database. The schema enforces that the `email` field is a valid email string, and the `password` field is a non-empty string. This prevents attackers from sending malicious objects or oversized payloads that could crash the server.

## 2. Email Normalisation
The Zod schema automatically trims whitespace and converts the email to lowercase. This ensures that a user who signed up with `John@Gmail.com` can successfully log in by typing `john@gmail.com` or ` john@gmail.com `.

## 3. Database Lookup
The database is queried using the unique `email` field. The server never looks up a user by their name, because names are not unique and are easily guessed.

## 4. Password Verification
The password submitted by the user is compared against the stored hash using `bcrypt.compare()`. Because bcrypt is intentionally slow, this step takes about 300ms, which provides a natural defence against rapid automated guessing.

## 5. Rate Limiting
The login endpoint is protected by a sliding-window rate limit of 5 requests per 1 minute per IP address. If an attacker tries to brute-force the password, they will receive a `429 Too Many Requests` error after 5 attempts.

## 6. Generic Error Messages (Preventing Enumeration)
To prevent attackers from discovering which emails are registered, the server returns the exact same error message regardless of whether the email or the password was wrong. 

*   If the email does not exist, the server returns: **"Invalid email or password."**
*   If the email exists but the password is wrong, the server returns: **"Invalid email or password."**

Because the responses are indistinguishable (see `05a` and `05b`), an attacker cannot use the login form to scrape the database.

## 7. Verification Status Check (My Choice)
The bootcamp chose to let unverified members log in with a warning banner. For Tayhlor, **I chose the Hard Gate and block them completely.**

If a user has not verified their email, they cannot access the dashboard. The server checks `emailVerifiedAt` during login. If it is null, the login is rejected with the error: "Please verify your email address before logging in." (See `05c`).

**The consequence I accepted:** I accepted a higher drop-off rate during registration. If a user loses their verification email, they are locked out of their account until they use the "Resend verification" feature. This creates more friction for the user and potentially more support tickets for the tailor. However, I accepted this consequence because Tayhlor handles money and body measurements, and I want every active account to be tied to a real email address.

## 8. Fresh Session Token
On every successful login, a brand new, cryptographically secure session token is generated. The hash of this token is stored in the `Session` table, and the raw token is sent to the browser in an `HttpOnly` cookie. A token is never reused across logins.