import { GeoPoint, RouteSequenceResult } from '../types/index.js';
import { haversineDistanceKm } from './geo.js';

export interface RouteSequenceOptions {
  forceAlgorithm?: 'held_karp_exact' | 'nearest_neighbor_2opt';
}

/**
 * Computes pairwise distance matrix between all geo points using Haversine
 */
export function buildDistanceMatrix(points: GeoPoint[]): number[][] {
  const n = points.length;
  const dist: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) {
        dist[i][j] = 0;
      } else {
        dist[i][j] = haversineDistanceKm(
          points[i].lat,
          points[i].lng,
          points[j].lat,
          points[j].lng
        );
      }
    }
  }
  return dist;
}

/**
 * Calculates total route length along ordered path
 */
export function computeTourLength(order: number[], dist: number[][]): number {
  let total = 0;
  for (let i = 0; i < order.length - 1; i++) {
    total += dist[order[i]][order[i + 1]];
  }
  return total;
}

/**
 * Exact Held-Karp Dynamic Programming (O(n^2 * 2^n))
 * Optimal route sequencing starting at point 0 and ending at point n-1 (Campus Destination)
 */
export function heldKarpExact(points: GeoPoint[]): { order: number[]; totalDistance: number } {
  const n = points.length;
  if (n <= 1) return { order: [0], totalDistance: 0 };
  if (n === 2) {
    const dist = haversineDistanceKm(points[0].lat, points[0].lng, points[1].lat, points[1].lng);
    return { order: [0, 1], totalDistance: dist };
  }

  const dist = buildDistanceMatrix(points);
  const destination = n - 1; // Campus destination is fixed end
  const totalSubsets = 1 << n;

  // DP table: dp[mask][u] = minimum distance visiting vertices in mask ending at u
  // mask includes start vertex 0
  const dp: number[][] = Array.from({ length: totalSubsets }, () =>
    Array(n).fill(Infinity)
  );
  const parent: number[][] = Array.from({ length: totalSubsets }, () =>
    Array(n).fill(-1)
  );

  dp[1][0] = 0; // Starting at vertex 0 with mask {0}

  for (let mask = 1; mask < totalSubsets; mask++) {
    if (!(mask & 1)) continue; // Must contain start vertex 0

    for (let u = 0; u < n; u++) {
      if (!(mask & (1 << u))) continue;
      const currentCost = dp[mask][u];
      if (currentCost === Infinity) continue;

      // Extend to next unvisited vertex v
      for (let v = 0; v < n; v++) {
        if (mask & (1 << v)) continue;
        // If v is the destination, only allow visiting if all intermediate nodes are already visited
        if (v === destination && mask !== totalSubsets - 1 - (1 << destination)) {
          // If destination is reached, must visit all nodes
          continue;
        }

        const nextMask = mask | (1 << v);
        const newCost = currentCost + dist[u][v];
        if (newCost < dp[nextMask][v]) {
          dp[nextMask][v] = newCost;
          parent[nextMask][v] = u;
        }
      }
    }
  }

  const fullMask = (1 << n) - 1;
  const bestDistance = dp[fullMask][destination];

  // Reconstruct path backward from destination
  const order: number[] = [];
  let curr = destination;
  let currMask = fullMask;

  while (curr !== -1) {
    order.push(curr);
    const p = parent[currMask][curr];
    currMask = currMask ^ (1 << curr);
    curr = p;
  }

  order.reverse();

  // Fallback if disconnected
  if (order.length !== n) {
    return nearestNeighbor2Opt(points);
  }

  return { order, totalDistance: bestDistance };
}

/**
 * Nearest-Neighbor heuristic followed by 2-Opt local search
 * Polynomial time O(n^2 + k * n^2)
 */
