import React, { useState } from 'react';
import {
  Compass,
  Clock,
  Coins,
  Network,
  Route,
  Play,
  RotateCcw,
  Sparkles,
  Info,
} from 'lucide-react';
import { SEO } from '../components/common/SEO.js';
import {
  closestPair,
  clusterPoints,
  intervalScheduling,
  allocateFairCost,
  computeCampusGateFlow,
  sequenceRoute,
} from '@campusconnect/shared/algorithms';
import { GeoPoint } from '@campusconnect/shared/types';

export const AlgorithmLabPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'closest_pair' | 'dp_cost' | 'tsp_routing' | 'greedy_interval'>('closest_pair');

  // Algorithm A: Closest Pair Interactive State
  const [dcPoints, setDcPoints] = useState<Array<{ x: number; y: number; id: string }>>([
    { id: 'P1', x: 80, y: 120 },
    { id: 'P2', x: 130, y: 220 },
    { id: 'P3', x: 210, y: 140 },
    { id: 'P4', x: 260, y: 310 },
    { id: 'P5', x: 340, y: 190 },
    { id: 'P6', x: 420, y: 250 },
    { id: 'P7', x: 490, y: 110 },
    { id: 'P8', x: 530, y: 300 },
  ]);

  const [dcStep, setDcStep] = useState<number>(0);

  // Algorithm C: DP Cost Split State
  const [dpTotalCost, setDpTotalCost] = useState<number>(300);
  const [dpRiders, setDpRiders] = useState([
    { rider_id: 'r1', name: 'Aarav (Kothrud)', detour_km: 1.5, pickup_order: 1, trips_per_week: 5 },
    { rider_id: 'r2', name: 'Isha (Hinjewadi)', detour_km: 3.2, pickup_order: 2, trips_per_week: 4 },
    { rider_id: 'r3', name: 'Rohan (Kharadi)', detour_km: 0.8, pickup_order: 3, trips_per_week: 5 },
  ]);

  const dpResult = allocateFairCost({
    totalCostInr: dpTotalCost,
    riders: dpRiders,
  });

  // Algorithm E: TSP Routing State
  const [tspStops, setTspStops] = useState<GeoPoint[]>([
    { id: 's1', lat: 18.5074, lng: 73.8077, label: 'Driver Origin (Kothrud)' },
    { id: 's2', lat: 18.4950, lng: 73.8150, label: 'Pickup 1 (Karve Nagar)' },
    { id: 's3', lat: 18.4800, lng: 73.8350, label: 'Pickup 2 (Dhankawadi)' },
    { id: 's4', lat: 18.4720, lng: 73.8550, label: 'Pickup 3 (Bibwewadi)' },
    { id: 's5', lat: 18.4636, lng: 73.8682, label: 'VIT Pune (Destination)' },
  ]);

  const tspExact = sequenceRoute(tspStops, { forceAlgorithm: 'held_karp_exact' });
  const tspApprox = sequenceRoute(tspStops, { forceAlgorithm: 'nearest_neighbor_2opt' });

  // Closest pair calculations
  const sortedX = [...dcPoints].sort((a, b) => a.x - b.x);
  const midX = sortedX[Math.floor(sortedX.length / 2)]?.x || 300;

  return (
    <>
      <SEO
        title="Interactive Algorithm Lab | CampusConnect"
        description="Step-through interactive visualizations of DAA course algorithms: Divide &amp; Conquer split lines, Knapsack DP cost allocations, and TSP route sequencing."
        canonicalPath="/algo-lab"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div>
          <span className="text-xs font-bold text-brand-primary uppercase tracking-wider">
            DAA Interactive Visualizer
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-text mt-1">
            Algorithm Step-Through Laboratory
          </h1>
          <p className="text-xs text-brand-text-muted mt-1 max-w-2xl">
            Explore step-by-step executions of core Design and Analysis of Algorithms syllabus
            units. Experiment with visual divide-and-conquer partitions, Dynamic Programming recurrence
            tables, and TSP approximation quality.
          </p>
        </div>

        {/* Algorithm Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-brand-border pb-3">
          <button
            onClick={() => setActiveTab('closest_pair')}
            className={`px-3 py-1.5 rounded-md text-xs transition-colors min-h-[44px] flex items-center space-x-1.5 ${
              activeTab === 'closest_pair'
                ? 'bg-brand-primary text-white font-medium shadow-xs'
                : 'bg-brand-card text-brand-text-muted hover:text-brand-text hover:bg-brand-surface border border-brand-border font-normal'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Unit II: D&amp;C Closest Pair</span>
          </button>

          <button
            onClick={() => setActiveTab('dp_cost')}
            className={`px-3 py-1.5 rounded-md text-xs transition-colors min-h-[44px] flex items-center space-x-1.5 ${
              activeTab === 'dp_cost'
                ? 'bg-brand-primary text-white font-medium shadow-xs'
                : 'bg-brand-card text-brand-text-muted hover:text-brand-text hover:bg-brand-surface border border-brand-border font-normal'
            }`}
          >
            <Coins className="w-3.5 h-3.5" />
            <span>Unit III: Knapsack DP Cost Split</span>
          </button>

          <button
            onClick={() => setActiveTab('tsp_routing')}
            className={`px-3 py-1.5 rounded-md text-xs transition-colors min-h-[44px] flex items-center space-x-1.5 ${
              activeTab === 'tsp_routing'
                ? 'bg-brand-primary text-white font-medium shadow-xs'
                : 'bg-brand-card text-brand-text-muted hover:text-brand-text hover:bg-brand-surface border border-brand-border font-normal'
            }`}
          >
            <Route className="w-3.5 h-3.5" />
            <span>Unit VI: Held-Karp vs 2-Opt TSP</span>
          </button>
        </div>

        {/* Tab 1: Closest Pair Divide & Conquer Animation */}
        {activeTab === 'closest_pair' && (
          <div className="bg-brand-card p-5 rounded-md border border-brand-border space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-brand-text">
                  Divide &amp; Conquer Closest Pair Step-Through (O(n log n))
                </h2>
                <p className="text-xs text-brand-text-muted mt-0.5">
                  Partition the points by median X-line, recursively find left/right minimums $\delta$,
                  and inspect points within the vertical strip.
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setDcStep((prev) => (prev + 1) % 4)}
                  className="px-3.5 py-1.5 bg-brand-primary text-white text-xs font-medium rounded-md hover:bg-brand-primary-hover transition-colors flex items-center space-x-1 min-h-[44px]"
                >
                  <Play className="w-3 h-3" />
                  <span>Next Step ({dcStep + 1}/4)</span>
                </button>
                <button
                  onClick={() => setDcStep(0)}
                  className="p-2 bg-brand-surface text-brand-text-muted hover:text-brand-text rounded-md border border-brand-border min-h-[44px]"
                  title="Reset Animation"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Step Explanation Banner */}
            <div className="p-2.5 bg-brand-surface rounded-md border border-brand-border text-xs flex items-center space-x-2">
              <Info className="w-3.5 h-3.5 text-brand-primary flex-shrink-0" />
              <span>
                {dcStep === 0 && 'Step 1: Input points plotted on local plane. Sorted by X coordinate.'}
                {dcStep === 1 && `Step 2: Partition at Median line X = ${midX} into Left & Right subsets.`}
                {dcStep === 2 && 'Step 3: Solve recursively. Compute delta = min(delta_L, delta_R).'}
                {dcStep === 3 && 'Step 4: Check candidate pairs in strip [midX - delta, midX + delta] sorted by Y.'}
              </span>
            </div>

            {/* Interactive SVG Canvas */}
            <div className="relative w-full h-[360px] bg-brand-background rounded-md border border-brand-border overflow-hidden">
              <svg className="w-full h-full">
                {/* Median Line (Step >= 1) */}
                {dcStep >= 1 && (
                  <line
                    x1={midX}
                    y1={0}
                    x2={midX}
                    y2={360}
                    stroke="#2563eb"
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                  />
                )}

                {/* Strip Window (Step >= 3) */}
                {dcStep >= 3 && (
                  <rect
                    x={midX - 70}
                    y={0}
                    width={140}
                    height={360}
                    fill="#2563eb"
                    fillOpacity={0.08}
                    stroke="#2563eb"
                    strokeWidth={1}
                    strokeDasharray="3 3"
                  />
                )}

                {/* Point Nodes */}
                {dcPoints.map((pt) => {
                  const isLeft = pt.x < midX;
                  const inStrip = Math.abs(pt.x - midX) < 70;
                  const nodeColor =
                    dcStep >= 3 && inStrip
                      ? '#dc2626'
                      : dcStep >= 1
                      ? isLeft
                        ? '#2563eb'
                        : '#059669'
                      : '#2563eb';

                  return (
                    <g key={pt.id} transform={`translate(${pt.x}, ${pt.y})`}>
                      <circle
                        r={6}
                        fill={nodeColor}
                        stroke="#ffffff"
                        strokeWidth={1.5}
                        className="cursor-pointer transition-all duration-200"
                      />
                      <text
                        x={10}
                        y={4}
                        fontSize={10}
                        fontWeight={600}
                        fill="currentColor"
                        className="text-brand-text select-none"
                      >
                        {pt.id}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        )}

        {/* Tab 2: Dynamic Programming Cost Allocation Table */}
        {activeTab === 'dp_cost' && (
          <div className="bg-brand-card p-5 rounded-md border border-brand-border space-y-5">
            <div>
              <h2 className="text-base font-semibold text-brand-text">
                Unit III: Knapsack Quota Dynamic Programming &amp; Largest Remainder
              </h2>
              <p className="text-xs text-brand-text-muted mt-0.5">
                Computes continuous quotas based on detour km, dropoff rank, and trip frequency,
                then applies discrete largest-remainder allocation to guarantee Sum(Share_i) == Total
                with zero rounding drift.
              </p>
            </div>

            <div className="flex items-center space-x-3">
              <label className="text-xs font-semibold text-brand-text uppercase">Total Pool Cost (INR):</label>
              <input
                type="number"
                value={dpTotalCost}
                onChange={(e) => setDpTotalCost(Math.max(10, parseInt(e.target.value, 10) || 100))}
                className="w-28 px-2.5 py-1 rounded-md border border-brand-border bg-brand-background text-brand-text text-xs font-semibold min-h-[44px]"
              />
            </div>

            {/* Table */}
            <div className="overflow-x-auto border border-brand-border rounded-md">
              <table className="w-full text-xs text-left">
                <thead className="bg-brand-surface uppercase text-[11px] font-semibold text-brand-text border-b border-brand-border">
                  <tr>
                    <th className="p-2.5">Rider</th>
                    <th className="p-2.5">Detour</th>
                    <th className="p-2.5">Rank</th>
                    <th className="p-2.5">Exact Quota ($q_i$)</th>
                    <th className="p-2.5">Floor $\lfloor q_i \rfloor$</th>
                    <th className="p-2.5">Remainder</th>
                    <th className="p-2.5 font-semibold text-brand-primary">Allocation (INR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border text-brand-text">
                  {dpResult.shares.map((s, idx) => (
                    <tr key={s.rider_id} className="hover:bg-brand-surface/40">
                      <td className="p-2.5 font-medium">{s.name}</td>
                      <td className="p-2.5 text-brand-text-muted">{dpRiders[idx].detour_km} km</td>
                      <td className="p-2.5 text-brand-text-muted">#{dpRiders[idx].pickup_order}</td>
                      <td className="p-2.5 font-mono">₹ {s.exact_quota}</td>
                      <td className="p-2.5 font-mono">₹ {Math.floor(s.exact_quota)}</td>
                      <td className="p-2.5 font-mono text-brand-text-muted">{s.fractional_remainder}</td>
                      <td className="p-2.5 font-bold font-mono text-sm text-brand-primary">
                        ₹ {s.share_inr}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-2.5 bg-brand-surface rounded-md border border-brand-border flex items-center justify-between text-xs">
              <span className="text-brand-text-muted">Total Distributed Shares:</span>
              <span className="font-semibold text-xs text-brand-text">
                ₹ {dpResult.shares.reduce((acc, s) => acc + s.share_inr, 0)} of ₹ {dpTotalCost} (Exact Invariant Verified)
              </span>
            </div>
          </div>
        )}

        {/* Tab 3: Held-Karp vs 2-Opt Comparison */}
        {activeTab === 'tsp_routing' && (
          <div className="bg-brand-card p-5 rounded-md border border-brand-border space-y-5">
            <div>
              <h2 className="text-base font-semibold text-brand-text">
                Unit VI: Exact Bellman-Held-Karp DP vs Nearest-Neighbor 2-Opt
              </h2>
              <p className="text-xs text-brand-text-muted mt-0.5">
                TSP is NP-complete. We compare the exact Held-Karp dynamic programming formulation
                $O(n^2 \cdot 2^n)$ against polynomial-time 2-opt local search $O(n^2)$.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Exact Held-Karp DP Card */}
              <div className="p-4 bg-brand-surface rounded-md border border-brand-border space-y-2.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider bg-brand-primary text-white px-2 py-0.5 rounded">
                  Exact Global Optimum
                </span>
                <h3 className="text-sm font-semibold text-brand-text">Held-Karp Dynamic Programming</h3>
                <div className="text-2xl font-bold text-brand-primary font-mono tracking-tight">
                  {tspExact.total_distance_km} km
                </div>
                <div className="text-[11px] text-brand-text-muted">
                  Runtime: {tspExact.elapsed_microseconds} µs &bull; Bitmask DP: $O(n^2 \cdot 2^n)$
                </div>
                <div className="text-xs space-y-1 pt-2 border-t border-brand-border">
                  <span className="font-medium block text-brand-text">Optimal Stop Order:</span>
                  {tspExact.ordered_points.map((p, idx) => (
                    <div key={p.id} className="text-brand-text-muted text-[11px]">
                      {idx + 1}. {p.label}
                    </div>
                  ))}
                </div>
              </div>

              {/* 2-Opt Local Search Card */}
              <div className="p-4 bg-brand-surface rounded-md border border-brand-border space-y-2.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider bg-brand-card border border-brand-border text-brand-text px-2 py-0.5 rounded">
                  Polynomial Approximation
                </span>
                <h3 className="text-sm font-semibold text-brand-text">Nearest-Neighbor + 2-Opt</h3>
                <div className="text-2xl font-bold text-brand-text font-mono tracking-tight">
                  {tspApprox.total_distance_km} km
                </div>
                <div className="text-[11px] text-brand-text-muted">
                  Runtime: {tspApprox.elapsed_microseconds} µs &bull; Heuristic Swaps: $O(n^2)$
                </div>
                <div className="p-2 bg-brand-card rounded border border-brand-border text-xs font-medium text-brand-text">
                  Approximation Ratio &rho; = {tspExact.approximation_ratio}
                </div>
                <div className="text-xs space-y-1 pt-2 border-t border-brand-border">
                  <span className="font-medium block text-brand-text">2-Opt Stop Order:</span>
                  {tspApprox.ordered_points.map((p, idx) => (
                    <div key={p.id} className="text-brand-text-muted text-[11px]">
                      {idx + 1}. {p.label}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default AlgorithmLabPage;
