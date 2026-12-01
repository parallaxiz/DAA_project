import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Car,
  ArrowRight,
  TrendingDown,
  Zap,
  MapPin,
  Clock,
  Coins,
  Navigation,
} from 'lucide-react';
import { SEO } from '../components/common/SEO.js';
import { CampusMap } from '../components/map/CampusMap.js';
import { RouteMap } from '../components/map/RouteMap.js';
import { MapPicker, PickedPoint } from '../components/map/MapPicker.js';
import { useAuth } from '../context/AuthContext.js';
import { PoolMatchingResponse } from '@campusconnect/shared/types';
import { trackEvent } from '../lib/analytics.js';

export const DashboardPage: React.FC = () => {
  const { user, profile, isDriver } = useAuth();
  const navigate = useNavigate();
  const [matchResult, setMatchResult] = useState<PoolMatchingResponse | null>(null);
  const [matchingLoading, setMatchingLoading] = useState(false);
  const [poolsCount] = useState<number>(14);
  const [showOriginPicker, setShowOriginPicker] = useState(false);
  const [corridorDetourKm, setCorridorDetourKm] = useState<number>(4.5);
  const [driverOrigin, setDriverOrigin] = useState<PickedPoint>({
    lat: profile?.home_lat ? Number(profile.home_lat) : 18.5074,
    lng: profile?.home_lng ? Number(profile.home_lng) : 73.8077,
    label: profile?.home_label || 'Paud Road, Kothrud',
  });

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
          origin_lat: driverOrigin.lat,
          origin_lng: driverOrigin.lng,
          origin_label: driverOrigin.label || 'Chosen Start',
          matching_mode: 'corridor',
          corridor_max_detour_km: corridorDetourKm,
          max_radius_km: 12.0,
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

  const handlePublishMatchedPool = () => {
    if (!matchResult) return;
    const waypoints = matchResult.recommended_pool.route_waypoints.map((pt, idx) => ({
      label: pt.label || `Stop ${idx + 1}`,
      lat: pt.lat,
      lng: pt.lng,
      stop_order: idx + 1,
    }));
    navigate('/create-pool', {
      state: {
        prefillPool: {
          waypoints,
          seats_available: Math.max(1, matchResult.recommended_pool.riders.length),
        },
      },
    });
  };

  return (
    <>
      <SEO
        title="Live Commuter Dashboard | CampusConnect"
        description="Monitor real-time student carpools, live GPS locations across Pune, and trigger the DAA 5-stage automated matching pipeline for VIT Pune."
        canonicalPath="/dashboard"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Welcome Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-brand-border">
          <div>
            <span className="text-xs font-semibold text-brand-primary uppercase tracking-wider">
              Commuter Overview
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-brand-text mt-0.5">
              Welcome back, {profile?.full_name || 'VIT Commuter'}
            </h1>
            <p className="text-xs text-brand-text-muted mt-0.5">
              Start: {driverOrigin.label || profile?.home_label || 'Pune Metropolitan Area'} &bull; Role:{' '}
              <span className="font-medium text-brand-text">
                {isDriver ? 'Vehicle Driver' : 'Commuter Rider'}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowOriginPicker((v) => !v)}
              className="px-3 py-2 rounded-md bg-brand-card text-brand-text text-xs font-medium border border-brand-border hover:bg-brand-surface transition-colors flex items-center space-x-1.5 min-h-[44px]"
            >
              <Navigation className="w-3.5 h-3.5 text-brand-primary" />
              <span>{showOriginPicker ? 'Hide Start Picker' : 'Pick Start Location'}</span>
            </button>
            <button
              onClick={runSmartMatching}
              disabled={matchingLoading}
              className="px-3.5 py-2 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-primary-hover transition-colors flex items-center space-x-1.5 min-h-[44px]"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{matchingLoading ? 'Computing Corridor...' : 'Match Peers On The Way'}</span>
            </button>
            {isDriver && (
              <Link
                to="/create-pool"
                className="px-3.5 py-2 rounded-md bg-brand-card text-brand-text text-xs font-medium border border-brand-border hover:bg-brand-surface transition-colors flex items-center space-x-1.5 min-h-[44px]"
              >
                <Car className="w-3.5 h-3.5 text-brand-text-muted" />
                <span>Create Pool</span>
              </Link>
            )}
          </div>
        </div>

        {/* Interactive Driver Start & Corridor Selector */}
        {showOriginPicker && (
          <div className="p-4 bg-brand-card rounded-md border border-brand-border space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-xs font-semibold text-brand-text uppercase tracking-wider flex items-center space-x-1.5">
                  <MapPin className="w-3.5 h-3.5 text-brand-primary" />
                  <span>Choose Starting Point &amp; On-The-Way Corridor</span>
                </h2>
                <p className="text-[11px] text-brand-text-muted">
                  Click anywhere on the map to move your start pin. Matching scans commuters along
                  the dashed corridor to VIT Pune.
                </p>
              </div>
              <div className="flex items-center space-x-2 text-xs">
                <label htmlFor="detour_select" className="text-brand-text-muted font-medium">
                  Max Corridor Detour:
                </label>
                <select
                  id="detour_select"
                  value={corridorDetourKm}
                  onChange={(e) => setCorridorDetourKm(Number(e.target.value))}
                  className="px-2 py-1 rounded border border-brand-border bg-brand-background text-brand-text text-xs min-h-[34px]"
                >
                  <option value={2.5}>2.5 km (Tight Corridor)</option>
                  <option value={4.5}>4.5 km (Balanced)</option>
                  <option value={7.5}>7.5 km (Wide Suburbs)</option>
                </select>
              </div>
            </div>
            <MapPicker
              mode="single"
              value={driverOrigin}
              onChange={setDriverOrigin}
              showRouteToCampus={true}
              markerLabel="START"
              height="260px"
            />
          </div>
        )}

        {/* Real-time KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="p-3.5 bg-brand-card rounded-md border border-brand-border">
            <div className="flex items-center justify-between text-brand-text-muted mb-1.5">
              <span className="text-[11px] font-medium uppercase tracking-wider">Active Pools</span>
              <Car className="w-3.5 h-3.5 text-brand-primary" />
            </div>
            <div className="text-xl font-bold tracking-tight text-brand-text">{poolsCount}</div>
            <div className="text-[11px] text-brand-text-muted mt-0.5">Open for booking today</div>
          </div>

          <div className="p-3.5 bg-brand-card rounded-md border border-brand-border">
            <div className="flex items-center justify-between text-brand-text-muted mb-1.5">
              <span className="text-[11px] font-medium uppercase tracking-wider">Gate Congestion</span>
              <Clock className="w-3.5 h-3.5 text-emerald-600" />
            </div>
            <div className="text-xl font-bold tracking-tight text-emerald-600">Smooth</div>
            <div className="text-[11px] text-brand-text-muted mt-0.5">Gates 1 &amp; 2 at 64% flow</div>
          </div>

          <div className="p-3.5 bg-brand-card rounded-md border border-brand-border">
            <div className="flex items-center justify-between text-brand-text-muted mb-1.5">
              <span className="text-[11px] font-medium uppercase tracking-wider">Simulated Savings</span>
              <Coins className="w-3.5 h-3.5 text-brand-primary" />
            </div>
            <div className="text-xl font-bold tracking-tight text-brand-text">₹ 4,850</div>
            <div className="text-[11px] text-brand-text-muted mt-0.5">Shared fuel costs this month</div>
          </div>

          <div className="p-3.5 bg-brand-card rounded-md border border-brand-border">
            <div className="flex items-center justify-between text-brand-text-muted mb-1.5">
              <span className="text-[11px] font-medium uppercase tracking-wider">CO₂ Abated</span>
              <TrendingDown className="w-3.5 h-3.5 text-emerald-600" />
            </div>
            <div className="text-xl font-bold tracking-tight text-brand-text">142 kg</div>
            <div className="text-[11px] text-brand-text-muted mt-0.5">From vehicular pooling</div>
          </div>
        </div>

        {/* Automated Matching Pipeline Results (When Triggered) */}
        {matchResult && (
          <div className="p-5 bg-brand-card rounded-md border border-brand-primary/40 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-brand-border pb-3">
              <div>
                <span className="bg-brand-primary/10 text-brand-primary border border-brand-primary/20 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded">
                  Pipeline Complete
                </span>
                <h2 className="text-base font-semibold text-brand-text mt-1">
                  Optimal Carpool Recommendation (5 DAA Algorithms)
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <div className="text-[11px] font-mono bg-brand-surface px-2.5 py-1 rounded border border-brand-border text-brand-text-muted">
                  Corridor: {matchResult.metrics.corridor_candidates_found ?? matchResult.metrics.nearby_candidates_found} &bull; Compute:{' '}
                  {matchResult.metrics.route_computation_ms}ms
                </div>
                {isDriver && (
                  <button
                    type="button"
                    onClick={handlePublishMatchedPool}
                    className="px-3 py-1.5 rounded-md bg-brand-primary text-white text-xs font-medium hover:bg-brand-primary-hover transition-colors flex items-center space-x-1 min-h-[34px]"
                  >
                    <Car className="w-3.5 h-3.5" />
                    <span>Publish This Route</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Recommended Route Map */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-text mb-2">
                  Sequenced Pickup Route (Held-Karp DP / 2-Opt)
                </h3>
                <div className="rounded-md border border-brand-border overflow-hidden">
                  <RouteMap waypoints={matchResult.recommended_pool.route_waypoints} height="300px" />
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-brand-text-muted">
                  <span>
                    Total Route Distance:{' '}
                    <strong className="text-brand-text">{matchResult.recommended_pool.total_route_distance_km} km</strong>
                  </span>
                  <span>
                    Departure Time:{' '}
                    <strong className="text-brand-text">{matchResult.recommended_pool.departure_time}</strong>
                  </span>
                </div>
              </div>

              {/* Matched Riders & Knapsack DP Cost Allocation */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-text">
                  Matched Riders Along Way &amp; Fair DP Split
                </h3>

                <div className="space-y-2">
                  {matchResult.recommended_pool.riders.map((r) => (
                    <div
                      key={r.profile.id}
                      className="p-2.5 bg-brand-surface rounded-md border border-brand-border flex items-center justify-between"
                    >
                      <div className="flex items-center space-x-2.5">
                        <span className="w-5 h-5 rounded-full bg-brand-primary text-white font-medium text-xs flex items-center justify-center">
                          {r.pickup_order}
                        </span>
                        <div>
                          <div className="font-semibold text-xs text-brand-text">
                            {r.profile.full_name}
                          </div>
                          <div className="text-[11px] text-brand-text-muted">
                            {r.profile.department} &bull;{' '}
                            {r.perpendicular_km !== undefined
                              ? `${r.perpendicular_km} km off route (${r.along_route_pct}% along)`
                              : `Detour: ${r.detour_km} km`}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold text-xs text-brand-text">
                          ₹ {r.cost_share_inr}
                        </div>
                        <div className="text-[10px] text-brand-text-muted">Simulated Share</div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="p-2.5 bg-brand-surface/60 rounded-md border border-brand-border flex items-center justify-between text-xs">
                  <span className="text-brand-text-muted">Total Estimated Fuel Share:</span>
                  <span className="font-semibold text-brand-text text-xs">
                    ₹ {matchResult.recommended_pool.total_cost_inr} (Simulated)
                  </span>
                </div>

                <p className="text-[11px] text-brand-text-muted">
                  Fair quotas computed via Hare-Niemeyer dynamic programming with zero rounding
                  drift. Strictly simulated for university demonstration.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Live Pune Commuter Map */}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-base font-semibold text-brand-text">
              Commuter Corridors &amp; Campus Dispersal
            </h2>
            <Link
              to="/traffic"
              className="text-xs font-medium text-brand-primary hover:underline flex items-center space-x-1"
            >
              <span>View Gate Flow Network</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="rounded-md border border-brand-border overflow-hidden bg-brand-card">
            <CampusMap height="480px" />
          </div>
        </div>
      </div>
    </>
  );
};

export default DashboardPage;

