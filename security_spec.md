# Security Specification - Luxe Parlor Admin & Store

## Data Invariants
1. Products must have a valid category.
2. Variants must belong to a valid product.
3. Only authorized admins in `/adminUsers` or with the bootstrapped email `ronakgarg800@gmail.com` can perform write operations on products, categories, and admin users.
4. Users can only read their own profile data.
5. orders are read-only for users (after creation) and manageable by admins.

## The Dirty Dozen Payloads (Rejection Tests)
1. **Malicious Admin Promotion**: A regular user tries to add themselves to `adminUsers`.
2. **Product Shadow Field**: Creating a product with `isFeatureEnabled: true` when it's not in the schema.
3. **Price Manipulation**: Updating a variant price to a negative value or string.
4. **Incorrect ID Injection**: Using a 2KB string as a product ID.
5. **Unauthorized Product Edit**: A non-admin trying to update product stock.
6. **Orphaned Variant**: Creating a variant with a product ID that doesn't exist.
7. **Bypassing Invariant**: Setting `status: 'active'` without required images.
8. **PII Leak**: A non-admin trying to list all users.
9. **State Shortcut**: Setting an order status to 'delivered' without valid transitional state (if applicable).
10. **Timestamp Spoof**: Providing a future `createdAt` date from the client.
11. **Large Payload Attack**: Sending a 1MB string in the product description.
12. **Self-Assigned Role**: A user setting `role: 'admin'` in their own profile doc.

## Test Suite (Conceptual)
Verified via `DRAFT_firestore.rules` and manual validation.
