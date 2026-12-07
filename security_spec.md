# Security Specification — KasKeluarga Firestore Rules

## 1. Data Invariants
1. **PII Isolation**: `/users/{userId}` documents (containing email, displayName, reminder preferences) are strictly readable and writable only by the authenticated verified owner (`request.auth.uid == userId`).
2. **Master Gate Family Ownership**: Subcollections (`transactions`, `budgets`, `goals`, `messages`) under `/families/{familyId}` derive access exclusively from the parent `/families/{familyId}` document (`request.auth.uid in family.data.memberUids` and `family.data.ownerId`).
3. **Identity & Creator Integrity**: Every document creation binds `createdBy == request.auth.uid` (or `senderUid == request.auth.uid` / `ownerId == request.auth.uid` / `uid == request.auth.uid`), and `createdBy`, `ownerId`, `familyId`, `id`, and `createdAt` are immutable on update. Chat messages are immutable after creation and only deletable by their sender.
4. **Temporal Integrity**: `createdAt == request.time` on creation and `updatedAt == request.time` on update.
5. **Volumetric & Type Bounds**: Every string has explicit `.size()` bounds, IDs match `^[a-zA-Z0-9_\-]+$`, amounts are strictly finite numbers within safe ranges (`amount > 0`), and arrays (`memberUids`, `memberLabels`) are capped at `<= 10` elements with first-element type validation.
6. **Zero Shadow Fields**: Every create and update enforces `keys().hasAll(...)` + `keys().hasOnly(...)` and `diff().affectedKeys().hasOnly(...)`.

## 2. "Dirty Dozen" Adversarial Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: Reading `/families/fam1/transactions/tx1` with `request.auth == null`.
2. **Unverified Email Write**: Creating a transaction when `request.auth.token.email_verified == false`.
3. **Cross-User PII Snooping**: User B reading `/users/userA`.
4. **Shadow Field Injection on Create**: Creating a transaction with extra `{ isAdmin: true }` field.
5. **Identity Spoofing on Create**: User B creating a transaction with `createdBy: "userA"`.
6. **Orphaned Subcollection Write**: Creating `/families/nonexistent/transactions/tx1`.
7. **Invalid Path ID Poisoning**: Creating `/families/fam1/transactions/tx$bad!id` or 200-char ID.
8. **Negative / Zero Monetary Amount**: Creating a transaction with `amount: -50000` or `amount: 0`.
9. **Client Timestamp Spoofing**: Creating a transaction with a hardcoded past `createdAt` instead of `request.time`.
10. **Immutable Field Mutation on Update**: Changing `createdBy`, `familyId`, or `createdAt` during an update.
11. **Unbounded Array Bomb**: Updating `memberLabels` with 15 entries (`> 10`) or non-string first element.
12. **Blanket Query Scraping**: Listing `/families` without filtering to `memberUids` containing `request.auth.uid`.
