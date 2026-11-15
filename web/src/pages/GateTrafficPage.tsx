import React, { useState, useEffect } from 'react';
import { Network, AlertTriangle, ArrowRight, ShieldCheck, Zap, Sliders } from 'lucide-react';
import { SEO } from '../components/common/SEO.js';
import { computeCampusGateFlow } from '@campusconnect/shared/algorithms';
import { CAMPUS_NODES, CAMPUS_EDGES, CampusEdge } from '@campusconnect/shared/config';
import { GateFlowResult } from '@campusconnect/shared/types';

export const GateTrafficPage: React.FC = () => {
  const [algo, setAlgo] = useState<'edmonds_karp' | 'ford_fulkerson'>('edmonds_karp');
  const [edges, setEdges] = useState<CampusEdge[]>(CAMPUS_EDGES);
  const [flowResult, setFlowResult] = useState<GateFlowResult | null>(null);
  const [gate1Multiplier, setGate1Multiplier] = useState<number>(1.0);
  const [gate2Multiplier, setGate2Multiplier] = useState<number>(1.0);

  useEffect(() => {
    // Apply slider modifiers to Gate 1 and Gate 2 feeder edges
    const modified = CAMPUS_EDGES.map((e) => {
      if (e.id === 'e_city_g1' || e.id === 'e_g1_juncA') {
        return { ...e, capacity: Math.round(e.capacity * gate1Multiplier) };
      }
      if (e.id === 'e_city_g2' || e.id === 'e_g2_juncB') {
        return { ...e, capacity: Math.round(e.capacity * gate2Multiplier) };
      }
      return e;
    });
    setEdges(modified);

    const res = computeCampusGateFlow({
      algorithm: algo,
      edges: modified,
    });
    setFlowResult(res);
  }, [algo, gate1Multiplier, gate2Multiplier]);

  return (
    <>
      <SEO
        title="Campus Gate Traffic Network | CampusConnect"
        description="Simulate and visualize vehicular traffic flow and bottlenecks across VIT Pune gates using Edmonds-Karp and Ford-Fulkerson network flow algorithms."
        canonicalPath="/traffic"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div>
          <span className="text-xs font-bold text-brand-primary uppercase tracking-wider">
            DAA Unit V &bull; Network Flow &amp; Min-Cut Analysis
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-text mt-1">
            VIT Pune Campus Gate Flow &amp; Congestion Bottlenecks
          </h1>
          <p className="text-xs text-brand-text-muted mt-1 max-w-2xl">
            Simulate peak morning commuter throughput (08:30 - 09:30 AM). The Edmonds-Karp algorithm
            computes maximum throughput from city access avenues to internal parking bays, identifying
            saturated bottleneck road segments (Min-Cut).
          </p>
        </div>

        {/* Algorithm & Capacity Controls Bar */}
        <div className="p-6 bg-brand-card rounded-2xl border border-brand-border shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="flex items-center space-x-3">
            <span className="text-xs font-bold text-brand-text uppercase">Algorithm:</span>
            <div className="flex bg-brand-surface/40 p-1 rounded-xl border border-brand-border">
              <button
                onClick={() => setAlgo('edmonds_karp')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors min-h-[38px] ${
                  algo === 'edmonds_karp'
                    ? 'bg-brand-primary text-brand-text shadow'
                    : 'text-brand-text-muted hover:text-brand-text'
                }`}
              >
                Edmonds-Karp (BFS)
              </button>
              <button
                onClick={() => setAlgo('ford_fulkerson')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors min-h-[38px] ${
                  algo === 'ford_fulkerson'
                    ? 'bg-brand-primary text-brand-text shadow'
                    : 'text-brand-text-muted hover:text-brand-text'
                }`}
              >
                Ford-Fulkerson (DFS)
              </button>
            </div>
          </div>

          {/* Interactive Gate Capacity Sliders */}
          <div className="flex flex-wrap items-center gap-6">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-brand-text">Gate 1 Indira Nagar:</span>
                <span className="font-mono font-bold text-brand-primary">
                  {Math.round(gate1Multiplier * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0.4"
                max="1.8"
                step="0.1"
                value={gate1Multiplier}
                onChange={(e) => setGate1Multiplier(parseFloat(e.target.value))}
                className="w-40 h-2 bg-brand-surface rounded-lg appearance-none cursor-pointer accent-brand-primary"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-brand-text">Gate 2 Kondhwa Main:</span>
                <span className="font-mono font-bold text-brand-primary">
                  {Math.round(gate2Multiplier * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0.4"
                max="1.8"
                step="0.1"
                value={gate2Multiplier}
                onChange={(e) => setGate2Multiplier(parseFloat(e.target.value))}
                className="w-40 h-2 bg-brand-surface rounded-lg appearance-none cursor-pointer accent-brand-primary"
              />
            </div>
          </div>
        </div>

        {/* Max Flow Summary Banner */}
        {flowResult && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="p-4 bg-brand-card rounded-2xl border border-brand-border shadow-sm">
              <span className="text-xs text-brand-text-muted font-semibold uppercase">
                Maximum Flow Throughput
              </span>
              <div className="text-3xl font-extrabold text-brand-primary mt-1">
                {flowResult.max_flow}{' '}
                <span className="text-xs font-normal text-brand-text">veh / min</span>
              </div>
              <div className="text-[11px] text-brand-text-muted mt-1">
                Source: City &rarr; Sink: Academic Dispersal
              </div>
            </div>

            <div className="p-4 bg-brand-card rounded-2xl border border-brand-border shadow-sm">
              <span className="text-xs text-brand-text-muted font-semibold uppercase">
                Min-Cut Bottlenecks
              </span>
              <div className="text-3xl font-extrabold text-brand-danger mt-1">
                {flowResult.min_cut_edges.length}{' '}
                <span className="text-xs font-normal text-brand-text">critical roads</span>
              </div>
              <div className="text-[11px] text-brand-text-muted mt-1">
                Saturated segments at 100% capacity
              </div>
            </div>

            <div className="p-4 bg-brand-card rounded-2xl border border-brand-border shadow-sm">
              <span className="text-xs text-brand-text-muted font-semibold uppercase">
                Algorithm Runtime
              </span>
              <div className="text-3xl font-extrabold text-brand-text mt-1">
                {flowResult.elapsed_microseconds} µs
              </div>
              <div className="text-[11px] text-brand-text-muted mt-1">
                Sub-millisecond graph traversal
              </div>
            </div>

            <div className="p-4 bg-brand-card rounded-2xl border border-brand-border shadow-sm">
              <span className="text-xs text-brand-text-muted font-semibold uppercase">
                Theorem Invariant
              </span>
              <div className="text-sm font-bold text-emerald-600 mt-2 flex items-center gap-1.5">
                <ShieldCheck className="w-5 h-5 flex-shrink-0" />
                <span>Max-Flow == Min-Cut Capacity</span>
              </div>
              <div className="text-[11px] text-brand-text-muted mt-1">
                Mathematically verified
              </div>
            </div>
          </div>
        )}

        {/* Min-Cut Bottleneck Alert Banner */}
        {flowResult && flowResult.min_cut_edges.length > 0 && (
          <div className="p-4 bg-rose-50 dark:bg-rose-950/30 border border-brand-danger/40 rounded-2xl text-xs space-y-2">
            <div className="flex items-center space-x-2 text-brand-danger font-bold text-sm">
              <AlertTriangle className="w-5 h-5 flex-shrink-0" />
              <span>Congestion Bottleneck Alert (Minimum Cut Identified)</span>
            </div>
            <p className="text-brand-text leading-relaxed">
              Traffic arrival is currently constrained by the following road segments. Expanding
              these specific capacities will directly increase campus vehicle intake:
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {flowResult.min_cut_edges.map((bn) => (
                <span
                  key={bn.id}
                  className="px-2.5 py-1 bg-brand-danger text-white font-bold rounded-lg text-xs"
                >
                  {bn.source} &rarr; {bn.target} ({bn.capacity} veh/min)
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Visual Graph Edges & Utilization Grid */}
        <div className="bg-brand-card p-6 rounded-2xl border border-brand-border shadow-sm space-y-4">
          <h2 className="text-base font-bold text-brand-text">
            Campus Road Segments &amp; Real-Time Capacity Utilization
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {flowResult?.edges.map((edge) => {
              const isBottleneck = edge.is_bottleneck;
              return (
                <div
                  key={edge.id}
                  className={`p-4 rounded-xl border transition-all ${
                    isBottleneck
                      ? 'border-brand-danger bg-brand-danger/10 ring-1 ring-brand-danger'
                      : 'border-brand-border bg-brand-surface/20'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-brand-text">
                      {edge.source} &rarr; {edge.target}
                    </span>
                    <span
                      className={`font-mono font-bold ${
                        isBottleneck ? 'text-brand-danger' : 'text-brand-text'
                      }`}
                    >
                      {edge.flow} / {edge.capacity} veh/m ({edge.utilization_percent}%)
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-brand-card rounded-full h-2.5 overflow-hidden border border-brand-border mt-2">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isBottleneck
                          ? 'bg-brand-danger'
                          : edge.utilization_percent > 75
                          ? 'bg-amber-500'
                          : 'bg-brand-primary'
                      }`}
                      style={{ width: `${Math.min(100, edge.utilization_percent)}%` }}
                    ></div>
                  </div>

                  {isBottleneck && (
                    <span className="inline-block mt-2 text-[10px] font-bold text-brand-danger uppercase">
                      ⚠️ Bottleneck (Saturated on Min-Cut)
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
};

export default GateTrafficPage;

