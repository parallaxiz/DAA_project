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

