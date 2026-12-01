/**
 * Geographic distance & local planar projection utilities
 * Preserves high precision across Pune metropolitan area
 */

export const EARTH_RADIUS_KM = 6371.0;
// Reference anchor: VIT Pune Kondhwa Campus
export const PUNE_REF_LAT = 18.4636;
export const PUNE_REF_LNG = 73.8682;

/**
 * Great-circle distance via spherical Haversine formula
 */
export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const dLat = ((lat2 - lat1) * Math.PI) / 180.0;
  const dLng = ((lng2 - lng1) * Math.PI) / 180.0;
  const phi1 = (lat1 * Math.PI) / 180.0;
  const phi2 = (lat2 * Math.PI) / 180.0;

  const sinDlat = Math.sin(dLat / 2.0);
  const sinDlng = Math.sin(dLng / 2.0);

  const a =
    sinDlat * sinDlat +
    Math.cos(phi1) * Math.cos(phi2) * sinDlng * sinDlng;

  const c = 2.0 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0.0, 1.0 - a)));
  return EARTH_RADIUS_KM * c;
}

/**
 * Local Equirectangular planar projection centered on Pune
 * Maps (lat, lng) in degrees to planar Cartesian coordinates (x, y) in kilometers.
 * Preserves Euclidean geometric distances with < 0.1% distortion over Pune city boundaries.
 */
export function projectToPlaneKm(
  lat: number,
  lng: number,
  refLat: number = PUNE_REF_LAT,
  refLng: number = PUNE_REF_LNG
): { x: number; y: number } {
  const refLatRad = (refLat * Math.PI) / 180.0;
  const x = ((lng - refLng) * Math.PI / 180.0) * EARTH_RADIUS_KM * Math.cos(refLatRad);
  const y = ((lat - refLat) * Math.PI / 180.0) * EARTH_RADIUS_KM;
  return { x, y };
}

/**
 * Inverse equirectangular projection from plane (x, y) in km back to (lat, lng)
 */
export function unprojectFromPlaneKm(
  x: number,
  y: number,
  refLat: number = PUNE_REF_LAT,
  refLng: number = PUNE_REF_LNG
): { lat: number; lng: number } {
  const refLatRad = (refLat * Math.PI) / 180.0;
  const lat = refLat + (y / EARTH_RADIUS_KM) * (180.0 / Math.PI);
  const lng = refLng + (x / (EARTH_RADIUS_KM * Math.cos(refLatRad))) * (180.0 / Math.PI);
  return { lat, lng };
}

/**
 * Corridor metrics for checking whether a candidate pickup point lies "on the way"
 * along the segment from (startLat, startLng) to (endLat, endLng).
 */
export function corridorMetricsKm(
  pointLat: number,
  pointLng: number,
  startLat: number,
  startLng: number,
  endLat: number = PUNE_REF_LAT,
  endLng: number = PUNE_REF_LNG
): {
  perpendicular_km: number;
  detour_km: number;
  progress_ratio: number;
  is_on_corridor: boolean;
} {
  const directDist = haversineDistanceKm(startLat, startLng, endLat, endLng);
  const viaDist =
    haversineDistanceKm(startLat, startLng, pointLat, pointLng) +
    haversineDistanceKm(pointLat, pointLng, endLat, endLng);
  const detour_km = Math.max(0, viaDist - directDist);

  // Project onto local plane to find clamped segment parameter t in [0, 1]
  const a = projectToPlaneKm(startLat, startLng);
  const b = projectToPlaneKm(endLat, endLng);
  const p = projectToPlaneKm(pointLat, pointLng);

  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const abLenSq = abx * abx + aby * aby;

  if (abLenSq < 1e-9) {
    const dist = Math.hypot(p.x - a.x, p.y - a.y);
    return {
      perpendicular_km: dist,
      detour_km,
      progress_ratio: 0,
      is_on_corridor: true,
    };
  }

  const rawT = ((p.x - a.x) * abx + (p.y - a.y) * aby) / abLenSq;
  const t = Math.max(0, Math.min(1, rawT));
  const closestX = a.x + t * abx;
  const closestY = a.y + t * aby;
  const perpendicular_km = Math.hypot(p.x - closestX, p.y - closestY);

  return {
    perpendicular_km,
    detour_km,
    progress_ratio: t,
    is_on_corridor: rawT >= -0.15 && rawT <= 1.1,
  };
}

/**
 * Checks whether a candidate stop falls within maxDetourKm along the active corridor
 * from driver origin toward campus destination.
 */
export function isWithinCorridorDetour(
  metrics: {
    perpendicular_km: number;
    detour_km: number;
    progress_ratio: number;
    is_on_corridor: boolean;
  },
  maxDetourKm: number,
  enforceCorridorAlignment: boolean = true
): boolean {
  const effectiveDetourKm = Math.max(metrics.detour_km, metrics.perpendicular_km);
  if (effectiveDetourKm > maxDetourKm) return false;
  if (enforceCorridorAlignment) {
    return (
      metrics.is_on_corridor &&
      metrics.progress_ratio >= 0.04 &&
      metrics.progress_ratio <= 0.96
    );
  }
  return true;
}

