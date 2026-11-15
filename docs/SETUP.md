# CampusConnect Setup & Deployment Guide

This guide details the exact manual steps required to connect **CampusConnect** to Supabase, configure Google OAuth 2.0, apply database migrations, and deploy to Vercel.

---

## 1. Supabase Project Configuration

Your project URL is pre-configured to:
`https://jggysepzabjjcehqkwho.supabase.co`

### Step 1.1: Retrieve API Keys
1. Open the [Supabase Dashboard](https://supabase.com/dashboard/project/jggysepzabjjcehqkwho).
2. Navigate to **Project Settings** (gear icon) -> **API**.
3. Under **Project API Keys**, copy:
   - `anon` `public` key -> Set as `VITE_SUPABASE_ANON_KEY` in `.env` and Vercel.
   - `service_role` `secret` key -> Set as `SUPABASE_SERVICE_ROLE_KEY` in `.env` and Vercel (keep this secret; never expose on the client).

### Step 1.2: Apply Database Migrations
1. In the Supabase Dashboard, go to **SQL Editor** in the left sidebar.
2. Click **New query**.
3. Open `supabase/migrations/20261107000001_initial_schema.sql`, copy its entire content, paste into the editor, and click **Run**.
4. Once completed, create another query, paste the content of `supabase/migrations/20261107000002_seed.sql`, and click **Run**.
   - This creates all 10 tables, RLS policies, the `nearby_profiles` geospatial function, enables Supabase Realtime on `live_locations` & `pool_members`, and populates 42 realistic Pune commuter profiles.

---

## 2. Google OAuth 2.0 Credentials (Google Cloud Console)

### Step 2.1: Create OAuth Client in Google Cloud
1. Navigate to the [Google Cloud Console](https://console.cloud.google.com/).
2. Select or create a project (e.g., `CampusConnect VIT`).
3. Go to **APIs & Services** -> **OAuth consent screen**:
   - User Type: **External**
   - App name: `CampusConnect`
   - User support email: `ved.m136@gmail.com`
   - Developer contact email: `ved.m136@gmail.com`
   - Save and proceed through Scopes (default `email`, `profile`, `openid`).
4. Go to **APIs & Services** -> **Credentials**:
   - Click **+ CREATE CREDENTIALS** -> **OAuth client ID**.
   - Application type: **Web application**.
   - Name: `CampusConnect Web Client`.
   - Under **Authorized redirect URIs**, click **+ ADD URI** and enter:
     ```
     https://jggysepzabjjcehqkwho.supabase.co/auth/v1/callback
     ```
   - Click **Create**.
   - Copy the generated **Client ID** and **Client Secret**.

### Step 2.2: Enable Google Provider in Supabase
1. In the [Supabase Dashboard](https://supabase.com/dashboard/project/jggysepzabjjcehqkwho), navigate to **Authentication** -> **Providers** -> **Google**.
2. Toggle **Enable Google provider** to ON.
3. Paste the **Client ID** and **Client Secret** obtained from Google Cloud.
4. Click **Save**.

### Step 2.3: Configure URL Configuration in Supabase
1. In Supabase Dashboard, go to **Authentication** -> **URL Configuration**.
2. Under **Site URL**, set:
   - For local development: `http://localhost:5173`
   - For production: Your Vercel domain (e.g., `https://campusconnect-vit.vercel.app`)
3. Under **Redirect URLs**, click **Add URL** and add both:
   - `http://localhost:5173/**`
   - `https://your-vercel-domain.vercel.app/**`
4. Click **Save**.

---

## 3. Environment Variables Configuration

### Local Environment (`.env`)
Create a `.env` file in the repository root by copying `.env.example`:
```env
VITE_SUPABASE_URL=https://jggysepzabjjcehqkwho.supabase.co
VITE_SUPABASE_ANON_KEY=<your-supabase-anon-key>
SUPABASE_URL=https://jggysepzabjjcehqkwho.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<your-supabase-service-role-key>
SITE_URL=http://localhost:5173
VITE_GA_ID=
VITE_GTM_ID=
VITE_GSC_VERIFICATION=
RESEND_API_KEY=
ADMIN_EMAIL=ved.m136@gmail.com
CRON_SECRET=dev-cron-secret-12345
```

### Vercel Production Environment Variables
In your Vercel project settings (**Settings** -> **Environment Variables**), add:
- `VITE_SUPABASE_URL`: `https://jggysepzabjjcehqkwho.supabase.co`
- `VITE_SUPABASE_ANON_KEY`: *(your Supabase anon key)*
- `SUPABASE_URL`: `https://jggysepzabjjcehqkwho.supabase.co`
- `SUPABASE_SERVICE_ROLE_KEY`: *(your Supabase service role key)*
- `SITE_URL`: `https://your-vercel-domain.vercel.app`
- `ADMIN_EMAIL`: `ved.m136@gmail.com`
- `CRON_SECRET`: *(a random secure 32-character string)*
- Optional: `RESEND_API_KEY`, `VITE_GA_ID`, `VITE_GTM_ID`, `VITE_GSC_VERIFICATION`

---

## 4. Local Execution on Windows

### Build C++ Reference Engine
```powershell
npm run build:engine
```
Or directly:
```powershell
cd engine
.\build.bat
cd ..
```

### Run Full-Stack Development Servers
```powershell
npm run dev
```
This starts:
- Frontend on `http://localhost:5173`
- Backend API on `http://localhost:3001` (proxied by Vite)

### Run Tests and Audits
```powershell
# Unit tests
npm test

# TS vs C++ algorithmic parity tests
npm run test:parity

# 67-point pre-launch audit
npm run audit
```

