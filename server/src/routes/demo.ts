import { Router, Response } from 'express';
import { z } from 'zod';
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import { requireAuth, requireAdmin, AuthenticatedRequest } from '../middleware/auth.js';
import getSupabaseAdmin from '../services/supabase.js';
import {
  closestPair,
  clusterPoints,
  sequenceRoute,
} from '@campusconnect/shared/algorithms';
import { GeoPoint } from '@campusconnect/shared/types';
import { SIMULATED_PUNE_COMMUTERS } from '../data/simulatedCommuters.js';

const router = Router();
const enginePath = path.resolve('engine/engine.exe');

function callCppEngine(payload: any): Promise<any> {
  return new Promise((resolve) => {
    if (!fs.existsSync(enginePath)) {
      return resolve({ success: false, error: 'engine.exe not compiled' });
    }
    const child = spawn(enginePath, [], { stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '';
    child.stdout.on('data', (d) => (stdout += d.toString()));
    child.on('close', (code) => {
      if (code !== 0) return resolve({ success: false, code });
      try {
        resolve(JSON.parse(stdout));
      } catch (err) {
        resolve({ success: false, parseError: true });
      }
    });
    child.stdin.write(JSON.stringify(payload));
    child.stdin.end();
  });
}

const injectGpsSchema = z.object({
  user_id: z.string().uuid().optional(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  heading: z.number().default(0),
  label: z.string().default('Custom Injected GPS'),
});

const toggleFakePersonSchema = z.object({
  spawn: z.boolean(),
  cluster_location: z.enum(['hinjewadi', 'kothrud', 'kharadi']).default('hinjewadi'),
});

/**
 * POST /api/demo/inject-gps
 * Injects custom GPS point and re-runs closest pair and clustering
 */
router.post('/inject-gps', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = injectGpsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid GPS parameters', details: parsed.error.format() });
  }

  const { lat, lng, heading, label, user_id } = parsed.data;
  const targetUserId = user_id || req.user!.id;
  const supabase = getSupabaseAdmin();

  try {
    await supabase.from('live_locations').upsert({
      user_id: targetUserId,
      lat,
      lng,
      heading,
      updated_at: new Date().toISOString(),
      is_simulated: true,
    });

    res.json({
      success: true,
      message: `Injected GPS (${lat}, ${lng}) successfully`,
      is_simulated: true,
    });
  } catch (err: any) {
    res.status(500).json({ error: 'GPS injection failed', details: err.message });
  }
});

/**
 * POST /api/demo/fake-person
 * Spawns or removes a simulated peer in Hinjewadi (Phase 1).
 * Recomputes Closest Pair, Clustering, and Route Sequencing across BOTH TypeScript and C++ engines,
 * returning runtime benchmark comparison!
 */
router.post('/fake-person', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = toggleFakePersonSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid parameters', details: parsed.error.format() });
  }

  const { spawn: shouldSpawn } = parsed.data;
  const fakeId = '00000000-0000-0000-0000-000000000099';
  const supabase = getSupabaseAdmin();

  // Coordinates in Hinjewadi Phase 1
  const fakePersonLat = 18.5913;
  const fakePersonLng = 73.7389;

  try {
    if (shouldSpawn) {
      // Upsert fake profile and live location
      await supabase.from('profiles').upsert({
        id: fakeId,
        email: 'simulated.hinjewadi@campusconnect.vit.edu',
        full_name: 'Simulated Peer (Hinjewadi Tech Hub)',
        department: 'Computer Engineering',
        is_driver: false,
        is_admin: false,
        home_lat: fakePersonLat,
        home_lng: fakePersonLng,
        home_label: 'Hinjewadi Phase 1, Pune',
      });

      await supabase.from('live_locations').upsert({
        user_id: fakeId,
        lat: fakePersonLat,
        lng: fakePersonLng,
        heading: 45.0,
        updated_at: new Date().toISOString(),
        is_simulated: true,
      });
    } else {
      // Remove fake person
      await supabase.from('live_locations').delete().eq('user_id', fakeId);
      await supabase.from('profiles').delete().eq('id', fakeId);
    }

    // Fetch active points for real-time before/after benchmark comparison
    const { data: allProfiles } = await supabase
      .from('profiles')
      .select('id, full_name, home_lat, home_lng, home_label')
      .limit(100);

    const sourceProfiles =
      allProfiles && allProfiles.length > 0 ? allProfiles : SIMULATED_PUNE_COMMUTERS;

    const points: GeoPoint[] = sourceProfiles.map((p: any) => ({
      id: p.id,
      lat: Number(p.home_lat),
      lng: Number(p.home_lng),
      label: p.full_name,
    }));

    // TypeScript Executions
    const t0 = performance.now();
    const tsClosest = closestPair(points, { method: 'divide_and_conquer' });
    const tsCluster = clusterPoints(points, 2.5);
    const tsRoute = sequenceRoute(points.slice(0, 8)); // Top 8 stops
    const tsTotalTimeMs = Number((performance.now() - t0).toFixed(2));

    // C++ Executions (Local CLI)
    const tCpp0 = performance.now();
    const cppClosest = await callCppEngine({
      algorithm: 'closest_pair',
      params: { points, method: 'divide_and_conquer' },
    });
    const cppCluster = await callCppEngine({
      algorithm: 'cluster',
      params: { points, threshold_km: 2.5 },
    });
    const cppTotalTimeMs = Number((performance.now() - tCpp0).toFixed(2));

    res.json({
      success: true,
      simulated_active: shouldSpawn,
      simulated_person: shouldSpawn
        ? {
          id: fakeId,
          name: 'Simulated Peer (Hinjewadi)',
          lat: fakePersonLat,
          lng: fakePersonLng,
          is_simulated: true,
        }
        : null,
      total_commuters: points.length,
      before_after_comparison: {
        ts_engine: {
          runtime_ms: tsTotalTimeMs,
          closest_pair_distance_km: tsClosest?.distance_km,
          clusters_count: tsCluster.clusters.length,
          isolated_count: tsCluster.isolated.length,
          route_length_km: tsRoute.total_distance_km,
        },
        cpp_engine: {
          available: cppClosest.success === true,
          runtime_ms: cppTotalTimeMs,
          closest_pair_distance_km: cppClosest.data?.distance_km,
          clusters_count: cppCluster.data?.clusters?.length,
          comparisons: cppClosest.metrics?.comparisons,
        },
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Demo simulation error', details: err.message });
  }
});

/**
 * GET /api/demo/commuters
 * Returns the 20 simulated Pune student commuters dataset used for corridor/slider demos
 */
router.get('/commuters', (_req, res: Response) => {
  res.json({
    success: true,
    count: SIMULATED_PUNE_COMMUTERS.length,
    commuters: SIMULATED_PUNE_COMMUTERS,
  });
});

export default router;

