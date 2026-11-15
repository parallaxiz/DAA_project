#ifndef ENGINE_CLOSEST_PAIR_HPP
#define ENGINE_CLOSEST_PAIR_HPP

/**
 * ==============================================================================
 * DAA Course Mapping: Unit II - Divide and Conquer Strategy
 * Algorithm: Closest Pair of Points in 2D Space & Spatial Clustering
 * 
 * Time Complexity:
 *   - Divide and Conquer: O(n log n)
 *   - Sweep-Line Variant: O(n log n)
 *   - Brute-Force Check:  O(n^2)
 * Space Complexity: O(n) auxiliary memory for sorting and recursive strip
 * 
 * Preconditions:
 *   - Input vector contains n >= 2 points with valid (lat, lng) coordinates.
 *   - Points are mapped via local equirectangular planar projection centered on Pune.
 * 
 * Postconditions:
 *   - Returns pair of points (p1, p2) with minimal Euclidean distance.
 *   - Exact Haversine distance is calculated and returned in kilometers.
 * ==============================================================================
 */

#include "geo.hpp"
#include <string>
#include <vector>
#include <cmath>
#include <algorithm>
#include <limits>
#include <set>
#include <queue>
#include <chrono>

namespace campusconnect {

struct Point {
    std::string id;
    double lat;
    double lng;
    std::string label;
};

struct ProjectedPoint {
    Point raw;
    double x;
    double y;
};

struct ClosestPairResult {
    Point p1;
    Point p2;
    double distance_km;
    std::string method;
    long long comparisons;
    long long elapsed_microseconds;
};

struct ClusterGroup {
    int cluster_id;
    double centroid_lat;
    double centroid_lng;
    double radius_km;
    std::vector<Point> members;
};

struct ClusteringResult {
    std::vector<ClusterGroup> clusters;
    std::vector<Point> isolated;
    double threshold_km;
    size_t total_points;
    long long elapsed_microseconds;
};

inline double euclidean_dist(const ProjectedPoint &a, const ProjectedPoint &b, long long &comparisons) {
    comparisons++;
    double dx = a.x - b.x;
    double dy = a.y - b.y;
    return std::sqrt(dx * dx + dy * dy);
}

// 1. Brute-Force O(n^2)
inline ClosestPairResult closest_pair_brute_force(const std::vector<Point> &points) {
    auto t0 = std::chrono::high_resolution_clock::now();
    long long comparisons = 0;
    size_t n = points.size();

    if (n < 2) {
        return {Point{}, Point{}, 0.0, "brute_force", 0, 0};
    }

    std::vector<ProjectedPoint> proj(n);
    for (size_t i = 0; i < n; i++) {
        proj[i].raw = points[i];
        project_to_plane_km(points[i].lat, points[i].lng, proj[i].x, proj[i].y);
    }

    double min_dist = std::numeric_limits<double>::infinity();
    Point best_a = points[0];
    Point best_b = points[1];

    for (size_t i = 0; i < n; i++) {
        for (size_t j = i + 1; j < n; j++) {
            double d = euclidean_dist(proj[i], proj[j], comparisons);
            if (d < min_dist) {
                min_dist = d;
                best_a = proj[i].raw;
                best_b = proj[j].raw;
            }
        }
    }

    double final_km = haversine_distance_km(best_a.lat, best_a.lng, best_b.lat, best_b.lng);
    auto t1 = std::chrono::high_resolution_clock::now();
    auto elapsed = std::chrono::duration_cast<std::chrono::microseconds>(t1 - t0).count();

    return {best_a, best_b, final_km, "brute_force", comparisons, elapsed};
}

// 2. Divide and Conquer O(n log n)
struct DCResult {
    double d;
    Point a;
    Point b;
};

inline DCResult rec_closest(std::vector<ProjectedPoint> &pts, size_t left, size_t right, long long &comps) {
    size_t count = right - left;
    if (count <= 3) {
        double min_d = std::numeric_limits<double>::infinity();
        Point pa = pts[left].raw;
        Point pb = pts[left + 1 < right ? left + 1 : left].raw;
        for (size_t i = left; i < right; i++) {
            for (size_t j = i + 1; j < right; j++) {
                double d = euclidean_dist(pts[i], pts[j], comps);
                if (d < min_d) {
                    min_d = d;
                    pa = pts[i].raw;
                    pb = pts[j].raw;
                }
            }
        }
        return {min_d, pa, pb};
    }

    size_t mid = left + count / 2;
    double mid_x = pts[mid].x;

    DCResult res_l = rec_closest(pts, left, mid, comps);
    DCResult res_r = rec_closest(pts, mid, right, comps);

    double delta = std::min(res_l.d, res_r.d);
    Point best_a = (res_l.d <= res_r.d) ? res_l.a : res_r.a;
    Point best_b = (res_l.d <= res_r.d) ? res_l.b : res_r.b;

    std::vector<ProjectedPoint> strip;
    strip.reserve(count);
    for (size_t i = left; i < right; i++) {
        if (std::abs(pts[i].x - mid_x) < delta) {
            strip.push_back(pts[i]);
        }
    }

    std::sort(strip.begin(), strip.end(), [](const ProjectedPoint &p1, const ProjectedPoint &p2) {
        return (p1.y < p2.y) || (p1.y == p2.y && p1.x < p2.x);
    });

    for (size_t i = 0; i < strip.size(); i++) {
        for (size_t j = i + 1; j < strip.size() && (strip[j].y - strip[i].y) < delta; j++) {
            double d = euclidean_dist(strip[i], strip[j], comps);
            if (d < delta) {
                delta = d;
                best_a = strip[i].raw;
                best_b = strip[j].raw;
            }
        }
    }

    return {delta, best_a, best_b};
}

inline ClosestPairResult closest_pair_divide_and_conquer(const std::vector<Point> &points) {
    auto t0 = std::chrono::high_resolution_clock::now();
    long long comparisons = 0;
    size_t n = points.size();

    if (n < 2) {
        return {Point{}, Point{}, 0.0, "divide_and_conquer", 0, 0};
    }

    std::vector<ProjectedPoint> proj(n);
    for (size_t i = 0; i < n; i++) {
        proj[i].raw = points[i];
        project_to_plane_km(points[i].lat, points[i].lng, proj[i].x, proj[i].y);
    }

    std::sort(proj.begin(), proj.end(), [](const ProjectedPoint &p1, const ProjectedPoint &p2) {
        return (p1.x < p2.x) || (p1.x == p2.x && p1.y < p2.y);
    });

    DCResult res = rec_closest(proj, 0, n, comparisons);

    double final_km = haversine_distance_km(res.a.lat, res.a.lng, res.b.lat, res.b.lng);
    auto t1 = std::chrono::high_resolution_clock::now();
    auto elapsed = std::chrono::duration_cast<std::chrono::microseconds>(t1 - t0).count();

    return {res.a, res.b, final_km, "divide_and_conquer", comparisons, elapsed};
}

// 3. Sweep-Line Variant O(n log n)
inline ClosestPairResult closest_pair_sweep_line(const std::vector<Point> &points) {
    auto t0 = std::chrono::high_resolution_clock::now();
    long long comparisons = 0;
    size_t n = points.size();

    if (n < 2) {
        return {Point{}, Point{}, 0.0, "sweep_line", 0, 0};
    }

    std::vector<ProjectedPoint> pts(n);
    for (size_t i = 0; i < n; i++) {
        pts[i].raw = points[i];
        project_to_plane_km(points[i].lat, points[i].lng, pts[i].x, pts[i].y);
    }

    std::sort(pts.begin(), pts.end(), [](const ProjectedPoint &p1, const ProjectedPoint &p2) {
        return (p1.x < p2.x) || (p1.x == p2.x && p1.y < p2.y);
    });

    struct CompareY {
        bool operator()(const ProjectedPoint &a, const ProjectedPoint &b) const {
            if (a.y != b.y) return a.y < b.y;
            return a.x < b.x;
        }
    };

    std::set<ProjectedPoint, CompareY> active;
    double best_dist = std::numeric_limits<double>::infinity();
    Point best_a = pts[0].raw;
    Point best_b = pts[1].raw;

    size_t left_idx = 0;

    for (size_t i = 0; i < n; i++) {
        while (left_idx < i && pts[i].x - pts[left_idx].x >= best_dist) {
            active.erase(pts[left_idx]);
            left_idx++;
        }

        ProjectedPoint lower_bound_pt = {Point{}, pts[i].x, pts[i].y - best_dist};
        ProjectedPoint upper_bound_pt = {Point{}, pts[i].x, pts[i].y + best_dist};

        auto it_start = active.lower_bound(lower_bound_pt);
        auto it_end = active.upper_bound(upper_bound_pt);

        for (auto it = it_start; it != it_end; ++it) {
            double d = euclidean_dist(pts[i], *it, comparisons);
            if (d < best_dist) {
                best_dist = d;
                best_a = pts[i].raw;
                best_b = it->raw;
            }
        }

        active.insert(pts[i]);
    }

    double final_km = haversine_distance_km(best_a.lat, best_a.lng, best_b.lat, best_b.lng);
    auto t1 = std::chrono::high_resolution_clock::now();
    auto elapsed = std::chrono::duration_cast<std::chrono::microseconds>(t1 - t0).count();

    return {best_a, best_b, final_km, "sweep_line", comparisons, elapsed};
}

// 4. Spatial Proximity Clustering
inline ClusteringResult cluster_points(const std::vector<Point> &points, double threshold_km = 2.0) {
    auto t0 = std::chrono::high_resolution_clock::now();
    size_t n = points.size();
    std::vector<bool> visited(n, false);

    std::vector<ClusterGroup> clusters;
    std::vector<Point> isolated;
    int cluster_id_counter = 1;

    for (size_t i = 0; i < n; i++) {
        if (visited[i]) continue;

        std::vector<Point> current_group;
        std::queue<size_t> q;

        visited[i] = true;
        current_group.push_back(points[i]);
        q.push(i);

        while (!q.empty()) {
            size_t curr = q.front();
            q.pop();

            for (size_t j = 0; j < n; j++) {
                if (!visited[j]) {
                    double d = haversine_distance_km(points[curr].lat, points[curr].lng,
                                                     points[j].lat, points[j].lng);
                    if (d <= threshold_km) {
                        visited[j] = true;
                        current_group.push_back(points[j]);
                        q.push(j);
                    }
                }
            }
        }

        if (current_group.size() > 1) {
            double sum_lat = 0.0;
            double sum_lng = 0.0;
            for (const auto &p : current_group) {
                sum_lat += p.lat;
                sum_lng += p.lng;
            }
            double c_lat = sum_lat / current_group.size();
            double c_lng = sum_lng / current_group.size();

            double max_r = 0.0;
            for (const auto &p : current_group) {
                double d = haversine_distance_km(c_lat, c_lng, p.lat, p.lng);
                if (d > max_r) max_r = d;
            }

            clusters.push_back({cluster_id_counter++, c_lat, c_lng, max_r, current_group});
        } else {
            isolated.push_back(points[i]);
        }
    }

    auto t1 = std::chrono::high_resolution_clock::now();
    auto elapsed = std::chrono::duration_cast<std::chrono::microseconds>(t1 - t0).count();

    return {clusters, isolated, threshold_km, n, elapsed};
}

} // namespace campusconnect

#endif // ENGINE_CLOSEST_PAIR_HPP