export function nearestNeighbor2Opt(points: GeoPoint[]): { order: number[]; totalDistance: number } {
  const n = points.length;
  if (n <= 1) return { order: [0], totalDistance: 0 };
  if (n === 2) {
    const dist = haversineDistanceKm(points[0].lat, points[0].lng, points[1].lat, points[1].lng);
    return { order: [0, 1], totalDistance: dist };
  }

  const dist = buildDistanceMatrix(points);
  const start = 0;
  const destination = n - 1;

  // 1. Greedy Nearest Neighbor
  const visited = new Set<number>();
  visited.add(start);
  visited.add(destination); // Hold destination for last

  const tour: number[] = [start];
  let curr = start;

  while (visited.size < n) {
    let bestNext = -1;
    let minD = Infinity;

    for (let candidate = 1; candidate < n - 1; candidate++) {
      if (!visited.has(candidate)) {
        if (dist[curr][candidate] < minD) {
          minD = dist[curr][candidate];
          bestNext = candidate;
        }
      }
    }

    if (bestNext !== -1) {
      tour.push(bestNext);
      visited.add(bestNext);
      curr = bestNext;
    } else {
      break;
    }
  }

  tour.push(destination);

  // 2. 2-Opt Local Search (keep start and destination fixed at endpoints)
  let improved = true;
  let maxIterations = 500;

  while (improved && maxIterations-- > 0) {
    improved = false;
    for (let i = 0; i < tour.length - 2; i++) {
      for (let j = i + 2; j < tour.length - 1; j++) {
        const u1 = tour[i];
        const v1 = tour[i + 1];
        const u2 = tour[j];
        const v2 = tour[j + 1];

        const currentCost = dist[u1][v1] + dist[u2][v2];
        const newCost = dist[u1][u2] + dist[v1][v2];

        if (newCost + 1e-6 < currentCost) {
          // Reverse subsegment between i+1 and j
          let left = i + 1;
          let right = j;
          while (left < right) {
            const temp = tour[left];
            tour[left] = tour[right];
            tour[right] = temp;
            left++;
            right--;
          }
          improved = true;
          break;
        }
      }
      if (improved) break;
    }
  }

  const totalDist = computeTourLength(tour, dist);
  return { order: tour, totalDistance: totalDist };
}

/**
 * Syllabus Unit VI: Multi-Stop Commuter Route Sequencing
 * Automatically uses Held-Karp exact DP for n <= 12 stops,
 * and Nearest-Neighbor + 2-Opt approximation for n > 12 stops.
 * Provides approximation ratio when both can be verified.
 */
export function sequenceRoute(
  points: GeoPoint[],
  options: RouteSequenceOptions = {}
): RouteSequenceResult {
  const tStart = performance.now();
  const n = points.length;

  if (n <= 2) {
    const totalDist =
      n === 2 ? haversineDistanceKm(points[0].lat, points[0].lng, points[1].lat, points[1].lng) : 0;
    const tEnd = performance.now();
    return {
      algorithm: 'held_karp_exact',
      ordered_points: points,
      total_distance_km: Number(totalDist.toFixed(3)),
      is_exact: true,
      approximation_ratio: 1.0,
      node_count: n,
      elapsed_microseconds: Math.round((tEnd - tStart) * 1000),
    };
  }

  const force = options.forceAlgorithm;
  const useExact = force ? force === 'held_karp_exact' : n <= 12;

  let chosenOrder: number[];
  let chosenDist: number;
  let isExact = false;
  let approxRatio: number | undefined;

  if (useExact) {
    const exactRes = heldKarpExact(points);
    chosenOrder = exactRes.order;
    chosenDist = exactRes.totalDistance;
    isExact = true;

    // Compute 2-opt approx for ratio analysis
    const approxRes = nearestNeighbor2Opt(points);
    if (exactRes.totalDistance > 1e-6) {
      approxRatio = Number((approxRes.totalDistance / exactRes.totalDistance).toFixed(4));
    } else {
      approxRatio = 1.0;
    }
  } else {
    const approxRes = nearestNeighbor2Opt(points);
    chosenOrder = approxRes.order;
    chosenDist = approxRes.totalDistance;
    isExact = false;
  }

  const orderedPoints = chosenOrder.map((idx) => points[idx]);
  const tEnd = performance.now();

  return {
    algorithm: isExact ? 'held_karp_exact' : 'nearest_neighbor_2opt',
    ordered_points: orderedPoints,
    total_distance_km: Number(chosenDist.toFixed(3)),
    is_exact: isExact,
    approximation_ratio: approxRatio,
    node_count: n,
    elapsed_microseconds: Math.round((tEnd - tStart) * 1000),
  };
}

