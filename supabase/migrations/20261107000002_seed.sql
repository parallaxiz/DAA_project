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
    sim_row RECORD;
    pool_row RECORD;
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
            18.4680 + (i * 0.0032),
            73.8640 + ((i - 4) * 0.0035),
            CASE WHEN i % 2 = 0 THEN 'Bibwewadi Cross, Kondhwa' ELSE 'NIBM Road, Kondhwa' END
        )
        ON CONFLICT (id) DO UPDATE SET
            full_name = EXCLUDED.full_name,
            department = EXCLUDED.department,
            is_driver = EXCLUDED.is_driver,
            home_lat = EXCLUDED.home_lat,
            home_lng = EXCLUDED.home_lng,
            home_label = EXCLUDED.home_label;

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
            18.5074 - ((i - 8) * 0.0055),
            73.8077 + ((i - 8) * 0.0095),
            CASE
                WHEN i = 8 THEN 'Paud Road, Kothrud'
                WHEN i = 9 THEN 'Karve Statue, Kothrud'
                WHEN i = 10 THEN 'Rajaram Bridge, Karve Nagar'
                WHEN i = 11 THEN 'Dandekar Bridge, Parvati'
                WHEN i = 12 THEN 'Swargate Junction'
                ELSE 'Market Yard, Bibwewadi'
            END
        )
        ON CONFLICT (id) DO UPDATE SET
            full_name = EXCLUDED.full_name,
            department = EXCLUDED.department,
            is_driver = EXCLUDED.is_driver,
            home_lat = EXCLUDED.home_lat,
            home_lng = EXCLUDED.home_lng,
            home_label = EXCLUDED.home_label;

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
            18.5913 - ((i - 14) * 0.0185),
            73.7389 + ((i - 14) * 0.0210),
            CASE
                WHEN i = 14 THEN 'Phase 1, Hinjewadi'
                WHEN i = 15 THEN 'Wakad Flyover'
                WHEN i = 16 THEN 'Aundh ITI Road'
                WHEN i = 17 THEN 'University Circle, Shivajinagar'
                WHEN i = 18 THEN 'Deccan Gymkhana'
                ELSE 'Swargate Hub'
            END
        )
        ON CONFLICT (id) DO UPDATE SET
            full_name = EXCLUDED.full_name,
            department = EXCLUDED.department,
            is_driver = EXCLUDED.is_driver,
            home_lat = EXCLUDED.home_lat,
            home_lng = EXCLUDED.home_lng,
            home_label = EXCLUDED.home_label;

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
            18.5515 - ((i - 20) * 0.0135),
            73.9348 - ((i - 20) * 0.0105),
            CASE
                WHEN i = 20 THEN 'EON IT Park, Kharadi'
                WHEN i = 21 THEN 'Mundhwa Chowk'
                WHEN i = 22 THEN 'Koregaon Park Annexe'
                WHEN i = 23 THEN 'Magarpatta North'
                WHEN i = 24 THEN 'Fatima Nagar'
                ELSE 'Lullanagar Junction'
            END
        )
        ON CONFLICT (id) DO UPDATE SET
            full_name = EXCLUDED.full_name,
            department = EXCLUDED.department,
            is_driver = EXCLUDED.is_driver,
            home_lat = EXCLUDED.home_lat,
            home_lng = EXCLUDED.home_lng,
            home_label = EXCLUDED.home_label;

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
            18.5089 - ((i - 26) * 0.0065),
            73.9260 - ((i - 26) * 0.0095),
            CASE
                WHEN i = 26 THEN 'Magarpatta Cybercity, Hadapsar'
                WHEN i = 27 THEN 'Hadapsar Gadital'
                WHEN i = 28 THEN 'Wanowrie Chowk'
                WHEN i = 29 THEN 'Salunke Vihar'
                WHEN i = 30 THEN 'NIBM Undri Road'
                ELSE 'Kondhwa Khurd'
            END
        )
        ON CONFLICT (id) DO UPDATE SET
            full_name = EXCLUDED.full_name,
            department = EXCLUDED.department,
            is_driver = EXCLUDED.is_driver,
            home_lat = EXCLUDED.home_lat,
            home_lng = EXCLUDED.home_lng,
            home_label = EXCLUDED.home_label;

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
            18.5590 - ((i - 32) * 0.0138),
            73.7868 + ((i - 32) * 0.0128),
            CASE
                WHEN i = 32 THEN 'High Street, Baner'
                WHEN i = 33 THEN 'Pashan Circle'
                WHEN i = 34 THEN 'Bavdhan Chowk'
                WHEN i = 35 THEN 'Kothrud Stand'
                WHEN i = 36 THEN 'Erandwane Stop'
                ELSE 'Katraj Dairy Cross'
            END
        )
        ON CONFLICT (id) DO UPDATE SET
            full_name = EXCLUDED.full_name,
            department = EXCLUDED.department,
            is_driver = EXCLUDED.is_driver,
            home_lat = EXCLUDED.home_lat,
            home_lng = EXCLUDED.home_lng,
            home_label = EXCLUDED.home_label;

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
            18.5679 - ((i - 38) * 0.0180),
            73.9143 - ((i - 38) * 0.0095),
            CASE
                WHEN i = 38 THEN 'Symbiosis Road, Viman Nagar'
                WHEN i = 39 THEN 'Kalyani Nagar Bridge'
                WHEN i = 40 THEN 'Bund Garden Metro'
                WHEN i = 41 THEN 'MG Road Camp'
                ELSE 'Golibar Maidan'
            END
        )
        ON CONFLICT (id) DO UPDATE SET
            full_name = EXCLUDED.full_name,
            department = EXCLUDED.department,
            is_driver = EXCLUDED.is_driver,
            home_lat = EXCLUDED.home_lat,
            home_lng = EXCLUDED.home_lng,
            home_label = EXCLUDED.home_label;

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

    -- 6. Extended Simulated Corridor Commuters (IDs 0051..0070)
    FOR sim_row IN
        SELECT * FROM (VALUES
            ('00000000-0000-0000-0000-000000000051'::uuid, 'sim.aarav.kulkarni@campusconnect.vit.edu', 'Aarav Kulkarni', 'Computer Engineering', false, 18.4598, 73.8805, 'Upper Kondhwa (ISKCON Temple)', 295.0, '08:15:00'::time, '16:45:00'::time),
            ('00000000-0000-0000-0000-000000000052'::uuid, 'sim.meera.deshpande@campusconnect.vit.edu', 'Meera Deshpande', 'Information Technology', false, 18.4692, 73.8855, 'NIBM Chowk, Kondhwa', 250.0, '08:30:00'::time, '17:00:00'::time),
            ('00000000-0000-0000-0000-000000000053'::uuid, 'sim.rohan.deshmukh@campusconnect.vit.edu', 'Rohan Deshmukh', 'Mechanical Engineering', false, 18.4712, 73.8602, 'Sukhsagar Nagar, Bibwewadi', 135.0, '08:00:00'::time, '16:30:00'::time),
            ('00000000-0000-0000-0000-000000000054'::uuid, 'sim.sneha.joshi@campusconnect.vit.edu', 'Sneha Joshi', 'Artificial Intelligence & Data Science', false, 18.4810, 73.8548, 'Padmavati, Satara Road', 145.0, '08:30:00'::time, '17:00:00'::time),
            ('00000000-0000-0000-0000-000000000055'::uuid, 'sim.vivaan.nair@campusconnect.vit.edu', 'Vivaan Nair', 'Electronics & Telecom', false, 18.4685, 73.8520, 'KK Market, Dhankawadi', 110.0, '08:45:00'::time, '17:15:00'::time),
            ('00000000-0000-0000-0000-000000000056'::uuid, 'sim.aditi.shinde@campusconnect.vit.edu', 'Aditi Shinde', 'Computer Engineering', false, 18.4575, 73.8512, 'Bharati Vidyapeeth, Katraj', 70.0, '08:30:00'::time, '17:00:00'::time),
            ('00000000-0000-0000-0000-000000000057'::uuid, 'sim.karan.gokhale@campusconnect.vit.edu', 'Karan Gokhale', 'Civil Engineering', true, 18.4480, 73.8588, 'Katraj Chowk, Satara Road', 30.0, '08:00:00'::time, '16:30:00'::time),
            ('00000000-0000-0000-0000-000000000058'::uuid, 'sim.neha.patwardhan@campusconnect.vit.edu', 'Neha Patwardhan', 'Computer Engineering', false, 18.4642, 73.8575, 'Balaji Nagar, Dhankawadi', 95.0, '08:30:00'::time, '17:00:00'::time),
            ('00000000-0000-0000-0000-000000000059'::uuid, 'sim.siddharth.iyer@campusconnect.vit.edu', 'Siddharth Iyer', 'Information Technology', false, 18.4945, 73.8615, 'Mukund Nagar, Swargate', 170.0, '08:30:00'::time, '17:00:00'::time),
            ('00000000-0000-0000-0000-000000000060'::uuid, 'sim.tanvi.bapat@campusconnect.vit.edu', 'Tanvi Bapat', 'Artificial Intelligence & Data Science', false, 18.4860, 73.8490, 'Sahakarnagar Phase 2', 140.0, '08:45:00'::time, '17:30:00'::time),
            ('00000000-0000-0000-0000-000000000061'::uuid, 'sim.omkar.pawar@campusconnect.vit.edu', 'Omkar Pawar', 'Mechanical Engineering', false, 18.4962, 73.8505, 'Mitra Mandal Chowk, Parvati', 155.0, '08:15:00'::time, '16:45:00'::time),
            ('00000000-0000-0000-0000-000000000062'::uuid, 'sim.ananya.kulkarni@campusconnect.vit.edu', 'Ananya Kulkarni', 'Computer Engineering', false, 18.4848, 73.8355, 'Navshya Maruti, Sinhagad Rd', 120.0, '08:30:00'::time, '17:00:00'::time),
            ('00000000-0000-0000-0000-000000000063'::uuid, 'sim.pranav.joshi@campusconnect.vit.edu', 'Pranav Joshi', 'Electronics & Telecom', false, 18.4902, 73.8215, 'Hingne Khurd, Karve Nagar', 125.0, '08:30:00'::time, '17:00:00'::time),
            ('00000000-0000-0000-0000-000000000064'::uuid, 'sim.riya.chavan@campusconnect.vit.edu', 'Riya Chavan', 'Chemical Engineering', false, 18.5045, 73.8165, 'Ideal Colony, Kothrud', 130.0, '09:00:00'::time, '17:30:00'::time),
            ('00000000-0000-0000-0000-000000000065'::uuid, 'sim.arjun.phadke@campusconnect.vit.edu', 'Arjun Phadke', 'Information Technology', false, 18.5198, 73.8415, 'Deccan Gymkhana (FC Road)', 155.0, '08:30:00'::time, '17:00:00'::time),
            ('00000000-0000-0000-0000-000000000066'::uuid, 'sim.diya.sawant@campusconnect.vit.edu', 'Diya Sawant', 'Computer Engineering', false, 18.4895, 73.8965, 'SRPF Gate, Wanowrie', 225.0, '08:30:00'::time, '17:00:00'::time),
            ('00000000-0000-0000-0000-000000000067'::uuid, 'sim.harshvardhan.kale@campusconnect.vit.edu', 'Harshvardhan Kale', 'Mechanical Engineering', false, 18.5042, 73.9012, 'Fatima Nagar Junction', 215.0, '08:15:00'::time, '17:00:00'::time),
            ('00000000-0000-0000-0000-000000000068'::uuid, 'sim.ishita.bhosale@campusconnect.vit.edu', 'Ishita Bhosale', 'Artificial Intelligence & Data Science', true, 18.5112, 73.9275, 'Magarpatta South Gate, Hadapsar', 230.0, '08:30:00'::time, '17:00:00'::time),
            ('00000000-0000-0000-0000-000000000069'::uuid, 'sim.kunal.wagh@campusconnect.vit.edu', 'Kunal Wagh', 'Electronics & Telecom', false, 18.5965, 73.7185, 'Hinjewadi Phase 2 Tech Park', 135.0, '08:30:00'::time, '17:00:00'::time),
            ('00000000-0000-0000-0000-000000000070'::uuid, 'sim.zoya.khan@campusconnect.vit.edu', 'Zoya Khan', 'Computer Engineering', false, 18.5720, 73.7760, 'Balewadi High Street, Baner', 145.0, '08:30:00'::time, '17:00:00'::time)
        ) AS t(uid, email, full_name, department, is_driver, lat, lng, home_label, heading, start_time, end_time)
    LOOP
        INSERT INTO auth.users (id, email, raw_user_meta_data)
        VALUES (sim_row.uid, sim_row.email, jsonb_build_object('full_name', sim_row.full_name))
        ON CONFLICT (id) DO NOTHING;

        INSERT INTO public.profiles (id, email, full_name, department, is_driver, home_lat, home_lng, home_label)
        VALUES (sim_row.uid, sim_row.email, sim_row.full_name, sim_row.department, sim_row.is_driver, sim_row.lat, sim_row.lng, sim_row.home_label)
        ON CONFLICT (id) DO UPDATE SET
            full_name = EXCLUDED.full_name,
            department = EXCLUDED.department,
            is_driver = EXCLUDED.is_driver,
            home_lat = EXCLUDED.home_lat,
            home_lng = EXCLUDED.home_lng,
            home_label = EXCLUDED.home_label;

        INSERT INTO public.live_locations (user_id, lat, lng, heading, updated_at, is_simulated)
        VALUES (sim_row.uid, sim_row.lat, sim_row.lng, sim_row.heading, timezone('utc'::text, now()), true)
        ON CONFLICT (user_id) DO UPDATE SET
            lat = EXCLUDED.lat,
            lng = EXCLUDED.lng,
            heading = EXCLUDED.heading,
            updated_at = EXCLUDED.updated_at;

        FOR day_idx IN 1..5 LOOP
            INSERT INTO public.schedules (user_id, day_of_week, start_time, end_time, location_label)
            VALUES (sim_row.uid, day_idx, sim_row.start_time, sim_row.end_time, 'VIT Pune Campus Core')
            ON CONFLICT DO NOTHING;
        END LOOP;
    END LOOP;

    -- 7. Extended Simulated Open Carpools Across Pune Suburbs (IDs 2000...0002..0011)
    FOR pool_row IN
        SELECT * FROM (VALUES
            ('20000000-0000-0000-0000-000000000002'::uuid, '00000000-0000-0000-0000-000000000057'::uuid, 25, 3, '[{"stop_order":1,"label":"Katraj Dairy Chowk","lat":18.4480,"lng":73.8588},{"stop_order":2,"label":"Bharati Vidyapeeth Gate","lat":18.4575,"lng":73.8512},{"stop_order":3,"label":"Kondhwa Budruk Bypass","lat":18.4565,"lng":73.8725},{"stop_order":4,"label":"VIT Pune Kondhwa Gate","lat":18.4636,"lng":73.8682}]'::jsonb),
            ('20000000-0000-0000-0000-000000000003'::uuid, '00000000-0000-0000-0000-000000000002'::uuid, 20, 3, '[{"stop_order":1,"label":"ISKCON Temple, Kondhwa Budruk","lat":18.4545,"lng":73.8810},{"stop_order":2,"label":"Khadi Machine Chowk, Kondhwa","lat":18.4576,"lng":73.8732},{"stop_order":3,"label":"VIT Pune Main Gate","lat":18.4636,"lng":73.8682}]'::jsonb),
            ('20000000-0000-0000-0000-000000000004'::uuid, '00000000-0000-0000-0000-000000000005'::uuid, 30, 2, '[{"stop_order":1,"label":"Market Yard Bus Stand, Bibwewadi","lat":18.4840,"lng":73.8620},{"stop_order":2,"label":"Sukhsagar Nagar, Bibwewadi","lat":18.4712,"lng":73.8602},{"stop_order":3,"label":"Upper Depot, Bibwewadi","lat":18.4660,"lng":73.8645},{"stop_order":4,"label":"VIT Pune Upper Gate","lat":18.4636,"lng":73.8682}]'::jsonb),
            ('20000000-0000-0000-0000-000000000005'::uuid, '00000000-0000-0000-0000-000000000011'::uuid, 50, 3, '[{"stop_order":1,"label":"Hingne Home Colony, Karve Nagar","lat":18.4905,"lng":73.8220},{"stop_order":2,"label":"Rajaram Bridge, Sinhagad Rd","lat":18.4875,"lng":73.8340},{"stop_order":3,"label":"Swargate Seven Loves Chowk","lat":18.4965,"lng":73.8625},{"stop_order":4,"label":"VIT Pune Main Gate","lat":18.4636,"lng":73.8682}]'::jsonb),
            ('20000000-0000-0000-0000-000000000006'::uuid, '00000000-0000-0000-0000-000000000068'::uuid, 55, 3, '[{"stop_order":1,"label":"Magarpatta City, Hadapsar","lat":18.5112,"lng":73.9275},{"stop_order":2,"label":"Fatima Nagar Chowk","lat":18.5042,"lng":73.9012},{"stop_order":3,"label":"SRPF Gate, Wanowrie","lat":18.4895,"lng":73.8965},{"stop_order":4,"label":"VIT Pune Kondhwa Gate","lat":18.4636,"lng":73.8682}]'::jsonb),
            ('20000000-0000-0000-0000-000000000007'::uuid, '00000000-0000-0000-0000-000000000026'::uuid, 40, 2, '[{"stop_order":1,"label":"Hadapsar Gadital","lat":18.5015,"lng":73.9255},{"stop_order":2,"label":"Sacred Heart Town, Wanowrie","lat":18.4875,"lng":73.8960},{"stop_order":3,"label":"NIBM Road Corner, Kondhwa","lat":18.4720,"lng":73.8840},{"stop_order":4,"label":"VIT Pune Upper Gate","lat":18.4636,"lng":73.8682}]'::jsonb),
            ('20000000-0000-0000-0000-000000000008'::uuid, '00000000-0000-0000-0000-000000000014'::uuid, 75, 3, '[{"stop_order":1,"label":"Hinjewadi Phase 1 Chowk","lat":18.5913,"lng":73.7389},{"stop_order":2,"label":"Aundh University Circle","lat":18.5520,"lng":73.8220},{"stop_order":3,"label":"Swargate Junction","lat":18.5018,"lng":73.8586},{"stop_order":4,"label":"VIT Pune Main Gate","lat":18.4636,"lng":73.8682}]'::jsonb),
            ('20000000-0000-0000-0000-000000000009'::uuid, '00000000-0000-0000-0000-000000000032'::uuid, 65, 3, '[{"stop_order":1,"label":"Baner High Street","lat":18.5590,"lng":73.7868},{"stop_order":2,"label":"Bavdhan / Kothrud Chandni Chowk","lat":18.5075,"lng":73.7795},{"stop_order":3,"label":"Katraj Bypass, Satara Rd","lat":18.4495,"lng":73.8540},{"stop_order":4,"label":"VIT Pune Kondhwa Gate","lat":18.4636,"lng":73.8682}]'::jsonb),
            ('20000000-0000-0000-0000-000000000010'::uuid, '00000000-0000-0000-0000-000000000020'::uuid, 80, 2, '[{"stop_order":1,"label":"EON Free Zone, Kharadi","lat":18.5515,"lng":73.9348},{"stop_order":2,"label":"Magarpatta Corner, Hadapsar","lat":18.5140,"lng":73.9280},{"stop_order":3,"label":"Lullanagar Junction, Kondhwa","lat":18.4810,"lng":73.8845},{"stop_order":4,"label":"VIT Pune Main Gate","lat":18.4636,"lng":73.8682}]'::jsonb),
            ('20000000-0000-0000-0000-000000000011'::uuid, '00000000-0000-0000-0000-000000000038'::uuid, 70, 2, '[{"stop_order":1,"label":"Symbiosis Stop, Viman Nagar","lat":18.5679,"lng":73.9143},{"stop_order":2,"label":"MG Road Camp, Pulgate","lat":18.5085,"lng":73.8805},{"stop_order":3,"label":"Padmavati, Satara Road","lat":18.4810,"lng":73.8548},{"stop_order":4,"label":"VIT Pune Upper Gate","lat":18.4636,"lng":73.8682}]'::jsonb)
        ) AS t(pid, did, dep_offset_min, seats_avail, wps)
    LOOP
        INSERT INTO public.pools (id, driver_id, status, departure_time, waypoints, seats_available)
        VALUES (
            pool_row.pid,
            pool_row.did,
            'open',
            timezone('utc'::text, now() + (pool_row.dep_offset_min || ' minutes')::interval),
            pool_row.wps,
            pool_row.seats_avail
        )
        ON CONFLICT (id) DO UPDATE SET
            status = 'open',
            waypoints = EXCLUDED.waypoints,
            seats_available = EXCLUDED.seats_available;
    END LOOP;

END $$;

