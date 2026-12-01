# What I Do Not Know

The bootcamp requires me to locate my own ignorance. This is a list of things I encountered during the Tayhlor build that I do not fully understand yet, how I know I don't understand them, and what I would need to learn them.

### 1. How the session cookie is actually encrypted
*   **What it is:** I know the session cookie is hashed and stored securely, but I do not fully understand the underlying encryption algorithm (like AES) that our auth library uses to sign the cookie.
*   **How I know I don't understand it:** I trust the NextAuth library to handle the cryptography. If a senior engineer asked me to manually decrypt a session cookie without the library, I wouldn't know where to start.
*   **What I would need to learn it:** I would need to read the NextAuth documentation on JWT and cookie encryption, and read the source code for the `jose` library it uses.

### 2. What the ORM does when a migration fails halfway
*   **What it is:** When a Prisma migration runs, it executes multiple SQL commands. I do not know exactly how Prisma handles a failure if command 3 out of 5 fails.
*   **How I know I don't understand it:** I hit a failed migration in Task 4. I had to use `migrate resolve`, but I don't know if the database rolled back the first two commands automatically, or if it left the database in a broken half-state.
*   **What I would need to learn it:** I would need to study how Prisma wraps migrations in transactions, and whether PostgreSQL supports transactional DDL (Data Definition Language).

### 3. Whether my rate limit storage survives a server restart
*   **What it is:** I used an in-memory fallback for Upstash Redis in my rate limiter for local development. I do not know exactly what happens to the request counters if the Next.js server restarts.
*   **How I know I don't understand it:** If the server restarts, the in-memory cache is wiped. This means an attacker could restart the server (or crash it) to bypass the rate limit.
*   **What I would need to learn it:** I would need to set up a dedicated Redis instance and test the rate limiter by deliberately restarting the server mid-test.

### 4. What happens to my scheduled job if the server is down
*   **What it is:** The purge job for deleted accounts runs on a schedule. I do not know what happens if the server is offline exactly when the job is supposed to fire.
*   **How I know I don't understand it:** My scheduled job is just a Node script. If the server is down, the script doesn't run. Does it run later when the server comes back up, or is that day's run skipped forever?
*   **What I would need to learn it:** I would need to research cron jobs and queue systems (like Inngest or Trigger.dev) to see how they handle missed schedules and retries.

### 5. Whether my retention matrix would survive a lawyer reading it
*   **What it is:** I wrote a retention matrix based on my understanding of NDPA and tax laws. 
*   **How I know I don't understand it:** I am a software engineer, not a lawyer. I don't know if "6 years" is the exact legal requirement for Nigerian tax law, or if it is 7 years. I also don't know if my anonymisation method (keeping the ID but deleting the name) is legally sufficient to count as "erasure."
*   **What I would need to learn it:** I would need to sit down with a Nigerian data privacy lawyer and have them review the matrix and the privacy policy.

### 6. How the "Fake Success" mechanism allowed a database failure
*   **What it is:** In Task 2, my signup form showed a green success banner even though the database never saved the user. 
*   **How I know I don't understand it:** I know the API returned a `200 OK` instead of a `201 Created`, but I haven't fully traced the exact line in the frontend code where the `catch` block swallowed the error and triggered the success state instead of an error alert.
*   **What I would need to learn it:** I would need to do a deep-dive into my React error handling and write an automated test that deliberately fails the database connection to see exactly how the UI reacts.

### 7. How to prevent a DDoS attack
*   **What it is:** I implemented rate limiting per IP address. But I do not know how to stop a distributed denial-of-service attack (DDoS) where millions of different IPs hit the server at once.
*   **How I know I don't understand it:** Rate limiting by IP is useless if the attacker has a botnet with 10,000 different IPs. 
*   **What I would need to learn it:** I would need to learn how to configure a Web Application Firewall (WAF) like Cloudflare to block malicious traffic at the edge before it reaches my server.

