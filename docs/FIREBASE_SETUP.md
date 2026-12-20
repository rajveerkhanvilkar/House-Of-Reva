# HOUSE OF REVA — Connecting Your "House of Reva" Firebase Project

Supabase has been completely removed. Your boutique now uses **Firebase Authentication**, **Cloud Firestore (real-time live sync)**, and **Firebase Storage** so every photo uploaded, edited, or deleted in `/admin` reflects **immediately** on the public website inside Liquid Glass cards.

---

## Step 1: Enable Services Inside Firebase Console ("House of Reva")

1. Open [Firebase Console](https://console.firebase.google.com/) and select your **"House of Reva"** project.
2. **Enable Authentication:**
   - Go to **Build -> Authentication -> Get started**.
   - Click **Sign-in method -> Email/Password -> Enable -> Save**.
   - *(Keep public signup disabled — only administrators you create can access `/admin`.)*
3. **Create Cloud Firestore Database:**
   - Go to **Build -> Firestore Database -> Create database**.
   - Choose **Start in production mode** and select your nearest region (e.g. `asia-south1` Mumbai for India).
   - Open the **Rules** tab and paste the contents of [`firestore.rules`](../firestore.rules), then click **Publish**.
4. **Enable Firebase Storage:**
   - Go to **Build -> Storage -> Get started**.
   - Open the **Rules** tab and paste the contents of [`storage.rules`](../storage.rules), then click **Publish**.

---

## Step 2: Copy Your 2 Sets of Keys into `.env.local`

### A) Public Web App Keys (for real-time `onSnapshot` live updates on `/`)
1. Go to **Project Settings (gear icon) -> General -> Your apps**.
2. Click the Web (`</>`) icon -> register nickname `house-of-reva-web`.
3. Copy `firebaseConfig` fields into [`.env.local`](../.env.local):
   - `NEXT_PUBLIC_FIREBASE_API_KEY` (`apiKey`)
   - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` (`authDomain`)
   - `NEXT_PUBLIC_FIREBASE_PROJECT_ID` (`projectId`)
   - `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` (`storageBucket`)
   - `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` (`messagingSenderId`)
   - `NEXT_PUBLIC_FIREBASE_APP_ID` (`appId`)

### B) Private Admin Service Account Key (for server-side Auth, uploads, and password updates)
1. Go to **Project Settings -> Service accounts**.
2. Click **Generate new private key** -> downloads a `.json` file (keep it secret; NEVER commit to Git).
3. Open that JSON file and copy these 3 values into [`.env.local`](../.env.local):
   - `FIREBASE_PROJECT_ID` (`project_id`)
   - `FIREBASE_CLIENT_EMAIL` (`client_email`)
   - `FIREBASE_PRIVATE_KEY` (`private_key` — wrap inside double quotes `"..."` keeping `\n`)
   - `FIREBASE_STORAGE_BUCKET` (same as `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`)

---

## Step 3: Create Your Administrator Password in Firebase (NOT in Frontend)

Run the provisioning script from the project root:

```bash
npm run admin:create
```

Enter:
- Administrator email (e.g. `rajveer@houseofreva.com`)
- Username (`rajveer`)
- Password (min 10 characters — e.g. `Rajveer@6699`)

This creates the encrypted user strictly inside **Firebase Authentication**, sets custom claim `{ admin: true }`, and registers the UID inside Firestore `admin_users/{uid}`.

---

## Step 4: Security Guarantees

- **Zero passwords in frontend code:** Sign-in posts to server route `/api/admin/login`, verifies with Firebase Identity Toolkit + Admin SDK, and sets a signed `HttpOnly` Firebase session cookie (`hor_firebase_session`).
- **Protected `/admin` URL:** Directly visiting `/admin` in the browser URL bar without an active Firebase session cookie immediately redirects to `/admin/login`.
- **Change Password anytime:** Inside the admin dashboard (**Change Password**), entering your current password updates credentials directly in Firebase Authentication (`adminAuth.updateUser`) and revokes old tokens.
- **Instant Live Reflection:** Whenever the admin uploads, replaces, publishes/unpublishes, or deletes a dress photo or landing image, Firestore pushes `onSnapshot` updates straight to open customer tabs — reflecting inside the Liquid Glass 4:5 frames without a reload.
