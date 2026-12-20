# HOUSE OF REVA — Administrator Setup Guide

Because HOUSE OF REVA enforces **no public registration**, **no hardcoded frontend passwords**, and **server-verified Firebase session cookies**, administrator accounts live inside Firebase Authentication and Firestore `admin_users`.

Please follow the complete setup walkthrough in [`docs/FIREBASE_SETUP.md`](./FIREBASE_SETUP.md):

1. Enable **Email/Password** in Firebase Authentication, **Cloud Firestore** (`firestore.rules`), and **Firebase Storage** (`storage.rules`).
2. Add both the Web App keys (`NEXT_PUBLIC_FIREBASE_*`) and Admin Service Account keys (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`) to `.env.local`.
3. Provision or update your Firebase admin credentials cleanly from the terminal:

```bash
npm run admin:create
```

4. Open `/admin/login` (trying to open `/admin` directly by URL redirects automatically to `/admin/login` until authenticated).
