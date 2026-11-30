# The Broken Promise Exercise

## The Promise I removed
In my draft privacy policy, I wrote: *"You can also request deletion by calling our support line, and we will delete your data over the phone."*

**Why I removed it:** My application has no admin dashboard or backend tool for the tailor to manually delete a user's account. The only way to delete an account is through the automated `/api/user/delete-request` endpoint triggered from the user's Settings page. If a user called the tailor, the tailor would have no way to honour that request. The promise was a lie.

## Why do companies write fake promises?
Companies write promises like this because the privacy policy is usually written by the marketing or legal department, not the engineering team. They want to sound helpful and customer-focused ("We are always available to help you!"), so they invent features and workflows that sound good on paper. They forget to check if the engineering team actually built those features. This is how a legal document ends up promising something the software cannot do.