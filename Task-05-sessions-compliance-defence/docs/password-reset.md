# Password Reset

## Why Password Reset Kills All Sessions
Ordinary sessions can persist because they represent a user's normal daily activity. A password reset is different. It is usually triggered because the user forgot their password, or because they suspect their account has been compromised. Therefore, resetting the password must immediately destroy every active session on every device (wiping the `Session` table rows for that user). This ensures that if an attacker had stolen a session cookie, they are instantly locked out the moment the legitimate user changes their password.

## Which industries would treat them the same way?
High-security industries like **banking, fintech, and healthcare** treat *ordinary password changes* the same way as resets. In these industries, if a user voluntarily changes their password from their settings page (not because they forgot it), the system still destroys all other active sessions. This is a strict compliance requirement to ensure that any potentially compromised device is logged out immediately.