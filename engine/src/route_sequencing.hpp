#ifndef ENGINE_ROUTE_SEQUENCING_HPP
#define ENGINE_ROUTE_SEQUENCING_HPP

/**
 * ==============================================================================
 * DAA Course Mapping: Unit VI - NP-Completeness, Exact DP, & Approximation
 * Algorithm: Multi-Stop Route Sequencing (Traveling Salesperson Problem with Endpoints)
 * 
 * Theoretical Context:
 *   The Travelling Salesperson Problem (TSP) is NP-hard (Karp, 1972) via polynomial-time
 *   reduction from Hamiltonian Cycle. No polynomial-time algorithm is known for finding
 *   the optimal solution unless P = NP.
 * 
 * Implemented Strategies:
 *   1. Exact Bellman-Held-Karp Dynamic Programming:
 *      - Time Complexity: O(n^2 * 2^n)
 *      - Space Complexity: O(n * 2^n)
 *      - Applied for small stop counts (n <= 12). Guarantees exact global optimum.
 *   2. Nearest-Neighbor Heuristic + 2-Opt Local Search:
 *      - Time Complexity: O(n^2 + k * n^2) polynomial time where k is 2-opt iterations.
 *      - Applied for larger stop counts. Yields high-quality local optima with empirical
 *        approximation ratio typically <= 1.05 - 1.10.
 * ==============================================================================
 */

#include "geo.hpp"
#include <string>
#include <vector>
#include <algorithm>
#include <chrono>
#include <limits>
#include <set>

