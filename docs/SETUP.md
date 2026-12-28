# SanwariyaStudio — Setup Guide

## Overview

SanwariyaStudio is a complete Android business management app built with React Native (Expo), TypeScript and Supabase. It provides a private admin workspace, public portfolio, enquiry form and all essential business management features.

## Prerequisites

- Node.js 20+ (LTS)
- npm 10+
- Supabase account and project
- Android device or emulator for testing
- (Optional) Vercel account for public web hosting

---

## Phase 1: Create Supabase Project

1. Go to [supabase.com](https://supabase.com) and sign in.
2. Click **New Project** → **Create new project**.
3. Enter a name (e.g., `sanwariyastudio`).
4. Choose a database password and region.
5. Wait for the project to be created.

---

## Phase 2: Configure Supabase

### 2.1 Run Database Migrations

1. Open **Supabase Dashboard** → **SQL Editor** → **New Query**.
2. Copy and run the contents of `supabase/migrations/001_init.sql`.
3. Run `supabase/migrations/002_rls.sql`.
4. Run `supabase/seed.sql` to create sample data and the initial admin user placeholder.

### 2.2 Create the Admin User

1. In Supabase Dashboard → **Authentication** → **Users** → **Add User**.
2. Email: `admin@sanwariyastudio.local`
3. Password: set your own secure password (remember it).
4. Confirm the user.

> **IMPORTANT**: The app uses this email as the single administrator account. Public registration is disabled. Only this user can sign in.

### 2.3 Configure Row Level Security (RLS)

The `002_rls.sql` script enables RLS and creates policies. Ensure the `is_admin()` function works correctly by testing:

```sql
SELECT is_admin();
```

If it returns `false` for the admin user, verify the email in `is_admin()` matches exactly.

### 2.4 Deploy Edge Function for Public Enquiries

1. Install Supabase CLI:
   ```bash
   npm install -g supabase
   ```
2. Link to your project:
   ```bash
   supabase link --project-ref your-project-ref
   ```
3. Deploy the enquiry function:
   ```bash
   supabase functions deploy submit-public-enquiry
   ```

This function handles public enquiry submissions with rate limiting.

### 2.5 Enable Public Access to Views

In Supabase Dashboard → **Authentication** → **Policies**, verify that:
- `public_portfolio_projects` has a policy allowing `SELECT` for all roles.
- `public_company_profile` has a policy allowing `SELECT` for all roles.

---

## Phase 3: Configure the App

### 3.1 Copy Environment File

```bash
cp .env.example .env
```

Edit `.env` and fill in your Supabase values:

```
EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
```

You can find these in Supabase Dashboard → **Project Settings** → **API**.

### 3.2 Install Dependencies

```bash
npm install
```

### 3.3 Start the Development Server

```bash
npx expo start
```

Press `a` to open Android emulator, or scan the QR code with the Expo Go app.

Sign in with:
- Email: `admin@sanwariyastudio.local`
- Password: the one you set in Supabase Auth.

---

## Phase 4: Public Portfolio Setup (Optional)

The app's public share links work on Android via deep links (`sanwariyastudio://public/...`).

For a web fallback (so visitors without the app can view shared projects):

1. Deploy the app to **Vercel** (or another hosting provider).
2. Set the `EXPO_PUBLIC_SITE_URL` in `.env` to your deployment URL:
   ```
   EXPO_PUBLIC_SITE_URL=https://your-app.vercel.app
   ```
3. Rebuild and redeploy.

Now share links will use the format `https://your-app.vercel.app/public/project-slug`.

### Deploying to Vercel

1. Push your code to a GitHub repository.
2. Import the repo in Vercel.
3. Vercel will auto-detect Expo and build it.
4. Add the environment variables (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_SITE_URL`) in Vercel → Project Settings → Environment Variables.
5. Deploy.

---

## Phase 5: Build APK

### 5.1 Install Expo EAS CLI

```bash
npm install -g eas-cli
```

### 5.2 Configure EAS

```bash
npx eas login
```

```bash
npx eas build:configure
```

### 5.3 Build Android APK

```bash
npx eas build --platform android --profile development
```

Wait for the build to complete (usually 5–15 minutes).

### 5.4 Download and Install

1. Once the build finishes, EAS provides a download link.
2. Download the APK to your Android device.
3. Install the APK.
4. Open SanwariyaStudio and sign in.

---

## Phase 6: First Run Checklist

1. ✅ Sign in with admin@sanwariyastudio.local
2. ✅ Go to **Settings** → **Company Profile** and update company details
3. ✅ Enable **Public Portfolio** and **Enquiry Form** if desired
4. ✅ Create your first **Project**
5. ✅ Add a **Client** and link to the project
6. ✅ Create a **Task** for the project
7. ✅ Publish the project from its detail page
8. ✅ Open **Portfolio** and copy the share link
9. ✅ Test the public link on another device or browser

---

## Security Notes

- **Only one admin user** can sign in (email: admin@sanwariyastudio.local).
- **Public registration is disabled** via Supabase Auth settings.
- **RLS policies** prevent unauthorized access to private data.
- **Public views** expose only approved fields — budgets, internal notes, client contacts are never exposed.
- **Rate limiting** on the enquiry function prevents abuse.

---

## Troubleshooting

### "Database not connected" on app start
- Verify `.env` has correct Supabase URL and anon key.
- Restart the app (`npm start` or `npx expo start`).

### Cannot sign in
- Verify the admin user exists in Supabase Auth with email `admin@sanwariyastudio.local`.
- Verify the password is correct.
- Check Supabase Auth logs for errors.

### Public share links don't work
- Ensure the project is published (is_public = TRUE) and has a public_slug.
- If using web fallback, ensure EXPO_PUBLIC_SITE_URL is set and the site is deployed.

### RLS permission denied
- Verify `is_admin()` returns TRUE for the authenticated user.
- Check Supabase → Authentication → Policies for typos.

---

## Updating the App

1. Pull the latest code.
2. Run database migrations if any new ones are added.
3. Update dependencies: `npm install`.
4. Rebuild: `npx eas build --platform android`.

---

## License

This app is proprietary software for SanwariyaStudio. Do not redistribute without permission.
