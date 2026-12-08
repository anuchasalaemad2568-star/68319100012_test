# Security Specification & Payload-First TDD

## 1. Data Invariants
1. **Authentication & Verification**: All reads and writes require a signed-in Firebase user with `request.auth.token.email_verified == true`.
2. **Store Membership Master Gate**: All reads and writes to `/stores/{storeId}/products/{productId}` and `/stores/{storeId}/stock_transactions/{transactionId}` require the caller to be a verified member in `/stores/{storeId}/members/{request.auth.uid}` (or an explicit bootstrapped admin).
3. **No Negative Stock**: `products.stock_quantity` must always be an integer `>= 0`.
4. **Arithmetic & Atomic Stock Transactions**: Every `stock_transactions` document must have `quantity > 0`, `staffUid == request.auth.uid`, `createdAt == request.time`, and consistent stock math (`IN`: `newStock == previousStock + quantity`, `OUT`: `newStock == previousStock - quantity && newStock >= 0`), and the referenced `productId` must exist (`existsAfter`).
5. **Immutable Audit Trail**: `stock_transactions` cannot be updated or deleted once created.
6. **PII Isolation**: User emails are stored strictly under `/users/{userId}/private/info` readable only by `userId == request.auth.uid` or admin.
7. **ID & Payload Bounds**: Every document ID matches `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), and every string/number field has strict type, min/max bounds, and `hasAll`/`hasOnly` key allowlists.

## 2. The "Dirty Dozen" Attack Payloads
1. Unauthenticated read of `/stores/main-store/products/prod-1` -> **PERMISSION_DENIED**
2. Unverified email (`email_verified: false`) pretending to be admin `anucha.salaemad2568@intrachai.ac.th` -> **PERMISSION_DENIED**
3. Non-member user attempting to list `/stores/main-store/products` -> **PERMISSION_DENIED**
4. Self-privilege escalation creating `/stores/main-store/members/{uid}` with `role: "manager"` -> **PERMISSION_DENIED**
5. Shadow field injection adding `isAdmin: true` or `extraField: 1` on product create -> **PERMISSION_DENIED**
6. Resource poisoning with oversized 2,000-character document ID or product name -> **PERMISSION_DENIED**
7. Negative stock write (`stock_quantity: -5`) on product update -> **PERMISSION_DENIED**
8. Forged `staffUid` in `stock_transactions` belonging to another user -> **PERMISSION_DENIED**
9. Fake timestamp (`createdAt` set to yesterday) instead of `request.time` -> **PERMISSION_DENIED**
10. Corrupted math in `stock_transactions` (`type: "OUT"`, `previousStock: 5`, `quantity: 10`, `newStock: -5`) -> **PERMISSION_DENIED**
11. Attempting to update or delete an existing `stock_transactions` audit log -> **PERMISSION_DENIED**
12. Cross-user PII read of `/users/{otherUid}/private/info` -> **PERMISSION_DENIED**
