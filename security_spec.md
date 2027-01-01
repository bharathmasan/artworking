# UYIRPPU Firestore Security Specification

## 1. Data Invariants
1. **Owner-Isolated PII (`/users/{userId}`)**: User emails and profiles are readable and writable strictly by the owning authenticated user (`request.auth.uid == userId`).
2. **Non-PII Public Catalog (`/artworks/{artworkId}`)**: Publicly readable for marketplace discovery. Writes require a verified authenticated account where `sellerId == request.auth.uid`. `sellerId` and `createdAt` are immutable.
3. **Scoped Commission Workflows (`/commissions/{commissionId}`)**: Readable and listable strictly by the `collectorId` or `artistId` named on the document. Status transitions follow forward progression (`inquiry -> quoted -> in_progress -> completed | declined`), and terminal statuses (`completed`, `declined`) cannot be mutated further.
4. **Private Orders & Shipping PII (`/orders/{orderId}`)**: Readable strictly by `buyerId` or a UID present in `sellerIds` (bounded list `<= 10`). Clients cannot spoof `buyerId`, mutate financial totals after creation, or regress order status from `delivered`.
5. **Server Timestamps & Strict Keys**: Every document create requires `createdAt == request.time && updatedAt == request.time`, strict `hasAll`/`hasOnly` keys, `isValidId()` path validation, and size caps on every string and array.

## 2. The "Dirty Dozen" Payloads (All Must Fail with `PERMISSION_DENIED`)
1. Unauthenticated write to `/artworks/art_1`
2. Authenticated user reading another user's `/users/other_uid`
3. User creating `/users/me` with extra shadow field `{ isAdmin: true }`
4. User creating `/artworks/bad$id` with invalid path characters
5. User creating `/artworks/art_2` spoofing `sellerId: "someone_else"`
6. User creating `/artworks/art_3` with negative price `price: -50`
7. User updating `/artworks/art_1` changing `sellerId` or `createdAt`
8. Unverified email account (`email_verified: false`) creating an artwork
9. Stranger listing `/commissions` without scoping to own `collectorId`/`artistId`
10. Collector mutating a `completed` commission back to `inquiry`
11. Collector creating `/orders/ord_1` with `sellerIds` array length `> 10`
12. Buyer modifying `total` or `artistPayout` on an existing `/orders/ord_1`
