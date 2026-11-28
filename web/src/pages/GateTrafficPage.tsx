import React, { useState, useEffect, useMemo } from 'react';
import { Network, AlertTriangle, ArrowRight, ShieldCheck, Zap, Sliders, Info } from 'lucide-react';
import { SEO } from '../components/common/SEO.js';
import { computeCampusGateFlow } from '@campusconnect/shared/algorithms';
import { CAMPUS_NODES, CAMPUS_EDGES, CampusEdge } from '@campusconnect/shared/config';
import { GateFlowResult } from '@campusconnect/shared/types';

const NODE_POSITIONS: Record<string, { x: number; y: number; label: string; sub: string; color: string }> = {
  SOURCE_CITY: { x: 55, y: 155, label: 'City Inflow', sub: 'Pune Roads', color: '#2563EB' },
  GATE_1_INDIRA: { x: 215, y: 85, label: 'Gate 1', sub: 'Indira Nagar', color: '#4F46E5' },
  GATE_2_KONDHWA: { x: 215, y: 225, label: 'Gate 2', sub: 'Kondhwa Main', color: '#4F46E5' },
  JUNCTION_A: { x: 375, y: 105, label: 'Junction A', sub: 'North Ave', color: '#64748B' },
  JUNCTION_B: { x: 375, y: 205, label: 'Junction B', sub: 'Oval / Canteen', color: '#64748B' },
  PARKING_NORTH: { x: 535, y: 55, label: 'Parking A', sub: 'Two-Wheeler', color: '#0D9488' },
  PARKING_CENTRAL: { x: 535, y: 155, label: 'Parking Main', sub: 'Academic Deck', color: '#0D9488' },
  PARKING_SOUTH: { x: 535, y: 255, label: 'Parking B', sub: 'Sports Ground', color: '#0D9488' },
  CAMPUS_SINK: { x: 695, y: 155, label: 'Dispersal Sink', sub: 'Safe Arrival', color: '#059669' },
};

