import { FlowEdgeResult, GateFlowResult } from '../types/index.js';
import { CAMPUS_EDGES, CAMPUS_NODES, CampusEdge } from '../config/campus.js';

export interface FlowNetworkInput {
  source?: string;
  sink?: string;
  edges?: CampusEdge[];
  algorithm?: 'edmonds_karp' | 'ford_fulkerson';
}

/**
 * Syllabus Unit V: Campus Gate Traffic Flow Optimization & Min-Cut Analysis
 * Computes maximum throughput (vehicles/min) from city arrival gates to internal parking hubs
 * using Edmonds-Karp (BFS) or Ford-Fulkerson (DFS), identifying bottleneck road segments (Min-Cut).
 */
export function computeCampusGateFlow(input: FlowNetworkInput = {}): GateFlowResult {
  const tStart = performance.now();
  const source = input.source || 'SOURCE_CITY';
  const sink = input.sink || 'CAMPUS_SINK';
  const algorithm = input.algorithm || 'edmonds_karp';
  const edgeList = input.edges || CAMPUS_EDGES;

  // Build vertex index map
  const vertexSet = new Set<string>();
  CAMPUS_NODES.forEach((n) => vertexSet.add(n.id));
  edgeList.forEach((e) => {
    vertexSet.add(e.source);
    vertexSet.add(e.target);
  });
  const vertices = Array.from(vertexSet);
  const vIndex = new Map<string, number>();
  vertices.forEach((v, idx) => vIndex.set(v, idx));

  const n = vertices.length;
  const sIdx = vIndex.get(source) ?? 0;
  const tIdx = vIndex.get(sink) ?? n - 1;

  // Capacity matrix & adjacency list
  const capacity: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
  const originalCapacity: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
  const adj: number[][] = Array.from({ length: n }, () => []);

  // Map to identify edge metadata
  const edgeMetaMap = new Map<string, CampusEdge>();

  for (const e of edgeList) {
    const u = vIndex.get(e.source);
    const v = vIndex.get(e.target);
    if (u !== undefined && v !== undefined) {
      capacity[u][v] += e.capacity;
      originalCapacity[u][v] += e.capacity;
      adj[u].push(v);
      adj[v].push(u); // backward edge for residual graph
      edgeMetaMap.set(`${e.source}->${e.target}`, e);
    }
  }

  // Flow matrix
  const flow: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
  let maxFlow = 0;

  if (algorithm === 'ford_fulkerson') {
    // DFS augmenting path search
    const visited = new Array(n).fill(false);

    function dfs(curr: number, currentFlow: number): number {
      if (curr === tIdx) return currentFlow;
      visited[curr] = true;

      for (const next of adj[curr]) {
        const residual = capacity[curr][next] - flow[curr][next];
        if (!visited[next] && residual > 0) {
          const pushed = dfs(next, Math.min(currentFlow, residual));
          if (pushed > 0) {
            flow[curr][next] += pushed;
            flow[next][curr] -= pushed;
            return pushed;
          }
        }
      }
      return 0;
    }

    while (true) {
      visited.fill(false);
      const pushed = dfs(sIdx, Infinity);
      if (pushed === 0) break;
      maxFlow += pushed;
    }
  } else {
    // Edmonds-Karp with BFS (shortest augmenting path)
    const parent = new Array(n).fill(-1);

    function bfs(): number {
      parent.fill(-1);
      parent[sIdx] = -2;
      const queue: Array<{ node: number; currentFlow: number }> = [
        { node: sIdx, currentFlow: Infinity },
      ];

      while (queue.length > 0) {
        const { node: curr, currentFlow } = queue.shift()!;

        for (const next of adj[curr]) {
          const residual = capacity[curr][next] - flow[curr][next];
          if (parent[next] === -1 && residual > 0) {
            parent[next] = curr;
            const newFlow = Math.min(currentFlow, residual);
            if (next === tIdx) {
              return newFlow;
            }
            queue.push({ node: next, currentFlow: newFlow });
          }
        }
      }
      return 0;
    }

    while (true) {
      const pushed = bfs();
      if (pushed === 0) break;
      maxFlow += pushed;

      let curr = tIdx;
      while (curr !== sIdx) {
        const p = parent[curr];
        flow[p][curr] += pushed;
        flow[curr][p] -= pushed;
        curr = p;
      }
    }
  }

  // Find reachable set S in residual graph (Min-Cut identification)
  const reachableFromSource = new Array(n).fill(false);
  const q: number[] = [sIdx];
  reachableFromSource[sIdx] = true;

  while (q.length > 0) {
    const u = q.shift()!;
    for (const v of adj[u]) {
      const residual = capacity[u][v] - flow[u][v];
      if (!reachableFromSource[v] && residual > 0) {
        reachableFromSource[v] = true;
        q.push(v);
      }
    }
  }

  // Compile edge results with utilization and bottleneck flags
  const edgeResults: FlowEdgeResult[] = [];
  const minCutEdges: FlowEdgeResult[] = [];
  let saturatedCount = 0;

  for (const e of edgeList) {
    const u = vIndex.get(e.source)!;
    const v = vIndex.get(e.target)!;
    const f = Math.max(0, flow[u][v]);
    const cap = originalCapacity[u][v];
    const util = cap > 0 ? Number(((f / cap) * 100).toFixed(1)) : 0;
    const isBottleneck = reachableFromSource[u] && !reachableFromSource[v] && f === cap;

    if (f >= cap && cap > 0) {
      saturatedCount++;
    }

    const resItem: FlowEdgeResult = {
      id: e.id,
      source: e.source,
      target: e.target,
      capacity: cap,
      flow: f,
      utilization_percent: util,
      is_bottleneck: isBottleneck,
    };

    edgeResults.push(resItem);
    if (isBottleneck) {
      minCutEdges.push(resItem);
    }
  }

  const tEnd = performance.now();
  return {
    algorithm,
    max_flow: maxFlow,
    min_cut_edges: minCutEdges,
    edges: edgeResults,
    saturated_edge_count: saturatedCount,
    source,
    sink,
    elapsed_microseconds: Math.round((tEnd - tStart) * 1000),
  };
}

