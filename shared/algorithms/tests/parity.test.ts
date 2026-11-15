import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import {
  closestPair,
  clusterPoints,
  synchronizeTimetable,
  allocateFairCost,
  computeCampusGateFlow,
  sequenceRoute,
} from '../../src/algorithms/index.js';
import { GeoPoint } from '../../src/types/index.js';

const enginePath = path.resolve('engine/engine.exe');

function runCppEngine(payload: any): Promise<any> {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(enginePath)) {
      return reject(
        new Error(`engine.exe not found at ${enginePath}. Run 'npm run build:engine' first.`)
      );
    }
    const child = spawn(enginePath, [], {
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (d) => (stdout += d.toString()));
    child.stderr.on('data', (d) => (stderr += d.toString()));

    child.on('close', (code) => {
      if (code !== 0) {
        return reject(new Error(`C++ engine exited with code ${code}: ${stderr}`));
      }
      try {
        resolve(JSON.parse(stdout));
      } catch (err) {
        reject(new Error(`Failed to parse C++ stdout JSON: ${stdout}`));
      }
    });

    child.stdin.write(JSON.stringify(payload));
    child.stdin.end();
  });
}

async function runParityTests() {
  console.log('==============================================================================');
  console.log('Running TypeScript vs C++ Algorithmic Parity Test Suite (engine.exe)');
  console.log('==============================================================================\n');

  let passed = 0;
  let total = 0;

  function assert(condition: boolean, msg: string) {
    total++;
    if (!condition) {
      console.error(`❌ FAILED: ${msg}`);
      throw new Error(`Parity assertion failure: ${msg}`);
    }
    console.log(`✅ PASSED: ${msg}`);
    passed++;
  }

  // 1. Closest Pair Parity (Divide & Conquer vs C++ D&C)
  {
    console.log('[Test 1] Closest Pair Divide & Conquer Parity');
    const points: GeoPoint[] = [
      { id: 'p1', lat: 18.4636, lng: 73.8682, label: 'VIT Pune' },
      { id: 'p2', lat: 18.5074, lng: 73.8077, label: 'Kothrud' },
      { id: 'p3', lat: 18.5913, lng: 73.7389, label: 'Hinjewadi' },
      { id: 'p4', lat: 18.5515, lng: 73.9348, label: 'Kharadi' },
      { id: 'p5', lat: 18.4645, lng: 73.8690, label: 'Nearby Point' },
    ];

    const tsRes = closestPair(points, { method: 'divide_and_conquer' });
    const cppRes = await runCppEngine({
      algorithm: 'closest_pair',
      params: { points, method: 'divide_and_conquer' },
    });

    assert(cppRes.success === true, 'C++ engine returned success for closest_pair');
    assert(
      Math.abs(tsRes!.distance_km - cppRes.data.distance_km) < 0.05,
      `Closest distance parity (TS: ${tsRes!.distance_km} km vs C++: ${cppRes.data.distance_km} km)`
    );
  }

  // 2. Spatial Clustering Parity
  {
    console.log('\n[Test 2] Spatial Proximity Clustering Parity');
    const points: GeoPoint[] = [
      { id: 'k1', lat: 18.4636, lng: 73.8682 },
      { id: 'k2', lat: 18.4640, lng: 73.8685 },
      { id: 'k3', lat: 18.4632, lng: 73.8679 },
      { id: 'h1', lat: 18.5913, lng: 73.7389 },
      { id: 'h2', lat: 18.5920, lng: 73.7395 },
    ];

    const tsRes = clusterPoints(points, 1.0);
    const cppRes = await runCppEngine({
      algorithm: 'cluster',
      params: { points, threshold_km: 1.0 },
    });

    assert(cppRes.success === true, 'C++ engine returned success for cluster');
    assert(
      tsRes.clusters.length === cppRes.data.clusters.length,
      `Cluster count parity (TS: ${tsRes.clusters.length} vs C++: ${cppRes.data.clusters.length})`
    );
  }

  // 3. Timetable Sync Parity
  {
    console.log('\n[Test 3] Timetable Synchronization Greedy Parity');
    const driver = {
      driver_id: 'd1',
      free_start_min: 480, // 08:00
      free_end_min: 600,   // 10:00
      buffer_min: 15,
    };
    const riders = [
      { user_id: 'r1', free_start_min: 500, free_end_min: 560 },
      { user_id: 'r2', free_start_min: 510, free_end_min: 590 },
      { user_id: 'r3', free_start_min: 700, free_end_min: 800 },
    ];

    const tsRes = synchronizeTimetable(driver, riders);
    const cppRes = await runCppEngine({
      algorithm: 'schedule_sync',
      params: { ...driver, riders },
    });

    assert(cppRes.success === true, 'C++ engine returned success for schedule_sync');
    assert(
      tsRes.optimal_departure_min === cppRes.data.optimal_departure_min,
      `Departure minute parity: TS ${tsRes.optimal_departure_min} == C++ ${cppRes.data.optimal_departure_min}`
    );
    assert(
      tsRes.matching_riders.length === cppRes.data.matching_riders.length,
      `Matching riders count parity: ${tsRes.matching_riders.length} == ${cppRes.data.matching_riders.length}`
    );
  }

  // 4. Fair Cost Allocation DP Parity
  {
    console.log('\n[Test 4] Fair Cost Allocation Knapsack/Quota DP Parity');
    const riders = [
      { rider_id: 'r1', name: 'Aarav', detour_km: 1.5, pickup_order: 1, trips_per_week: 5 },
      { rider_id: 'r2', name: 'Isha', detour_km: 3.2, pickup_order: 2, trips_per_week: 4 },
      { rider_id: 'r3', name: 'Rohan', detour_km: 0.8, pickup_order: 3, trips_per_week: 5 },
    ];
    const totalCost = 280;

    const tsRes = allocateFairCost({ totalCostInr: totalCost, riders });
    const cppRes = await runCppEngine({
      algorithm: 'cost_split',
      params: { total_cost_inr: totalCost, riders },
    });

    assert(cppRes.success === true, 'C++ engine returned success for cost_split');
    assert(
      cppRes.data.rounding_verified === true,
      'C++ engine verified exact integer rounding without drift'
    );
    assert(
      tsRes.shares.length === cppRes.data.shares.length,
      `Share count parity: ${tsRes.shares.length} == ${cppRes.data.shares.length}`
    );

    for (let i = 0; i < tsRes.shares.length; i++) {
      assert(
        tsRes.shares[i].share_inr === cppRes.data.shares[i].share_inr,
        `Rider ${tsRes.shares[i].name} exact integer share: TS Rs ${tsRes.shares[i].share_inr} == C++ Rs ${cppRes.data.shares[i].share_inr}`
      );
    }
  }

  // 5. Campus Gate Flow Parity (Max-Flow & Min-Cut)
  {
    console.log('\n[Test 5] Campus Gate Flow Edmonds-Karp & Min-Cut Parity');
    const tsRes = computeCampusGateFlow({ algorithm: 'edmonds_karp' });
    const cppRes = await runCppEngine({
      algorithm: 'gate_flow',
      params: {
        source: 'SOURCE_CITY',
        sink: 'CAMPUS_SINK',
        algorithm: 'edmonds_karp',
        edges: tsRes.edges.map((e) => ({
          id: e.id,
          source: e.source,
          target: e.target,
          capacity: e.capacity,
        })),
      },
    });

    assert(cppRes.success === true, 'C++ engine returned success for gate_flow');
    assert(
      tsRes.max_flow === cppRes.data.max_flow,
      `Max-Flow parity: TS ${tsRes.max_flow} veh/min == C++ ${cppRes.data.max_flow} veh/min`
    );
    assert(
      tsRes.min_cut_edges.length === cppRes.data.min_cut_edges.length,
      `Min-Cut bottleneck edge count parity: TS ${tsRes.min_cut_edges.length} == C++ ${cppRes.data.min_cut_edges.length}`
    );
  }

  // 6. Route Sequencing Parity (Held-Karp Exact DP)
  {
    console.log('\n[Test 6] Multi-Stop Route Sequencing Parity');
    const points: GeoPoint[] = [
      { id: 'start', lat: 18.5074, lng: 73.8077, label: 'Kothrud Origin' },
      { id: 'p1', lat: 18.4900, lng: 73.8200, label: 'Pickup 1' },
      { id: 'p2', lat: 18.4750, lng: 73.8400, label: 'Pickup 2' },
      { id: 'dest', lat: 18.4636, lng: 73.8682, label: 'VIT Pune Destination' },
    ];

    const tsRes = sequenceRoute(points, { forceAlgorithm: 'held_karp_exact' });
    const cppRes = await runCppEngine({
      algorithm: 'route_sequence',
      params: { points, forceAlgorithm: 'held_karp_exact' },
    });

    assert(cppRes.success === true, 'C++ engine returned success for route_sequence');
    assert(
      Math.abs(tsRes.total_distance_km - cppRes.data.total_distance_km) < 0.1,
      `Optimal tour distance parity: TS ${tsRes.total_distance_km} km vs C++ ${cppRes.data.total_distance_km} km`
    );
  }

  console.log(`\n==============================================================================`);
  console.log(`Parity Tests Complete: ${passed}/${total} assertions passed with 100% agreement!`);
  console.log(`==============================================================================`);
}

runParityTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
