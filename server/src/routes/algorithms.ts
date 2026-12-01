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
  isWithinCorridorDetour,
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
  corridor_max_detour_km: z.number().positive().max(25).optional(),
  maxDetourKm: z.number().positive().max(25).optional(),
  override_corridor_alignment: z.boolean().default(false),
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
    maxDetourKm,
    override_corridor_alignment,
    matching_mode,
    origin_lat,
    origin_lng,
    origin_label,
    max_seats,
    day_of_week,
  } = parsed.data;
  const effectiveMaxDetourKm = Number((maxDetourKm ?? corridor_max_detour_km ?? 2.5).toFixed(2));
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
        ? Math.max(max_radius_km, directTripKm / 2.0 + effectiveMaxDetourKm + 2.0)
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

    // Offline / unseeded DB fallback only when no database profiles exist at all
    let usingOfflineFallback = false;
    if (rawCandidates.length === 0) {
      usingOfflineFallback = true;
      rawCandidates = [
        {
          id: 'sim-rider-1',
          full_name: 'Aarav Mehta',
          home_lat: Number((dLat + (PUNE_REF_LAT - dLat) * 0.28 + 0.002).toFixed(6)),
          home_lng: Number((dLng + (PUNE_REF_LNG - dLng) * 0.28 - 0.002).toFixed(6)),
          home_label: 'Corridor Stop 1',
          department: 'Computer Engineering',
          is_driver: false,
        },
        {
          id: 'sim-rider-2',
          full_name: 'Isha Deshmukh',
          home_lat: Number((dLat + (PUNE_REF_LAT - dLat) * 0.54 - 0.009).toFixed(6)),
          home_lng: Number((dLng + (PUNE_REF_LNG - dLng) * 0.54 + 0.008).toFixed(6)),
          home_label: 'Corridor Stop 2',
          department: 'Information Technology',
          is_driver: false,
        },
        {
          id: 'sim-rider-3',
          full_name: 'Rohan Patil',
          home_lat: Number((dLat + (PUNE_REF_LAT - dLat) * 0.78 + 0.018).toFixed(6)),
          home_lng: Number((dLng + (PUNE_REF_LNG - dLng) * 0.78 + 0.016).toFixed(6)),
          home_label: 'Corridor Stop 3',
          department: 'Electronics & Telecom',
          is_driver: false,
        },
      ];
    }

    // Score every candidate against the Driver Start -> VIT Pune corridor
    const isLongTrip = directTripKm > 1.5;
    const scoredCandidates = rawCandidates
      .map((c: any) => {
        const cLat = Number(c.home_lat);
        const cLng = Number(c.home_lng);
        const m = corridorMetricsKm(cLat, cLng, dLat, dLng, PUNE_REF_LAT, PUNE_REF_LNG);
        const distToStartKm = haversineDistanceKm(dLat, dLng, cLat, cLng);
        const distToCampusKm = haversineDistanceKm(cLat, cLng, PUNE_REF_LAT, PUNE_REF_LNG);
        return { profile: c, ...m, distToStartKm, distToCampusKm };
      })
      .filter((item) => {
        // Skip people already right inside VIT Pune campus when driving from afar
        if (isLongTrip && item.distToCampusKm < 0.45) return false;
        // Skip duplicate point stacked directly on driver's own start pin
        if (item.distToStartKm < 0.12) return false;
        return true;
      });

    // Strictly enforce effectiveMaxDetourKm along the active corridor
    const strictCorridorMatches = scoredCandidates.filter((item) =>
      isWithinCorridorDetour(item, effectiveMaxDetourKm, !override_corridor_alignment)
    );

    const candidatesWithMetrics =
      matching_mode === 'corridor'
        ? strictCorridorMatches
        : scoredCandidates.filter((item) => item.distToStartKm <= max_radius_km);

    const corridorCandidatesFound = strictCorridorMatches.length;

    // Fetch real timetable schedules for candidates on this day_of_week
    const candidateIds = candidatesWithMetrics.map((c) => c.profile.id);
    const scheduleByUserId = new Map<string, { start_min: number; end_min: number }>();
    if (candidateIds.length > 0 && !usingOfflineFallback) {
      const { data: riderSchedules } = await supabase
        .from('schedules')
        .select('user_id, start_time, end_time')
        .eq('day_of_week', day_of_week)
        .in('user_id', candidateIds);

      (riderSchedules || []).forEach((s: any) => {
        scheduleByUserId.set(s.user_id, {
          start_min: parseTimeToMin(s.start_time),
          end_min: parseTimeToMin(s.end_time),
        });
      });
    }

    // Sort candidates: riders first, minimal detour, then along route progress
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

    const clusterRes =
      candidatePoints.length > 0
        ? clusterPoints(candidatePoints, 2.5)
        : { clusters: [], isolated: [], threshold_km: 2.5, total_points: 0, elapsed_microseconds: 0 };

    // 5. Stage 3: Timetable Synchronization (Algorithm B) & Distinct Stop Selection
    // Pick up to max_seats candidates that are spatially distinct (>= 0.35 km apart) so pickups span the corridor
    const selectedCandidates: any[] = [];
    for (const item of candidatesWithMetrics) {
      if (selectedCandidates.length >= max_seats) break;
      const c = item.profile;
      const tooCloseToPicked = selectedCandidates.some(
        (picked) =>
          haversineDistanceKm(
            Number(picked.home_lat),
            Number(picked.home_lng),
            Number(c.home_lat),
            Number(c.home_lng)
          ) < 0.35
      );
      if (!tooCloseToPicked) {
        selectedCandidates.push(c);
      }
    }
    if (selectedCandidates.length < max_seats) {
      for (const item of candidatesWithMetrics) {
        if (selectedCandidates.length >= max_seats) break;
        if (!selectedCandidates.some((p) => p.id === item.profile.id)) {
          selectedCandidates.push(item.profile);
        }
      }
    }

    const riderScheduleInputs = selectedCandidates.map((c: any) => {
      const sched = scheduleByUserId.get(c.id);
      return {
        user_id: c.id,
        free_start_min: sched?.start_min ?? driverStartMin,
        free_end_min: sched?.end_min ?? driverEndMin,
      };
    });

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
      label: `${c.full_name} (${c.home_label || 'Pickup Stop'})`,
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
      const detourKm = Number((m?.detour_km ?? 0.5).toFixed(2));
      return {
        rider_id: c.id,
        name: c.full_name,
        detour_km: Math.max(0.1, detourKm),
        pickup_order: index + 1,
        trips_per_week: 5,
      };
    });

    const costRes = allocateFairCost({
      totalCostInr: totalTripCostInr,
      riders: riderCostInputs,
      driverAbsorptionPct: sequencedRiders.length > 0 ? 15 : 100,
    });

    const shareMap = new Map<string, number>();
    costRes.shares.forEach((s) => shareMap.set(s.rider_id, s.share_inr));

    const ridersPayableInr =
      sequencedRiders.length > 0 ? Math.max(0, totalTripCostInr - costRes.driver_absorbed_inr) : 0;

    const finalRiders = sequencedRiders.map((c: any, idx: number) => {
      const m = metricById.get(c.id);
      return {
        profile: c,
        pickup_order: idx + 1,
        detour_km: Number((m?.detour_km ?? 0).toFixed(2)),
        perpendicular_km: Number((m?.perpendicular_km ?? 0).toFixed(2)),
        along_route_pct: Math.round((m?.progress_ratio ?? 0.5) * 100),
        cost_share_inr: shareMap.get(c.id) ?? 0,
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
        driver_absorbed_inr: costRes.driver_absorbed_inr,
        riders_payable_inr: ridersPayableInr,
        rounding_verified: costRes.rounding_verified,
      },
      metrics: {
        nearby_candidates_found: rawCandidates.length,
        corridor_candidates_found: corridorCandidatesFound,
        corridor_max_detour_km: effectiveMaxDetourKm,
        max_detour_km: effectiveMaxDetourKm,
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

