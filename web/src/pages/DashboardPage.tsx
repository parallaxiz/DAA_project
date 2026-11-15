import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Car,
  Users,
  Compass,
  ArrowRight,
  TrendingDown,
  Sparkles,
  MapPin,
  Clock,
  Coins,
  ShieldAlert,
} from 'lucide-react';
import { SEO } from '../components/common/SEO.js';
import { CampusMap } from '../components/map/CampusMap.js';
import { RouteMap } from '../components/map/RouteMap.js';
import { useAuth } from '../context/AuthContext.js';
import { PoolMatchingResponse } from '@campusconnect/shared/types';
import { trackEvent } from '../lib/analytics.js';

export const DashboardPage: React.FC = () => {
  const { user, profile, isDriver, isAdmin } = useAuth();
  const [matchResult, setMatchResult] = useState<PoolMatchingResponse | null>(null);
  const [matchingLoading, setMatchingLoading] = useState(false);
  const [poolsCount, setPoolsCount] = useState<number>(14);

  useEffect(() => {
    trackEvent('funnel_search', { user_id: user?.id, page: 'dashboard' });
  }, [user]);

  const runSmartMatching = async () => {
    setMatchingLoading(true);
    try {
      const res = await fetch('/api/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          driver_id: user?.id || '00000000-0000-0000-0000-000000000008',
          max_radius_km: 10.0,
          max_seats: 3,
          day_of_week: 1, // Monday
        }),
      });
      const data = await res.json();
      if (data.success) {
        setMatchResult(data);
      }
    } catch (err) {
      console.warn('Smart matching error:', err);
    } finally {
      setMatchingLoading(false);
    }
  };

  return (
    <>
      <SEO
        title="Live Commuter Dashboard | CampusConnect"
        description="Monitor real-time student carpools, live GPS locations across Pune, and trigger the DAA 5-stage automated matching pipeline for VIT Pune."
        canonicalPath="/dashboard"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Welcome Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-brand-border">
          <div>
            <span className="text-xs font-bold text-brand-primary uppercase tracking-wider">
              Real-Time Commuter Hub
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-text mt-1">
              Welcome back, {profile?.full_name || 'VIT Commuter'}
            </h1>
            <p className="text-xs text-brand-text-muted mt-1">
              Home Base: {profile?.home_label || 'Pune Metropolitan Area'} &bull; Role:{' '}
              <span className="font-semibold text-brand-text">
                {isDriver ? 'Vehicle Driver' : 'Commuter Rider'}
              </span>
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={runSmartMatching}
              disabled={matchingLoading}
              className="px-4 py-2.5 rounded-xl bg-brand-primary text-brand-text text-sm font-bold shadow hover:bg-brand-primary-hover transition-colors flex items-center space-x-2 min-h-[44px]"
            >
              <Sparkles className="w-4 h-4" />
              <span>{matchingLoading ? 'Optimizing Route...' : 'Run 5-Stage Matching'}</span>
            </button>
            {isDriver && (
              <Link
                to="/create-pool"
                className="px-4 py-2.5 rounded-xl bg-brand-card text-brand-text text-sm font-bold border border-brand-border hover:bg-brand-surface/40 transition-colors flex items-center space-x-2 min-h-[44px]"
              >
                <Car className="w-4 h-4 text-brand-primary" />
                <span>Create Pool</span>
              </Link>
            )}
          </div>
        </div>

        {/* Real-time KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 bg-brand-card rounded-2xl border border-brand-border shadow-sm">
            <div className="flex items-center justify-between text-brand-text-muted mb-2">
              <span className="text-xs font-semibold uppercase">Active Pools</span>
              <Car className="w-4 h-4 text-brand-primary" />
            </div>
            <div className="text-2xl font-extrabold text-brand-text">{poolsCount}</div>
            <div className="text-[11px] text-brand-text-muted mt-1">Open for booking today</div>
          </div>

          <div className="p-4 bg-brand-card rounded-2xl border border-brand-border shadow-sm">
            <div className="flex items-center justify-between text-brand-text-muted mb-2">
              <span className="text-xs font-semibold uppercase">Gate Congestion</span>
              <Clock className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="text-2xl font-extrabold text-emerald-600">Smooth</div>
            <div className="text-[11px] text-brand-text-muted mt-1">Gates 1 &amp; 2 at 64% flow</div>
          </div>

          <div className="p-4 bg-brand-card rounded-2xl border border-brand-border shadow-sm">
            <div className="flex items-center justify-between text-brand-text-muted mb-2">
              <span className="text-xs font-semibold uppercase">Simulated Savings</span>
              <Coins className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-2xl font-extrabold text-brand-text">₹ 4,850</div>
            <div className="text-[11px] text-brand-text-muted mt-1">Shared fuel costs this month</div>
          </div>

          <div className="p-4 bg-brand-card rounded-2xl border border-brand-border shadow-sm">
            <div className="flex items-center justify-between text-brand-text-muted mb-2">
              <span className="text-xs font-semibold uppercase">CO₂ Abated</span>
              <TrendingDown className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="text-2xl font-extrabold text-brand-text">142 kg</div>
            <div className="text-[11px] text-brand-text-muted mt-1">From vehicular pooling</div>
          </div>
        </div>

        {/* Automated Matching Pipeline Results (When Triggered) */}
        {matchResult && (
          <div className="p-6 bg-brand-card rounded-2xl border-2 border-brand-primary shadow-xl animate-in fade-in space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-brand-border pb-4">
              <div>
                <span className="bg-brand-primary text-brand-text text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded">
                  Pipeline Complete
                </span>
                <h2 className="text-lg font-bold text-brand-text mt-1">
                  Optimal Carpool Recommendation (5 DAA Algorithms)
                </h2>
              </div>
              <div className="text-xs font-mono bg-brand-surface/40 px-3 py-1.5 rounded-lg text-brand-text">
                Nearby: {matchResult.metrics.nearby_candidates_found} &bull; Route Compute:{' '}
                {matchResult.metrics.route_computation_ms}ms
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Recommended Route Map */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-brand-text mb-2">
                  Sequenced Pickup Route (Held-Karp DP / 2-Opt)
                </h3>
                <RouteMap waypoints={matchResult.recommended_pool.route_waypoints} height="320px" />
                <div className="mt-2 flex items-center justify-between text-xs text-brand-text-muted">
                  <span>
                    Total Route Distance:{' '}
                    <strong>{matchResult.recommended_pool.total_route_distance_km} km</strong>
                  </span>
                  <span>
                    Departure Time:{' '}
                    <strong>{matchResult.recommended_pool.departure_time}</strong>
                  </span>
                </div>
              </div>

              {/* Matched Riders & Knapsack DP Cost Allocation */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-brand-text">
                  Matched Riders &amp; Fair DP Cost Allocation
                </h3>

                <div className="space-y-2">
                  {matchResult.recommended_pool.riders.map((r, idx) => (
                    <div
                      key={r.profile.id}
                      className="p-3 bg-brand-surface/30 rounded-xl border border-brand-border flex items-center justify-between"
                    >
                      <div className="flex items-center space-x-3">
                        <span className="w-6 h-6 rounded-full bg-brand-primary text-brand-text font-bold text-xs flex items-center justify-center">
                          {r.pickup_order}
                        </span>
                        <div>
                          <div className="font-bold text-sm text-brand-text">
                            {r.profile.full_name}
                          </div>
                          <div className="text-xs text-brand-text-muted">
                            {r.profile.department} &bull; Detour: {r.detour_km} km
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-sm text-brand-text">
                          ₹ {r.cost_share_inr}
                        </div>
                        <div className="text-[10px] text-brand-text-muted">Simulated Share</div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="p-3 bg-brand-background rounded-xl border border-brand-border flex items-center justify-between text-xs">
                  <span className="text-brand-text-muted">Total Estimated Fuel Share:</span>
                  <span className="font-extrabold text-brand-text text-sm">
                    ₹ {matchResult.recommended_pool.total_cost_inr} (Simulated)
                  </span>
                </div>

                <p className="text-[11px] text-brand-text-muted italic">
                  Fair quotas computed via Hare-Niemeyer dynamic programming with zero rounding
                  drift. Strictly simulated for university demonstration.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Live Pune Commuter Map */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold text-brand-text">
              Live Commuter Corridors &amp; Campus Dispersal
            </h2>
            <Link
              to="/traffic"
              className="text-xs font-semibold text-brand-primary hover:underline flex items-center space-x-1"
            >
              <span>View Gate Flow Network</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <CampusMap height="500px" />
        </div>
      </div>
    </>
  );
};

export default DashboardPage;

