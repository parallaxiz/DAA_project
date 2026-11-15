#ifndef ENGINE_CAMPUS_GATE_FLOW_HPP
#define ENGINE_CAMPUS_GATE_FLOW_HPP

/**
 * ==============================================================================
 * DAA Course Mapping: Unit V - Network Flow Algorithms & Min-Cut Theorem
 * Algorithm: Ford-Fulkerson (DFS) and Edmonds-Karp (BFS) Maximum Flow
 * 
 * Time Complexity:
 *   - Edmonds-Karp: O(V * E^2)
 *   - Ford-Fulkerson: O(E * |f_max|)
 * Space Complexity: O(V^2 + E) for residual capacities and adjacency structures
 * 
 * Max-Flow Min-Cut Theorem:
 *   The maximum value of an (s, t)-flow equals the minimum capacity of an (s, t)-cut.
 *   After computing max flow, the set S of vertices reachable from s in the residual
 *   graph G_f defines the minimum cut (S, T). Edges (u in S, v in T) with full saturation
 *   form the exact congestion bottlenecks of the campus gate network.
 * 
 * Preconditions:
 *   - Directed graph G = (V, E) with non-negative edge capacities c(u, v) >= 0.
 *   - Specified source node (city entrance) and sink node (internal campus dispersal).
 * 
 * Postconditions:
 *   - Returns maximum feasible flow (vehicles/min).
 *   - Returns saturated bottleneck edges comprising the minimum cut.
 * ==============================================================================
 */

#include <string>
#include <vector>
#include <queue>
#include <map>
#include <algorithm>
#include <chrono>
#include <limits>

namespace campusconnect {

struct EdgeInput {
    std::string id;
    std::string source;
    std::string target;
    int capacity;
    std::string description;
};

struct EdgeResult {
    std::string id;
    std::string source;
    std::string target;
    int capacity;
    int flow;
    double utilization_percent;
    bool is_bottleneck;
};

struct GateFlowResult {
    std::string algorithm;
    int max_flow;
    std::vector<EdgeResult> min_cut_edges;
    std::vector<EdgeResult> edges;
    int saturated_edge_count;
    std::string source;
    std::string sink;
    long long elapsed_microseconds;
};

inline GateFlowResult compute_gate_flow(const std::vector<EdgeInput> &edge_list,
                                        const std::string &source_id = "SOURCE_CITY",
                                        const std::string &sink_id = "CAMPUS_SINK",
                                        const std::string &algo = "edmonds_karp") {
    auto t0 = std::chrono::high_resolution_clock::now();

    // Map vertex names to indices
    std::map<std::string, int> v_map;
    std::vector<std::string> v_names;

    auto get_or_add_vertex = [&](const std::string &name) -> int {
        auto it = v_map.find(name);
        if (it != v_map.end()) return it->second;
        int idx = static_cast<int>(v_names.size());
        v_map[name] = idx;
        v_names.push_back(name);
        return idx;
    };

    get_or_add_vertex(source_id);
    get_or_add_vertex(sink_id);

    for (const auto &e : edge_list) {
        get_or_add_vertex(e.source);
        get_or_add_vertex(e.target);
    }

    int n = static_cast<int>(v_names.size());
    int s_idx = v_map[source_id];
    int t_idx = v_map[sink_id];

    std::vector<std::vector<int>> capacity(n, std::vector<int>(n, 0));
    std::vector<std::vector<int>> orig_capacity(n, std::vector<int>(n, 0));
    std::vector<std::vector<int>> adj(n);

    for (const auto &e : edge_list) {
        int u = v_map[e.source];
        int v = v_map[e.target];
        capacity[u][v] += e.capacity;
        orig_capacity[u][v] += e.capacity;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }

    std::vector<std::vector<int>> flow(n, std::vector<int>(n, 0));
    int max_flow = 0;

    if (algo == "ford_fulkerson") {
        // DFS
        std::vector<bool> visited(n, false);

        auto dfs = [&](auto &self, int curr, int cur_flow) -> int {
            if (curr == t_idx) return cur_flow;
            visited[curr] = true;

            for (int next : adj[curr]) {
                int residual = capacity[curr][next] - flow[curr][next];
                if (!visited[next] && residual > 0) {
                    int pushed = self(self, next, std::min(cur_flow, residual));
                    if (pushed > 0) {
                        flow[curr][next] += pushed;
                        flow[next][curr] -= pushed;
                        return pushed;
                    }
                }
            }
            return 0;
        };

        while (true) {
            std::fill(visited.begin(), visited.end(), false);
            int pushed = dfs(dfs, s_idx, std::numeric_limits<int>::max());
            if (pushed == 0) break;
            max_flow += pushed;
        }
    } else {
        // Edmonds-Karp with BFS
        std::vector<int> parent(n, -1);

        auto bfs = [&]() -> int {
            std::fill(parent.begin(), parent.end(), -1);
            parent[s_idx] = -2;

            std::queue<std::pair<int, int>> q;
            q.push({s_idx, std::numeric_limits<int>::max()});

            while (!q.empty()) {
                auto curr = q.front();
                q.pop();
                int u = curr.first;
                int cur_flow = curr.second;

                for (int v : adj[u]) {
                    int residual = capacity[u][v] - flow[u][v];
                    if (parent[v] == -1 && residual > 0) {
                        parent[v] = u;
                        int new_flow = std::min(cur_flow, residual);
                        if (v == t_idx) {
                            return new_flow;
                        }
                        q.push({v, new_flow});
                    }
                }
            }
            return 0;
        };

        while (true) {
            int pushed = bfs();
            if (pushed == 0) break;
            max_flow += pushed;

            int curr = t_idx;
            while (curr != s_idx) {
                int p = parent[curr];
                flow[p][curr] += pushed;
                flow[curr][p] -= pushed;
                curr = p;
            }
        }
    }

    // Min-Cut partition: S = reachable vertices from s in residual graph
    std::vector<bool> reachable(n, false);
    std::queue<int> q;
    reachable[s_idx] = true;
    q.push(s_idx);

    while (!q.empty()) {
        int u = q.front();
        q.pop();
        for (int v : adj[u]) {
            int residual = capacity[u][v] - flow[u][v];
            if (!reachable[v] && residual > 0) {
                reachable[v] = true;
                q.push(v);
            }
        }
    }

    std::vector<EdgeResult> edge_results;
    std::vector<EdgeResult> min_cut_edges;
    int saturated_count = 0;

    for (const auto &e : edge_list) {
        int u = v_map[e.source];
        int v = v_map[e.target];
        int f = std::max(0, flow[u][v]);
        int cap = orig_capacity[u][v];
        double util = cap > 0 ? ((double)f / cap) * 100.0 : 0.0;
        bool is_bn = reachable[u] && !reachable[v] && (f == cap);

        if (f >= cap && cap > 0) {
            saturated_count++;
        }

        EdgeResult res = {e.id, e.source, e.target, cap, f, util, is_bn};
        edge_results.push_back(res);
        if (is_bn) {
            min_cut_edges.push_back(res);
        }
    }

    auto t1 = std::chrono::high_resolution_clock::now();
    auto elapsed = std::chrono::duration_cast<std::chrono::microseconds>(t1 - t0).count();

    return {algo, max_flow, min_cut_edges, edge_results, saturated_count, source_id, sink_id, elapsed};
}

} // namespace campusconnect

#endif // ENGINE_CAMPUS_GATE_FLOW_HPP

