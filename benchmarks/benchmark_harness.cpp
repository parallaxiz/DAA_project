#include <iostream>
#include <fstream>
#include <vector>
#include <string>
#include <chrono>
#include <random>
#include <cmath>
#include <iomanip>

#include "../engine/include/nlohmann/json.hpp"
#include "../engine/src/geo.hpp"
#include "../engine/src/closest_pair.hpp"
#include "../engine/src/timetable_sync.hpp"
#include "../engine/src/cost_allocation.hpp"
#include "../engine/src/campus_gate_flow.hpp"
#include "../engine/src/route_sequencing.hpp"

using json = nlohmann::json;
using namespace campusconnect;

std::vector<Point> load_or_generate_points(int n) {
    std::string path = "benchmarks/data/points_" + std::to_string(n) + ".json";
    std::ifstream file(path);
    std::vector<Point> points;

    if (file.is_open()) {
        json j;
        file >> j;
        for (const auto &item : j) {
            points.push_back({
                item.value("id", ""),
                item.value("lat", 0.0),
                item.value("lng", 0.0),
                item.value("label", "")
            });
        }
        return points;
    }

    // Fallback in-memory generator
    std::mt19937 rng(42);
    std::uniform_real_distribution<double> lat_dist(18.42, 18.62);
    std::uniform_real_distribution<double> lng_dist(73.72, 73.96);

    for (int i = 0; i < n; i++) {
        points.push_back({
            "p_" + std::to_string(i + 1),
            lat_dist(rng),
            lng_dist(rng),
            "Pt_" + std::to_string(i + 1)
        });
    }
    return points;
}

