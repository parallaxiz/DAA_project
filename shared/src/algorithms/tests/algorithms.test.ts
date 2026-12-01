import { describe, it, expect } from 'vitest';
import {
  closestPair,
  clusterPoints,
  intervalScheduling,
  synchronizeTimetable,
  allocateFairCost,
  computeCampusGateFlow,
  sequenceRoute,
  haversineDistanceKm,
  corridorMetricsKm,
  isWithinCorridorDetour,
} from '../index.js';
import { GeoPoint } from '../../types/index.js';

describe('Algorithm A: Spatial Proximity & Closest Pair', () => {
  it('handles empty input gracefully', () => {
    const res = closestPair([]);
    expect(res).toBeNull();
  });

  it('handles single element gracefully', () => {
    const res = closestPair([{ id: 'p1', lat: 18.46, lng: 73.86 }]);
    expect(res).toBeNull();
  });

  it('detects duplicate points as distance 0', () => {
    const points: GeoPoint[] = [
      { id: 'p1', lat: 18.4636, lng: 73.8682 },
      { id: 'p2', lat: 18.4636, lng: 73.8682 },
      { id: 'p3', lat: 18.5204, lng: 73.8567 },
    ];
    const res = closestPair(points);
    expect(res).not.toBeNull();
    expect(res!.distance_km).toBeCloseTo(0.0, 3);
  });

  it('correctly solves collinear points in D&C, Sweep-Line, and Brute-Force', () => {
    const points: GeoPoint[] = [
      { id: 'c1', lat: 18.4600, lng: 73.8600 },
      { id: 'c2', lat: 18.4620, lng: 73.8600 },
      { id: 'c3', lat: 18.4650, lng: 73.8600 },
      { id: 'c4', lat: 18.4700, lng: 73.8600 },
    ];

    const resDC = closestPair(points, { method: 'divide_and_conquer' });
    const resSweep = closestPair(points, { method: 'sweep_line' });
    const resBF = closestPair(points, { method: 'brute_force' });

    expect(resDC).not.toBeNull();
    expect(resSweep).not.toBeNull();
    expect(resBF).not.toBeNull();

    // Closest should be between c1 and c2
    expect(resDC!.distance_km).toBeCloseTo(resBF!.distance_km, 3);
    expect(resSweep!.distance_km).toBeCloseTo(resBF!.distance_km, 3);
    expect(resDC!.distance_km).toBeCloseTo(0.222, 2);
  });

  it('clusters points within radius correctly', () => {
    const points: GeoPoint[] = [
      // Cluster 1 (Kondhwa - tightly grouped within 0.5 km)
      { id: 'k1', lat: 18.4636, lng: 73.8682 },
      { id: 'k2', lat: 18.4640, lng: 73.8685 },
      { id: 'k3', lat: 18.4630, lng: 73.8680 },
      // Isolated point (Hinjewadi - ~20 km away)
      { id: 'h1', lat: 18.5913, lng: 73.7389 },
    ];

    const res = clusterPoints(points, 1.5);
    expect(res.clusters.length).toBe(1);
    expect(res.clusters[0].members.length).toBe(3);
    expect(res.isolated.length).toBe(1);
    expect(res.isolated[0].id).toBe('h1');
  });
});

describe('Algorithm B: Timetable Synchronization (Greedy)', () => {
  it('interval scheduling selects maximal non-overlapping intervals', () => {
    const intervals = [
      { id: 'i1', start_min: 540, end_min: 600, label: '09:00 - 10:00' },
      { id: 'i2', start_min: 570, end_min: 630, label: '09:30 - 10:30' },
      { id: 'i3', start_min: 600, end_min: 660, label: '10:00 - 11:00' },
      { id: 'i4', start_min: 660, end_min: 720, label: '11:00 - 12:00' },
    ];

    const selected = intervalScheduling(intervals);
    // Should select i1 (ends 600), i3 (ends 660), i4 (ends 720) = 3 intervals
    expect(selected.length).toBe(3);
    expect(selected.map((s) => s.id)).toEqual(['i1', 'i3', 'i4']);
  });

  it('synchronizes driver and rider schedules to maximize compatibility', () => {
    const driver = {
      driver_id: 'driver_1',
      free_start_min: 480, // 08:00
      free_end_min: 600,   // 10:00
      buffer_min: 20,
    };

    const riders = [
      { user_id: 'r1', free_start_min: 500, free_end_min: 560 }, // 08:20 - 09:20
      { user_id: 'r2', free_start_min: 510, free_end_min: 580 }, // 08:30 - 09:40
      { user_id: 'r3', free_start_min: 700, free_end_min: 800 }, // No overlap (11:40 - 13:20)
    ];

    const res = synchronizeTimetable(driver, riders);
    expect(res.matching_riders.length).toBe(2);
    expect(res.unmatched_riders).toContain('r3');
    expect(res.optimal_departure_min).toBeGreaterThanOrEqual(500);
    expect(res.schedule_utilization).toBeCloseTo(66.7, 1);
  });
});

