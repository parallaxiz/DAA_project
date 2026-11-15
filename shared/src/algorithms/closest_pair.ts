import { GeoPoint, ClosestPairResult, ClusteringResult, ClusterGroup } from '../types/index.js';
import { haversineDistanceKm, projectToPlaneKm } from './geo.js';

interface ProjectedPoint {
  raw: GeoPoint;
  x: number;
  y: number;
}

export interface ClosestPairOptions {
  method?: 'divide_and_conquer' | 'sweep_line' | 'brute_force';
}

/**
 * Syllabus Unit II: Divide & Conquer Closest Pair of Points
 * Complexity: O(n log n)
 * Projection: Equirectangular projection around Pune reference coordinates
 */
export function closestPair(
  points: GeoPoint[],
  options: ClosestPairOptions = {}
): ClosestPairResult | null {
  const tStart = performance.now();
  let comparisons = 0;

  if (points.length < 2) {
    return null;
  }

  // Pre-project points to local Cartesian plane
  const projected: ProjectedPoint[] = points.map((p) => {
    const { x, y } = projectToPlaneKm(p.lat, p.lng);
    return { raw: p, x, y };
  });

  const method = options.method || 'divide_and_conquer';

  let bestDist = Infinity;
  let pairA: GeoPoint = points[0];
  let pairB: GeoPoint = points[1];

  function euclideanDist(a: ProjectedPoint, b: ProjectedPoint): number {
    comparisons++;
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  if (method === 'brute_force') {
    for (let i = 0; i < projected.length; i++) {
      for (let j = i + 1; j < projected.length; j++) {
        const d = euclideanDist(projected[i], projected[j]);
        if (d < bestDist) {
          bestDist = d;
          pairA = projected[i].raw;
          pairB = projected[j].raw;
        }
      }
    }
  } else if (method === 'sweep_line') {
    // Sort points by x-coordinate
    const sorted = [...projected].sort((a, b) => a.x - b.x || a.y - b.y);
    const active: ProjectedPoint[] = [];

    for (let i = 0; i < sorted.length; i++) {
      const current = sorted[i];

      // Remove points from active set whose x distance >= bestDist
      while (active.length > 0 && current.x - active[0].x >= bestDist) {
        active.shift();
      }

      // Check points in active set whose y distance < bestDist
      for (let j = 0; j < active.length; j++) {
        const other = active[j];
        if (Math.abs(current.y - other.y) < bestDist) {
          const d = euclideanDist(current, other);
          if (d < bestDist) {
            bestDist = d;
            pairA = current.raw;
            pairB = other.raw;
          }
        }
      }

      // Insert current point maintaining y order
      let insertIdx = 0;
      while (insertIdx < active.length && active[insertIdx].y < current.y) {
        insertIdx++;
      }
      active.splice(insertIdx, 0, current);
    }
  } else {
    // Divide and Conquer O(n log n)
    const sortedX = [...projected].sort((a, b) => a.x - b.x || a.y - b.y);

    function recClosest(pts: ProjectedPoint[]): { d: number; a: GeoPoint; b: GeoPoint } {
      const n = pts.length;
      if (n <= 3) {
        let minD = Infinity;
        let pA = pts[0].raw;
        let pB = pts[1].raw;
        for (let i = 0; i < n; i++) {
          for (let j = i + 1; j < n; j++) {
            const d = euclideanDist(pts[i], pts[j]);
            if (d < minD) {
              minD = d;
              pA = pts[i].raw;
              pB = pts[j].raw;
            }
          }
        }
        return { d: minD, a: pA, b: pB };
      }

      const mid = Math.floor(n / 2);
      const midPoint = pts[mid];

      const left = pts.slice(0, mid);
      const right = pts.slice(mid);

      const resLeft = recClosest(left);
      const resRight = recClosest(right);

      let delta = Math.min(resLeft.d, resRight.d);
      let pA = resLeft.d <= resRight.d ? resLeft.a : resRight.a;
      let pB = resLeft.d <= resRight.d ? resLeft.b : resRight.b;

      // Construct vertical strip within delta of midpoint
      const strip: ProjectedPoint[] = [];
      for (let i = 0; i < n; i++) {
        if (Math.abs(pts[i].x - midPoint.x) < delta) {
          strip.push(pts[i]);
        }
      }

      // Sort strip by y
      strip.sort((a, b) => a.y - b.y);

      // Check points in strip (at most 7-8 points)
      for (let i = 0; i < strip.length; i++) {
        for (let j = i + 1; j < strip.length && strip[j].y - strip[i].y < delta; j++) {
          const d = euclideanDist(strip[i], strip[j]);
          if (d < delta) {
            delta = d;
            pA = strip[i].raw;
            pB = strip[j].raw;
          }
        }
      }

      return { d: delta, a: pA, b: pB };
    }

    const res = recClosest(sortedX);
    bestDist = res.d;
    pairA = res.a;
    pairB = res.b;
  }

  // Calculate high-fidelity spherical Haversine distance between found pair
  const finalDistanceKm = haversineDistanceKm(
    pairA.lat,
    pairA.lng,
    pairB.lat,
    pairB.lng
  );

  const tEnd = performance.now();
  const elapsedMicroseconds = Math.round((tEnd - tStart) * 1000);

  return {
    p1: pairA,
    p2: pairB,
    distance_km: Number(finalDistanceKm.toFixed(4)),
    method,
    comparisons,
    elapsed_microseconds: elapsedMicroseconds,
  };
}

/**
 * Syllabus Unit II: Spatial Proximity Clustering
 * Groups points within a threshold radius (e.g. 2.0 km) into carpool commuter clusters.
 */
export function clusterPoints(
  points: GeoPoint[],
  thresholdKm: number = 2.0
): ClusteringResult {
  const tStart = performance.now();
  const visited = new Set<string>();
  const clusters: ClusterGroup[] = [];
  const isolated: GeoPoint[] = [];

  let clusterIdCounter = 1;

  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (visited.has(p.id)) continue;

    // Breadth-first / connected cluster expansion
    const currentGroup: GeoPoint[] = [p];
    visited.add(p.id);

    const queue: GeoPoint[] = [p];
    while (queue.length > 0) {
      const curr = queue.shift()!;
      for (let j = 0; j < points.length; j++) {
        const candidate = points[j];
        if (visited.has(candidate.id)) continue;

        const dist = haversineDistanceKm(
          curr.lat,
          curr.lng,
          candidate.lat,
          candidate.lng
        );
        if (dist <= thresholdKm) {
          visited.add(candidate.id);
          currentGroup.push(candidate);
          queue.push(candidate);
        }
      }
    }

    if (currentGroup.length > 1) {
      // Calculate centroid and radius
      let sumLat = 0;
      let sumLng = 0;
      for (const pt of currentGroup) {
        sumLat += pt.lat;
        sumLng += pt.lng;
      }
      const centroidLat = sumLat / currentGroup.length;
      const centroidLng = sumLng / currentGroup.length;

      let maxR = 0;
      for (const pt of currentGroup) {
        const d = haversineDistanceKm(centroidLat, centroidLng, pt.lat, pt.lng);
        if (d > maxR) maxR = d;
      }

      clusters.push({
        cluster_id: clusterIdCounter++,
        centroid: {
          lat: Number(centroidLat.toFixed(6)),
          lng: Number(centroidLng.toFixed(6)),
        },
        radius_km: Number(maxR.toFixed(3)),
        members: currentGroup,
      });
    } else {
      isolated.push(p);
    }
  }

  const tEnd = performance.now();
  return {
    clusters,
    isolated,
    threshold_km: thresholdKm,
    total_points: points.length,
    elapsed_microseconds: Math.round((tEnd - tStart) * 1000),
  };
}