namespace campusconnect {

struct RouteSequenceResult {
    std::string algorithm;
    std::vector<Point> ordered_points;
    double total_distance_km;
    bool is_exact;
    double approximation_ratio;
    size_t node_count;
    long long elapsed_microseconds;
};

inline std::vector<std::vector<double>> build_dist_matrix(const std::vector<Point> &pts) {
    size_t n = pts.size();
    std::vector<std::vector<double>> d(n, std::vector<double>(n, 0.0));
    for (size_t i = 0; i < n; i++) {
        for (size_t j = 0; j < n; j++) {
            if (i == j) d[i][j] = 0.0;
            else d[i][j] = haversine_distance_km(pts[i].lat, pts[i].lng, pts[j].lat, pts[j].lng);
        }
    }
    return d;
}

inline double compute_tour_len(const std::vector<int> &order, const std::vector<std::vector<double>> &d) {
    double total = 0.0;
    for (size_t i = 0; i + 1 < order.size(); i++) {
        total += d[order[i]][order[i + 1]];
    }
    return total;
}

// 1. Nearest Neighbor + 2-Opt Approximation
inline std::pair<std::vector<int>, double> nearest_neighbor_2opt(const std::vector<Point> &pts) {
    size_t n = pts.size();
    if (n <= 1) return {{0}, 0.0};
    if (n == 2) {
        double d = haversine_distance_km(pts[0].lat, pts[0].lng, pts[1].lat, pts[1].lng);
        return {{0, 1}, d};
    }

    auto dist = build_dist_matrix(pts);
    int start = 0;
    int destination = static_cast<int>(n - 1);

    std::vector<bool> visited(n, false);
    visited[start] = true;
    visited[destination] = true;

    std::vector<int> tour;
    tour.push_back(start);
    int curr = start;

    while (tour.size() < n - 1) {
        int best_next = -1;
        double min_d = std::numeric_limits<double>::infinity();

        for (int cand = 1; cand < destination; cand++) {
            if (!visited[cand] && dist[curr][cand] < min_d) {
                min_d = dist[curr][cand];
                best_next = cand;
            }
        }

        if (best_next != -1) {
            tour.push_back(best_next);
            visited[best_next] = true;
            curr = best_next;
        } else {
            break;
        }
    }

    tour.push_back(destination);

    // 2-Opt edge swaps (keeping start and destination fixed at ends)
    bool improved = true;
    int max_iters = 500;

    while (improved && max_iters-- > 0) {
        improved = false;
        for (size_t i = 0; i + 2 < tour.size(); i++) {
            for (size_t j = i + 2; j + 1 < tour.size(); j++) {
                int u1 = tour[i];
                int v1 = tour[i + 1];
                int u2 = tour[j];
                int v2 = tour[j + 1];

                double cur_cost = dist[u1][v1] + dist[u2][v2];
                double new_cost = dist[u1][u2] + dist[v1][v2];

                if (new_cost + 1e-6 < cur_cost) {
                    std::reverse(tour.begin() + (i + 1), tour.begin() + (j + 1));
                    improved = true;
                    break;
                }
            }
            if (improved) break;
        }
    }

    double total = compute_tour_len(tour, dist);
    return {tour, total};
}

// 2. Exact Held-Karp Dynamic Programming O(n^2 * 2^n)
inline std::pair<std::vector<int>, double> held_karp_exact(const std::vector<Point> &pts) {
    size_t n = pts.size();
    if (n <= 2) return nearest_neighbor_2opt(pts);

    auto dist = build_dist_matrix(pts);
    int destination = static_cast<int>(n - 1);
    int total_subsets = 1 << n;

    std::vector<std::vector<double>> dp(total_subsets, std::vector<double>(n, std::numeric_limits<double>::infinity()));
    std::vector<std::vector<int>> parent(total_subsets, std::vector<int>(n, -1));

    dp[1][0] = 0.0;

    for (int mask = 1; mask < total_subsets; mask++) {
        if (!(mask & 1)) continue;

        for (int u = 0; u < static_cast<int>(n); u++) {
            if (!(mask & (1 << u))) continue;
            double cur_c = dp[mask][u];
            if (std::isinf(cur_c)) continue;

            for (int v = 0; v < static_cast<int>(n); v++) {
                if (mask & (1 << v)) continue;
                if (v == destination && mask != (total_subsets - 1 - (1 << destination))) {
                    continue;
                }

                int next_mask = mask | (1 << v);
                double next_cost = cur_c + dist[u][v];
                if (next_cost < dp[next_mask][v]) {
                    dp[next_mask][v] = next_cost;
                    parent[next_mask][v] = u;
                }
            }
        }
    }

    int full_mask = total_subsets - 1;
    double best_dist = dp[full_mask][destination];

    std::vector<int> order;
    int curr = destination;
    int curr_mask = full_mask;

    while (curr != -1) {
        order.push_back(curr);
        int p = parent[curr_mask][curr];
        curr_mask = curr_mask ^ (1 << curr);
        curr = p;
    }

    std::reverse(order.begin(), order.end());

    if (order.size() != n) {
        return nearest_neighbor_2opt(pts);
    }

    return {order, best_dist};
}

inline RouteSequenceResult sequence_route(const std::vector<Point> &points,
                                          const std::string &force_algo = "") {
    auto t0 = std::chrono::high_resolution_clock::now();
    size_t n = points.size();

    if (n <= 2) {
        double d = (n == 2) ? haversine_distance_km(points[0].lat, points[0].lng, points[1].lat, points[1].lng) : 0.0;
        auto t1 = std::chrono::high_resolution_clock::now();
        auto elapsed = std::chrono::duration_cast<std::chrono::microseconds>(t1 - t0).count();
        return {"held_karp_exact", points, d, true, 1.0, n, elapsed};
    }

    bool use_exact = force_algo.empty() ? (n <= 12) : (force_algo == "held_karp_exact");
    std::vector<int> chosen_order;
    double chosen_dist = 0.0;
    bool is_exact = false;
    double approx_ratio = 1.0;

    if (use_exact) {
        auto exact_res = held_karp_exact(points);
        chosen_order = exact_res.first;
        chosen_dist = exact_res.second;
        is_exact = true;

        auto approx_res = nearest_neighbor_2opt(points);
        if (exact_res.second > 1e-6) {
            approx_ratio = approx_res.second / exact_res.second;
        }
    } else {
        auto approx_res = nearest_neighbor_2opt(points);
        chosen_order = approx_res.first;
        chosen_dist = approx_res.second;
        is_exact = false;
    }

    std::vector<Point> ordered_pts;
    for (int idx : chosen_order) {
        ordered_pts.push_back(points[idx]);
    }

    auto t1 = std::chrono::high_resolution_clock::now();
    auto elapsed = std::chrono::duration_cast<std::chrono::microseconds>(t1 - t0).count();

    return {
        is_exact ? "held_karp_exact" : "nearest_neighbor_2opt",
        ordered_pts,
        chosen_dist,
        is_exact,
        approx_ratio,
        n,
        elapsed
    };
}

} // namespace campusconnect

#endif // ENGINE_ROUTE_SEQUENCING_HPP

