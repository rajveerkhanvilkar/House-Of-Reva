# HOUSE OF REVA — GitHub & Vercel Deployment Guide

## 1. Repository & Security Checklist

- `.env.local` is ignored in `.gitignore` and must **never** be committed to GitHub.
- GitHub Repository: `https://github.com/rajveerkhanvilkar/House-Of-Reva`
- All uploaded images work on Vercel automatically:
  - Uses Firebase Storage when enabled, or persists compressed images cleanly in Cloud Firestore `media_assets` (works on **Vercel Free Hobby + Firebase $0 Spark Plan** with zero billing card required).

---

## 2. Deploy to Vercel

1. Go to [vercel.com/new](https://vercel.com/new) and sign in with your GitHub account.
2. Select **`rajveerkhanvilkar/House-Of-Reva`** and click **Import**.
3. Keep Framework Preset as **Next.js**.
4. Expand **Environment Variables** and copy every variable from your local `.env.local` (NOT committed to Git):
   - `NEXT_PUBLIC_FIREBASE_API_KEY`
   - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
   - `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
   - `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
   - `NEXT_PUBLIC_FIREBASE_APP_ID`
   - `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID`
   - `FIREBASE_PROJECT_ID`
   - `FIREBASE_CLIENT_EMAIL`
   - `FIREBASE_PRIVATE_KEY` *(Paste full key including `-----BEGIN PRIVATE KEY-----...-----END PRIVATE KEY-----`)*
   - `FIREBASE_STORAGE_BUCKET`
   - `FIREBASE_ADMIN_EMAILS`
   - `NEXT_PUBLIC_BOUTIQUE_EMAIL`
   - `NEXT_PUBLIC_BOUTIQUE_WHATSAPP`
   - `NEXT_PUBLIC_BOUTIQUE_PHONE_DISPLAY`
   - `NEXT_PUBLIC_BOUTIQUE_CONTACT_NAME`
   - `NEXT_PUBLIC_BOUTIQUE_CITY`
   - `NEXT_PUBLIC_PAYMENT_NUMBER`
   - `NEXT_PUBLIC_PAYMENT_UPI_ID`
5. Click **Deploy** (`pnpm build` runs automatically).

---

## 3. Firebase Final Rule Check

In Firebase Console -> **house-of-reva** -> **Firestore Database -> Rules**, publish [`firestore.rules`](../firestore.rules) so real-time `onSnapshot` live updates stream instantaneously across visitors' browsers on your Vercel URL.
