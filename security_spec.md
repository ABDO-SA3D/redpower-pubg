# Red Power Firestore Security Specification

## 1. Data Invariants
1. **Strict User Ownership & PII Isolation**: Customer profile documents (`/users/{userId}`) and payment proof orders (`/orders/{orderNumber}`) contain PII (`email`, `senderAccount`, `transferRef`, `receiptThumb`) and may ONLY be read by their authenticated owner (`ownerUid == request.auth.uid`) or a verified Admin.
2. **Public Status Lookup Without PII Exposure**: Status lookup by exact order code lives in `/orderTracking/{orderNumber}` containing zero PII and strictly blocking `list` queries (`allow list: if false`).
3. **Atomic Mirror Guarantee**: Creating `/orders/{orderNumber}` requires an atomic matching `/orderTracking/{orderNumber}` write (`existsAfter`) in the same batch.
4. **Role & Status Integrity**: Customers can never self-assign admin roles, cannot create orders with status other than `'pending_review'`, cannot forge `ownerUid`, and cannot modify order status once created. Only verified Admins (`saadabdo380@gmail.com` with `email_verified == true` or `/admins/{uid}`) may transition order status and `adminNote`.
5. **Terminal State Protection & Temporal Integrity**: All `createdAt` and `updatedAt` timestamps must equal `request.time`. All IDs match strict regex patterns and every string enforces explicit `.size()` bounds.

## 2. The Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Order Creation**: Unauthenticated client attempts `create` on `/orders/RP-1001`.
2. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts `create` on `/orders/RP-1002`.
3. **Identity Spoofing on Create**: User A attempts `create` on `/orders/RP-1003` with `ownerUid: "userB"`.
4. **Status Shortcutting on Create**: Customer attempts `create` on `/orders/RP-1004` with `status: "completed"`.
5. **Orphaned Order Without Tracking Mirror**: Customer creates `/orders/RP-1005` without atomically creating `/orderTracking/RP-1005`.
6. **Shadow Field Injection (Ghost Key)**: Customer creates `/users/{uid}` adding extra `isAdmin: true` or `role: "admin"` field.
7. **PII Blanket Read Attack**: User B attempts `get` on `/users/userA` or `/orders/RP-1001` owned by User A.
8. **Query Scraping Attack**: User B attempts unfiltered `list` on `/orders` or `list` on `/orderTracking`.
9. **Customer Self-Approval Update**: Customer attempts `update` on own `/orders/RP-1001` setting `status: "completed"`.
10. **Admin Email Spoof (Unverified)**: User with `email: "saadabdo380@gmail.com"` and `email_verified: false` attempts admin `update` on `/orders/RP-1001`.
11. **Value & Resource Poisoning**: Client injects a 2KB junk document ID or >240 char `adminNote` or forged client `createdAt` timestamp.
12. **Immutable Field Tampering**: Admin attempts `update` on `/orders/RP-1001` modifying `totalEgp` or `ownerUid`.
