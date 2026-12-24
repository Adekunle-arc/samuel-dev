# Security Specification — Adeniran Samuel Portfolio Firestore Rules

## 1. Data Invariants
1. **Admin Authority**: Only the verified portfolio owner (`request.auth.token.email == 'samadeniran15@gmail.com' && request.auth.token.email_verified == true` or registered document in `/admins/{uid}`) may mutate profile details, projects, skills, experiences, CV metadata, media library, or read/delete private contact messages and analytics logs.
2. **Draft Isolation**: Visitors (`isAdmin() == false`) may never `get` or `list` projects whose `status` is `'draft'`.
3. **PII Isolation**: `/contact_messages` enforces write-only creation for visitors (`read: false`, server timestamp enforced); `get`, `list`, `update`, and `delete` require `isAdmin()`.
4. **Media & Photo Library Privacy**: `/profile_photos` and `/media_library` are admin-only (`allow read, write: if isAdmin()`). Public pages read only the explicitly active photo reference on `/site_profile/main`.
5. **CV Download Gate**: Public visitors can read `/cv_documents/{cvId}` only when `resource.data.allowDownload == true`.
6. **Path ID & Size Hardening**: Every document ID path variable matches `^[a-zA-Z0-9_\-]+$` (<= 128 chars) on single-doc operations, and every string/array field enforces explicit type and upper size bounds.
7. **Strict Key Allowlists & Immutable Timestamps**: Every `create` checks `hasAll` and `hasOnly` to reject ghost fields, and timestamps enforce `request.time`.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Unauthenticated Profile Tamper**: Write to `/site_profile/main` without auth -> `PERMISSION_DENIED`.
2. **Email Spoofing Attack**: Signed-in user with `email == 'samadeniran15@gmail.com'` and `email_verified == false` updating `/projects/proj1` -> `PERMISSION_DENIED`.
3. **Draft Scrape Attack**: Unauthenticated `get` or `list` on `/projects` without `status == 'published'` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on Contact Form**: `create` on `/contact_messages/msg1` including `{ ..., isAdmin: true }` -> `PERMISSION_DENIED`.
5. **Pre-Read Message Spoof**: `create` on `/contact_messages/msg1` with `read: true` -> `PERMISSION_DENIED`.
6. **Public PII Leak**: Signed-in non-admin user calling `get` or `list` on `/contact_messages` -> `PERMISSION_DENIED`.
7. **Resource Exhaustion / 1MB Poisoning**: `create` on `/contact_messages/msg1` with `message` > 3000 chars -> `PERMISSION_DENIED`.
8. **ID Poisoning**: Single-doc `get` or `create` on `/projects/bad$id..!` -> `PERMISSION_DENIED`.
9. **Foraged Timestamp**: `create` on `/contact_messages/msg1` with backdated `createdAt` (`!= request.time`) -> `PERMISSION_DENIED`.
10. **Disabled CV Read**: Unauthenticated `get` on `/cv_documents/current` when `allowDownload == false` -> `PERMISSION_DENIED`.
11. **Unbounded Array Attack on Project**: Admin-like payload with `technologies` array > 15 items -> `PERMISSION_DENIED`.
12. **Privilege Escalation**: Non-admin attempting to write `/admins/{uid}` -> `PERMISSION_DENIED`.
