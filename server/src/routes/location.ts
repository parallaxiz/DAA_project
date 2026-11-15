import { Router, Response } from 'express';
import { z } from 'zod';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth.js';
import getSupabaseAdmin from '../services/supabase.js';
import env from '../config/env.js';

const router = Router();

let hasLoggedLiveWarning = false;

// Fallback simulated commuter locations across Pune clusters for offline/unseeded environments
const FALLBACK_LIVE_LOCATIONS = [
  {
    user_id: 'sim-kondhwa-1',
    lat: 18.4682,
    lng: 73.8715,
    heading: 45,
    updated_at: new Date().toISOString(),
    is_simulated: true,
    profile: { full_name: 'Aarav Mehta', department: 'Computer Engineering', is_driver: true, home_label: 'Kondhwa Gate' },
  },
  {
    user_id: 'sim-kothrud-1',
    lat: 18.5074,
    lng: 73.8077,
    heading: 90,
    updated_at: new Date().toISOString(),
    is_simulated: true,
    profile: { full_name: 'Isha Deshmukh', department: 'Information Technology', is_driver: true, home_label: 'Paud Road, Kothrud' },
  },
  {
    user_id: 'sim-hinjewadi-1',
    lat: 18.5913,
    lng: 73.7389,
    heading: 135,
    updated_at: new Date().toISOString(),
    is_simulated: true,
    profile: { full_name: 'Rohan Patil', department: 'Electronics & Telecomm', is_driver: false, home_label: 'Phase 1, Hinjewadi' },
  },
  {
    user_id: 'sim-kharadi-1',
    lat: 18.5516,
    lng: 73.9348,
    heading: 210,
    updated_at: new Date().toISOString(),
    is_simulated: true,
    profile: { full_name: 'Ananya Joshi', department: 'Mechanical Engineering', is_driver: true, home_label: 'EON IT Park, Kharadi' },
  },
  {
    user_id: 'sim-baner-1',
    lat: 18.5590,
    lng: 73.7868,
    heading: 160,
    updated_at: new Date().toISOString(),
    is_simulated: true,
    profile: { full_name: 'Kabir Shinde', department: 'Computer Engineering', is_driver: false, home_label: 'Baner Road' },
  },
  {
    user_id: 'sim-viman-1',
    lat: 18.5679,
    lng: 73.9143,
    heading: 195,
    updated_at: new Date().toISOString(),
    is_simulated: true,
    profile: { full_name: 'Pooja Kulkarni', department: 'AIDS', is_driver: true, home_label: 'Symbiosis Rd, Viman Nagar' },
  },
  {
    user_id: 'sim-hadapsar-1',
    lat: 18.5089,
    lng: 73.9260,
    heading: 270,
    updated_at: new Date().toISOString(),
    is_simulated: true,
    profile: { full_name: 'Siddharth Rao', department: 'Chemical Engineering', is_driver: false, home_label: 'Magarpatta, Hadapsar' },
  },
];

const pingSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  heading: z.number().default(0),
  is_simulated: z.boolean().default(false),
});

/**
 * POST /api/location/ping
 * Upserts current user's live GPS coordinates into `live_locations`
 */
router.post('/ping', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const parsed = pingSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid GPS coordinates', details: parsed.error.format() });
    return;
  }

  const userId = req.user!.id;
  const { lat, lng, heading, is_simulated } = parsed.data;
  const supabase = getSupabaseAdmin();

  try {
    const { data, error } = await supabase
      .from('live_locations')
      .upsert({
        user_id: userId,
        lat,
        lng,
        heading,
        updated_at: new Date().toISOString(),
        is_simulated,
      })
      .select()
      .single();

    if (error) {
      console.warn('Live location upsert warning:', error.message);
      // Still return 200 so transient db issues don't crash the browser interval
      return res.json({ success: true, simulated: true, lat, lng });
    }

    res.json({ success: true, location: data });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to record location ping', details: err.message });
  }
});

/**
 * GET /api/location/live
 * Fetches all active commuter/driver locations updated within the last N minutes (default: 10 mins)
 */
router.get('/live', async (req, res: Response) => {
  const windowMinutes = Math.min(60, Math.max(1, parseInt(req.query.window_min as string, 10) || 10));
  const threshold = new Date(Date.now() - windowMinutes * 60000).toISOString();
  const supabase = getSupabaseAdmin();

  try {
    const { data: locations, error } = await supabase
      .from('live_locations')
      .select('*, profile:profiles!user_id(*)')
      .gte('updated_at', threshold)
      .limit(100);

    if (error) {
      if (!hasLoggedLiveWarning) {
        console.warn(`[Supabase Notice] Unable to fetch live_locations (${error.message}). Serving simulated Pune commuter locations.`);
        hasLoggedLiveWarning = true;
      }
      return res.json({ success: true, locations: FALLBACK_LIVE_LOCATIONS });
    }

    const resultLocations = (locations && locations.length > 0) ? locations : FALLBACK_LIVE_LOCATIONS;
    res.json({ success: true, locations: resultLocations });
  } catch (err: any) {
    if (!hasLoggedLiveWarning) {
      console.warn(`[Supabase Notice] Live locations exception (${err.message}). Serving simulated Pune commuter locations.`);
      hasLoggedLiveWarning = true;
    }
    res.json({ success: true, locations: FALLBACK_LIVE_LOCATIONS });
  }
});

/**
 * GET /api/cron/cleanup
 * Vercel scheduled cron route to clean up stale live_locations (older than 30 mins)
 */
router.get('/cleanup', async (req, res: Response) => {
  const authHeader = req.headers.authorization;
  const secretParam = req.query.secret;

  const isAuthorized =
    (authHeader && authHeader === `Bearer ${env.CRON_SECRET}`) ||
    secretParam === env.CRON_SECRET ||
    process.env.NODE_ENV !== 'production';

  if (!isAuthorized) {
    return res.status(401).json({ error: 'Unauthorized: Invalid cron secret' });
  }

  const staleThreshold = new Date(Date.now() - 30 * 60000).toISOString();
  const supabase = getSupabaseAdmin();

  try {
    const { count, error } = await supabase
      .from('live_locations')
      .delete({ count: 'exact' })
      .lt('updated_at', staleThreshold)
      .eq('is_simulated', false); // Keep demo records intact

    if (error) {
      console.error('Error during stale location cleanup:', error);
      return res.status(500).json({ error: 'Cleanup query failed', details: error.message });
    }

    res.json({
      success: true,
      cleaned_count: count ?? 0,
      threshold: staleThreshold,
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Cleanup execution failed', details: err.message });
  }
});

export default router;

