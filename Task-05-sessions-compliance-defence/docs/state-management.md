# State Management

## 1. What does the application use?
Currently, the Tayhlor application does not use a heavy external state management library like Redux, Zustand, or TanStack Query. It relies on **local React state** (using `useState` and `useEffect`) with the server as the ultimate source of truth. Next.js Server Components handle the heavy data fetching, while individual client components handle simple UI state.

## 2. The Feature I Built
I implemented a feature where the login form carries the user's email over to the password reset form. If a user types their email, fails to log in, and clicks "Forgot password?", they do not have to retype their email on the reset page. 

The `UnifiedAuthPage` component owns the state (`carriedResetEmail`). When the user clicks the link, the state is updated, and the `ResetPasswordPanel` initializes its input field with that email.

## 3. Did I need a library for this?
No. I did not add a library because React's built-in state was perfectly sufficient. Adding Redux or TanStack Query for a simple email handoff would have been massive overkill.

Furthermore, I deliberately chose **in-memory local state** instead of a URL parameter. If I had put the email in the URL (`?email=...`), it would be saved in the browser history and server access logs, which is a privacy risk. The trade-off is that if the user hard-refreshes the reset page, the email is lost and they must retype it. I accepted this trade-off for better privacy.

## 4. When would my application genuinely require a library?
The application would genuinely require a state management library (like TanStack Query) if we added a complex, real-time dashboard. For example, if the tailor had a live order queue where new orders popped up on the screen instantly without refreshing, we would need a global store (or TanStack Query) to manage the WebSocket connection, cache the data, and update the orders list from anywhere in the app.