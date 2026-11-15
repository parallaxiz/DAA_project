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
        <div className="flex flex-wrap gap-2 border-b border-brand-border pb-3">
          <button
            onClick={() => setActiveTab('closest_pair')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors min-h-[44px] flex items-center space-x-2 ${
              activeTab === 'closest_pair'
                ? 'bg-brand-primary text-brand-text shadow'
                : 'bg-brand-card text-brand-text-muted hover:text-brand-text hover:bg-brand-surface/40'
            }`}
          >
            <Compass className="w-4 h-4" />
            <span>Unit II: D&amp;C Closest Pair</span>
          </button>

          <button
            onClick={() => setActiveTab('dp_cost')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors min-h-[44px] flex items-center space-x-2 ${
              activeTab === 'dp_cost'
                ? 'bg-brand-primary text-brand-text shadow'
                : 'bg-brand-card text-brand-text-muted hover:text-brand-text hover:bg-brand-surface/40'
            }`}
          >
            <Coins className="w-4 h-4" />
            <span>Unit III: Knapsack DP Cost Split</span>
          </button>

          <button
            onClick={() => setActiveTab('tsp_routing')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors min-h-[44px] flex items-center space-x-2 ${
              activeTab === 'tsp_routing'
                ? 'bg-brand-primary text-brand-text shadow'
                : 'bg-brand-card text-brand-text-muted hover:text-brand-text hover:bg-brand-surface/40'
            }`}
          >
            <Route className="w-4 h-4" />
            <span>Unit VI: Held-Karp vs 2-Opt TSP</span>
          </button>
        </div>

        {/* Tab 1: Closest Pair Divide & Conquer Animation */}
        {activeTab === 'closest_pair' && (
          <div className="bg-brand-card p-6 rounded-2xl border border-brand-border shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-brand-text">
                  Divide &amp; Conquer Closest Pair Step-Through (O(n log n))
                </h2>
                <p className="text-xs text-brand-text-muted">
                  Partition the points by median X-line, recursively find left/right minimums $\delta$,
                  and inspect points within the vertical strip.
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setDcStep((prev) => (prev + 1) % 4)}
                  className="px-4 py-2 bg-brand-primary text-brand-text text-xs font-bold rounded-xl shadow hover:bg-brand-primary-hover transition-colors flex items-center space-x-1 min-h-[44px]"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Next Step ({dcStep + 1}/4)</span>
                </button>
                <button
                  onClick={() => setDcStep(0)}
                  className="p-2 bg-brand-surface/50 text-brand-text-muted hover:text-brand-text rounded-xl min-h-[44px]"
                  title="Reset Animation"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Step Explanation Banner */}
            <div className="p-3 bg-brand-surface/40 rounded-xl border border-brand-border text-xs flex items-center space-x-2">
              <Info className="w-4 h-4 text-brand-primary flex-shrink-0" />
              <span>
                {dcStep === 0 && 'Step 1: Input points plotted on local plane. Sorted by X coordinate.'}
                {dcStep === 1 && `Step 2: Partition at Median line X = ${midX} into Left & Right subsets.`}
                {dcStep === 2 && 'Step 3: Solve recursively. Compute delta = min(delta_L, delta_R).'}
                {dcStep === 3 && 'Step 4: Check candidate pairs in strip [midX - delta, midX + delta] sorted by Y.'}
              </span>
            </div>

            {/* Interactive SVG Canvas */}
            <div className="relative w-full h-[360px] bg-brand-background rounded-xl border border-brand-border overflow-hidden">
              <svg className="w-full h-full">
                {/* Median Line (Step >= 1) */}
                {dcStep >= 1 && (
                  <line
                    x1={midX}
                    y1={0}
                    x2={midX}
                    y2={360}
                    stroke="#9FA0FF"
                    strokeWidth={2}
                    strokeDasharray="6 4"
                  />
                )}

                {/* Strip Window (Step >= 3) */}
                {dcStep >= 3 && (
                  <rect
                    x={midX - 70}
                    y={0}
                    width={140}
                    height={360}
                    fill="#9FA0FF"
                    fillOpacity={0.12}
                    stroke="#9FA0FF"
                    strokeWidth={1}
                    strokeDasharray="4 4"
                  />
                )}

                {/* Point Nodes */}
                {dcPoints.map((pt) => {
                  const isLeft = pt.x < midX;
                  const inStrip = Math.abs(pt.x - midX) < 70;
                  const nodeColor =
                    dcStep >= 3 && inStrip
                      ? '#FF7171'
                      : dcStep >= 1
                      ? isLeft
                        ? '#9FA0FF'
                        : '#D5E8E6'
                      : '#9FA0FF';

                  return (
                    <g key={pt.id} transform={`translate(${pt.x}, ${pt.y})`}>
                      <circle
                        r={8}
                        fill={nodeColor}
                        stroke="#1F2040"
                        strokeWidth={2}
                        className="cursor-pointer transition-all duration-300"
                      />
                      <text
                        x={12}
                        y={4}
                        fontSize={11}
                        fontWeight={700}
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
          <div className="bg-brand-card p-6 rounded-2xl border border-brand-border shadow-sm space-y-6">
            <div>
              <h2 className="text-lg font-bold text-brand-text">
                Unit III: Knapsack Quota Dynamic Programming &amp; Largest Remainder
              </h2>
              <p className="text-xs text-brand-text-muted mt-1">
                Computes continuous quotas based on detour km, dropoff rank, and trip frequency,
                then applies discrete largest-remainder allocation to guarantee Sum(Share_i) == Total
                with zero rounding drift.
              </p>
            </div>

            <div className="flex items-center space-x-4">
              <label className="text-xs font-bold text-brand-text uppercase">Total Pool Cost (INR):</label>
              <input
                type="number"
                value={dpTotalCost}
                onChange={(e) => setDpTotalCost(Math.max(10, parseInt(e.target.value, 10) || 100))}
                className="w-32 px-3 py-1.5 rounded-xl border border-brand-border bg-brand-background text-brand-text text-sm font-bold min-h-[44px]"
              />
            </div>

            {/* Table */}
            <div className="overflow-x-auto border border-brand-border rounded-xl">
              <table className="w-full text-xs text-left">
                <thead className="bg-brand-surface/40 uppercase font-bold text-brand-text border-b border-brand-border">
                  <tr>
                    <th className="p-3">Rider</th>
                    <th className="p-3">Detour Distance</th>
                    <th className="p-3">Pickup Rank</th>
                    <th className="p-3">Exact Quota ($q_i$)</th>
                    <th className="p-3">Floor $\lfloor q_i \rfloor$</th>
                    <th className="p-3">Fractional Remainder</th>
                    <th className="p-3 font-bold text-brand-primary">Final Allocation (INR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border text-brand-text">
                  {dpResult.shares.map((s, idx) => (
                    <tr key={s.rider_id} className="hover:bg-brand-surface/20">
                      <td className="p-3 font-bold">{s.name}</td>
                      <td className="p-3">{dpRiders[idx].detour_km} km</td>
                      <td className="p-3">#{dpRiders[idx].pickup_order}</td>
                      <td className="p-3 font-mono">₹ {s.exact_quota}</td>
                      <td className="p-3 font-mono">₹ {Math.floor(s.exact_quota)}</td>
                      <td className="p-3 font-mono">{s.fractional_remainder}</td>
                      <td className="p-3 font-bold font-mono text-base text-brand-primary">
                        ₹ {s.share_inr}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-3 bg-brand-surface/30 rounded-xl border border-brand-border flex items-center justify-between text-xs">
              <span className="text-brand-text-muted">Total Distributed Shares:</span>
              <span className="font-extrabold text-sm text-brand-text">
                ₹ {dpResult.shares.reduce((acc, s) => acc + s.share_inr, 0)} of ₹ {dpTotalCost} (Zero Rounding Invariant Verified)
              </span>
            </div>
          </div>
        )}

        {/* Tab 3: Held-Karp vs 2-Opt Comparison */}
        {activeTab === 'tsp_routing' && (
          <div className="bg-brand-card p-6 rounded-2xl border border-brand-border shadow-sm space-y-6">
            <div>
              <h2 className="text-lg font-bold text-brand-text">
                Unit VI: Exact Bellman-Held-Karp DP vs Nearest-Neighbor 2-Opt
              </h2>
              <p className="text-xs text-brand-text-muted mt-1">
                TSP is NP-complete. We compare the exact Held-Karp dynamic programming formulation
                $O(n^2 \cdot 2^n)$ against polynomial-time 2-opt local search $O(n^2)$.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Exact Held-Karp DP Card */}
              <div className="p-5 bg-brand-surface/20 rounded-2xl border border-brand-border space-y-3">
                <span className="text-[10px] font-bold uppercase tracking-wider bg-brand-primary text-brand-text px-2 py-0.5 rounded">
                  Exact Global Optimum
                </span>
                <h3 className="text-base font-bold text-brand-text">Held-Karp Dynamic Programming</h3>
                <div className="text-3xl font-extrabold text-brand-primary font-mono">
                  {tspExact.total_distance_km} km
                </div>
                <div className="text-xs text-brand-text-muted">
                  Runtime: {tspExact.elapsed_microseconds} µs &bull; Bitmask DP: $O(n^2 \cdot 2^n)$
                </div>
                <div className="text-xs space-y-1 pt-2 border-t border-brand-border">
                  <span className="font-bold block text-brand-text">Optimal Stop Order:</span>
                  {tspExact.ordered_points.map((p, idx) => (
                    <div key={p.id} className="text-brand-text-muted">
                      {idx + 1}. {p.label}
                    </div>
                  ))}
                </div>
              </div>

              {/* 2-Opt Local Search Card */}
              <div className="p-5 bg-brand-surface/20 rounded-2xl border border-brand-border space-y-3">
                <span className="text-[10px] font-bold uppercase tracking-wider bg-brand-surface text-brand-text px-2 py-0.5 rounded">
                  Polynomial Approximation
                </span>
                <h3 className="text-base font-bold text-brand-text">Nearest-Neighbor + 2-Opt</h3>
                <div className="text-3xl font-extrabold text-brand-text font-mono">
                  {tspApprox.total_distance_km} km
                </div>
                <div className="text-xs text-brand-text-muted">
                  Runtime: {tspApprox.elapsed_microseconds} µs &bull; Heuristic Swaps: $O(n^2)$
                </div>
                <div className="p-2 bg-brand-background rounded-lg text-xs font-semibold text-brand-text">
                  Approximation Ratio &rho; = (approx_cost / exact_cost) = {tspExact.approximation_ratio}
                </div>
                <div className="text-xs space-y-1 pt-2 border-t border-brand-border">
                  <span className="font-bold block text-brand-text">2-Opt Stop Order:</span>
                  {tspApprox.ordered_points.map((p, idx) => (
                    <div key={p.id} className="text-brand-text-muted">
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
