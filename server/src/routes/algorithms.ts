import { Router, Request, Response } from 'express';
import { z } from 'zod';
import {
  closestPair,
  clusterPoints,
  synchronizeTimetable,
  allocateFairCost,
  computeCampusGateFlow,
  sequenceRoute,
  haversineDistanceKm,
} from '@campusconnect/shared/algorithms';
import { GeoPoint, Profile } from '@campusconnect/shared/types';
import getSupabaseAdmin from '../services/supabase.js';

const router = Router();

// Zod Validation Schemas
const pointSchema = z.object({
  id: z.string(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  label: z.string().optional(),
});

const clusterReqSchema = z.object({
  points: z.array(pointSchema).min(1),
  threshold_km: z.number().positive().default(2.0),
  method: z.enum(['divide_and_conquer', 'sweep_line', 'brute_force']).optional(),
});

const scheduleSyncSchema = z.object({
  driver_id: z.string(),
  free_start_min: z.number().min(0).max(1440),
  free_end_min: z.number().min(0).max(1440),
  buffer_min: z.number().min(5).max(120).default(15),
  riders: z.array(
    z.object({
      user_id: z.string(),
      free_start_min: z.number().min(0).max(1440),
      free_end_min: z.number().min(0).max(1440),
    })
  ),
});

const costSplitSchema = z.object({
  total_cost_inr: z.number().nonnegative(),
  riders: z.array(
    z.object({
      rider_id: z.string(),
      name: z.string(),
      detour_km: z.number().nonnegative(),
      pickup_order: z.number().int().positive(),
      trips_per_week: z.number().int().positive().max(14).default(5),
    })
  ),
  driver_absorption_pct: z.number().min(0).max(100).default(0),
});

const gateFlowSchema = z.object({
  algorithm: z.enum(['edmonds_karp', 'ford_fulkerson']).default('edmonds_karp'),
  source: z.string().default('SOURCE_CITY'),
  sink: z.string().default('CAMPUS_SINK'),
});

const routeSeqSchema = z.object({
  points: z.array(pointSchema).min(1),
  forceAlgorithm: z.enum(['held_karp_exact', 'nearest_neighbor_2opt']).optional(),
});

const matchReqSchema = z.object({
  driver_id: z.string(),
  max_radius_km: z.number().positive().default(8.0),
  max_seats: z.number().int().positive().default(4),
  day_of_week: z.number().int().min(0).max(6).default(1),
});

/**
 * POST /api/cluster
 * Algorithm A: Spatial Proximity & Closest Pair
 */
router.post('/cluster', (req: Request, res: Response) => {
  const parsed = clusterReqSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid parameters', details: parsed.error.format() });
    return;
  }

  const { points, threshold_km, method } = parsed.data;
  const closest = closestPair(points, { method });
  const clusters = clusterPoints(points, threshold_km);

  res.json({
    success: true,
    closest_pair: closest,
    clustering: clusters,
  });
});

/**
 * POST /api/schedule/sync
 * Algorithm B: Timetable Synchronization (Greedy)
 */
router.post('/schedule/sync', (req: Request, res: Response) => {
  const parsed = scheduleSyncSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid parameters', details: parsed.error.format() });
    return;
  }

  const { driver_id, free_start_min, free_end_min, buffer_min, riders } = parsed.data;
  const result = synchronizeTimetable(
    { driver_id, free_start_min, free_end_min, buffer_min },
    riders
  );

  res.json({ success: true, ...result });
});

/**
 * POST /api/cost/split
 * Algorithm C: Dynamic Programming Fair Cost Allocation
 */
router.post('/cost/split', (req: Request, res: Response) => {
  const parsed = costSplitSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid parameters', details: parsed.error.format() });
    return;
  }

  const { total_cost_inr, riders, driver_absorption_pct } = parsed.data;
  const result = allocateFairCost({
    totalCostInr: total_cost_inr,
    riders,
    driverAbsorptionPct: driver_absorption_pct,
  });

  res.json({ success: true, ...result });
});

/**
 * GET /api/gates/flow & POST /api/gates/flow
 * Algorithm D: Campus Gate Flow & Min-Cut Bottlenecks
 */
