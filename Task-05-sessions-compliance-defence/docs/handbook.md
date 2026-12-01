# The Tayhlor Technical Handbook

This handbook covers the seven core topics of the Agentic Software Bootcamp, written for the next cohort. It explains the concepts, the failures they prevent, real scenarios, and my own mistakes.

## 1. Typography, shadows, and the design system

**The Concept:**
A design system is a single source of truth for the visual language of an application. It defines the typography (fonts, sizes, weights), shadows, and colors. By defining these as "tokens" (variables like `--color-primary` or `--font-display`), the system ensures consistency across the app.

**Why it exists:**
It prevents "design drift." Without a design system, a developer might use `#101B2D` for one button and `#101B2C` for another. Over time, the app looks messy. It also prevents AI agents from generating generic, inconsistent UIs by forcing them to consume the tokens.

**A Real Scenario:**
When I was building the Tayhlor sign-up form, I noticed that the "Create Account" button was using a default Tailwind black (`#000000`), while the "Sign In" button was using a slightly different grey. Because the agent had not been fed the design tokens, it guessed the colors. The buttons looked misaligned and unprofessional. I had to extract the correct navy blue (`#101B2D`) from our Task 1 design system and explicitly tell the agent to use the `bg-primary` token instead of hardcoded hex values. Once the tokens were applied, the buttons matched perfectly.

**How it is done:**
We build the design system in Figma using the Material Design 3 tonal palettes, export it as JSON, and then convert it to CSS variables using an agent. The agent then uses those CSS variables (e.g., `bg-primary`, `text-on-primary`) rather than raw hex codes.

**Where it goes wrong:**
If the tokens are not enforced, the AI agent will hallucinate raw hex values. This breaks dark mode and accessibility. The cost is a broken UI that looks unprofessional.

**What I got wrong:**
I initially exported the Figma JSON without including the color variables. The file was missing the entire color system, and I had to re-export it. I also initially used raw hex codes in the codebase, which meant the agent ignored the design system. I had to fix this by running a search for raw values and replacing them with CSS variables.

## 2. Scaffolding, the development server, and database diagnostics

**The Concept:**
Scaffolding is the process of using an AI agent to lay down the foundational structure of an application. It is not about building the entire app at once; it is about establishing the project setup, the folder structure, the database connection, and the routing. The development server is the local environment (like `npm run dev` in Next.js) that compiles your code, hosts the application on your computer (e.g., `localhost:3000`), and hot-reloads when you make changes. Database diagnostics is the process of verifying that the application is actually saving data to the database, rather than just showing a success message on the screen.

**Why it exists:**
Scaffolding exists so you can build a stable foundation before adding complex features. If you ask an agent to build the whole app in one prompt, it will hallucinate features and create a tangled mess. The development server exists so you can test your application in real-time without deploying to a live production server. Diagnostics exist because AI agents are notorious for building "fake" functionality—where the frontend shows a success message but the backend silently fails to write to the database.

**A Real Scenario:**
When I scaffolded Tayhlor, I asked the agent to build a signup form. The form looked beautiful. When I submitted it, the UI showed a green success banner and redirected me to a dashboard. I assumed it worked. So later on, I opened Prisma Studio and realized the `User` table was completely empty. The form had been lying to me. I checked the terminal where my development server was running and saw that the API was returning a `200 OK` instead of a `201 Created`. The agent had built a fake success path, and I only caught it because I looked at the dev server logs.

**How it is done:**
To scaffold properly, you must feed the agent strict context files (like `AGENTS.md` and a PRD, rules.md, SKILLS.md and the design system) and force it to stop and ask for approval before writing code. You build only the foundation first. To run the development server, you execute `npm run dev` in your terminal and monitor the port number (e.g., 3000). To diagnose, you must look at the terminal logs for a `201` status code and use a tool like Prisma Studio to physically inspect the database rows.

**Where it goes wrong:**
If you don't diagnose, you deploy an app that loses every customer's data. If you let the agent scaffold without rules, it creates a nested folder structure that breaks your terminal commands. If you don't read the development server logs, you miss port conflicts (e.g., `Error: Port 3000 is already in use`), which will crash your server and block you from testing the app.

**What I got wrong:**
I trusted the UI. I saw the green success banner and assumed the database was working. I also let the agent run wild during the first scaffold, which resulted in a port conflict and a deeply nested folder structure. I had to spend hours killing zombie processes on my development server and debugging why my Prisma client couldn't find the database URL.

## 3. Information design, the browser head, and responsive type

**The Concept:**
Information design is the practice of organising content so it is easy for a human to scan, understand, and act upon. It involves the browser head (page titles, descriptions, SEO tags, and favicons) and the body (headings, button sizes, and responsive typography using CSS `clamp()`).

