-- ==============================================================================
-- CampusConnect Database Schema Migration
-- Real-Time Carpool & Transit Synchronizer for VIT Pune
-- ==============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PROFILES TABLE
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    avatar_url TEXT,
    department TEXT NOT NULL DEFAULT 'Engineering',
    is_driver BOOLEAN NOT NULL DEFAULT FALSE,
    is_admin BOOLEAN NOT NULL DEFAULT FALSE,
    home_lat NUMERIC(9,6) NOT NULL DEFAULT 18.463600,
    home_lng NUMERIC(9,6) NOT NULL DEFAULT 73.868200,
    home_label TEXT NOT NULL DEFAULT 'VIT Pune Campus',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Trigger to auto-create profile on Supabase auth.users signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (
        id,
        email,
        full_name,
        avatar_url,
        department,
        is_driver,
        is_admin,
        home_lat,
        home_lng,
        home_label
    ) VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
        NEW.raw_user_meta_data->>'avatar_url',
        COALESCE(NEW.raw_user_meta_data->>'department', 'Engineering'),
        COALESCE((NEW.raw_user_meta_data->>'is_driver')::boolean, FALSE),
        COALESCE((NEW.raw_user_meta_data->>'is_admin')::boolean, FALSE),
        COALESCE((NEW.raw_user_meta_data->>'home_lat')::numeric, 18.463600),
        COALESCE((NEW.raw_user_meta_data->>'home_lng')::numeric, 73.868200),
        COALESCE(NEW.raw_user_meta_data->>'home_label', 'Pune')
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. VEHICLES TABLE
CREATE TABLE IF NOT EXISTS public.vehicles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    driver_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    reg_number TEXT NOT NULL,
    model TEXT NOT NULL,
    seats INT NOT NULL CHECK (seats > 0 AND seats <= 8),
    fuel_efficiency_kmpl NUMERIC(4,1) NOT NULL DEFAULT 16.0,
    fuel_type TEXT NOT NULL CHECK (fuel_type IN ('petrol', 'diesel', 'ev', 'cng')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. SCHEDULES TABLE
CREATE TABLE IF NOT EXISTS public.schedules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    day_of_week INT NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    location_label TEXT NOT NULL DEFAULT 'VIT Pune Campus',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT check_end_after_start CHECK (end_time > start_time)
);

