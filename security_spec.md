# Security Specification: MY WATCH E-Commerce

## 1. Data Invariants
1. Products, siteConfig, and coupons can only be created, modified, or deleted by verified administrators (`email_verified == true` and bootstrapped email or `/admins/{uid}`).
2. Orders created at checkout MUST begin in `status == "Pending"`, MUST use server timestamps (`createdAt == request.time`, `updatedAt == request.time`), and MUST bind `customerUid` to either `request.auth.uid` (when signed in) or `null` (guest COD checkout).
3. Order PII (`phone`, `whatsapp`, `address`, `customerName`) can ONLY be read (`get` / `list`) by an Admin or the authenticated owner (`resource.data.customerUid == request.auth.uid`).
4. Customer PII profiles (`/customers/{customerId}`) are strictly isolated to the owner (`request.auth.uid == customerId`) or Admin; blanket listing is restricted to Admins.
5. Reviews require an authenticated, email-verified user whose `authorUid == request.auth.uid` and `rating` bounded between 1 and 5.
6. Contact messages can be submitted with bounded field sizes (`createdAt == request.time`) and can ONLY be read or managed by Admins.
7. Coupons cannot be bulk-listed (`allow list: if isAdmin()`); customers may validate a single exact coupon ID via `get`.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Shadow Field Injection on Order Create**: `{ ..., isAdmin: true, status: "Pending" }` -> Rejected by `keys().hasOnly(...)`.
2. **Order Status Shortcutting on Create**: `{ ..., status: "Delivered" }` -> Rejected by `data.status == 'Pending'`.
3. **Cross-User Order Read**: Authenticated User B reads Order owned by User A -> Rejected by `isAdmin() || resource.data.customerUid == request.auth.uid`.
4. **Guest Order Spoofing Customer UID**: Unauthenticated client sets `customerUid: "victim-uid"` -> Rejected because `customerUid` must be `null` when `request.auth == null`.
5. **Unverified Admin Email Spoof**: User with unverified email matching admin email attempts product write -> Rejected by `request.auth.token.email_verified == true`.
6. **Non-Admin Product Price Tampering**: Regular signed-in user updates `products/{id}` price to `1` -> Rejected by `isAdmin()`.
7. **Oversized ID Poisoning**: Client writes document with 500-char document ID -> Rejected by `isValidId()`.
8. **Timestamp Forgery on Order**: Client sends backdated `createdAt` instead of `request.time` -> Rejected by `incoming().createdAt == request.time`.
9. **Blanket Coupon Scraping**: Unauthenticated client runs `list` on `/coupons` -> Rejected by `allow list: if isAdmin()`.
10. **PII Leak via Contact Messages List**: Non-admin runs `list` on `/contactMessages` -> Rejected by `isAdmin()`.
11. **Review Author Spoofing**: User A submits review with `authorUid: "user-B"` -> Rejected by `data.authorUid == request.auth.uid`.
12. **Customer Profile Cross-Read**: User A reads `/customers/userB` -> Rejected by `request.auth.uid == customerId || isAdmin()`.
