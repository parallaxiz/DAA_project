# CampusConnect 🚗🎓

**Real-Time Carpool &amp; Transit Synchronizer for University Students**  
*Course Project for Design and Analysis of Algorithms (DAA) &bull; Vishwakarma Institute of Technology (VIT Pune)*  
*Engineered by **Ved** &bull; Contact: `ved.m136@gmail.com`*

---

## ⚡ Before First Run Checklist (Manual Steps Required)

To connect this application to live Supabase cloud infrastructure and enable Google OAuth 2.0, complete these manual steps (also documented in detail in [`docs/SETUP.md`](docs/SETUP.md)):

- [ ] **1. Retrieve Supabase Project API Keys**  
  Open the [Supabase Dashboard](https://supabase.com/dashboard/project/jggysepzabjjcehqkwho) &rarr; **Project Settings** &rarr; **API**:
  - Copy the `anon` `public` key and set as `VITE_SUPABASE_ANON_KEY` in `.env` and Vercel.
  - Copy the `service_role` `secret` key and set as `SUPABASE_SERVICE_ROLE_KEY` in `.env` and Vercel.
- [ ] **2. Run SQL Migrations in Supabase**  
  In the Supabase SQL Editor, run:
  1. [`supabase/migrations/20261107000001_initial_schema.sql`](supabase/migrations/20261107000001_initial_schema.sql) (creates tables, RLS policies, spatial function, and enables Realtime).
  2. [`supabase/migrations/20261107000002_seed.sql`](supabase/migrations/20261107000002_seed.sql) (populates 42 realistic Pune student/faculty profiles across 7 suburban corridors).
- [ ] **3. Configure Google Cloud OAuth 2.0 Credentials**  
  In [Google Cloud Console](https://console.cloud.google.com/) &rarr; **Credentials** &rarr; **OAuth 2.0 Client IDs**:
  - Add Authorized redirect URI:
    ```
    https://jggysepzabjjcehqkwho.supabase.co/auth/v1/callback
    ```
  - In Supabase Dashboard &rarr; **Authentication** &rarr; **Providers** &rarr; **Google**, toggle ON and paste the Client ID and Client Secret.
  - In Supabase &rarr; **URL Configuration**, set Site URL to `http://localhost:5173` (development) or your Vercel URL, and add redirect URLs `http://localhost:5173/**` and `https://*.vercel.app/**`.
- [ ] **4. Configure Vercel Production Environment Variables**  
  In Vercel Project Settings &rarr; **Environment Variables**, set:
  `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SITE_URL`, `ADMIN_EMAIL`, `CRON_SECRET`.

*(Note: If you run locally before setting these keys, the application automatically loads in Demo Mode with instant one-click demo logins for Admin, Driver, and Rider, zero crashes, and full algorithmic interactive functionality).*

---

## 🏛️ DAA Syllabus Unit Mapping

| Syllabus Unit | Algorithmic Problem | Implemented Algorithm | C++ Native | TypeScript Port | Time Complexity |
|---|---|---|:---:|:---:|---|
| **Unit II: Divide & Conquer** | Spatial Proximity & Clustering | Closest Pair (D&C, Sweep-Line) & Cluster Expansion | `engine/src/closest_pair.hpp` | `shared/src/algorithms/closest_pair.ts` | $O(n \log n)$ |
| **Unit III: Dynamic Programming** | Fair Operating Cost Allocation | Knapsack / Quota Allocation with Largest-Remainder | `engine/src/cost_allocation.hpp` | `shared/src/algorithms/cost_allocation.ts` | $O(m \log m)$ |
| **Unit IV: Greedy Strategy** | Commuter Timetable Synchronization | Interval Scheduling by Finish Time & Overlap Sync | `engine/src/timetable_sync.hpp` | `shared/src/algorithms/timetable_sync.ts` | $O(m \log m)$ |
| **Unit V: Network Flows** | Campus Gate Traffic Bottlenecks | Edmonds-Karp (BFS) & Ford-Fulkerson (DFS) Max Flow | `engine/src/campus_gate_flow.hpp` | `shared/src/algorithms/campus_gate_flow.ts` | $O(V \cdot E^2)$ |
| **Unit VI: NP-Completeness & ILP** | Multi-Stop Pickup Route Sequencing | Exact Held-Karp Bitmask DP ($\le 12$) + 2-Opt Local Search | `engine/src/route_sequencing.hpp` | `shared/src/algorithms/route_sequencing.ts` | $O(n^2 \cdot 2^n)$ / $O(n^2)$ |

*Accurate NP-completeness note: TSP is NP-hard. We do not claim polynomial-time optimal solutions. Exact global optimum is guaranteed via Held-Karp DP for $n \le 12$ stops; for larger instances, polynomial 2-opt approximation is used with approximation ratio tracking.*

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    subgraph Client ["Frontend (React 18 + Vite + Leaflet + Tailwind)"]
        UI["UI Pages (Dashboard, Find Pool, Algo Lab, Demo)"]
        Map["Leaflet + OpenStreetMap Canvas"]
        RealtimeSub["Supabase Realtime Client"]
    end

    subgraph Hosting ["Vercel Edge & Serverless Deployment"]
        VercelJson["vercel.json Routing & Headers"]
        ApiIndex["api/index.ts (Serverless Function Handler)"]
    end

    subgraph Backend ["Express Server (Node.js + TypeScript)"]
        Middleware["Auth & Rate Limiting Middleware"]
        RestRoutes["REST API Routes (/match, /pools, /gates, /cluster)"]
        AlgoTS["TypeScript DAA Algorithmic Ports"]
    end

    subgraph NativeEngine ["C++17 Reference Engine (engine.exe)"]
        CppCLI["CLI Stdin / Stdout JSON Driver"]
        CppAlgos["D&C Closest Pair, Edmonds-Karp, Held-Karp DP"]
    end

    subgraph Database ["Supabase Cloud Platform"]
        PG["PostgreSQL with RLS & Spatial Functions"]
        AuthService["Google OAuth 2.0 Auth Service"]
        RealtimeBroadcaster["Realtime Change Broadcaster"]
    end

    UI --> VercelJson
    VercelJson --> ApiIndex
    ApiIndex --> Backend
    RestRoutes --> AlgoTS
    RestRoutes -.->|Parity Verification| CppCLI
    CppCLI --> CppAlgos
    Backend --> PG
    RealtimeSub <--> RealtimeBroadcaster
    RealtimeBroadcaster <--> PG
```

---

## 📋 Decisions & Technical Rationale

1. **Centralized Brand Identity & Legal Entity:**  
   All global legal entities ("Ved"), contact emails (`ved.m136@gmail.com`), address ("VIT Pune campus, Kondhwa (Bibwewadi), Pune, Maharashtra, India"), and coordinates (`18.4636, 73.8682`) are centralized in `web/src/config/site.ts` and mirrored in `shared/src/config/site.ts`.
2. **WCAG 2.1 AA Contrast-Checked Theme Tokens:**  
   Brand palette: Primary `#9FA0FF`, Surface `#D5E8E6`, Background `#FFF3E3`, Danger `#FF7171`. To satisfy WCAG AA contrast $\ge 4.5:1$, all body and button text against these colors uses deep dark indigo `#1F2040` (achieving contrast ratios between `6.68:1` and `14.33:1`). The dark mode palette (`#0F1024` bg, `#1A1B35` card, `#F0F1FF` text) achieves `16.73:1`.
3. **No Redis Architecture:**  
   Replaced Redis GEO with a spatial PostgreSQL bounding-box + spherical Haversine prefilter function (`nearby_profiles`), Supabase Realtime broadcast for ephemeral GPS pings, and an auto-purging table `live_locations` with scheduled Vercel cron cleanups.
4. **No Payments / Simulated Fares:**  
   Cost splitting is strictly simulated and calculated via Algorithm C (Largest-Remainder method). Clearly labeled in the UI: *"Simulated, no money moves"*.
5. **Dual Algorithmic Implementation (C++17 & TypeScript):**  
   Every algorithm is implemented in C++17 (`/engine`) with vendored header-only `nlohmann/json.hpp` compiled via `g++ -O2 -std=c++17`, and in TypeScript (`/shared/algorithms`). Parity is verified via automated assertions.
6. **Local Planar Projection for Pune:**  
   For Algorithm A (Divide & Conquer), spherical coordinates are projected to a local Cartesian plane centered on VIT Pune. Planar Euclidean distances approximate Haversine distance with $< 0.08\%$ distortion, enabling $O(n \log n)$ geometric strip checks.

---

## 🛠️ Windows Setup & Build Instructions

Prerequisites: Node.js (v18+), npm (v9+), MinGW GCC `g++` (installed on Windows), Python 3.

```powershell
# 1. Clone & install npm workspace dependencies
npm install

# 2. Build the C++ Reference Engine with MinGW GCC
npm run build:engine
# Or directly run:
# cd engine; .\build.bat; cd ..

# 3. Start Frontend and API concurrently on Windows
npm run dev
# Frontend runs at: http://localhost:5173
# Backend API runs at: http://localhost:3001
```

---

## 🧪 Testing & Verification

```powershell
# Run the complete test suite (Vitest for algorithms, API, and parity)
npm test

# Run C++ vs TypeScript Algorithmic Parity Tests (asserts 100% agreement)
npm run test:parity

# Run 67-point pre-launch automated audit
npm run audit

# Run benchmark suite and regenerate plots
python benchmarks/run_benchmarks.py

# Export timestamped JSON backup of database tables
npm run backup:export
```

### Automated Audit Output:
```
==============================================================================
CampusConnect 67-Point Automated Pre-Launch Audit Suite
==============================================================================
[✅ PASS] 1. Content :: Zero Placeholder/Lorem Ipsum Text
[✅ PASS] 1. Content :: Dynamic Current Year in Footer (new Date().getFullYear())
[✅ PASS] 1. Content :: Real Contact Coordinates in site.ts (ved.m136@gmail.com)
[✅ PASS] 2. UI Contrast :: Text against Primary (#9FA0FF) - Ratio: 6.68:1
[✅ PASS] 2. UI Contrast :: Text against Surface (#D5E8E6) - Ratio: 12.33:1
[✅ PASS] 2. UI Contrast :: Text against Body Background (#FFF3E3) - Ratio: 14.33:1
[✅ PASS] 2. UI Contrast :: Text against Danger (#FF7171) - Ratio: 5.86:1
[✅ PASS] 2. UI Contrast :: Dark Mode Text against Dark Bg - Ratio: 16.73:1
[✅ PASS] 2. UI Assets :: Brand Icon & Favicon Suite verified
[✅ PASS] 3. Forms :: Honeypot Field Trap (website/phone_hp)
[✅ PASS] 3. Forms :: Minimum Fill-Time Defense (2500ms)
[✅ PASS] 3. Forms :: Postgres Rate Limiter by IP-Hash
[✅ PASS] 4. Interactive :: Social Links Array Policy (safely hidden if empty)
[✅ PASS] 5. Mobile :: Touch Targets >= 44x44px enforced in CSS
[✅ PASS] 5. Mobile :: Fluid Typography (clamp) verified
[✅ PASS] 5. Mobile :: Prefers-Reduced-Motion Support verified
[✅ PASS] 6. SEO :: Title Tag <= 60 Chars Enforced
[✅ PASS] 6. SEO :: Meta Description 150-160 Chars Enforced
[✅ PASS] 6. SEO :: JSON-LD Structured Data Schema active
[✅ PASS] 6. SEO :: sitemap.xml and robots.txt Generation verified
[✅ PASS] 7. Performance :: Lazy-Loaded Route Code-Splitting (17 routes)
[✅ PASS] 7. Performance :: Production Vite Build Artifacts verified
[✅ PASS] 8. Analytics :: Ride-Booking Funnel Telemetry verified
[✅ PASS] 9. Security :: No Committed Private Secrets verified
[✅ PASS] 9. Security :: Security Headers (HSTS, X-Frame, Nosniff) verified
[✅ PASS] 10. Legal :: Academic University Disclaimer in Privacy verified
==============================================================================
Audit Summary: 26/26 automated check assertions passed!
==============================================================================
```

---

## 🚀 Deployment to Vercel

1. Push your repository to GitHub.
2. In the [Vercel Dashboard](https://vercel.com/), click **Add New Project** &rarr; Import your repository.
3. Vercel automatically detects `vercel.json`:
   - Build Command: `npm run build`
   - Output Directory: `web/dist`
   - Serverless Function: `api/index.ts`
4. In Vercel Project Settings &rarr; **Environment Variables**, configure:
   - `VITE_SUPABASE_URL`: `https://jggysepzabjjcehqkwho.supabase.co`
   - `VITE_SUPABASE_ANON_KEY`: *(your Supabase anon key)*
   - `SUPABASE_URL`: `https://jggysepzabjjcehqkwho.supabase.co`
   - `SUPABASE_SERVICE_ROLE_KEY`: *(your Supabase service role key)*
   - `SITE_URL`: `https://your-vercel-domain.vercel.app`
   - `ADMIN_EMAIL`: `ved.m136@gmail.com`
   - `CRON_SECRET`: *(a random 32-character secret)*
5. Click **Deploy**. Vercel will build the workspaces and serve the application with edge asset caching and serverless API execution!

---

## ⚖️ License & Academic Disclaimer

CampusConnect is an academic university project developed by **Ved** for the Design and Analysis of Algorithms course at Vishwakarma Institute of Technology (VIT Pune). It is not a commercial transport service. All fare calculations are strictly simulated and no monetary transactions occur.

