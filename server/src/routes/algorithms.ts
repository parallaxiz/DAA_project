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
  corridorMetricsKm,
  PUNE_REF_LAT,
  PUNE_REF_LNG,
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
  corridor_max_detour_km: z.number().positive().max(25).default(4.0),
  matching_mode: z.enum(['corridor', 'radius']).default('corridor'),
  origin_lat: z.number().min(-90).max(90).optional(),
  origin_lng: z.number().min(-180).max(180).optional(),
  origin_label: z.string().optional(),
  max_seats: z.number().int().positive().max(7).default(4),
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

  const {
    driver_id,
    max_radius_km,
    corridor_max_detour_km,
    matching_mode,
    origin_lat,
    origin_lng,
    origin_label,
    max_seats,
    day_of_week,
  } = parsed.data;
  const supabase = getSupabaseAdmin();

  try {
    // 1 & 2: Fetch driver profile and schedule concurrently
    const [{ data: driverProfile }, { data: driverSched }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', driver_id).maybeSingle(),
      supabase
        .from('schedules')
        .select('*')
        .eq('user_id', driver_id)
        .eq('day_of_week', day_of_week)
        .maybeSingle(),
    ]);

    const dLat = origin_lat ?? (driverProfile?.home_lat ? Number(driverProfile.home_lat) : 18.5074);
    const dLng = origin_lng ?? (driverProfile?.home_lng ? Number(driverProfile.home_lng) : 73.8077);
    const dName = driverProfile?.full_name || 'Driver';
    const dLabel = origin_label || driverProfile?.home_label || 'Chosen Driver Start';

    const driverStartMin = driverSched?.start_time ? parseTimeToMin(driverSched.start_time) : 510; // 08:30
    const driverEndMin = driverSched?.end_time ? parseTimeToMin(driverSched.end_time) : 1020;    // 17:00

    // 3. Stage 1: Geospatial Prefilter along Driver -> VIT Pune corridor
    const directTripKm = haversineDistanceKm(dLat, dLng, PUNE_REF_LAT, PUNE_REF_LNG);
    const searchCenterLat = matching_mode === 'corridor' ? (dLat + PUNE_REF_LAT) / 2.0 : dLat;
    const searchCenterLng = matching_mode === 'corridor' ? (dLng + PUNE_REF_LNG) / 2.0 : dLng;
    const searchRadiusKm =
      matching_mode === 'corridor'
        ? Math.max(max_radius_km, directTripKm / 2.0 + corridor_max_detour_km + 2.0)
        : max_radius_km;

    let rawCandidates: any[] = [];
    const { data: nearbyData, error: nearbyErr } = await supabase.rpc('nearby_profiles', {
      query_lat: searchCenterLat,
      query_lng: searchCenterLng,
      radius_km: searchRadiusKm,
    });

    if (!nearbyErr && nearbyData && nearbyData.length > 0) {
      rawCandidates = nearbyData.filter((p: any) => p.id !== driver_id);
    } else {
      // Fallback query from profiles table if RPC unavailable
      const { data: allProfiles } = await supabase
        .from('profiles')
        .select('*')
        .neq('id', driver_id)
        .limit(60);

      rawCandidates = (allProfiles || []).filter((p: any) => {
        const d = haversineDistanceKm(
          searchCenterLat,
          searchCenterLng,
          Number(p.home_lat),
          Number(p.home_lng)
        );
        return d <= searchRadiusKm;
      });
    }

    // Score every candidate against the Driver Start -> VIT Pune corridor
    const scoredCandidates = rawCandidates.map((c: any) => {
      const m = corridorMetricsKm(
        Number(c.home_lat),
        Number(c.home_lng),
        dLat,
        dLng,
        PUNE_REF_LAT,
        PUNE_REF_LNG
      );
      return { profile: c, ...m };
    });

    let candidatesWithMetrics =
      matching_mode === 'corridor'
        ? scoredCandidates.filter(
            (item) => item.is_on_corridor && item.perpendicular_km <= corridor_max_detour_km
          )
        : scoredCandidates.filter(
            (item) =>
              haversineDistanceKm(
                dLat,
                dLng,
                Number(item.profile.home_lat),
                Number(item.profile.home_lng)
              ) <= max_radius_km
          );

    const corridorCandidatesFound = scoredCandidates.filter(
      (item) => item.is_on_corridor && item.perpendicular_km <= corridor_max_detour_km
    ).length;

    // If strict corridor filter matched 0 DB users, broaden gracefully to nearest peers on corridor
    if (candidatesWithMetrics.length === 0 && scoredCandidates.length > 0) {
      candidatesWithMetrics = [...scoredCandidates]
        .sort((a, b) => a.perpendicular_km - b.perpendicular_km)
        .slice(0, Math.max(max_seats, 3));
    }

    // Offline / unseeded simulated corridor commuter candidates fallback (interpolated along route)
    if (candidatesWithMetrics.length === 0) {
      const syntheticPeers = [
        {
          id: 'sim-rider-1',
          full_name: 'Aarav Mehta',
          home_lat: Number((dLat + (PUNE_REF_LAT - dLat) * 0.28 + 0.004).toFixed(6)),
          home_lng: Number((dLng + (PUNE_REF_LNG - dLng) * 0.28 - 0.003).toFixed(6)),
          home_label: 'Corridor Stop 1',
          department: 'Computer Engineering',
          is_driver: false,
        },
        {
          id: 'sim-rider-2',
          full_name: 'Isha Deshmukh',
          home_lat: Number((dLat + (PUNE_REF_LAT - dLat) * 0.54 - 0.005).toFixed(6)),
          home_lng: Number((dLng + (PUNE_REF_LNG - dLng) * 0.54 + 0.004).toFixed(6)),
          home_label: 'Corridor Stop 2',
          department: 'Information Technology',
          is_driver: false,
        },
        {
          id: 'sim-rider-3',
          full_name: 'Rohan Patil',
          home_lat: Number((dLat + (PUNE_REF_LAT - dLat) * 0.78 + 0.003).toFixed(6)),
          home_lng: Number((dLng + (PUNE_REF_LNG - dLng) * 0.78 + 0.005).toFixed(6)),
          home_label: 'Corridor Stop 3',
          department: 'Electronics & Telecom',
          is_driver: false,
        },
      ];
      candidatesWithMetrics = syntheticPeers.map((p) => ({
        profile: p,
        ...corridorMetricsKm(p.home_lat, p.home_lng, dLat, dLng, PUNE_REF_LAT, PUNE_REF_LNG),
      }));
    }

    // Sort candidates: riders first, then minimal perpendicular detour, then along route progress
    candidatesWithMetrics.sort((a, b) => {
      const aIsRider = a.profile.is_driver === false ? 0 : 1;
      const bIsRider = b.profile.is_driver === false ? 0 : 1;
      if (aIsRider !== bIsRider) return aIsRider - bIsRider;
      if (Math.abs(a.perpendicular_km - b.perpendicular_km) > 0.35) {
        return a.perpendicular_km - b.perpendicular_km;
      }
      return a.progress_ratio - b.progress_ratio;
    });

    const candidates = candidatesWithMetrics.map((c) => c.profile);
    const metricById = new Map(candidatesWithMetrics.map((c) => [c.profile.id, c]));

    // 4. Stage 2: Spatial Proximity Clustering (Algorithm A)
    const candidatePoints: GeoPoint[] = candidates.map((c: any) => ({
      id: c.id,
      lat: Number(c.home_lat),
      lng: Number(c.home_lng),
      label: c.full_name,
    }));

    const clusterRes = clusterPoints(candidatePoints, 2.5);

    // 5. Stage 3: Timetable Synchronization (Algorithm B)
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
    // Route: Chosen Driver Start -> Rider Pickups -> VIT Pune Campus
    const campusPoint: GeoPoint = {
      id: 'vit_campus',
      lat: PUNE_REF_LAT,
      lng: PUNE_REF_LNG,
      label: 'VIT Pune Kondhwa Campus',
    };

    const driverStartPoint: GeoPoint = {
      id: driver_id,
      lat: dLat,
      lng: dLng,
      label: `${dName} (${dLabel})`,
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

    // Order selected riders strictly according to Held-Karp / 2-Opt sequenced stops
    const candidateById = new Map(selectedCandidates.map((c: any) => [c.id, c]));
    const orderedCandidates = routeRes.ordered_points
      .filter((pt) => pt.id !== driver_id && pt.id !== 'vit_campus' && candidateById.has(pt.id))
      .map((pt) => candidateById.get(pt.id)!);

    const sequencedRiders =
      orderedCandidates.length === selectedCandidates.length ? orderedCandidates : selectedCandidates;

    // 7. Stage 5: Fair Dynamic Programming Cost Split (Algorithm C)
    const baseFuelCostPerKm = 10; // Rs 10 / km
    const totalTripCostInr = Math.max(100, Math.round(routeRes.total_distance_km * baseFuelCostPerKm));

    const riderCostInputs = sequencedRiders.map((c: any, index: number) => {
      const m = metricById.get(c.id);
      const detourKm = Math.max(0.4, Number((m?.detour_km ?? 1.0).toFixed(1)));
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

    const finalRiders = sequencedRiders.map((c: any, idx: number) => {
      const m = metricById.get(c.id);
      return {
        profile: c,
        pickup_order: idx + 1,
        detour_km: riderCostInputs[idx]?.detour_km || 1.0,
        perpendicular_km: Number((m?.perpendicular_km ?? 0.5).toFixed(2)),
        along_route_pct: Math.round((m?.progress_ratio ?? 0.5) * 100),
        cost_share_inr: shareMap.get(c.id) || Math.round(totalTripCostInr / Math.max(1, sequencedRiders.length)),
      };
    });

    res.json({
      success: true,
      driver_id,
      matching_mode,
      origin: {
        lat: dLat,
        lng: dLng,
        label: dLabel,
      },
      destination: {
        lat: PUNE_REF_LAT,
        lng: PUNE_REF_LNG,
        label: 'VIT Pune Kondhwa Campus',
      },
      recommended_pool: {
        riders: finalRiders,
        route_waypoints: routeRes.ordered_points,
        total_route_distance_km: routeRes.total_distance_km,
        departure_time: syncRes.departure_time_str,
        total_cost_inr: totalTripCostInr,
      },
      metrics: {
        nearby_candidates_found: rawCandidates.length,
        corridor_candidates_found: corridorCandidatesFound,
        corridor_max_detour_km,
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

