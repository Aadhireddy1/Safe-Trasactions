# Cloud Firestore & Storage Schema

## Cloud Firestore Collections

### 1. `users/{uid}`
Stores per-user profile and access role.
- `uid` (`string`): Firebase Auth UID (must equal document ID).
- `email` (`string`): Registered user email.
- `displayName` (`string`): Editable user name.
- `role` (`'user' | 'admin'`): Locked to `'user'` on client creation (`firestore.rules` blocks client-side self-promotion to `'admin'`).
- `createdAt` (`timestamp`): Server timestamp.

### 2. `assessments/{assessmentId}`
Stores private URL, UPI artifact, and Transaction risk assessments.
- `uid` (`string`): Owner's Firebase Auth UID.
- `type` (`'URL' | 'UPI_ARTIFACT' | 'TRANSACTION'`): Module source.
- `inputSummary` (`string`): Truncated URL/UPI summary or demo transaction amount.
- `riskScore` (`number`): Integer between `0` and `100`.
- `riskLevel` (`'LOW' | 'MEDIUM' | 'HIGH'`): Classified risk tier.
- `reasons` (`string[]`): Human-readable warning indicators and explanations.
- `indicators` (`string[]`): Machine-readable signal codes.
- `evidenceUrl` (`string | null`): Optional Cloud Storage download URL.
- `createdAt` (`timestamp`): Server timestamp.

## Cloud Storage Paths
- `user-files/{uid}/{timestamp}-{fileName}`
  - Restricted to authenticated owners (`request.auth.uid == uid`).
  - Maximum size `< 5 MB`, MIME types `image/*` or `application/pdf`.

## Admin Security Model
- Admin dashboard queries (`getAdminStats` Cloud Function & `users`/`assessments` reads) require `users/{uid}.role == 'admin'`.
- Admin privileges must only be granted server-side via Firebase Console or Firebase Admin SDK, never from client writes.