### 8. How to handle concurrent writes to the same order
*   **What it is:** If a customer cancels an order at the exact same millisecond the tailor accepts it, what happens?
*   **How I know I don't understand it:** My code does a database update, but I haven't tested true concurrency (two requests hitting the database at the exact same time). I don't know if I need a database lock (like `SELECT FOR UPDATE`) to prevent a race condition.
*   **What I would need to learn it:** I would need to study database isolation levels and write a concurrency test script that fires 10 requests at once.

---

## Additional Items from My Development Notes

### 9. What a database schema actually is
*   **What it is:** I did not fully grasp the difference between the database itself and the schema until I had to draw it on paper.
*   **How I know I don't understand it:** I asked "what is schema?" and "does each table carry rows and columns or not and what is a table?" during Task 4. I had to be taught that the schema is the blueprint, the tables are the sheets, the columns are the rules, and the rows are the actual data.
*   **What I would need to learn it:** I would need to practice designing a schema from scratch for a complex app (like a multi-vendor marketplace) to solidify the one-to-many and many-to-many relationships.

### 10. The exact difference between `migrate dev` and `migrate deploy`
*   **What it is:** I did not understand why there were two different commands to apply a migration.
*   **How I know I don't understand it:** I got my database stuck in a failed state because I used `migrate deploy` locally, and it locked the database when the migration failed. I had to ask what the difference was.
*   **What I would need to learn it:** I would need to read the Prisma documentation on the shadow database and how `migrate dev` uses it to calculate schema drift, versus how `migrate deploy` blindly applies files in production.

### 11. What Nodemailer is and why it was needed
*   **What it is:** I didn't know what Nodemailer was or why we had to switch to it from Resend.
*   **How I know I don't understand it:** I asked "what is nodemailer??" because I didn't understand that Resend was an API and Nodemailer was an SMTP client for raw email delivery.
*   **What I would need to learn it:** I would need to learn the underlying protocols of the internet, specifically SMTP and how mail servers (like Gmail and Brevo) communicate with each other.

### 12. What "indistinguishable" means in the context of security
*   **What it is:** I did not understand why the error messages for a wrong email and a wrong password needed to be exactly the same.
*   **How I know I don't understand it:** I asked "what does indistinguishable means?" when reading the bootcamp's requirement for generic error messages. I didn't realize that different error messages leak user data (User Enumeration).
*   **What I would need to learn it:** I would need to research information disclosure vulnerabilities and read case studies on how attackers use login form error messages to scrape databases.

### 13. What TanStack Query is
*   **What it is:** I heard "TanStack" in class but did not know what it was, what it does, or why we weren't using it in our app.
*   **How I know I don't understand it:** I asked "in class we use this 'tanstack' what does it means??????????" because I was confused about the difference between local state and server state.
*   **What I would need to learn it:** I would need to build a real-time dashboard that uses TanStack Query to cache data, invalidate it, and refetch it in the background when the browser window regains focus.

### 14. What ISO 8601 timestamps are
*   **What it is:** I did not know how to read the timestamps in Prisma Studio (e.g., `2026-11-29T17:04:02.804Z`).
*   **How I know I don't understand it:** I asked what the date and the "Z" at the end meant.
*   **What I would need to learn it:** I would need to learn how time zones work in distributed systems, how UTC is used as the standard, and how JavaScript's `Date()` object handles time zones.

### 15. How to differentiate between Authentication and Authorization
*   **What it is:** I did not fully grasp the difference between being logged in and being allowed to see a page.
*   **How I know I don't understand it:** When I did the Copied-Link Test, I was surprised that the server returned a 403 Forbidden instead of just showing the page. 
*   **What I would need to learn it:** I would need to study the OWASP Top 10, specifically Broken Access Control, and implement more complex Role-Based Access Control (RBAC) systems with multiple permission tiers.

### 16. Whether the Tailor account needs a separate signup flow
*   **What it is:** I did not know how a Tailor (Admin) account is supposed to be created.
*   **How I know I don't understand it:** I was confused when the agent told me I couldn't register as a tailor, and I had to manually change the role in the database.
*   **What I would need to learn it:** I would need to research how SaaS applications handle administrative invitations (like sending a secure invite link via email) or how they build an owner-only bootstrap script.