-- 4. POOLS TABLE
CREATE TABLE IF NOT EXISTS public.pools (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    driver_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    vehicle_id UUID REFERENCES public.vehicles(id) ON DELETE SET NULL,
    status TEXT NOT NULL CHECK (status IN ('open', 'full', 'completed', 'cancelled')) DEFAULT 'open',
    departure_time TIMESTAMPTZ NOT NULL,
    waypoints JSONB NOT NULL DEFAULT '[]'::jsonb,
    seats_available INT NOT NULL CHECK (seats_available >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 5. POOL MEMBERS TABLE
CREATE TABLE IF NOT EXISTS public.pool_members (
    pool_id UUID NOT NULL REFERENCES public.pools(id) ON DELETE CASCADE,
    rider_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    pickup_lat NUMERIC(9,6) NOT NULL,
    pickup_lng NUMERIC(9,6) NOT NULL,
    pickup_order INT NOT NULL DEFAULT 1,
    status TEXT NOT NULL CHECK (status IN ('requested', 'accepted', 'declined')) DEFAULT 'requested',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    PRIMARY KEY (pool_id, rider_id)
);

-- 6. TRANSACTIONS TABLE (Simulated cost sharing)
CREATE TABLE IF NOT EXISTS public.transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pool_id UUID NOT NULL REFERENCES public.pools(id) ON DELETE CASCADE,
    payer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    amount_inr NUMERIC(10,2) NOT NULL CHECK (amount_inr >= 0),
    status TEXT NOT NULL DEFAULT 'simulated',
    note TEXT DEFAULT 'Simulated, no money moves',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 7. LIVE LOCATIONS TABLE
CREATE TABLE IF NOT EXISTS public.live_locations (
    user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
    lat NUMERIC(9,6) NOT NULL,
    lng NUMERIC(9,6) NOT NULL,
    heading NUMERIC(5,2) NOT NULL DEFAULT 0.0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    is_simulated BOOLEAN NOT NULL DEFAULT FALSE
);

-- 8. CONTACT MESSAGES TABLE
CREATE TABLE IF NOT EXISTS public.contact_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    message TEXT NOT NULL,
    ip_hash TEXT NOT NULL,
    notified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 9. RATE LIMITS TABLE
CREATE TABLE IF NOT EXISTS public.rate_limits (
    key TEXT PRIMARY KEY,
    window_start TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    count INT NOT NULL DEFAULT 1
);

-- 10. ANALYTICS EVENTS TABLE
CREATE TABLE IF NOT EXISTS public.analytics_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    props JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ==============================================================================
-- INDEXES FOR HIGH-PERFORMANCE GEOSPATIAL & QUERY PREFILTERING
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_profiles_home_coords ON public.profiles(home_lat, home_lng);
CREATE INDEX IF NOT EXISTS idx_schedules_user_day ON public.schedules(user_id, day_of_week);
CREATE INDEX IF NOT EXISTS idx_pools_driver_status ON public.pools(driver_id, status);
CREATE INDEX IF NOT EXISTS idx_pools_departure ON public.pools(departure_time);
CREATE INDEX IF NOT EXISTS idx_live_locations_updated_at ON public.live_locations(updated_at);
CREATE INDEX IF NOT EXISTS idx_live_locations_coords ON public.live_locations(lat, lng);
CREATE INDEX IF NOT EXISTS idx_analytics_name_created ON public.analytics_events(name, created_at);

-- ==============================================================================
-- SQL GEOSPATIAL PREFILTER FUNCTION: nearby_profiles(lat, lng, radius_km)
-- Bounding-Box fast index prefilter + spherical Haversine formula calculation
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.nearby_profiles(
    query_lat NUMERIC,
    query_lng NUMERIC,
    radius_km NUMERIC DEFAULT 10.0
)
RETURNS TABLE (
    id UUID,
    full_name TEXT,
    email TEXT,
    avatar_url TEXT,
    department TEXT,
    is_driver BOOLEAN,
    home_lat NUMERIC,
    home_lng NUMERIC,
    home_label TEXT,
    distance_km NUMERIC
) AS $$
DECLARE
    lat_delta NUMERIC := radius_km / 111.0;
    lng_delta NUMERIC := radius_km / (111.0 * COS(RADIANS(query_lat)));
BEGIN
    RETURN QUERY
    SELECT
        p.id,
        p.full_name,
        p.email,
        p.avatar_url,
        p.department,
        p.is_driver,
        p.home_lat,
        p.home_lng,
        p.home_label,
        ROUND((
            6371.0 * ACOS(
                LEAST(1.0, GREATEST(-1.0,
                    COS(RADIANS(query_lat)) * COS(RADIANS(p.home_lat)) *
                    COS(RADIANS(p.home_lng) - RADIANS(query_lng)) +
                    SIN(RADIANS(query_lat)) * SIN(RADIANS(p.home_lat))
                ))
            )
        )::NUMERIC, 3) AS distance_km
    FROM public.profiles p
    WHERE
        -- Bounding Box Fast Index Filter
        p.home_lat BETWEEN (query_lat - lat_delta) AND (query_lat + lat_delta)
        AND p.home_lng BETWEEN (query_lng - lng_delta) AND (query_lng + lng_delta)
        AND (
            6371.0 * ACOS(
                LEAST(1.0, GREATEST(-1.0,
                    COS(RADIANS(query_lat)) * COS(RADIANS(p.home_lat)) *
                    COS(RADIANS(p.home_lng) - RADIANS(query_lng)) +
                    SIN(RADIANS(query_lat)) * SIN(RADIANS(p.home_lat))
                ))
            )
        ) <= radius_km
    ORDER BY distance_km ASC;
END;
$$ LANGUAGE plpgsql STABLE;

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pool_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;

-- Profiles: Authenticated users can view all profiles; users can update only their own
DROP POLICY IF EXISTS "Profiles are readable by authenticated users" ON public.profiles;
CREATE POLICY "Profiles are readable by authenticated users"
    ON public.profiles FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile"
    ON public.profiles FOR UPDATE
    TO authenticated
    USING (auth.uid() = id);

-- Vehicles: Readable by authenticated users; Drivers manage their own
DROP POLICY IF EXISTS "Vehicles are readable by authenticated users" ON public.vehicles;
CREATE POLICY "Vehicles are readable by authenticated users"
    ON public.vehicles FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Drivers can insert vehicles" ON public.vehicles;
CREATE POLICY "Drivers can insert vehicles"
    ON public.vehicles FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = driver_id);

DROP POLICY IF EXISTS "Drivers can update their vehicles" ON public.vehicles;
CREATE POLICY "Drivers can update their vehicles"
    ON public.vehicles FOR UPDATE
    TO authenticated
    USING (auth.uid() = driver_id);

DROP POLICY IF EXISTS "Drivers can delete their vehicles" ON public.vehicles;
CREATE POLICY "Drivers can delete their vehicles"
    ON public.vehicles FOR DELETE
    TO authenticated
    USING (auth.uid() = driver_id);

-- Schedules: Users manage only their own
DROP POLICY IF EXISTS "Users can read their own schedules" ON public.schedules;
CREATE POLICY "Users can read their own schedules"
    ON public.schedules FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own schedules" ON public.schedules;
CREATE POLICY "Users can insert their own schedules"
    ON public.schedules FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own schedules" ON public.schedules;
CREATE POLICY "Users can update their own schedules"
    ON public.schedules FOR UPDATE
    TO authenticated
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own schedules" ON public.schedules;
CREATE POLICY "Users can delete their own schedules"
    ON public.schedules FOR DELETE
    TO authenticated
    USING (auth.uid() = user_id);

-- Pools: Readable by authenticated users; drivers insert/update their pools
DROP POLICY IF EXISTS "Pools are viewable by authenticated users" ON public.pools;
CREATE POLICY "Pools are viewable by authenticated users"
    ON public.pools FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Drivers can insert pools" ON public.pools;
CREATE POLICY "Drivers can insert pools"
    ON public.pools FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = driver_id);

