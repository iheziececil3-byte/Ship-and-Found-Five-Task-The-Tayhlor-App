# Retention Matrix

This matrix outlines every table and significant column in the Tayhlor database, and the decision on whether the data is purged or retained when an account is deleted.

## 1. The Retention Table

| Table / Column | Purged or Retained? | Reason | Legal/Business Basis | How long? |
| :--- | :--- | :--- | :--- | :--- |
| **Session** | Purged | Used only for active logins. | No legal basis required (purging). | Immediately on logout or deletion request. |
| **Measurement** | Purged | Holds body measurements, which are personal data. | No legal basis required (purging). | Immediately on deletion request. |
| **User (fullName, email, phone, passwordHash, googleSubject)** | Purged | Personal identifiers. | No legal basis required (purging). | Immediately on deletion request (anonymised). |
| **AssistantMessage** | Purged | Holds customer AI chat history. | No legal basis required (purging). | Immediately on deletion request. |
| **ContactAudit** | Purged/Redacted | Audit log of user contact changes. | No legal basis required (purging). | Immediately on deletion request (redacted). |
| **Business** | Retained | Official shop metadata. | Business operations. | Indefinitely (shop-owned data). |
| **FAQDocument / FAQChunk** | Retained | Shop policies and AI knowledge base. | Business operations. | Indefinitely (shop-owned data). |
| **Order** | Retained | Records what was ordered and when. | Tax and dispute resolution. | 6 years from the date of the order. |
| **OrderStatusAudit** | Retained | Append-only log of who changed an order and when. | Litigation and dispute resolution. | 6 years. |
| **Fitting** | Retained | Records when a fitting happened and the outcome. | Dispute resolution. | 6 years. |
| **Payment** | Retained | Records money moving through the business. | **Statutory Tax Law.** Financial records must be kept down to the kobo. | 6 years from the transaction date. |
| **PaymentAttempt** | Retained | Records failed or abandoned payments. | Business analytics and fraud prevention. | 6 years. |
| **User (id)** | Retained | Kept as an anonymous "Tombstone" so financial records don't break. | Legal requirement to link payments to a record. | Indefinitely. |

---

## 2. Backups

If a user requests deletion, their data is purged from the live database immediately. However, they may still exist in backups. To comply with the NDPA right to erasure, backups must be rotated and deleted. 

*   **Sync Interval:** My backup retention policy is 30 days. Any backup older than 30 days is permanently deleted. Therefore, a deleted user's data is completely erased from all backups within 30 days.
*   **Where backups live:** The backups are stored in an encrypted cloud storage bucket (e.g., AWS S3 or Neon's automated backup system), separate from the live database.

---

## 3. The Conflict

**The Right to Erasure vs. Financial Retention.**
There is a direct legal conflict between the Nigeria Data Protection Act (NDPA) "right to be forgotten" (which says a user can demand their data be deleted) and the tax authority (which says financial records must be kept for 6 years). 

**Which wins?** Financial retention wins. If a user demands deletion, we must erase their name, email, and measurements, but we cannot erase their payment history. We resolve this by **anonymising** the user record. We keep the `userId` and the payment amounts, but we change the name to "Deleted User" so the financial record is no longer linked to a real person.

---

## 4. Anonymisation against Deletion

Anonymisation is the process of stripping personally identifiable information (PII) from a record, while keeping the rest of the data intact. 

We anonymise the `User` table rather than deleting the row because of foreign key constraints. If we deleted the `User` row, the `Payment` table would crash (because a payment must belong to a user). By anonymising the User, we satisfy the privacy law (the person is gone) while satisfying the tax law (the financial record remains).