import { Router, Response } from 'express';
import { z } from 'zod';
import { requireAuth, requireDriver, AuthenticatedRequest } from '../middleware/auth.js';
import getSupabaseAdmin from '../services/supabase.js';

const router = Router();

let hasLoggedPoolsWarning = false;

const FALLBACK_POOLS = [
  {
    id: '20000000-0000-0000-0000-000000000001',
    driver_id: '00000000-0000-0000-0000-000000000008',
    status: 'open',
    departure_time: new Date(Date.now() + 45 * 60000).toISOString(),
    seats_available: 2,
    driver: {
      full_name: 'Isha Deshmukh',
      email: 'isha.deshmukh@campusconnect.vit.edu',
      department: 'Information Technology',
      home_label: 'Paud Road, Kothrud',
    },
    vehicle: {
      model: 'Tata Nexon EV',
      reg_number: 'MH 12 CC 2026',
      seats: 4,
      fuel_efficiency_kmpl: 30,
      fuel_type: 'ev',
    },
    waypoints: [
      { stop_order: 1, label: 'Paud Road Depot', lat: 18.5074, lng: 73.8077 },
      { stop_order: 2, label: 'Karve Statue Stop', lat: 18.5012, lng: 73.8185 },
      { stop_order: 3, label: 'VIT Pune Upper Gate', lat: 18.4636, lng: 73.8682 },
    ],
    members: [],
  },
  {
    id: '20000000-0000-0000-0000-000000000002',
    driver_id: '00000000-0000-0000-0000-000000000009',
    status: 'open',
    departure_time: new Date(Date.now() + 90 * 60000).toISOString(),
    seats_available: 3,
    driver: {
      full_name: 'Ananya Joshi',
      email: 'ananya.joshi@campusconnect.vit.edu',
      department: 'Mechanical Engineering',
      home_label: 'EON IT Park, Kharadi',
    },
    vehicle: {
      model: 'Hyundai i20',
      reg_number: 'MH 12 CC 2027',
      seats: 4,
      fuel_efficiency_kmpl: 16,
      fuel_type: 'petrol',
    },
    waypoints: [
      { stop_order: 1, label: 'EON Free Zone Kharadi', lat: 18.5516, lng: 73.9348 },
      { stop_order: 2, label: 'Magarpatta South Gate', lat: 18.5140, lng: 73.9280 },
      { stop_order: 3, label: 'VIT Pune Kondhwa Gate', lat: 18.4636, lng: 73.8682 },
    ],
    members: [],
  },
  {
    id: '20000000-0000-0000-0000-000000000003',
    driver_id: '00000000-0000-0000-0000-000000000010',
    status: 'open',
    departure_time: new Date(Date.now() + 120 * 60000).toISOString(),
    seats_available: 1,
    driver: {
      full_name: 'Pooja Kulkarni',
      email: 'pooja.kulkarni@campusconnect.vit.edu',
      department: 'AIDS',
      home_label: 'Symbiosis Rd, Viman Nagar',
    },
    vehicle: {
      model: 'Maruti Baleno',
      reg_number: 'MH 12 CC 2028',
      seats: 4,
      fuel_efficiency_kmpl: 20,
      fuel_type: 'cng',
    },
    waypoints: [
      { stop_order: 1, label: 'Phoenix Mall Stop', lat: 18.5679, lng: 73.9143 },
      { stop_order: 2, label: 'Swargate Junction', lat: 18.5018, lng: 73.8586 },
      { stop_order: 3, label: 'VIT Pune Main Gate', lat: 18.4636, lng: 73.8682 },
    ],
    members: [],
  },
];

const createPoolSchema = z.object({
  vehicle_id: z.string().uuid().optional(),
  departure_time: z.string(),
  seats_available: z.number().int().min(1).max(7),
  waypoints: z.array(
    z.object({
      lat: z.number(),
      lng: z.number(),
      label: z.string(),
      stop_order: z.number().int(),
    })
  ).min(2),
});

/**
 * GET /api/pools
 * Search and browse open carpools with optional location/search filters
 */
router.get('/', async (req, res: Response) => {
  const query = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  const supabase = getSupabaseAdmin();

  try {
    let poolQuery = supabase
      .from('pools')
      .select('*, driver:profiles!driver_id(*), vehicle:vehicles(*), members:pool_members(*)')
      .eq('status', 'open')
      .order('departure_time', { ascending: true })
      .limit(30);

    const { data: pools, error } = await poolQuery;

    if (error) {
      if (!hasLoggedPoolsWarning) {
        console.warn(`[Supabase Notice] Unable to query pools (${error.message}). Serving simulated Pune carpools.`);
        hasLoggedPoolsWarning = true;
      }
      let filteredFallback = FALLBACK_POOLS;
      if (query) {
        filteredFallback = filteredFallback.filter((p: any) => {
          const driverName = p.driver?.full_name?.toLowerCase() || '';
          const dept = p.driver?.department?.toLowerCase() || '';
          const waypointsStr = JSON.stringify(p.waypoints || '').toLowerCase();
          return driverName.includes(query) || dept.includes(query) || waypointsStr.includes(query);
        });
      }
      return res.json({ success: true, pools: filteredFallback });
    }

    let filtered = (pools && pools.length > 0) ? pools : FALLBACK_POOLS;
    if (query) {
      filtered = filtered.filter((p: any) => {
        const driverName = p.driver?.full_name?.toLowerCase() || '';
        const dept = p.driver?.department?.toLowerCase() || '';
        const waypointsStr = JSON.stringify(p.waypoints || '').toLowerCase();
        return driverName.includes(query) || dept.includes(query) || waypointsStr.includes(query);
      });
    }

    res.json({ success: true, pools: filtered });
  } catch (err: any) {
    if (!hasLoggedPoolsWarning) {
      console.warn(`[Supabase Notice] Pools fetch exception (${err.message}). Serving simulated Pune carpools.`);
      hasLoggedPoolsWarning = true;
    }
    res.json({ success: true, pools: FALLBACK_POOLS });
  }
});

