import { Router, Response } from 'express';
import { z } from 'zod';
import { requireAuth, requireDriver, AuthenticatedRequest } from '../middleware/auth.js';
import getSupabaseAdmin from '../services/supabase.js';
import {
  attachPoolCostEstimates,
  getSimulatedOpenPools,
  SIMULATED_OPEN_POOLS,
} from '../data/simulatedCommuters.js';

const router = Router();

let hasLoggedPoolsWarning = false;

function filterPoolsByQuery(pools: any[], query: string) {
  if (!query) return pools;
  return pools.filter((p: any) => {
    const driverName = p.driver?.full_name?.toLowerCase() || '';
    const dept = p.driver?.department?.toLowerCase() || '';
    const homeLabel = p.driver?.home_label?.toLowerCase() || '';
    const waypointsStr = JSON.stringify(p.waypoints || '').toLowerCase();
    return (
      driverName.includes(query) ||
      dept.includes(query) ||
      homeLabel.includes(query) ||
      waypointsStr.includes(query)
    );
  });
}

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
    const poolQuery = supabase
      .from('pools')
      .select('*, driver:profiles!driver_id(*), vehicle:vehicles(*), members:pool_members(*)')
      .eq('status', 'open')
      .order('departure_time', { ascending: true })
      .limit(60);

    const { data: pools, error } = await poolQuery;
    const simulatedPools = getSimulatedOpenPools();

    if (error) {
      if (!hasLoggedPoolsWarning) {
        console.warn(`[Supabase Notice] Unable to query pools (${error.message}). Serving simulated Pune carpools.`);
        hasLoggedPoolsWarning = true;
      }
      return res.json({ success: true, pools: filterPoolsByQuery(simulatedPools, query) });
    }

    // Merge real DB pools with simulated corridor pools, preserving real pools first without ID duplication
    const dbPoolsWithEstimates = (pools || []).map((p: any) => attachPoolCostEstimates(p));
    const seenIds = new Set(dbPoolsWithEstimates.map((p: any) => p.id));
    const mergedPools = [
      ...dbPoolsWithEstimates,
      ...simulatedPools.filter((sp) => !seenIds.has(sp.id)),
    ];

    res.json({ success: true, pools: filterPoolsByQuery(mergedPools, query) });
  } catch (err: any) {
    if (!hasLoggedPoolsWarning) {
      console.warn(`[Supabase Notice] Pools fetch exception (${err.message}). Serving simulated Pune carpools.`);
      hasLoggedPoolsWarning = true;
    }
    res.json({ success: true, pools: filterPoolsByQuery(getSimulatedOpenPools(), query) });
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
      const simPool = getSimulatedOpenPools().find((p) => p.id === id);
      if (simPool) {
        return res.json({ success: true, pool: simPool });
      }
      return res.status(404).json({ error: 'Carpool not found' });
    }

    res.json({ success: true, pool: attachPoolCostEstimates(pool) });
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
      const simPool = SIMULATED_OPEN_POOLS.find((p) => p.id === poolId);
      if (simPool && simPool.seats_available > 0) {
        return res.json({
          success: true,
          simulated: true,
          membership: {
            pool_id: poolId,
            rider_id: riderId,
            pickup_lat: pickup_lat || simPool.waypoints[0]?.lat || 18.5074,
            pickup_lng: pickup_lng || simPool.waypoints[0]?.lng || 73.8077,
            pickup_order: 1,
            status: 'requested',
          },
        });
      }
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

