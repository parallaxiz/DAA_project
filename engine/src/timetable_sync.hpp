#ifndef ENGINE_TIMETABLE_SYNC_HPP
#define ENGINE_TIMETABLE_SYNC_HPP

/**
 * ==============================================================================
 * DAA Course Mapping: Unit IV - Greedy Strategy
 * Algorithm: Interval Scheduling & Commuter Timetable Synchronization
 * 
 * Time Complexity: O(m log m) where m is the number of commuter rider intervals
 * Space Complexity: O(m) auxiliary storage for sorting and interval candidate evaluation
 * 
 * Proof Sketch of Greedy-Choice Property (Interval Scheduling):
 *   Let i_1 be the interval with the earliest finish time f(i_1).
 *   Suppose an optimal solution O does not include i_1, and instead selects j_1 as its
 *   first interval. Since f(i_1) <= f(j_1), replacing j_1 with i_1 cannot introduce any
 *   overlap with subsequent intervals j_2, ..., j_k in O. Hence, O' = (O \ {j_1}) U {i_1}
 *   is also feasible and has identical cardinality |O'| = |O|.
 *   By mathematical induction, selecting the earliest finish time yields an optimal schedule.
 * 
 * Preconditions:
 *   - Driver schedule defined on interval [driver_start_min, driver_end_min] (0 <= start < end < 1440).
 *   - Rider schedules defined on [rider_start_min, rider_end_min].
 * 
 * Postconditions:
 *   - Finds departure time maximizing number of compatible riders within driver window.
 * ==============================================================================
 */

#include <string>
#include <vector>
#include <algorithm>
#include <chrono>
#include <iomanip>
#include <sstream>

namespace campusconnect {

struct TimeInterval {
    std::string id;
    int start_min;
    int end_min;
    std::string label;
};

struct DriverSchedule {
    std::string driver_id;
    int free_start_min;
    int free_end_min;
    int buffer_min = 15;
};

struct RiderSchedule {
    std::string user_id;
    int free_start_min;
    int free_end_min;
};

struct MatchedRider {
    std::string user_id;
    int overlap_min;
    std::string window_start;
    std::string window_end;
};

struct ScheduleSyncResult {
    int optimal_departure_min;
    std::string departure_time_str;
    std::vector<MatchedRider> matching_riders;
    std::vector<std::string> unmatched_riders;
    double schedule_utilization;
    long long elapsed_microseconds;
};

inline std::string minutes_to_time_string(int minutes) {
    int norm = std::max(0, std::min(1439, minutes));
    int hh = norm / 60;
    int mm = norm % 60;
    std::ostringstream oss;
    oss << std::setw(2) << std::setfill('0') << hh << ":"
        << std::setw(2) << std::setfill('0') << mm;
    return oss.str();
}

// 1. Classic Interval Scheduling Greedy
inline std::vector<TimeInterval> interval_scheduling(std::vector<TimeInterval> intervals) {
    if (intervals.empty()) return {};

    std::sort(intervals.begin(), intervals.end(), [](const TimeInterval &a, const TimeInterval &b) {
        if (a.end_min != b.end_min) return a.end_min < b.end_min;
        return a.start_min < b.start_min;
    });

    std::vector<TimeInterval> selected;
    selected.push_back(intervals[0]);
    int last_end = intervals[0].end_min;

    for (size_t i = 1; i < intervals.size(); i++) {
        if (intervals[i].start_min >= last_end) {
            selected.push_back(intervals[i]);
            last_end = intervals[i].end_min;
        }
    }

    return selected;
}

// 2. Commuter Timetable Synchronization Greedy
inline ScheduleSyncResult synchronize_timetable(const DriverSchedule &driver,
                                                const std::vector<RiderSchedule> &riders) {
    auto t0 = std::chrono::high_resolution_clock::now();
    int min_buf = driver.buffer_min;

    struct ValidOverlap {
        std::string user_id;
        int start;
        int end;
        int duration;
    };

    std::vector<ValidOverlap> overlaps;
    std::vector<std::string> unmatched;

    for (const auto &r : riders) {
        int o_start = std::max(driver.free_start_min, r.free_start_min);
        int o_end = std::min(driver.free_end_min, r.free_end_min);
        int dur = o_end - o_start;

        if (dur >= min_buf) {
            overlaps.push_back({r.user_id, o_start, o_end, dur});
        } else {
            unmatched.push_back(r.user_id);
        }
    }

    if (overlaps.empty()) {
        auto t1 = std::chrono::high_resolution_clock::now();
        auto elapsed = std::chrono::duration_cast<std::chrono::microseconds>(t1 - t0).count();
        std::vector<std::string> all_unmatched;
        for (const auto &r : riders) all_unmatched.push_back(r.user_id);
        return {driver.free_start_min, minutes_to_time_string(driver.free_start_min),
                {}, all_unmatched, 0.0, elapsed};
    }

    std::vector<int> candidates;
    for (const auto &ov : overlaps) {
        candidates.push_back(ov.start);
    }
    std::sort(candidates.begin(), candidates.end());
    candidates.erase(std::unique(candidates.begin(), candidates.end()), candidates.end());

    int best_dep = driver.free_start_min;
    int max_count = -1;
    int max_total_dur = -1;

    for (int dep : candidates) {
        int count = 0;
        int sum_dur = 0;
        for (const auto &ov : overlaps) {
            if (dep >= ov.start && dep + min_buf <= ov.end) {
                count++;
                sum_dur += ov.duration;
            }
        }
        if (count > max_count || (count == max_count && sum_dur > max_total_dur)) {
            max_count = count;
            max_total_dur = sum_dur;
            best_dep = dep;
        }
    }

    std::vector<MatchedRider> matched;
    std::vector<std::string> final_unmatched;

    for (const auto &ov : overlaps) {
        if (best_dep >= ov.start && best_dep + min_buf <= ov.end) {
            matched.push_back({ov.user_id, ov.duration,
                               minutes_to_time_string(ov.start),
                               minutes_to_time_string(ov.end)});
        } else {
            final_unmatched.push_back(ov.user_id);
        }
    }
    for (const auto &uid : unmatched) {
        final_unmatched.push_back(uid);
    }

    double util = riders.empty() ? 0.0 : ((double)matched.size() / riders.size()) * 100.0;
    auto t1 = std::chrono::high_resolution_clock::now();
    auto elapsed = std::chrono::duration_cast<std::chrono::microseconds>(t1 - t0).count();

    return {best_dep, minutes_to_time_string(best_dep), matched, final_unmatched, util, elapsed};
}

} // namespace campusconnect

#endif // ENGINE_TIMETABLE_SYNC_HPP