/**
 * POST /api/pools
 * Create a new carpool (Drivers only)
 */
router.post('/', requireAuth, requireDriver, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = createPoolSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid pool payload', details: parsed.error.format() });
    return;
  }

  const driverId = req.user!.id;
  const { departure_time, seats_available, waypoints, vehicle_id } = parsed.data;
  const supabase = getSupabaseAdmin();

  try {
    const { data: newPool, error } = await supabase
      .from('pools')
      .insert({
        driver_id: driverId,
        vehicle_id: vehicle_id || null,
        status: 'open',
        departure_time,
        seats_available,
        waypoints,
      })
      .select('*, driver:profiles!driver_id(*)')
      .single();

    if (error) {
      console.error('Error inserting pool:', error);
      return res.status(500).json({ error: 'Could not create pool', details: error.message });
    }

    res.status(201).json({ success: true, pool: newPool });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to create pool', details: err.message });
  }
});

/**
 * GET /api/pools/:id
 * Retrieve single pool details
 */
router.get('/:id', async (req, res: Response) => {
  const { id } = req.params;
  const supabase = getSupabaseAdmin();

  try {
    const { data: pool, error } = await supabase
      .from('pools')
      .select('*, driver:profiles!driver_id(*), vehicle:vehicles(*), members:pool_members(*, rider:profiles!rider_id(*))')
      .eq('id', id)
      .maybeSingle();

    if (error || !pool) {
      return res.status(404).json({ error: 'Carpool not found' });
    }

    res.json({ success: true, pool });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to retrieve pool', details: err.message });
  }
});

/**
 * POST /api/pools/:id/join
 * Rider requests to join an existing pool
 */
router.post('/:id/join', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const { id: poolId } = req.params;
  const riderId = req.user!.id;
  const { pickup_lat, pickup_lng } = req.body;
  const supabase = getSupabaseAdmin();

  try {
    // Check pool availability
    const { data: pool, error: poolErr } = await supabase
      .from('pools')
      .select('*')
      .eq('id', poolId)
      .maybeSingle();

    if (poolErr || !pool) {
      return res.status(404).json({ error: 'Pool not found' });
    }

    if (pool.seats_available <= 0 || pool.status !== 'open') {
      return res.status(400).json({ error: 'This carpool is full or no longer accepting riders' });
    }

    // Insert pool member request
    const { data: membership, error: memErr } = await supabase
      .from('pool_members')
      .upsert({
        pool_id: poolId,
        rider_id: riderId,
        pickup_lat: pickup_lat || 18.5074,
        pickup_lng: pickup_lng || 73.8077,
        pickup_order: 1,
        status: 'requested',
      })
      .select()
      .single();

    if (memErr) {
      return res.status(500).json({ error: 'Failed to join pool', details: memErr.message });
    }

    res.json({ success: true, membership });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to submit ride request', details: err.message });
  }
});

/**
 * POST /api/pools/:id/members/:riderId
 * Driver accepts or declines member request
 */
router.post('/:id/members/:riderId', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const { id: poolId, riderId } = req.params;
  const { status } = req.body; // 'accepted' | 'declined'
  const currentUserId = req.user!.id;

  if (status !== 'accepted' && status !== 'declined') {
    return res.status(400).json({ error: "Status must be 'accepted' or 'declined'" });
  }

  const supabase = getSupabaseAdmin();

  try {
    // Verify current user is driver of this pool
    const { data: pool } = await supabase
      .from('pools')
      .select('*')
      .eq('id', poolId)
      .maybeSingle();

    if (!pool || pool.driver_id !== currentUserId) {
      return res.status(403).json({ error: 'Only the driver can approve or decline riders' });
    }

    const { data: updatedMem, error } = await supabase
      .from('pool_members')
      .update({ status })
      .eq('pool_id', poolId)
      .eq('rider_id', riderId)
      .select()
      .single();

    if (error) {
      return res.status(500).json({ error: 'Failed to update member status' });
    }

    // If accepted, decrement available seats
    if (status === 'accepted' && pool.seats_available > 0) {
      const remaining = pool.seats_available - 1;
      await supabase
        .from('pools')
        .update({
          seats_available: remaining,
          status: remaining === 0 ? 'full' : 'open',
        })
        .eq('id', poolId);
    }

    res.json({ success: true, membership: updatedMem });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to process member decision', details: err.message });
  }
});

/**
 * GET /api/my-rides
 * Returns all active and historical pools where user is driver or member
 */
router.get('/user/my-rides', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const supabase = getSupabaseAdmin();

  try {
    // 1. Pools driven by user
    const { data: drivenPools } = await supabase
      .from('pools')
      .select('*, vehicle:vehicles(*), members:pool_members(*, rider:profiles!rider_id(*))')
      .eq('driver_id', userId)
      .order('departure_time', { ascending: false });

    // 2. Pools where user is a rider
    const { data: joinedMemberships } = await supabase
      .from('pool_members')
      .select('*, pool:pools(*, driver:profiles!driver_id(*), vehicle:vehicles(*))')
      .eq('rider_id', userId);

    res.json({
      success: true,
      as_driver: drivenPools || [],
      as_rider: (joinedMemberships || []).map((m: any) => ({
        membership_status: m.status,
        pool: m.pool,
      })),
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to load rides', details: err.message });
  }
});

export default router;