describe('Algorithm C: Fair Cost Allocation (DP Knapsack / Quota)', () => {
  it('guarantees zero rounding drift with largest-remainder invariant', () => {
    const riders = [
      { rider_id: 'r1', name: 'Aarav', detour_km: 1.2, pickup_order: 1, trips_per_week: 5 },
      { rider_id: 'r2', name: 'Isha', detour_km: 3.5, pickup_order: 2, trips_per_week: 4 },
      { rider_id: 'r3', name: 'Rohan', detour_km: 0.5, pickup_order: 3, trips_per_week: 5 },
      { rider_id: 'r4', name: 'Pooja', detour_km: 2.1, pickup_order: 4, trips_per_week: 3 },
    ];

    const totalCost = 350; // INR
    const res = allocateFairCost({
      totalCostInr: totalCost,
      riders,
      driverAbsorptionPct: 0,
    });

    expect(res.is_simulated).toBe(true);
    expect(res.rounding_verified).toBe(true);

    const sumAllocated = res.shares.reduce((sum, s) => sum + s.share_inr, 0);
    expect(sumAllocated).toBe(totalCost);
  });

  it('handles empty riders or 0 cost cleanly', () => {
    const res = allocateFairCost({ totalCostInr: 0, riders: [] });
    expect(res.shares.length).toBe(0);
    expect(res.total_cost_inr).toBe(0);
  });
});

describe('Algorithm D: Campus Gate Flow (Network Flows & Min-Cut)', () => {
  it('satisfies max-flow min-cut theorem on VIT Pune gate network', () => {
    const resEK = computeCampusGateFlow({ algorithm: 'edmonds_karp' });
    const resFF = computeCampusGateFlow({ algorithm: 'ford_fulkerson' });

    // Both Edmonds-Karp and Ford-Fulkerson must find the exact same max flow
    expect(resEK.max_flow).toBeGreaterThan(0);
    expect(resFF.max_flow).toBe(resEK.max_flow);

    // Min-cut saturated bottleneck edges
    expect(resEK.min_cut_edges.length).toBeGreaterThan(0);
    for (const bn of resEK.min_cut_edges) {
      expect(bn.is_bottleneck).toBe(true);
      expect(bn.flow).toBe(bn.capacity);
    }
  });
});

describe('Algorithm E: Multi-Stop Route Sequencing (Held-Karp DP & 2-Opt)', () => {
  it('finds optimal TSP tour for small n stops', () => {
    const stops: GeoPoint[] = [
      { id: 'start', lat: 18.5074, lng: 73.8077, label: 'Driver Start (Kothrud)' },
      { id: 'stop1', lat: 18.4900, lng: 73.8200, label: 'Pickup 1' },
      { id: 'stop2', lat: 18.4750, lng: 73.8400, label: 'Pickup 2' },
      { id: 'stop3', lat: 18.4680, lng: 73.8600, label: 'Pickup 3' },
      { id: 'dest', lat: 18.4636, lng: 73.8682, label: 'Destination (VIT Pune)' },
    ];

    const res = sequenceRoute(stops);
    expect(res.is_exact).toBe(true);
    expect(res.ordered_points.length).toBe(5);
    expect(res.ordered_points[0].id).toBe('start');
    expect(res.ordered_points[4].id).toBe('dest');
    expect(res.approximation_ratio).toBeCloseTo(1.0, 2);
  });

  it('runs nearest-neighbor + 2-opt approximation for larger stop counts', () => {
    // 14 stops (exceeds Held-Karp n <= 12 threshold)
    const points: GeoPoint[] = [];
    for (let i = 0; i < 14; i++) {
      points.push({
        id: `stop_${i}`,
        lat: 18.4636 + (i * 0.005),
        lng: 73.8682 + (i * 0.004),
      });
    }

    const res = sequenceRoute(points);
    expect(res.is_exact).toBe(false);
    expect(res.algorithm).toBe('nearest_neighbor_2opt');
    expect(res.ordered_points.length).toBe(14);
    expect(res.total_distance_km).toBeGreaterThan(0);
  });

  it('computes corridor detour and progress ratio for on-the-way pickups', () => {
    // Route: Kothrud (18.5074, 73.8077) -> VIT Pune (18.4636, 73.8682)
    // Midpoint near Swargate (~18.490, 73.840) should lie closely on corridor
    const onWay = corridorMetricsKm(18.486, 73.838, 18.5074, 73.8077, 18.4636, 73.8682);
    const farOff = corridorMetricsKm(18.5913, 73.7389, 18.5074, 73.8077, 18.4636, 73.8682);

    expect(onWay.is_on_corridor).toBe(true);
    expect(onWay.perpendicular_km).toBeLessThan(1.0);
    expect(onWay.progress_ratio).toBeGreaterThan(0.2);
    expect(onWay.progress_ratio).toBeLessThan(0.8);
    expect(farOff.perpendicular_km).toBeGreaterThan(5.0);
    expect(isWithinCorridorDetour(onWay, 1.0)).toBe(true);
    expect(isWithinCorridorDetour(farOff, 1.0)).toBe(false);
  });
});