DROP POLICY IF EXISTS "Drivers can update their own pools" ON public.pools;
CREATE POLICY "Drivers can update their own pools"
    ON public.pools FOR UPDATE
    TO authenticated
    USING (auth.uid() = driver_id);

-- Pool Members: Readable by pool driver or the member; riders insert; drivers update status
DROP POLICY IF EXISTS "Pool members are viewable by pool participants" ON public.pool_members;
CREATE POLICY "Pool members are viewable by pool participants"
    ON public.pool_members FOR SELECT
    TO authenticated
    USING (
        auth.uid() = rider_id OR 
        EXISTS (SELECT 1 FROM public.pools WHERE id = pool_id AND driver_id = auth.uid())
    );

DROP POLICY IF EXISTS "Riders can request pool membership" ON public.pool_members;
CREATE POLICY "Riders can request pool membership"
    ON public.pool_members FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = rider_id);

DROP POLICY IF EXISTS "Drivers or riders can update membership status" ON public.pool_members;
CREATE POLICY "Drivers or riders can update membership status"
    ON public.pool_members FOR UPDATE
    TO authenticated
    USING (
        auth.uid() = rider_id OR 
        EXISTS (SELECT 1 FROM public.pools WHERE id = pool_id AND driver_id = auth.uid())
    );

-- Live Locations: Readable by authenticated users, writable only by owner
DROP POLICY IF EXISTS "Live locations readable by authenticated users" ON public.live_locations;
CREATE POLICY "Live locations readable by authenticated users"
    ON public.live_locations FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Users can upsert their own live location" ON public.live_locations;
CREATE POLICY "Users can upsert their own live location"
    ON public.live_locations FOR ALL
    TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Transactions: Viewable by payer or driver
DROP POLICY IF EXISTS "Transactions viewable by involved users" ON public.transactions;
CREATE POLICY "Transactions viewable by involved users"
    ON public.transactions FOR SELECT
    TO authenticated
    USING (
        auth.uid() = payer_id OR
        EXISTS (SELECT 1 FROM public.pools WHERE id = pool_id AND driver_id = auth.uid())
    );

-- Contact Messages: Service role full access; insert permitted
DROP POLICY IF EXISTS "Allow anonymous or authenticated contact message submission" ON public.contact_messages;
CREATE POLICY "Allow anonymous or authenticated contact message submission"
    ON public.contact_messages FOR INSERT
    TO anon, authenticated
    WITH CHECK (true);

-- Analytics Events: Insert permitted
DROP POLICY IF EXISTS "Allow analytics event logging" ON public.analytics_events;
CREATE POLICY "Allow analytics event logging"
    ON public.analytics_events FOR INSERT
    TO anon, authenticated
    WITH CHECK (true);

-- ==============================================================================
-- REALTIME SUBSCRIPTIONS
-- ==============================================================================
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' AND tablename = 'live_locations'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.live_locations;
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' AND tablename = 'pool_members'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.pool_members;
    END IF;
END $$;

