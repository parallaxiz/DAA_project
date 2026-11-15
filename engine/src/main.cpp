#include <iostream>
#include <string>
#include <vector>
#include "nlohmann/json.hpp"

#include "closest_pair.hpp"
#include "timetable_sync.hpp"
#include "cost_allocation.hpp"
#include "campus_gate_flow.hpp"
#include "route_sequencing.hpp"

using json = nlohmann::json;
using namespace campusconnect;

int main() {
    std::ios_base::sync_with_stdio(false);
    std::cin.tie(NULL);

    try {
        json req;
        std::cin >> req;

        std::string algo = req.value("algorithm", "");
        json params = req.value("params", json::object());
        json resp;

        if (algo == "closest_pair" || algo == "sweep_line" || algo == "brute_force") {
            std::vector<Point> points;
            for (const auto &item : params.value("points", json::array())) {
                points.push_back({
                    item.value("id", ""),
                    item.value("lat", 0.0),
                    item.value("lng", 0.0),
                    item.value("label", "")
                });
            }

            ClosestPairResult res;
            if (algo == "brute_force" || params.value("method", "") == "brute_force") {
                res = closest_pair_brute_force(points);
            } else if (algo == "sweep_line" || params.value("method", "") == "sweep_line") {
                res = closest_pair_sweep_line(points);
            } else {
                res = closest_pair_divide_and_conquer(points);
            }

            resp["success"] = true;
            resp["algorithm"] = res.method;
            resp["data"] = {
                {"p1", {{"id", res.p1.id}, {"lat", res.p1.lat}, {"lng", res.p1.lng}, {"label", res.p1.label}}},
                {"p2", {{"id", res.p2.id}, {"lat", res.p2.lat}, {"lng", res.p2.lng}, {"label", res.p2.label}}},
                {"distance_km", res.distance_km}
            };
            resp["metrics"] = {
                {"comparisons", res.comparisons},
                {"elapsed_microseconds", res.elapsed_microseconds}
            };

        } else if (algo == "cluster") {
            std::vector<Point> points;
            for (const auto &item : params.value("points", json::array())) {
                points.push_back({
                    item.value("id", ""),
                    item.value("lat", 0.0),
                    item.value("lng", 0.0),
                    item.value("label", "")
                });
            }
            double threshold = params.value("threshold_km", 2.0);
            ClusteringResult res = cluster_points(points, threshold);

            json clusters_json = json::array();
            for (const auto &c : res.clusters) {
                json members = json::array();
                for (const auto &m : c.members) {
                    members.push_back({{"id", m.id}, {"lat", m.lat}, {"lng", m.lng}, {"label", m.label}});
                }
                clusters_json.push_back({
                    {"cluster_id", c.cluster_id},
                    {"centroid", {{"lat", c.centroid_lat}, {"lng", c.centroid_lng}}},
                    {"radius_km", c.radius_km},
                    {"members", members}
                });
            }

            json isolated_json = json::array();
            for (const auto &iso : res.isolated) {
                isolated_json.push_back({{"id", iso.id}, {"lat", iso.lat}, {"lng", iso.lng}, {"label", iso.label}});
            }

            resp["success"] = true;
            resp["algorithm"] = "cluster";
            resp["data"] = {
                {"clusters", clusters_json},
                {"isolated", isolated_json},
                {"threshold_km", res.threshold_km},
                {"total_points", res.total_points}
            };
            resp["metrics"] = {
                {"elapsed_microseconds", res.elapsed_microseconds}
            };

        } else if (algo == "schedule_sync") {
            DriverSchedule driver;
            driver.driver_id = params.value("driver_id", "driver");
            driver.free_start_min = params.value("free_start_min", 480);
            driver.free_end_min = params.value("free_end_min", 600);
            driver.buffer_min = params.value("buffer_min", 15);

            std::vector<RiderSchedule> riders;
            for (const auto &r : params.value("riders", json::array())) {
                riders.push_back({
                    r.value("user_id", ""),
                    r.value("free_start_min", 0),
                    r.value("free_end_min", 0)
                });
            }

            ScheduleSyncResult res = synchronize_timetable(driver, riders);
            json matched_json = json::array();
            for (const auto &m : res.matching_riders) {
                matched_json.push_back({
                    {"user_id", m.user_id},
                    {"overlap_min", m.overlap_min},
                    {"window_start", m.window_start},
                    {"window_end", m.window_end}
                });
            }

            resp["success"] = true;
            resp["algorithm"] = "schedule_sync";
            resp["data"] = {
                {"optimal_departure_min", res.optimal_departure_min},
                {"departure_time_str", res.departure_time_str},
                {"matching_riders", matched_json},
                {"unmatched_riders", res.unmatched_riders},
                {"schedule_utilization", res.schedule_utilization}
            };
            resp["metrics"] = {
                {"elapsed_microseconds", res.elapsed_microseconds}
            };

        } else if (algo == "cost_split") {
            int total_cost = params.value("total_cost_inr", 0);
            double base_w = params.value("base_weight", 10.0);
            double detour_f = params.value("detour_factor", 5.0);
            double order_f = params.value("order_factor", 2.0);
            double driver_pct = params.value("driver_absorption_pct", 0.0);

            std::vector<RiderCostInput> riders;
            for (const auto &r : params.value("riders", json::array())) {
                riders.push_back({
                    r.value("rider_id", ""),
                    r.value("name", ""),
                    r.value("detour_km", 0.0),
                    r.value("pickup_order", 1),
                    r.value("trips_per_week", 1)
                });
            }

            CostAllocationResult res = allocate_fair_cost(total_cost, riders, base_w, detour_f, order_f, driver_pct);
            json shares_json = json::array();
            for (const auto &s : res.shares) {
                shares_json.push_back({
                    {"rider_id", s.rider_id},
                    {"name", s.name},
                    {"share_inr", s.share_inr},
                    {"exact_quota", s.exact_quota},
                    {"fractional_remainder", s.fractional_remainder},
                    {"percentage", s.percentage}
                });
            }

            resp["success"] = true;
            resp["algorithm"] = "cost_split";
            resp["data"] = {
                {"total_cost_inr", res.total_cost_inr},
                {"shares", shares_json},
                {"driver_absorbed_inr", res.driver_absorbed_inr},
                {"is_simulated", true},
                {"rounding_verified", res.rounding_verified}
            };
            resp["metrics"] = {
                {"elapsed_microseconds", res.elapsed_microseconds}
            };

        } else if (algo == "gate_flow") {
            std::string src = params.value("source", "SOURCE_CITY");
            std::string snk = params.value("sink", "CAMPUS_SINK");
            std::string sub_algo = params.value("algorithm", "edmonds_karp");

            std::vector<EdgeInput> edges;
            for (const auto &e : params.value("edges", json::array())) {
                edges.push_back({
                    e.value("id", ""),
                    e.value("source", ""),
                    e.value("target", ""),
                    e.value("capacity", 0),
                    e.value("description", "")
                });
            }

            GateFlowResult res = compute_gate_flow(edges, src, snk, sub_algo);
            json edges_json = json::array();
            for (const auto &e : res.edges) {
                edges_json.push_back({
                    {"id", e.id},
                    {"source", e.source},
                    {"target", e.target},
                    {"capacity", e.capacity},
                    {"flow", e.flow},
                    {"utilization_percent", e.utilization_percent},
                    {"is_bottleneck", e.is_bottleneck}
                });
            }

            json min_cut_json = json::array();
            for (const auto &e : res.min_cut_edges) {
                min_cut_json.push_back({
                    {"id", e.id},
                    {"source", e.source},
                    {"target", e.target},
                    {"capacity", e.capacity},
                    {"flow", e.flow},
                    {"utilization_percent", e.utilization_percent},
                    {"is_bottleneck", e.is_bottleneck}
                });
            }

            resp["success"] = true;
            resp["algorithm"] = res.algorithm;
            resp["data"] = {
                {"max_flow", res.max_flow},
                {"min_cut_edges", min_cut_json},
                {"edges", edges_json},
                {"saturated_edge_count", res.saturated_edge_count},
                {"source", res.source},
                {"sink", res.sink}
            };
            resp["metrics"] = {
                {"elapsed_microseconds", res.elapsed_microseconds}
            };

        } else if (algo == "route_sequence") {
            std::vector<Point> points;
            for (const auto &p : params.value("points", json::array())) {
                points.push_back({
                    p.value("id", ""),
                    p.value("lat", 0.0),
                    p.value("lng", 0.0),
                    p.value("label", "")
                });
            }
            std::string force_algo = params.value("forceAlgorithm", "");

            RouteSequenceResult res = sequence_route(points, force_algo);
            json pts_json = json::array();
            for (const auto &p : res.ordered_points) {
                pts_json.push_back({{"id", p.id}, {"lat", p.lat}, {"lng", p.lng}, {"label", p.label}});
            }

            resp["success"] = true;
            resp["algorithm"] = res.algorithm;
            resp["data"] = {
                {"ordered_points", pts_json},
                {"total_distance_km", res.total_distance_km},
                {"is_exact", res.is_exact},
                {"approximation_ratio", res.approximation_ratio},
                {"node_count", res.node_count}
            };
            resp["metrics"] = {
                {"elapsed_microseconds", res.elapsed_microseconds}
            };

        } else {
            resp["success"] = false;
            resp["error"] = "Unknown algorithm requested: " + algo;
        }

        std::cout << resp.dump() << std::endl;

    } catch (const std::exception &e) {
        json err;
        err["success"] = false;
        err["error"] = e.what();
        std::cout << err.dump() << std::endl;
        return 1;
    }

    return 0;
}