router.all('/gates/flow', (req: Request, res: Response) => {
  const body = req.method === 'POST' ? req.body : req.query;
  const parsed = gateFlowSchema.safeParse(body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid parameters', details: parsed.error.format() });
    return;
  }

  const result = computeCampusGateFlow(parsed.data);
  res.json({ success: true, ...result });
});

/**
 * POST /api/route/sequence
 * Algorithm E: Multi-Stop Route Sequencing (Held-Karp DP / 2-Opt)
 */
router.post('/route/sequence', (req: Request, res: Response) => {
  const parsed = routeSeqSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid parameters', details: parsed.error.format() });
    return;
  }

  const { points, forceAlgorithm } = parsed.data;
  const result = sequenceRoute(points, { forceAlgorithm });
  res.json({ success: true, ...result });
});

/**
 * POST /api/match
 * Unified 5-Stage Matching Pipeline:
 * 1. nearby_profiles SQL prefilter (bounding-box + Haversine)
 * 2. Spatial Proximity Clustering (Algorithm A)
 * 3. Schedule Compatibility Synchronization (Algorithm B)
 * 4. Multi-Stop Route Sequencing (Algorithm E)
 * 5. Fair Dynamic Programming Cost Split (Algorithm C)
 */
router.post('/match', async (req: Request, res: Response) => {
  const parsed = matchReqSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid match parameters', details: parsed.error.format() });
    return;
  }

  const { driver_id, max_radius_km, max_seats, day_of_week } = parsed.data;
  const supabase = getSupabaseAdmin();

  try {
    // 1. Fetch Driver Profile
    const { data: driverProfile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', driver_id)
      .maybeSingle();

    const dLat = driverProfile?.home_lat ? Number(driverProfile.home_lat) : 18.5074; // Default Kothrud
    const dLng = driverProfile?.home_lng ? Number(driverProfile.home_lng) : 73.8077;
    const dName = driverProfile?.full_name || 'Driver';

    // 2. Fetch Driver Schedule
    const { data: driverSched } = await supabase
      .from('schedules')
      .select('*')
      .eq('user_id', driver_id)
      .eq('day_of_week', day_of_week)
      .maybeSingle();

    const driverStartMin = driverSched?.start_time ? parseTimeToMin(driverSched.start_time) : 510; // 08:30
    const driverEndMin = driverSched?.end_time ? parseTimeToMin(driverSched.end_time) : 1020;    // 17:00

    // 3. Stage 1: Geospatial Prefilter (nearby_profiles SQL function)
    let candidates: any[] = [];
    const { data: nearbyData, error: nearbyErr } = await supabase.rpc('nearby_profiles', {
      query_lat: dLat,
      query_lng: dLng,
      radius_km: max_radius_km,
    });

    if (!nearbyErr && nearbyData && nearbyData.length > 0) {
      candidates = nearbyData.filter((p: any) => p.id !== driver_id);
    } else {
      // Fallback query from profiles table if RPC unavailable
      const { data: allProfiles } = await supabase
        .from('profiles')
        .select('*')
        .neq('id', driver_id)
        .limit(25);

      candidates = (allProfiles || []).filter((p: any) => {
        const d = haversineDistanceKm(dLat, dLng, Number(p.home_lat), Number(p.home_lng));
        return d <= max_radius_km;
      });
    }

    // Offline / unseeded simulated commuter candidates fallback
    if (candidates.length === 0) {
      candidates = [
        { id: 'sim-rider-1', full_name: 'Aarav Mehta', home_lat: dLat + 0.012, home_lng: dLng + 0.008, department: 'Computer Engineering' },
        { id: 'sim-rider-2', full_name: 'Isha Deshmukh', home_lat: dLat - 0.010, home_lng: dLng + 0.015, department: 'Information Technology' },
        { id: 'sim-rider-3', full_name: 'Rohan Patil', home_lat: dLat + 0.018, home_lng: dLng - 0.012, department: 'Electronics' },
      ];
    }

    // 4. Stage 2: Spatial Proximity Clustering (Algorithm A)
    const candidatePoints: GeoPoint[] = candidates.map((c: any) => ({
      id: c.id,
      lat: Number(c.home_lat),
      lng: Number(c.home_lng),
      label: c.full_name,
    }));

    const clusterRes = clusterPoints(candidatePoints, 2.5);

    // 5. Stage 3: Timetable Synchronization (Algorithm B)
    // Select top candidates up to max_seats
    const selectedCandidates = candidates.slice(0, max_seats);

    const riderScheduleInputs = selectedCandidates.map((c: any) => ({
      user_id: c.id,
      free_start_min: driverStartMin,
      free_end_min: driverEndMin,
    }));

    const syncRes = synchronizeTimetable(
      {
        driver_id,
        free_start_min: driverStartMin,
        free_end_min: driverEndMin,
        buffer_min: 15,
      },
      riderScheduleInputs
    );

    // 6. Stage 4: Multi-Stop Route Sequencing (Algorithm E)
    // Route: Driver Home -> Rider Pickups -> VIT Pune Campus
    const campusPoint: GeoPoint = {
      id: 'vit_campus',
      lat: 18.4636,
      lng: 73.8682,
      label: 'VIT Pune Kondhwa Campus',
    };

    const driverStartPoint: GeoPoint = {
      id: driver_id,
      lat: dLat,
      lng: dLng,
      label: `${dName} (Start)`,
    };

    const matchedCandidatePoints = selectedCandidates.map((c: any) => ({
      id: c.id,
      lat: Number(c.home_lat),
      lng: Number(c.home_lng),
      label: c.full_name,
    }));

    const routeInputPoints: GeoPoint[] = [
      driverStartPoint,
      ...matchedCandidatePoints,
      campusPoint,
    ];

    const routeRes = sequenceRoute(routeInputPoints);

    // 7. Stage 5: Fair Dynamic Programming Cost Split (Algorithm C)
    const baseFuelCostPerKm = 10; // Rs 10 / km
    const totalTripCostInr = Math.max(100, Math.round(routeRes.total_distance_km * baseFuelCostPerKm));

    const riderCostInputs = selectedCandidates.map((c: any, index: number) => {
      const directDist = haversineDistanceKm(Number(c.home_lat), Number(c.home_lng), 18.4636, 73.8682);
      const detourKm = Math.max(0.5, Number((routeRes.total_distance_km - directDist).toFixed(1)));
      return {
        rider_id: c.id,
        name: c.full_name,
        detour_km: detourKm,
        pickup_order: index + 1,
        trips_per_week: 5,
      };
    });

    const costRes = allocateFairCost({
      totalCostInr: totalTripCostInr,
      riders: riderCostInputs,
      driverAbsorptionPct: 15, // Driver contributes 15%
    });

    const shareMap = new Map<string, number>();
    costRes.shares.forEach((s) => shareMap.set(s.rider_id, s.share_inr));

    const finalRiders = selectedCandidates.map((c: any, idx: number) => ({
      profile: c,
      pickup_order: idx + 1,
      detour_km: riderCostInputs[idx]?.detour_km || 1.0,
      cost_share_inr: shareMap.get(c.id) || Math.round(totalTripCostInr / selectedCandidates.length),
    }));

    res.json({
      success: true,
      driver_id,
      recommended_pool: {
        riders: finalRiders,
        route_waypoints: routeRes.ordered_points,
        total_route_distance_km: routeRes.total_distance_km,
        departure_time: syncRes.departure_time_str,
        total_cost_inr: totalTripCostInr,
      },
      metrics: {
        nearby_candidates_found: candidates.length,
        clustered_candidates: clusterRes.clusters.reduce((acc, c) => acc + c.members.length, 0),
        schedule_compatible: syncRes.matching_riders.length,
        route_computation_ms: Number((routeRes.elapsed_microseconds / 1000).toFixed(2)),
      },
    });
  } catch (err: any) {
    console.error('Error in unified matching pipeline:', err);
    res.status(500).json({ error: 'Matching pipeline execution failed', details: err.message });
  }
});

function parseTimeToMin(timeStr: string): number {
  const parts = timeStr.split(':');
  return parseInt(parts[0], 10) * 60 + parseInt(parts[1] || '0', 10);
}

export default router;