**Why it exists:**
Without information design, a page is just a wall of text. It exists to reduce cognitive load and guide the user's eye to the most important action. The browser head exists so search engines and social media can accurately describe the page. Responsive typography exists so text does not break the layout on a small phone screen.

**A Real Scenario:**
On the Tayhlor customer dashboard, the AI agent initially generated the main heading "Bespoke tailoring, crafted with timeless precision" without a maximum width. On my widescreen monitor, the text stretched across the entire display in a single, ugly line. My eyes had to travel too far to read it. I had to apply a `max-width` (using Tailwind's `max-w-4xl`) so the text wrapped onto two lines, creating a strong visual block that directs attention downward toward the "Get Started" button. 

**How it is done:**
For the browser head, you use Next.js metadata APIs to dynamically change the page title on every route (e.g., "Sign In | Tayhlor"). For the body, you set a `max-width` on headings, use `rem` units for button padding, and use CSS `clamp()` on large text to ensure it scales down smoothly on mobile devices.

**Where it goes wrong:**
If you don't set a `max-width`, the text looks messy and is hard to read. If you don't use `clamp()`, the text will overflow the screen on mobile, creating a horizontal scrollbar that ruins the user experience. If you forget to add Open Graph tags to the browser head, sharing your link on WhatsApp or LinkedIn will show a blank box instead of a preview.

**What I got wrong:**
I originally used fixed pixel values for the button padding instead of `rem` units. When I scaled the browser down to simulate a phone, the buttons stayed huge, and the text inside them looked cramped. I had to refactor the buttons to use padding in `rem` units and set the main heading to use `clamp()` so it scaled gracefully. I also initially forgot to add the custom favicon, so the browser tab showed a default blank page icon.

## 4. The working tree, branching, and client-side validation

**The Concept:**
The working tree is the pipeline of your code as it moves from your local computer, to Git's local warehouse, to GitHub (the remote server), and finally to production (where users see it). Branching is the practice of creating an isolated copy of the codebase to work on a new feature without breaking the main branch. Client-side validation is the JavaScript code that runs in the user's browser to check if form data is correct before sending it to the server.

**Why it exists:**
Version control and branching exist so you can experiment and build features safely without destroying the working app. Client-side validation exists to improve user experience. It gives users immediate feedback (like a red border around an empty field) so they don't have to wait for a slow server round-trip just to find out they forgot to type an email address.

**A Real Scenario:**
When I was building the Tayhlor signup form, I added JavaScript validation to ensure the name field had at least two words (to prevent bots from entering single letters). I tested it in the browser, and it worked perfectly. However, I then opened my terminal and sent a raw cURL request directly to the API endpoint with a single-letter name. The server accepted it and created the fake user. This proved that my client-side validation was only a convenience for human users. It provided zero security because an attacker could bypass the browser entirely.

**How it is done:**
For branching, you create a branch (e.g., `git checkout -b feature/login`), make your commits, push the branch to GitHub, and merge it via a Pull Request. For client-side validation, you use libraries like Zod or React Hook Form to check the shape and format of data before it is submitted.

**Where it goes wrong:**
If you only rely on client-side validation, your server is completely vulnerable to data injection and spam. If you forget to delete a feature branch after merging it, your Git history becomes a tangled mess. 

**What I got wrong:**
I assumed that because my React form blocked bad data, my app was secure. I had to learn the hard way that client-side validation is not a security control. I also forgot to capture the "before" state of a heading wrap in Task 2, so I had to manually break the code in the browser DevTools just to capture the evidence for the bootcamp. This taught me that evidence must be captured as you work, not reconstructed at the end.

## 5. Migrations, schema design, and email delivery

**The Concept:**
A database schema is the blueprint of your data (tables, columns, and relationships). A migration is a set of instructions that updates the live database to match the schema without losing data. Email delivery is the mechanism (like SMTP or an API) used to send automated emails (like verification codes) to users.

**Why it exists:**
Schemas exist to enforce structure so you don't store a user's name in a number field. Migrations exist so you can safely evolve the database over time as the business grows, without manually writing SQL that might break things. Email delivery exists to verify identity and communicate outside the app.

**A Real Scenario:**
In Task 4, I needed to add a required `nickname` column to a populated `User` table. I initially tried to run `npx prisma migrate dev`, but Prisma panicked. It warned me that it would have to wipe the entire database to add a required column because existing users didn't have nicknames. To safely apply the migration without deleting my test users, I had to use `npx prisma migrate deploy`, which applies the SQL without offering the destructive reset option. 

**How it is done:**
Migrations are written as SQL files in the repository and run deliberately by a human (not the AI agent) using commands like `prisma migrate deploy`. Schema design requires mapping out tables on paper first. Email delivery is done by setting up an SMTP provider (like Gmail or Brevo) and using a library like Nodemailer to send the messages in a background job so the server doesn't block.

**Where it goes wrong:**
If you let an AI agent run migrations automatically, it might accidentally delete a table with real customer data. If you use a free tier email provider without checking the restrictions, your emails will only send to your own account (which happened when I initially tried Resend). If you send emails synchronously, the registration request will take 10+ seconds, and users will think the app is broken.

**What I got wrong:**
I used `migrate deploy` for local development and got my database stuck in a failed state. I also used Resend for email, only to discover their free tier sandbox restricts sending to anyone but the account owner. I had to rip out Resend and rebuild the flow using Nodemailer and Brevo SMTP so real users could receive their codes. Finally, I initially sent the emails synchronously, which took 12.5 seconds. I had to move it to a background job to keep the response time at 1.5 seconds.

## 6. Server-side validation, hashing, rate limiting and verification

**The Concept:**
Server-side validation is the process of checking data on the backend before it touches the database. Hashing is the process of turning a password into a one-way string of characters so it cannot be reversed. Rate limiting is restricting how many requests a user can make in a certain timeframe. Verification is proving a user owns an email address.

**Why it exists:**
Client-side validation can be bypassed, so server-side validation (using Zod) is the only real security. Hashing exists so that if the database is stolen, the attacker cannot read the passwords. Rate limiting exists to stop brute-force attacks and spam. Verification exists to stop bots from creating fake accounts and to ensure you can contact the user.

**A Real Scenario:**
In Task 3, I sent a cURL request directly to my API with a fake email (`a@b`) and a 1-letter name. The server accepted it and created a fake user. In Task 4, I added Zod validation to the server. I sent the exact same cURL request again. This time, the server blocked it instantly with a `400 Bad Request` and listed every single field that was invalid. It never touched the database. 

**How it is done:**
We use Zod schemas at the route handler boundary to validate payloads. We hash passwords using bcrypt with a work factor of 12. We implement rate limiting using a sliding window in Upstash Redis (with an in-memory fallback). We verify emails by generating a 6-digit code using `crypto.randomInt()`, saving it to the database with a 7-minute expiry, and sending it via Brevo SMTP in a background job.

**Where it goes wrong:**
If you use SHA-256 for passwords, hackers can guess billions of passwords per second. If you don't rate limit, attackers can brute-force passwords or spam your email provider. If you don't verify emails, users can sign up with fake emails and you can never contact them about their orders.

**What I got wrong:**
I initially forgot to add rate limiting to the `/api/auth/verify-email` route, which meant an attacker could brute-force the 6-digit code. I had to add rate limiting to fix it. I also discovered a bug in my code generation: I used `crypto.randomInt(100000, 999999)`, but the upper bound in JavaScript is exclusive, meaning the code `999999` could never be generated. I fixed it to `1000000`.

## 7. Sessions, logout, account deletion and compliance

**The Concept:**
A session is a temporary digital "wristband" (a token) the server gives a user when they log in. Logout is the process of revoking that wristband. Account deletion is the legal process of removing a user's data while complying with financial retention laws. 

**Why it exists:**
Sessions exist so the user doesn't have to type their password on every single page load. Logout exists to end the session securely so a stolen token cannot be reused. Account deletion exists because privacy laws (like the NDPA) give users the "right to be forgotten." However, compliance exists because tax and financial laws require the business to keep payment records for years, which creates a legal conflict.

**A Real Scenario:**
In Task 5, I implemented account deletion as a 30-day soft delete process. When a user requests deletion, their sessions are killed, and their name and email are immediately replaced with "Deleted User." However, their payment records are kept (linked only to an anonymous ID) for 6 years to satisfy tax laws. If the user logs in during those 30 days, they can recover their account. After 30 days, a scheduled background job permanently purges their personal measurements and AI chat history.

**How it is done:**
Sessions are stored in a database table with a hashed token and an expiry date. Logout deletes the row from the database and clears the cookie. Account deletion requires an API route that anonymises data and sets a `scheduledForDeletionAt` timestamp. A scheduled job (cron) runs daily, looks for expired timestamps, and purges the remaining personal data in a safe transaction.

**Where it goes wrong:**
If logout is only done on the frontend (clearing the cookie), an attacker who stole the session token can still use it because the server never deleted the database row. If you hard-delete a user instantly, you break your financial records and fail a tax audit. If your logout network fails but the UI still redirects the user as if they logged out, the user's session stays alive in the database, which is a massive security hole.

**What I got wrong:**
I originally logged out only on the frontend. When I tested a network failure (by throttling the network to offline), the UI redirected me to the login page, but the session row stayed active in the database. I had to fix this by updating the frontend to wait for a `200 OK` response from the server before clearing the cookie. I also initially forgot to nullify the verification code after a user successfully verified their email, which meant the code could be reused. I fixed this by clearing the code in the database inside a transaction immediately after success.