import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../app.js';

describe('CampusConnect Express API Integration Tests', () => {
  it('GET /api/health returns healthy status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('healthy');
    expect(res.body.app).toBe('CampusConnect API');
  });

  it('POST /api/cluster clusters points via DAA Algorithm A', async () => {
    const points = [
      { id: '1', lat: 18.4636, lng: 73.8682, label: 'VIT Pune' },
      { id: '2', lat: 18.4640, lng: 73.8685, label: 'Near Gate' },
      { id: '3', lat: 18.5913, lng: 73.7389, label: 'Hinjewadi' },
    ];

    const res = await request(app)
      .post('/api/cluster')
      .send({ points, threshold_km: 1.5 });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.closest_pair).not.toBeNull();
    expect(res.body.clustering.clusters.length).toBe(1);
    expect(res.body.clustering.isolated.length).toBe(1);
  });

  it('POST /api/cost/split allocates discrete shares with zero rounding error via DP Algorithm C', async () => {
    const riders = [
      { rider_id: 'r1', name: 'Aarav', detour_km: 1.2, pickup_order: 1, trips_per_week: 5 },
      { rider_id: 'r2', name: 'Isha', detour_km: 2.8, pickup_order: 2, trips_per_week: 4 },
      { rider_id: 'r3', name: 'Rohan', detour_km: 0.6, pickup_order: 3, trips_per_week: 5 },
    ];

    const totalCost = 300;
    const res = await request(app)
      .post('/api/cost/split')
      .send({ total_cost_inr: totalCost, riders });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.is_simulated).toBe(true);
    expect(res.body.rounding_verified).toBe(true);

    const sum = res.body.shares.reduce((acc: number, s: any) => acc + s.share_inr, 0);
    expect(sum).toBe(totalCost);
  });

  it('GET /api/gates/flow computes Edmonds-Karp max flow & min-cut bottlenecks via DAA Algorithm D', async () => {
    const res = await request(app).get('/api/gates/flow');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.max_flow).toBeGreaterThan(0);
    expect(res.body.min_cut_edges.length).toBeGreaterThan(0);
  });

  it('POST /api/route/sequence computes multi-stop tour via DAA Algorithm E', async () => {
    const points = [
      { id: '1', lat: 18.5074, lng: 73.8077, label: 'Kothrud' },
      { id: '2', lat: 18.4900, lng: 73.8200, label: 'Karve Nagar' },
      { id: '3', lat: 18.4636, lng: 73.8682, label: 'VIT Pune' },
    ];

    const res = await request(app)
      .post('/api/route/sequence')
      .send({ points });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.ordered_points.length).toBe(3);
    expect(res.body.is_exact).toBe(true);
  });

  it('POST /api/contact triggers spam honeypot or minimum fill-time rejection', async () => {
    // 1. Honeypot filled by bot
    const botRes = await request(app)
      .post('/api/contact')
      .send({
        name: 'Bot Spammer',
        email: 'spammer@bot.com',
        message: 'Buy cheap watches now!',
        website: 'http://spam.com',
        form_opened_at: Date.now() - 5000,
      });

    expect(botRes.status).toBe(200); // Honeypot silently discards

    // 2. Too fast submission (< 2.5s)
    const fastRes = await request(app)
      .post('/api/contact')
      .send({
        name: 'Fast Human',
        email: 'fast@student.vit.edu',
        message: 'This is a test message submitted too fast.',
        form_opened_at: Date.now() - 200, // 200ms ago
      });

    expect(fastRes.status).toBe(429);
  });

  it('POST /api/pools enforces 401 Unauthorized when missing auth token', async () => {
    const res = await request(app)
      .post('/api/pools')
      .send({
        departure_time: new Date().toISOString(),
        seats_available: 3,
        waypoints: [
          { lat: 18.5074, lng: 73.8077, label: 'Kothrud', stop_order: 1 },
          { lat: 18.4636, lng: 73.8682, label: 'VIT Pune', stop_order: 2 },
        ],
      });

    expect(res.status).toBe(401);
  });

  it('POST /api/pools enforces 403 Forbidden for non-driver rider token', async () => {
    const res = await request(app)
      .post('/api/pools')
      .set('Authorization', 'Bearer demo-rider-token')
      .send({
        departure_time: new Date().toISOString(),
        seats_available: 3,
        waypoints: [
          { lat: 18.5074, lng: 73.8077, label: 'Kothrud', stop_order: 1 },
          { lat: 18.4636, lng: 73.8682, label: 'VIT Pune', stop_order: 2 },
        ],
      });

    expect(res.status).toBe(403);
  });

  it('POST /api/match runs corridor matching from custom driver origin', async () => {
    const res = await request(app)
      .post('/api/match')
      .send({
        driver_id: '00000000-0000-0000-0000-000000000008',
        origin_lat: 18.5913,
        origin_lng: 73.7389,
        origin_label: 'Hinjewadi Phase 1',
        matching_mode: 'corridor',
        corridor_max_detour_km: 5.0,
        max_seats: 3,
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.matching_mode).toBe('corridor');
    expect(res.body.origin.lat).toBe(18.5913);
    expect(res.body.recommended_pool.route_waypoints.length).toBeGreaterThanOrEqual(2);
    expect(res.body.recommended_pool.riders.length).toBeGreaterThan(0);
  }, 15000);
});

