# Safe Stock - Firestore Multi-Tenant Security Specification

## 1. Data Invariants
1. **Multi-Tenant & Ownership Boundary:** No user may read, list, create, update, or delete any entity (`products`, `tasks`, `deliveries`, `waste`, `movements`) outside of their own `ownerId` / verified restaurant tenant (`restaurantId`), except the bootstrap administrator (`tomascurado7@gmail.com`).
2. **Zero-Cost List Query Isolation:** `allow list` rules NEVER invoke `get()` or `exists()`. List queries enforce `resource.data.ownerId == request.auth.uid || isBootstrapAdmin()`, matching client-side `where('ownerId', '==', uid)` queries.
3. **Identity & Auth Invariant:** All collection reads require `request.auth != null` (except the health-check document `/test/connection` `get`). All writes require `request.auth != null` and `request.auth.token.email_verified == true`.
4. **Immutable Ownership & Tenant IDs:** Once created, a document's `id`, `restaurantId`, and `ownerId` cannot be altered (`incoming().id == existing().id`, `incoming().restaurantId == existing().restaurantId`, `incoming().ownerId == existing().ownerId`).
5. **Append-Only Ledger & Waste Logs:** Stock ledger movements (`/movements/{movementId}`) and waste records (`/waste/{wasteId}`) are strictly append-only (`allow update, delete: if false;`).
6. **Delivery Terminal State Locking:** Once a supplier delivery reaches `status == 'concluida'`, it cannot be modified (`existing().status != 'concluida'`).
7. **PII Isolation & Zero Privilege Escalation:** User profiles (`/users/{userId}`) forbid `list` entirely (`allow list: if false;`), restrict `get` to `request.auth.uid == userId || isAdmin()`, and forbid self-assignment of `role == 'admin'`. Membership documents (`/restaurants/{restaurantId}/members/{memberId}`) restrict `get` to self, restaurant owner, or admin.
8. **Strict Schema & DoW Protection:** Every `create` and `update` validates `keys().hasAll(...)`, `keys().hasOnly(...)`, exact field types, numeric ranges (`>= 0`), and `.size()` bounds on every string and array.

---

## 2. The "Dirty Dozen" Malicious & Invalid Payloads (Must Return PERMISSION_DENIED)

1. **Payload 1: Cross-Tenant Sneak Read**
   - User B (`uid-matola`) attempts `get` or `list` on User A's (`uid-central`) products or restaurant documents.
   - Result: `PERMISSION_DENIED`.

2. **Payload 2: Cross-Tenant Spoofed Create**
   - User B attempts to create a product with `ownerId: "uid-central"` or in a restaurant where they are not a member.
   - Result: `PERMISSION_DENIED`.

3. **Payload 3: Unauthenticated Access**
   - Unauthenticated client (`request.auth == null`) requests `products`, `tasks`, `deliveries`, `waste`, `movements`, `restaurants`, or `users`.
   - Result: `PERMISSION_DENIED`.

4. **Payload 4: Unverified Email Write Attempt**
   - Authenticated user with `email_verified == false` attempts to create or update a product or task.
   - Result: `PERMISSION_DENIED`.

5. **Payload 5: ID Poisoning Attack**
   - Attacker supplies path traversal or oversized document IDs (`../../../etc/passwd` or >128 chars).
   - Result: `PERMISSION_DENIED` (`isValidId(id)`).

6. **Payload 6: Shadow Update / Ghost Field Injection**
   - Attacker injects undeclared fields (`isAdmin: true`, `bypassed: true`) on `create` or `update`.
   - Result: `PERMISSION_DENIED` (`hasOnly(...)` and `affectedKeys().hasOnly(...)`).

7. **Payload 7: Tenant / Owner Hijacking (Immutable Field Tampering)**
   - Attacker updates an existing product's `restaurantId` or `ownerId`.
   - Result: `PERMISSION_DENIED`.

8. **Payload 8: Immutable Ledger & Waste Tampering**
   - Attacker attempts `update` or `delete` on `/movements/{id}` or `/waste/{id}`.
   - Result: `PERMISSION_DENIED`.

9. **Payload 9: Terminal State Bypass on Deliveries**
   - Attacker attempts to reopen or modify a finalized delivery (`status == 'concluida'`).
   - Result: `PERMISSION_DENIED`.

10. **Payload 10: PII Blanket Scraping**
    - Regular user attempts `list` on `/users` or reads another user's `/users/{otherUid}` or `/members/{otherUid}`.
    - Result: `PERMISSION_DENIED`.

11. **Payload 11: Type Confusion / Negative Stock / DoW Payload**
    - Attacker writes `currentStock: -50`, `currentStock: "100"`, or an unbounded 100KB `name` string.
    - Result: `PERMISSION_DENIED`.

12. **Payload 12: Self-Promotion to Admin**
    - User writes `role: "admin"` on `/users/{userId}` or tries to write `/admins/{userId}`.
    - Result: `PERMISSION_DENIED`.
