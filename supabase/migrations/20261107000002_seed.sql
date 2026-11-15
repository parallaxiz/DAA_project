-- ==============================================================================
-- CampusConnect Seed Data (~40 Realistic Pune-Area Student & Faculty Profiles)
-- Suburbs: Kondhwa, Kothrud, Hinjewadi, Kharadi, Hadapsar, Baner, Viman Nagar
-- Demo data is flagged and clearly separable (emails with @campusconnect.vit.edu)
-- ==============================================================================

DO $$
DECLARE
    u_id UUID;
    v_id UUID;
    p_id UUID;
BEGIN
    -- Disable trigger temporarily to seed profiles and auth users cleanly
    -- 1. Ved (Admin)
    u_id := '00000000-0000-0000-0000-000000000001';
    INSERT INTO auth.users (id, email, raw_user_meta_data)
    VALUES (u_id, 'ved.m136@gmail.com', '{"full_name": "Ved (Project Lead)", "is_driver": true, "is_admin": true, "department": "Computer Engineering"}'::jsonb)
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.profiles (id, email, full_name, avatar_url, department, is_driver, is_admin, home_lat, home_lng, home_label)
    VALUES (u_id, 'ved.m136@gmail.com', 'Ved (Lead Admin)', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150', 'Computer Engineering', true, true, 18.4636, 73.8682, 'VIT Pune Campus, Kondhwa')
    ON CONFLICT (id) DO UPDATE SET is_admin = true, is_driver = true;

    v_id := '10000000-0000-0000-0000-000000000001';
    INSERT INTO public.vehicles (id, driver_id, reg_number, model, seats, fuel_efficiency_kmpl, fuel_type)
    VALUES (v_id, u_id, 'MH 12 CC 2026', 'Tata Nexon EV', 4, 30.0, 'ev')
    ON CONFLICT (id) DO NOTHING;

    -- 2. Demo Users in 7 Pune clusters (~42 users)
    -- Cluster 1: Kondhwa & Bibwewadi (Near Campus)
    FOR i IN 2..7 LOOP
        u_id := ('00000000-0000-0000-0000-0000000000' || LPAD(i::text, 2, '0'))::uuid;
        INSERT INTO auth.users (id, email, raw_user_meta_data)
        VALUES (u_id, 'kondhwa.user' || i || '@campusconnect.vit.edu', ('{"full_name": "Kondhwa Student ' || i || '"}')::jsonb)
        ON CONFLICT (id) DO NOTHING;

        INSERT INTO public.profiles (id, email, full_name, department, is_driver, home_lat, home_lng, home_label)
        VALUES (
            u_id,
            'kondhwa.user' || i || '@campusconnect.vit.edu',
            'Kondhwa Peer ' || i,
            CASE WHEN i % 2 = 0 THEN 'Computer Engineering' ELSE 'Mechanical Engineering' END,
            (i = 2 OR i = 5),
            18.4630 + (i * 0.0021),
            73.8680 + (i * 0.0019),
            'Kondhwa Hill Road'
        )
        ON CONFLICT (id) DO NOTHING;

        IF (i = 2 OR i = 5) THEN
            INSERT INTO public.vehicles (driver_id, reg_number, model, seats, fuel_efficiency_kmpl, fuel_type)
            VALUES (u_id, 'MH 12 KN ' || (1000 + i), 'Maruti Suzuki Swift', 4, 18.5, 'petrol');
        END IF;
    END LOOP;

    -- Cluster 2: Kothrud & Paud Road
    FOR i IN 8..13 LOOP
        u_id := ('00000000-0000-0000-0000-0000000000' || LPAD(i::text, 2, '0'))::uuid;
        INSERT INTO auth.users (id, email, raw_user_meta_data)
        VALUES (u_id, 'kothrud.user' || i || '@campusconnect.vit.edu', ('{"full_name": "Kothrud Commuter ' || i || '"}')::jsonb)
        ON CONFLICT (id) DO NOTHING;

        INSERT INTO public.profiles (id, email, full_name, department, is_driver, home_lat, home_lng, home_label)
        VALUES (
            u_id,
            'kothrud.user' || i || '@campusconnect.vit.edu',
            'Kothrud Scholar ' || i,
            'Information Technology',
            (i = 8 OR i = 11),
            18.5074 + ((i - 8) * 0.0025),
            73.8077 + ((i - 8) * 0.0022),
            'Paud Road, Kothrud'
        )
        ON CONFLICT (id) DO NOTHING;

        IF (i = 8 OR i = 11) THEN
            INSERT INTO public.vehicles (driver_id, reg_number, model, seats, fuel_efficiency_kmpl, fuel_type)
            VALUES (u_id, 'MH 12 KT ' || (2000 + i), 'Hyundai i20', 4, 16.0, 'petrol');
        END IF;
    END LOOP;

    -- Cluster 3: Hinjewadi Tech Corridor
    FOR i IN 14..19 LOOP
        u_id := ('00000000-0000-0000-0000-0000000000' || LPAD(i::text, 2, '0'))::uuid;
        INSERT INTO auth.users (id, email, raw_user_meta_data)
        VALUES (u_id, 'hinjewadi.user' || i || '@campusconnect.vit.edu', ('{"full_name": "Hinjewadi Techie ' || i || '"}')::jsonb)
        ON CONFLICT (id) DO NOTHING;

        INSERT INTO public.profiles (id, email, full_name, department, is_driver, home_lat, home_lng, home_label)
        VALUES (
            u_id,
            'hinjewadi.user' || i || '@campusconnect.vit.edu',
            'Hinjewadi Techie ' || i,
            'Electronics & Telecom',
            (i = 14),
            18.5913 + ((i - 14) * 0.0028),
            73.7389 + ((i - 14) * 0.0031),
            'Phase 1, Hinjewadi'
        )
        ON CONFLICT (id) DO NOTHING;

        IF (i = 14) THEN
            INSERT INTO public.vehicles (driver_id, reg_number, model, seats, fuel_efficiency_kmpl, fuel_type)
            VALUES (u_id, 'MH 14 HJ 4400', 'Honda City', 4, 15.2, 'petrol');
        END IF;
    END LOOP;

    -- Cluster 4: Kharadi & EON Free Zone
    FOR i IN 20..25 LOOP
        u_id := ('00000000-0000-0000-0000-0000000000' || LPAD(i::text, 2, '0'))::uuid;
        INSERT INTO auth.users (id, email, raw_user_meta_data)
        VALUES (u_id, 'kharadi.user' || i || '@campusconnect.vit.edu', ('{"full_name": "Kharadi Student ' || i || '"}')::jsonb)
        ON CONFLICT (id) DO NOTHING;

        INSERT INTO public.profiles (id, email, full_name, department, is_driver, home_lat, home_lng, home_label)
        VALUES (
            u_id,
            'kharadi.user' || i || '@campusconnect.vit.edu',
            'Kharadi Resident ' || i,
            'Artificial Intelligence & Data Science',
            (i = 20),
            18.5515 + ((i - 20) * 0.0022),
            73.9348 + ((i - 20) * 0.0024),
            'EON IT Park, Kharadi'
        )
        ON CONFLICT (id) DO NOTHING;

        IF (i = 20) THEN
            INSERT INTO public.vehicles (driver_id, reg_number, model, seats, fuel_efficiency_kmpl, fuel_type)
            VALUES (u_id, 'MH 12 KH 7720', 'Maruti Baleno', 4, 19.0, 'cng');
        END IF;
    END LOOP;

    -- Cluster 5: Hadapsar & Magarpatta City
    FOR i IN 26..31 LOOP
        u_id := ('00000000-0000-0000-0000-0000000000' || LPAD(i::text, 2, '0'))::uuid;
        INSERT INTO auth.users (id, email, raw_user_meta_data)
        VALUES (u_id, 'hadapsar.user' || i || '@campusconnect.vit.edu', ('{"full_name": "Hadapsar Student ' || i || '"}')::jsonb)
        ON CONFLICT (id) DO NOTHING;

        INSERT INTO public.profiles (id, email, full_name, department, is_driver, home_lat, home_lng, home_label)
        VALUES (
            u_id,
            'hadapsar.user' || i || '@campusconnect.vit.edu',
            'Magarpatta Scholar ' || i,
            'Mechanical Engineering',
            (i = 26),
            18.5089 + ((i - 26) * 0.0020),
            73.9260 + ((i - 26) * 0.0025),
            'Magarpatta Cybercity, Hadapsar'
        )
        ON CONFLICT (id) DO NOTHING;

        IF (i = 26) THEN
            INSERT INTO public.vehicles (driver_id, reg_number, model, seats, fuel_efficiency_kmpl, fuel_type)
            VALUES (u_id, 'MH 12 HD 8831', 'Toyota Glanza', 4, 18.0, 'petrol');
        END IF;
    END LOOP;

    -- Cluster 6: Baner & Balewadi
    FOR i IN 32..37 LOOP
        u_id := ('00000000-0000-0000-0000-0000000000' || LPAD(i::text, 2, '0'))::uuid;
        INSERT INTO auth.users (id, email, raw_user_meta_data)
        VALUES (u_id, 'baner.user' || i || '@campusconnect.vit.edu', ('{"full_name": "Baner Resident ' || i || '"}')::jsonb)
        ON CONFLICT (id) DO NOTHING;

        INSERT INTO public.profiles (id, email, full_name, department, is_driver, home_lat, home_lng, home_label)
        VALUES (
            u_id,
            'baner.user' || i || '@campusconnect.vit.edu',
            'Baner Commuter ' || i,
            'Civil Engineering',
            (i = 32),
            18.5590 + ((i - 32) * 0.0026),
            73.7868 + ((i - 32) * 0.0021),
            'High Street, Baner'
        )
        ON CONFLICT (id) DO NOTHING;

        IF (i = 32) THEN
            INSERT INTO public.vehicles (driver_id, reg_number, model, seats, fuel_efficiency_kmpl, fuel_type)
            VALUES (u_id, 'MH 14 BN 9912', 'Tata Tiago EV', 4, 28.0, 'ev');
        END IF;
    END LOOP;

    -- Cluster 7: Viman Nagar & Kalyani Nagar
    FOR i IN 38..42 LOOP
        u_id := ('00000000-0000-0000-0000-0000000000' || LPAD(i::text, 2, '0'))::uuid;
        INSERT INTO auth.users (id, email, raw_user_meta_data)
        VALUES (u_id, 'vimannagar.user' || i || '@campusconnect.vit.edu', ('{"full_name": "Viman Nagar Student ' || i || '"}')::jsonb)
        ON CONFLICT (id) DO NOTHING;

        INSERT INTO public.profiles (id, email, full_name, department, is_driver, home_lat, home_lng, home_label)
        VALUES (
            u_id,
            'vimannagar.user' || i || '@campusconnect.vit.edu',
            'Viman Nagar Scholar ' || i,
            'Computer Engineering',
            (i = 38),
            18.5679 + ((i - 38) * 0.0023),
            73.9143 + ((i - 38) * 0.0027),
            'Symbiosis Road, Viman Nagar'
        )
        ON CONFLICT (id) DO NOTHING;

        IF (i = 38) THEN
            INSERT INTO public.vehicles (driver_id, reg_number, model, seats, fuel_efficiency_kmpl, fuel_type)
            VALUES (u_id, 'MH 12 VN 5530', 'Kia Sonet', 4, 15.0, 'diesel');
        END IF;
    END LOOP;

    -- 3. Seed Realistic Timetables (Monday - Friday 08:30 - 17:00)
    FOR i IN 1..42 LOOP
        u_id := ('00000000-0000-0000-0000-0000000000' || LPAD(i::text, 2, '0'))::uuid;
        FOR day_idx IN 1..5 LOOP
            INSERT INTO public.schedules (user_id, day_of_week, start_time, end_time, location_label)
            VALUES (
                u_id,
                day_idx,
                '08:30:00'::time,
                '17:00:00'::time,
                'VIT Pune Campus Core'
            )
            ON CONFLICT DO NOTHING;
        END LOOP;
    END LOOP;

    -- 4. Seed Live Locations for active simulation
    FOR i IN 1..42 LOOP
        u_id := ('00000000-0000-0000-0000-0000000000' || LPAD(i::text, 2, '0'))::uuid;
        INSERT INTO public.live_locations (user_id, lat, lng, heading, updated_at, is_simulated)
        SELECT 
            u_id, 
            home_lat + (random() * 0.001 - 0.0005), 
            home_lng + (random() * 0.001 - 0.0005), 
            round((random() * 360)::numeric, 1), 
            timezone('utc'::text, now()), 
            true
        FROM public.profiles WHERE id = u_id
        ON CONFLICT (user_id) DO UPDATE 
        SET lat = EXCLUDED.lat, lng = EXCLUDED.lng, updated_at = EXCLUDED.updated_at;
    END LOOP;

    -- 5. Seed an active carpool with waypoints and members (Kothrud to VIT Pune)
    p_id := '20000000-0000-0000-0000-000000000001';
    INSERT INTO public.pools (
        id,
        driver_id,
        status,
        departure_time,
        waypoints,
        seats_available
    ) VALUES (
        p_id,
        '00000000-0000-0000-0000-000000000008', -- Kothrud Driver (i=8)
        'open',
        timezone('utc'::text, now() + interval '45 minutes'),
        '[
            {"stop_order": 1, "label": "Paud Road Depot", "lat": 18.5074, "lng": 73.8077},
            {"stop_order": 2, "label": "Karve Statue Stop", "lat": 18.5012, "lng": 73.8185},
            {"stop_order": 3, "label": "Bibwewadi Cross", "lat": 18.4720, "lng": 73.8580},
            {"stop_order": 4, "label": "VIT Pune Gate 1", "lat": 18.4636, "lng": 73.8682}
        ]'::jsonb,
        2
    ) ON CONFLICT (id) DO NOTHING;

    -- Add members to this pool
    INSERT INTO public.pool_members (pool_id, rider_id, pickup_lat, pickup_lng, pickup_order, status)
    VALUES 
        (p_id, '00000000-0000-0000-0000-000000000009', 18.5080, 73.8090, 1, 'accepted'),
        (p_id, '00000000-0000-0000-0000-000000000010', 18.5020, 73.8190, 2, 'accepted')
    ON CONFLICT (pool_id, rider_id) DO NOTHING;

    -- Add simulated transaction
    INSERT INTO public.transactions (pool_id, payer_id, amount_inr, status, note)
    VALUES 
        (p_id, '00000000-0000-0000-0000-000000000009', 65.00, 'simulated', 'Simulated fuel share: Paud Rd to VIT Pune'),
        (p_id, '00000000-0000-0000-0000-000000000010', 50.00, 'simulated', 'Simulated fuel share: Karve Rd to VIT Pune')
    ON CONFLICT DO NOTHING;

END $$;