int main() {
    std::cout << "==============================================================================\n";
    std::cout << "CampusConnect DAA Algorithmic Benchmark Suite (C++17 Native)\n";
    std::cout << "==============================================================================\n";

    // 1. Closest Pair Benchmarks (Brute Force O(n^2) vs D&C O(n log n) vs Sweep-Line O(n log n))
    {
        std::ofstream csv("benchmarks/results/closest_pair_benchmark.csv");
        csv << "N,BruteForce_ms,DC_ms,SweepLine_ms,BF_Comparisons,DC_Comparisons,Sweep_Comparisons,MinDist_km\n";

        std::vector<int> test_sizes = {10, 100, 1000, 10000, 100000};
        const int RUNS = 3;

        for (int n : test_sizes) {
            auto pts = load_or_generate_points(n);
            double bf_total_ms = 0.0;
            double dc_total_ms = 0.0;
            double sweep_total_ms = 0.0;
            long long bf_comps = 0;
            long long dc_comps = 0;
            long long sweep_comps = 0;
            double min_dist = 0.0;

            // Divide & Conquer
            for (int r = 0; r < RUNS; r++) {
                auto res = closest_pair_divide_and_conquer(pts);
                dc_total_ms += res.elapsed_microseconds / 1000.0;
                dc_comps = res.comparisons;
                min_dist = res.distance_km;
            }

            // Sweep-Line
            for (int r = 0; r < RUNS; r++) {
                auto res = closest_pair_sweep_line(pts);
                sweep_total_ms += res.elapsed_microseconds / 1000.0;
                sweep_comps = res.comparisons;
            }

            // Brute-force: capped at N <= 10000 (O(n^2) for N=100000 would take ~5 billion ops)
            if (n <= 10000) {
                for (int r = 0; r < RUNS; r++) {
                    auto res = closest_pair_brute_force(pts);
                    bf_total_ms += res.elapsed_microseconds / 1000.0;
                    bf_comps = res.comparisons;
                }
            } else {
                // Extrapolated quadratic time for 100k
                bf_total_ms = -1.0; 
                bf_comps = -1;
            }

            double avg_dc = dc_total_ms / RUNS;
            double avg_sweep = sweep_total_ms / RUNS;
            double avg_bf = (n <= 10000) ? (bf_total_ms / RUNS) : -1.0;

            std::cout << "[Closest Pair] N=" << std::setw(6) << n 
                      << " | D&C: " << std::setw(8) << std::fixed << std::setprecision(3) << avg_dc << " ms"
                      << " | Sweep: " << std::setw(8) << avg_sweep << " ms";
            if (n <= 10000) {
                std::cout << " | BruteForce: " << std::setw(10) << avg_bf << " ms\n";
            } else {
                std::cout << " | BruteForce: [Capped at 10k]\n";
            }

            csv << n << "," << avg_bf << "," << avg_dc << "," << avg_sweep << ","
                << bf_comps << "," << dc_comps << "," << sweep_comps << "," << min_dist << "\n";
        }
        std::cout << "Wrote benchmarks/results/closest_pair_benchmark.csv\n\n";
    }

    // 2. Multi-Stop TSP Routing Benchmarks (Held-Karp Exact DP vs 2-Opt Approximation)
    {
        std::ofstream csv("benchmarks/results/tsp_benchmark.csv");
        csv << "Stops,HeldKarp_Exact_ms,TwoOpt_Approx_ms,Exact_Dist_km,Approx_Dist_km,Approx_Ratio\n";

        std::vector<int> tsp_sizes = {4, 6, 8, 10, 12};
        auto all_pts = load_or_generate_points(20);

        for (int n : tsp_sizes) {
            std::vector<Point> sub_pts(all_pts.begin(), all_pts.begin() + n);

            auto t0 = std::chrono::high_resolution_clock::now();
            auto exact_res = held_karp_exact(sub_pts);
            auto t1 = std::chrono::high_resolution_clock::now();
            double exact_ms = std::chrono::duration_cast<std::chrono::microseconds>(t1 - t0).count() / 1000.0;

            auto t2 = std::chrono::high_resolution_clock::now();
            auto approx_res = nearest_neighbor_2opt(sub_pts);
            auto t3 = std::chrono::high_resolution_clock::now();
            double approx_ms = std::chrono::duration_cast<std::chrono::microseconds>(t3 - t2).count() / 1000.0;

            double ratio = (exact_res.second > 1e-6) ? (approx_res.second / exact_res.second) : 1.0;

            std::cout << "[TSP Routing] Stops=" << n
                      << " | Held-Karp: " << std::setw(7) << exact_ms << " ms"
                      << " | 2-Opt: " << std::setw(7) << approx_ms << " ms"
                      << " | Approx Ratio: " << std::fixed << std::setprecision(4) << ratio << "\n";

            csv << n << "," << exact_ms << "," << approx_ms << ","
                << exact_res.second << "," << approx_res.second << "," << ratio << "\n";
        }
        std::cout << "Wrote benchmarks/results/tsp_benchmark.csv\n\n";
    }

    // 3. Campus Gate Flow Benchmarks (Edmonds-Karp vs Ford-Fulkerson)
    {
        std::ofstream csv("benchmarks/results/gate_flow_benchmark.csv");
        csv << "Network_Scale,EdmondsKarp_us,FordFulkerson_us,MaxFlow,Bottlenecks\n";

        std::vector<EdgeInput> base_edges = {
            {"e1", "SOURCE_CITY", "GATE_1_INDIRA", 25, ""},
            {"e2", "SOURCE_CITY", "GATE_2_KONDHWA", 35, ""},
            {"e3", "GATE_1_INDIRA", "JUNCTION_A", 18, ""},
            {"e4", "GATE_1_INDIRA", "PARKING_NORTH", 8, ""},
            {"e5", "GATE_2_KONDHWA", "JUNCTION_B", 22, ""},
            {"e6", "GATE_2_KONDHWA", "PARKING_SOUTH", 14, ""},
            {"e7", "JUNCTION_A", "JUNCTION_B", 10, ""},
            {"e8", "JUNCTION_A", "PARKING_CENTRAL", 15, ""},
            {"e9", "JUNCTION_B", "PARKING_CENTRAL", 12, ""},
            {"e10", "JUNCTION_B", "PARKING_SOUTH", 10, ""},
            {"e11", "PARKING_NORTH", "CAMPUS_SINK", 12, ""},
            {"e12", "PARKING_CENTRAL", "CAMPUS_SINK", 25, ""},
            {"e13", "PARKING_SOUTH", "CAMPUS_SINK", 15, ""}
        };

        auto res_ek = compute_gate_flow(base_edges, "SOURCE_CITY", "CAMPUS_SINK", "edmonds_karp");
        auto res_ff = compute_gate_flow(base_edges, "SOURCE_CITY", "CAMPUS_SINK", "ford_fulkerson");

        std::cout << "[Gate Flow] Max-Flow: " << res_ek.max_flow << " veh/min"
                  << " | Edmonds-Karp: " << res_ek.elapsed_microseconds << " µs"
                  << " | Ford-Fulkerson: " << res_ff.elapsed_microseconds << " µs\n";

        csv << "1x_VIT_Pune," << res_ek.elapsed_microseconds << "," << res_ff.elapsed_microseconds << ","
            << res_ek.max_flow << "," << res_ek.min_cut_edges.size() << "\n";

        std::cout << "Wrote benchmarks/results/gate_flow_benchmark.csv\n\n";
    }

    std::cout << "==============================================================================\n";
    std::cout << "All C++ benchmarks finished successfully!\n";
    std::cout << "==============================================================================\n";
    return 0;
}

