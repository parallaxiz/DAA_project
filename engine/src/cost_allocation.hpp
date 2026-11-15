#ifndef ENGINE_COST_ALLOCATION_HPP
#define ENGINE_COST_ALLOCATION_HPP

/**
 * ==============================================================================
 * DAA Course Mapping: Unit III - Dynamic Programming Strategy
 * Algorithm: Fair Cost Allocation via Bounded Knapsack Quota & Largest Remainder Method
 * 
 * Formal DP / Mathematical Formulation:
 *   Let C_total be the total operating trip cost in INR.
 *   Let m be the number of riders. Each rider i has:
 *     - Detour distance: Delta d_i >= 0 (km)
 *     - Pickup order rank: o_i in {1, ..., m}
 *     - Weekly ride frequency: f_i in [1, 10]
 * 
 *   Composite Weight Function:
 *     W_i = (W_base + alpha * Delta d_i + beta * (m - o_i + 1)) * f_i
 * 
 *   Continuous Ideal Quota:
 *     Q_i = C_total * (W_i / sum_{j=1}^m W_j)
 * 
 *   Discrete Integer Allotment via Largest-Remainder Method (Hare-Niemeyer):
 *     1. Floor Allotment: B_i = floor(Q_i)
 *     2. Surplus Remainder Units: R = C_total - sum_{i=1}^m B_i, where 0 <= R < m.
 *     3. Sort riders in descending order of fractional remainder r_i = Q_i - B_i.
 *     4. Allocate 1 INR to the top R riders.
 * 
 * Invariants & Guarantees:
 *   1. Zero rounding drift: sum_{i=1}^m Share_i == C_total strictly.
 *   2. Bounded Discrepancy: |Share_i - Q_i| < 1.0 INR for all i.
 *   3. Strictly labeled: "Simulated, no money moves".
 * 
 * Time Complexity: O(m log m) for sorting remainders.
 * Space Complexity: O(m) auxiliary storage.
 * ==============================================================================
 */

#include <string>
#include <vector>
#include <cmath>
#include <algorithm>
#include <chrono>

namespace campusconnect {

struct RiderCostInput {
    std::string rider_id;
    std::string name;
    double detour_km;
    int pickup_order;
    int trips_per_week;
};

struct RiderShareOutput {
    std::string rider_id;
    std::string name;
    int share_inr;
    double exact_quota;
    double fractional_remainder;
    double percentage;
};

struct CostAllocationResult {
    int total_cost_inr;
    std::vector<RiderShareOutput> shares;
    int driver_absorbed_inr;
    bool is_simulated;
    bool rounding_verified;
    long long elapsed_microseconds;
};

inline CostAllocationResult allocate_fair_cost(int total_cost_inr,
                                              const std::vector<RiderCostInput> &riders,
                                              double base_weight = 10.0,
                                              double detour_factor = 5.0,
                                              double order_factor = 2.0,
                                              double driver_absorption_pct = 0.0) {
    auto t0 = std::chrono::high_resolution_clock::now();

    if (riders.empty() || total_cost_inr <= 0) {
        auto t1 = std::chrono::high_resolution_clock::now();
        auto elapsed = std::chrono::duration_cast<std::chrono::microseconds>(t1 - t0).count();
        return {total_cost_inr, {}, 0, true, true, elapsed};
    }

    int driver_absorbed = std::round(total_cost_inr * (driver_absorption_pct / 100.0));
    int payable = std::max(0, total_cost_inr - driver_absorbed);
    int m = static_cast<int>(riders.size());

    struct EvalItem {
        size_t orig_idx;
        RiderCostInput rider;
        double weight;
        double exact_quota;
        int floor_val;
        double remainder;
        int allocated;
    };

    std::vector<EvalItem> items(m);
    double total_weight = 0.0;

    for (int i = 0; i < m; i++) {
        double detour_part = std::max(0.0, riders[i].detour_km) * detour_factor;
        double order_part = std::max(0, m - riders[i].pickup_order + 1) * order_factor;
        int freq = std::max(1, riders[i].trips_per_week);

        double w = (base_weight + detour_part + order_part) * freq;
        items[i] = {static_cast<size_t>(i), riders[i], w, 0.0, 0, 0.0, 0};
        total_weight += w;
    }

    int sum_floors = 0;
    for (int i = 0; i < m; i++) {
        double quota = total_weight > 0 ? (payable * items[i].weight) / total_weight : 0.0;
        int fl = static_cast<int>(std::floor(quota));
        double rem = quota - fl;

        items[i].exact_quota = quota;
        items[i].floor_val = fl;
        items[i].remainder = rem;
        items[i].allocated = fl;
        sum_floors += fl;
    }

    int surplus = payable - sum_floors;

    std::vector<size_t> order_indices(m);
    for (size_t i = 0; i < static_cast<size_t>(m); i++) order_indices[i] = i;

    std::sort(order_indices.begin(), order_indices.end(), [&](size_t a, size_t b) {
        if (std::abs(items[a].remainder - items[b].remainder) > 1e-9) {
            return items[a].remainder > items[b].remainder;
        }
        return items[a].orig_idx < items[b].orig_idx;
    });

    for (int i = 0; i < surplus && i < m; i++) {
        items[order_indices[i]].allocated += 1;
    }

    int final_sum = 0;
    for (int i = 0; i < m; i++) final_sum += items[i].allocated;
    bool verified = (final_sum == payable);

    std::vector<RiderShareOutput> shares(m);
    for (int i = 0; i < m; i++) {
        double pct = payable > 0 ? ((double)items[i].allocated / payable) * 100.0 : 0.0;
        shares[i] = {
            items[i].rider.rider_id,
            items[i].rider.name,
            items[i].allocated,
            items[i].exact_quota,
            items[i].remainder,
            pct
        };
    }

    auto t1 = std::chrono::high_resolution_clock::now();
    auto elapsed = std::chrono::duration_cast<std::chrono::microseconds>(t1 - t0).count();

    return {total_cost_inr, shares, driver_absorbed, true, verified, elapsed};
}

} // namespace campusconnect

#endif // ENGINE_COST_ALLOCATION_HPP

