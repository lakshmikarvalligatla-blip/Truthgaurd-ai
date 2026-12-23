# TRUTH AI – Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **User Isolation (PII)**: `/users/{userId}` stores email, displayName, photoURL. Only the authenticated owner (`request.auth.uid == userId`) with `email_verified == true` may create or update it, and only the owner may read it. Listing `/users` is strictly denied.
2. **Role Immutability**: `role` on `/users/{userId}` is always `'USER'` on create and cannot be modified by clients.
3. **Master Gate on Subcollections**: Analyses, savedReports, and preferences under `/users/{userId}/...` can only exist and be written when the parent `/users/{userId}` document exists and belongs to `request.auth.uid`.
4. **Immutable Analysis Reports**: Once created, `analyses` and `savedReports` cannot be mutated via client updates; owners may only create, read, list (scoped by `ownerId == request.auth.uid`), or delete their own records.
5. **Strict Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time`.
6. **Bounded Payloads**: All strings and arrays have explicit `.size()` limits; no unbounded arrays or base64 blobs are stored in Firestore.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Identity Spoofing (Profile)**: User A tries to create `/users/userB` with `uid: "userB"`.
2. **Role Escalation**: User A creates `/users/userA` with `role: "ADMIN"`.
3. **Unverified Write**: User with `email_verified: false` tries to create `/users/userA`.
4. **Shadow Field Injection**: User A adds `isGoogleCertified: true` to `/users/userA`.
5. **PII Leak (Read)**: User A tries to `get` `/users/userB`.
6. **PII Scrape (List)**: User A tries to `list` `/users`.
7. **Orphaned Analysis Write**: User A writes `/users/userA/analyses/a1` before `/users/userA` exists.
8. **Cross-Tenant Analysis Spoof**: User A writes `/users/userA/analyses/a2` with `ownerId: "userB"`.
9. **ID Poisoning**: User A writes `/users/userA/analyses/invalid$id!with*spaces` or a 200-char ID.
10. **Score Poisoning**: User A writes an analysis with `credibilityScore: 999` or `truePercentage: -10`.
11. **Timestamp Forgery**: User A writes `/users/userA/preferences/settings` with a client-supplied past timestamp instead of `request.time`.
12. **Array Bomb / Value Poisoning**: User A writes an analysis with `extractedClaims` containing 25 items or `summary` > 1000 characters.

## 3. Red Team Audit Notes
- **Shadow Update Test**: Blocked by `keys().hasOnly(...)` on create and `incoming().diff(existing()).affectedKeys().hasOnly(...)` on update.
- **Email Spoofing Test**: All writes require `request.auth.token.email_verified == true`.
- **PII Blanket Test**: No `allow read: if isSignedIn();` anywhere. All reads check `isOwner(userId)`.
- **Query Trust Test**: All `allow list` rules explicitly enforce `resource.data.ownerId == request.auth.uid`.
- **Value Poisoning Test**: `isValidUserProfile`, `isValidAnalysisRecord`, and `isValidPreferences` wrap every write and update block.