export const GateTrafficPage: React.FC = () => {
  const [algo, setAlgo] = useState<'edmonds_karp' | 'ford_fulkerson'>('edmonds_karp');
  const [gate1Multiplier, setGate1Multiplier] = useState<number>(1.0);
  const [gate2Multiplier, setGate2Multiplier] = useState<number>(1.0);

  // Synchronously initialize so frame 0 renders all metrics & graph immediately
  const [flowResult, setFlowResult] = useState<GateFlowResult>(() =>
    computeCampusGateFlow({
      algorithm: 'edmonds_karp',
      edges: CAMPUS_EDGES,
    })
  );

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

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div>
          <span className="text-xs font-semibold text-brand-primary uppercase tracking-wider">
            DAA Unit V &bull; Network Flow &amp; Min-Cut Analysis
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-brand-text mt-0.5">
            VIT Pune Campus Gate Flow &amp; Congestion Bottlenecks
          </h1>
          <p className="text-xs text-brand-text-muted mt-0.5 max-w-2xl">
            Simulate peak morning commuter throughput (08:30 - 09:30 AM). The Edmonds-Karp algorithm
            computes maximum throughput from city access avenues to internal parking bays, identifying
            saturated bottleneck road segments (Min-Cut).
          </p>
        </div>

        {/* Algorithm & Capacity Controls Bar */}
        <div className="p-4 bg-brand-card rounded-md border border-brand-border flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex items-center space-x-2.5">
            <span className="text-xs font-semibold text-brand-text uppercase">Algorithm:</span>
            <div className="flex bg-brand-surface p-0.5 rounded-md border border-brand-border">
              <button
                onClick={() => setAlgo('edmonds_karp')}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors min-h-[36px] ${
                  algo === 'edmonds_karp'
                    ? 'bg-brand-primary text-white shadow-xs'
                    : 'text-brand-text-muted hover:text-brand-text'
                }`}
              >
                Edmonds-Karp (BFS)
              </button>
              <button
                onClick={() => setAlgo('ford_fulkerson')}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors min-h-[36px] ${
                  algo === 'ford_fulkerson'
                    ? 'bg-brand-primary text-white shadow-xs'
                    : 'text-brand-text-muted hover:text-brand-text'
                }`}
              >
                Ford-Fulkerson (DFS)
              </button>
            </div>
          </div>

          {/* Interactive Gate Capacity Sliders */}
          <div className="flex flex-wrap items-center gap-5">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-brand-text text-[11px]">Gate 1 Indira Nagar:</span>
                <span className="font-mono font-bold text-brand-primary text-xs">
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
                className="w-36 h-1.5 bg-brand-surface rounded appearance-none cursor-pointer accent-brand-primary"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-brand-text text-[11px]">Gate 2 Kondhwa Main:</span>
                <span className="font-mono font-bold text-brand-primary text-xs">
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
                className="w-36 h-1.5 bg-brand-surface rounded appearance-none cursor-pointer accent-brand-primary"
              />
            </div>
          </div>
        </div>

        {/* Max Flow Summary Banner */}
        {flowResult && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="p-3.5 bg-brand-card rounded-md border border-brand-border">
              <span className="text-[11px] text-brand-text-muted font-medium uppercase tracking-wider">
                Maximum Flow Throughput
              </span>
              <div className="text-2xl font-bold tracking-tight text-brand-primary mt-0.5">
                {flowResult.max_flow}{' '}
                <span className="text-xs font-normal text-brand-text">veh / min</span>
              </div>
              <div className="text-[11px] text-brand-text-muted mt-0.5">
                City &rarr; Academic Dispersal
              </div>
            </div>

            <div className="p-3.5 bg-brand-card rounded-md border border-brand-border">
              <span className="text-[11px] text-brand-text-muted font-medium uppercase tracking-wider">
                Min-Cut Bottlenecks
              </span>
              <div className="text-2xl font-bold tracking-tight text-brand-danger mt-0.5">
                {flowResult.min_cut_edges.length}{' '}
                <span className="text-xs font-normal text-brand-text">critical roads</span>
              </div>
              <div className="text-[11px] text-brand-text-muted mt-0.5">
                Saturated segments at 100% capacity
              </div>
            </div>

            <div className="p-3.5 bg-brand-card rounded-md border border-brand-border">
              <span className="text-[11px] text-brand-text-muted font-medium uppercase tracking-wider">
                Algorithm Runtime
              </span>
              <div className="text-2xl font-bold tracking-tight text-brand-text mt-0.5 font-mono">
                {flowResult.elapsed_microseconds} µs
              </div>
              <div className="text-[11px] text-brand-text-muted mt-0.5">
                Sub-millisecond graph traversal
              </div>
            </div>

            <div className="p-3.5 bg-brand-card rounded-md border border-brand-border">
              <span className="text-[11px] text-brand-text-muted font-medium uppercase tracking-wider">
                Theorem Invariant
              </span>
              <div className="text-xs font-semibold text-emerald-600 mt-1 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 flex-shrink-0" />
                <span>Max-Flow == Min-Cut Capacity</span>
              </div>
              <div className="text-[11px] text-brand-text-muted mt-0.5">
                Mathematically verified
              </div>
            </div>
          </div>
        )}

        {/* Min-Cut Bottleneck Alert Banner */}
        {flowResult && flowResult.min_cut_edges.length > 0 && (
          <div className="p-3.5 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 rounded-md text-xs space-y-1.5">
            <div className="flex items-center space-x-1.5 text-brand-danger font-semibold text-xs">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>Congestion Bottleneck Alert (Minimum Cut Identified)</span>
            </div>
            <p className="text-brand-text leading-relaxed">
              Traffic arrival is currently constrained by the following road segments. Expanding
              these specific capacities will directly increase campus vehicle intake:
            </p>
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {flowResult.min_cut_edges.map((bn) => (
                <span
                  key={bn.id}
                  className="px-2 py-0.5 bg-brand-danger text-white font-medium rounded text-[11px]"
                >
                  {bn.source} &rarr; {bn.target} ({bn.capacity} veh/min)
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Visual Topological Network Graph */}
        <div className="bg-brand-card p-5 rounded-md border border-brand-border space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-brand-text flex items-center gap-2">
                <Network className="w-4 h-4 text-brand-primary" />
                <span>Campus Gate Topological Network Flow Graph</span>
              </h2>
              <p className="text-[11px] text-brand-text-muted mt-0.5">
                Directed graph connecting City access roads &rarr; Entry Gates &rarr; Junctions &rarr; Parking Bays &rarr; Academic Core
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-brand-text-muted">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-brand-primary inline-block"></span> Flowing
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block"></span> High Load (&gt;75%)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-brand-danger inline-block"></span> Min-Cut Bottleneck
              </span>
            </div>
          </div>

          <div className="overflow-x-auto bg-brand-surface rounded-md border border-brand-border p-3">
            <svg
              viewBox="0 0 760 310"
              className="w-full min-w-[680px] h-auto select-none"
              style={{ maxHeight: '380px' }}
            >
              <defs>
                <marker
                  id="arrow-normal"
                  viewBox="0 0 10 10"
                  refX="18"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563EB" />
                </marker>
                <marker
                  id="arrow-heavy"
                  viewBox="0 0 10 10"
                  refX="18"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#D97706" />
                </marker>
                <marker
                  id="arrow-bottleneck"
                  viewBox="0 0 10 10"
                  refX="18"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#DC2626" />
                </marker>
              </defs>

              {/* Render Directed Edges */}
              {flowResult.edges.map((edge) => {
                const u = NODE_POSITIONS[edge.source];
                const v = NODE_POSITIONS[edge.target];
                if (!u || !v) return null;

                const isBottleneck = edge.is_bottleneck;
                const isHeavy = edge.utilization_percent > 75;
                const strokeColor = isBottleneck ? '#DC2626' : isHeavy ? '#D97706' : '#2563EB';
                const markerId = isBottleneck
                  ? 'url(#arrow-bottleneck)'
                  : isHeavy
                  ? 'url(#arrow-heavy)'
                  : 'url(#arrow-normal)';

                // Calculate edge label position
                const mx = (u.x + v.x) / 2;
                const my = (u.y + v.y) / 2;

                return (
                  <g key={edge.id} className="transition-all duration-200">
                    <line
                      x1={u.x}
                      y1={u.y}
                      x2={v.x}
                      y2={v.y}
                      stroke={strokeColor}
                      strokeWidth={isBottleneck ? 3.5 : isHeavy ? 2.5 : 1.75}
                      strokeDasharray={isBottleneck ? '4, 3' : undefined}
                      markerEnd={markerId}
                      opacity={edge.flow === 0 ? 0.35 : 0.9}
                    />
                    {/* Edge Label Badge */}
                    <g transform={`translate(${mx}, ${my})`}>
                      <rect
                        x="-20"
                        y="-8"
                        width="40"
                        height="16"
                        rx="3"
                        fill={isBottleneck ? '#DC2626' : '#FFFFFF'}
                        stroke={strokeColor}
                        strokeWidth="1"
                      />
                      <text
                        x="0"
                        y="3"
                        textAnchor="middle"
                        fontSize="9"
                        fontFamily="monospace"
                        fontWeight="600"
                        fill={isBottleneck ? '#FFFFFF' : '#0F172A'}
                      >
                        {edge.flow}/{edge.capacity}
                      </text>
                    </g>
                  </g>
                );
              })}

              {/* Render Nodes */}
              {Object.entries(NODE_POSITIONS).map(([nodeId, pos]) => (
                <g key={nodeId} className="cursor-default">
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r="15"
                    fill={pos.color}
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                  />
                  <text
                    x={pos.x}
                    y={pos.y + 3.5}
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="9"
                    fontWeight="700"
                  >
                    {pos.label.charAt(0)}
                  </text>
                  <text
                    x={pos.x}
                    y={pos.y + 25}
                    textAnchor="middle"
                    className="text-brand-text font-semibold fill-current"
                    fontSize="10"
                    fontWeight="600"
                  >
                    {pos.label}
                  </text>
                  <text
                    x={pos.x}
                    y={pos.y + 36}
                    textAnchor="middle"
                    className="text-brand-text-muted fill-current opacity-70"
                    fontSize="8.5"
                  >
                    {pos.sub}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>

        {/* Visual Graph Edges & Utilization Grid */}
        <div className="bg-brand-card p-5 rounded-md border border-brand-border space-y-3.5">
          <h2 className="text-sm font-semibold text-brand-text">
            Campus Road Segments &amp; Capacity Utilization
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {flowResult?.edges.map((edge) => {
              const isBottleneck = edge.is_bottleneck;
              return (
                <div
                  key={edge.id}
                  className={`p-3 rounded-md border transition-all ${
                    isBottleneck
                      ? 'border-brand-danger bg-red-50/50 dark:bg-red-950/20'
                      : 'border-brand-border bg-brand-surface'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-brand-text text-xs">
                      {edge.source} &rarr; {edge.target}
                    </span>
                    <span
                      className={`font-mono text-xs font-semibold ${
                        isBottleneck ? 'text-brand-danger' : 'text-brand-text'
                      }`}
                    >
                      {edge.flow} / {edge.capacity} veh/m ({edge.utilization_percent}%)
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-brand-card rounded h-1.5 overflow-hidden border border-brand-border mt-1.5">
                    <div
                      className={`h-full rounded transition-all duration-200 ${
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
                    <span className="inline-block mt-1.5 text-[10px] font-semibold text-brand-danger uppercase">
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

