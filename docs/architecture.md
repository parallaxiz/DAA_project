# CampusConnect Architecture & System Design

CampusConnect is a production-grade full-stack university carpool and transit synchronizer built for students and faculty at VIT Pune.

---

## 1. System Architecture Diagram

```mermaid
flowchart TD
    subgraph Client ["Frontend (React 18 + Vite + Tailwind)"]
        UI["UI Pages (Dashboard, Find Pool, Algo Lab, Demo)"]
        Map["Leaflet + OpenStreetMap Canvas"]
        RealtimeSub["Supabase Realtime Client"]
    end

    subgraph Hosting ["Vercel Edge & Serverless"]
        VercelJson["vercel.json Routing & Security Headers"]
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
    RestRoutes -.->|Local Testing / Parity| CppCLI
    CppCLI --> CppAlgos
    Backend --> PG
    RealtimeSub <--> RealtimeBroadcaster
    RealtimeBroadcaster <--> PG
```

---

## 2. Unified 5-Stage Matching Pipeline

When a student or driver triggers carpooling coordination, the matching engine executes a sequential 5-stage pipeline combining all core DAA syllabus algorithms:

```mermaid
flowchart LR
    A["Stage 1: SQL Prefilter (nearby_profiles)"] --> B["Stage 2: D&C Spatial Clustering (Unit II)"]
    B --> C["Stage 3: Greedy Timetable Sync (Unit IV)"]
    C --> D["Stage 4: Held-Karp / 2-Opt TSP Routing (Unit VI)"]
    D --> E["Stage 5: Fair Knapsack DP Cost Split (Unit III)"]
```

1. **Stage 1 &ndash; SQL Geospatial Prefilter (`nearby_profiles`):**
   Applies indexed bounding box latitude/longitude limits combined with spherical Haversine computation to filter commuters within radius $R$ of the driver.
2. **Stage 2 &ndash; Spatial Proximity Clustering (Algorithm A):**
   Groups commuters within 2.0 km using planar equirectangular projection and divide-and-conquer closest-pair geometric strip checking in $O(n \log n)$.
3. **Stage 3 &ndash; Timetable Synchronization (Algorithm B):**
   Evaluates driver free hours against rider schedules using Greedy Interval Scheduling sorted by finish time, choosing the departure minute that maximizes rider coverage.
4. **Stage 4 &ndash; Multi-Stop Route Sequencing (Algorithm E):**
   Optimizes pickup order from driver origin through student pickup locations to the VIT Pune campus destination. Uses exact Held-Karp DP for $\le 12$ stops or 2-opt approximation for larger counts.
5. **Stage 5 &ndash; Fair Dynamic Programming Cost Split (Algorithm C):**
   Allocates trip fuel and maintenance costs based on detour distance, pickup sequence, and frequency using the Largest-Remainder method, guaranteeing exact integer sum with zero drift.

---

## 3. Database Entity-Relationship Model

```mermaid
erDiagram
    PROFILES ||--o{ VEHICLES : owns
    PROFILES ||--o{ SCHEDULES : defines
    PROFILES ||--o{ POOLS : drives
    POOLS ||--o{ POOL_MEMBERS : includes
    PROFILES ||--o{ POOL_MEMBERS : requests
    POOLS ||--o{ TRANSACTIONS : logs
    PROFILES ||--o| LIVE_LOCATIONS : publishes

    PROFILES {
        uuid id PK
        string email
        string full_name
        string department
        boolean is_driver
        boolean is_admin
        numeric home_lat
        numeric home_lng
        string home_label
    }

    POOLS {
        uuid id PK
        uuid driver_id FK
        uuid vehicle_id FK
        string status
        timestamptz departure_time
        jsonb waypoints
        int seats_available
    }

    POOL_MEMBERS {
        uuid pool_id PK, FK
        uuid rider_id PK, FK
        numeric pickup_lat
        numeric pickup_lng
        int pickup_order
        string status
    }

    LIVE_LOCATIONS {
        uuid user_id PK, FK
        numeric lat
        numeric lng
        numeric heading
        timestamptz updated_at
        boolean is_simulated
    }
```

