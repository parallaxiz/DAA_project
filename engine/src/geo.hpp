#ifndef ENGINE_GEO_HPP
#define ENGINE_GEO_HPP

#include <cmath>

namespace campusconnect {

constexpr double EARTH_RADIUS_KM = 6371.0;
constexpr double PUNE_REF_LAT = 18.4636;
constexpr double PUNE_REF_LNG = 73.8682;
constexpr double PI = 3.14159265358979323846;

inline double deg2rad(double deg) {
    return deg * (PI / 180.0);
}

inline double rad2deg(double rad) {
    return rad * (180.0 / PI);
}

/**
 * Great-circle distance via spherical Haversine formula
 * Complexity: O(1)
 */
inline double haversine_distance_km(double lat1, double lng1, double lat2, double lng2) {
    double dLat = deg2rad(lat2 - lat1);
    double dLng = deg2rad(lng2 - lng1);
    double phi1 = deg2rad(lat1);
    double phi2 = deg2rad(lat2);

    double sinDlat = std::sin(dLat / 2.0);
    double sinDlng = std::sin(dLng / 2.0);

    double a = sinDlat * sinDlat + std::cos(phi1) * std::cos(phi2) * sinDlng * sinDlng;
    if (a < 0.0) a = 0.0;
    if (a > 1.0) a = 1.0;

    double c = 2.0 * std::atan2(std::sqrt(a), std::sqrt(1.0 - a));
    return EARTH_RADIUS_KM * c;
}

/**
 * Equirectangular planar projection centered on Pune
 * Maps (lat, lng) to local Cartesian plane (x, y) in kilometers.
 * Enables exact divide-and-conquer geometric strip checks.
 */
inline void project_to_plane_km(double lat, double lng, double &x, double &y,
                                double ref_lat = PUNE_REF_LAT, double ref_lng = PUNE_REF_LNG) {
    double refLatRad = deg2rad(ref_lat);
    x = deg2rad(lng - ref_lng) * EARTH_RADIUS_KM * std::cos(refLatRad);
    y = deg2rad(lat - ref_lat) * EARTH_RADIUS_KM;
}

} // namespace campusconnect

#endif // ENGINE_GEO_HPP

