import React, { useState, useEffect, useMemo } from 'react';
import { Search, MapPin, Clock, Car, Check, AlertCircle } from 'lucide-react';
import { SEO } from '../components/common/SEO.js';
import { MapPicker, PickedPoint } from '../components/map/MapPicker.js';
import { useAuth } from '../context/AuthContext.js';
import { trackEvent } from '../lib/analytics.js';
import { corridorMetricsKm, haversineDistanceKm } from '@campusconnect/shared/algorithms';

interface PoolItem {
  id: string;
  driver_id: string;
  status: string;
  departure_time: string;
  seats_available: number;
  driver?: {
    full_name: string;
    department: string;
    home_label?: string;
  };
  vehicle?: {
    model: string;
    reg_number: string;
    fuel_type: string;
  };
  waypoints: Array<{
    stop_order: number;
    label: string;
    lat: number;
    lng: number;
  }>;
  route_distance_km?: number;
  estimated_total_cost_inr?: number;
  estimated_rider_share_inr?: number;
}

const SUBURB_KEYWORDS: Record<string, string[]> = {
  Kondhwa: ['kondhwa', 'bibwewadi', 'nibm', 'iskcon'],
  Katraj: ['katraj', 'dhankawadi', 'satara road', 'bharati'],
  Kothrud: ['kothrud', 'paud road', 'karve nagar', 'karve statue'],
  'Karve Nagar': ['karve nagar', 'hingne', 'rajaram bridge', 'kothrud'],
  Wanowrie: ['wanowrie', 'fatima nagar', 'srpf', 'salunke'],
  Hinjewadi: ['hinjewadi', 'aundh', 'wakad'],
  Kharadi: ['kharadi', 'eon', 'lullanagar'],
  Hadapsar: ['hadapsar', 'magarpatta', 'gadital', 'wanowrie'],
  Baner: ['baner', 'bavdhan', 'high street'],
  Viman: ['viman', 'camp', 'mg road', 'symbiosis'],
};

function getPoolClosestDistanceKm(pool: PoolItem, pickup: PickedPoint): number | null {
  if (!pool.waypoints || pool.waypoints.length === 0) return null;
  let minKm = Infinity;
  for (let i = 0; i < pool.waypoints.length; i++) {
    const wp = pool.waypoints[i];
    const dPt = haversineDistanceKm(pickup.lat, pickup.lng, wp.lat, wp.lng);
    if (dPt < minKm) minKm = dPt;
    if (i < pool.waypoints.length - 1) {
      const next = pool.waypoints[i + 1];
      const seg = corridorMetricsKm(pickup.lat, pickup.lng, wp.lat, wp.lng, next.lat, next.lng);
      if (seg.perpendicular_km < minKm) minKm = seg.perpendicular_km;
    }
  }
  return Number.isFinite(minKm) ? Number(minKm.toFixed(1)) : null;
}

export const FindPoolPage: React.FC = () => {
  const { user, profile, getAuthHeaders } = useAuth();
  const [pools, setPools] = useState<PoolItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSuburb, setSelectedSuburb] = useState('all');
  const [bookingSuccess, setBookingSuccess] = useState<string | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [showPickupMap, setShowPickupMap] = useState(true);
  const [hasCustomPickup, setHasCustomPickup] = useState(false);
  const [pickupPoint, setPickupPoint] = useState<PickedPoint>({
    lat: profile?.home_lat ? Number(profile.home_lat) : 18.4576,
    lng: profile?.home_lng ? Number(profile.home_lng) : 73.8716,
    label: profile?.home_label || 'My Pickup Pin',
  });

  useEffect(() => {
    if (profile && !hasCustomPickup && profile.home_lat && profile.home_lng) {
      setPickupPoint({
        lat: Number(profile.home_lat),
        lng: Number(profile.home_lng),
        label: profile.home_label || 'Saved Home Pickup',
      });
    }
  }, [profile, hasCustomPickup]);

  useEffect(() => {
    fetchPools();
  }, []);

  const fetchPools = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/pools');
      const data = await res.json();
      if (data.success && data.pools) {
        setPools(data.pools);
      }
    } catch (err) {
      console.warn('Failed to fetch pools:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRequestSeat = async (pool: PoolItem) => {
    setBookingSuccess(null);
    setBookingError(null);

    trackEvent('funnel_request_seat', { pool_id: pool.id, user_id: user?.id });

    try {
      const authHeaders = await getAuthHeaders();
      const res = await fetch(`/api/pools/${pool.id}/join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({
          pickup_lat: pickupPoint.lat,
          pickup_lng: pickupPoint.lng,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setBookingSuccess(
          `Seat request sent to ${pool.driver?.full_name || 'Driver'} with pickup pin (${pickupPoint.lat.toFixed(4)}, ${pickupPoint.lng.toFixed(4)})!`
        );
        trackEvent('funnel_accepted', { pool_id: pool.id });
      } else {
        setBookingError(data.error || 'Could not request seat');
      }
    } catch (err: any) {
      setBookingError(err.message || 'Network error requesting seat');
    }
  };

  const filteredPools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return pools
      .filter((p) => {
        const searchable = [
          p.driver?.full_name || '',
          p.driver?.department || '',
          p.driver?.home_label || '',
          ...(p.waypoints || []).map((w) => w.label),
        ]
          .join(' ')
          .toLowerCase();

        const matchSearch = !q || searchable.includes(q);

        const keywords =
          selectedSuburb === 'all'
            ? []
            : SUBURB_KEYWORDS[selectedSuburb] || [selectedSuburb.toLowerCase()];

        const matchSuburb =
          selectedSuburb === 'all' || keywords.some((kw) => searchable.includes(kw));

        return matchSearch && matchSuburb;
      })
      .map((pool) => ({
        pool,
        distanceToRouteKm: getPoolClosestDistanceKm(pool, pickupPoint),
      }))
      .sort((a, b) => (a.distanceToRouteKm ?? 999) - (b.distanceToRouteKm ?? 999));
  }, [pools, searchQuery, selectedSuburb, pickupPoint]);

  return (
    <>
      <SEO
        title="Find a Carpool | CampusConnect"
        description="Search active student carpools departing from Kothrud, Hinjewadi, Kharadi, Hadapsar, Baner, and Kondhwa to VIT Pune campus with simulated fare split."
        canonicalPath="/find-pool"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="text-xs font-semibold text-brand-primary uppercase tracking-wider">
              Ride Directory
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-brand-text mt-0.5">
              Find an Open Campus Carpool
            </h1>
            <p className="text-xs text-brand-text-muted mt-0.5 max-w-2xl">
              Pin your exact pickup spot on the map to rank carpools passing closest to your
              route, then request a seat with automated DP cost calculation.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowPickupMap((v) => !v)}
            className="px-3 py-2 rounded-md border border-brand-border bg-brand-card hover:bg-brand-surface text-xs font-medium text-brand-text flex items-center space-x-1.5 self-start min-h-[40px]"
          >
            <MapPin className="w-3.5 h-3.5 text-brand-primary" />
            <span>{showPickupMap ? 'Hide Pickup Map' : 'Pin Pickup Location'}</span>
          </button>
        </div>

        {/* Click-on-map Pickup Pin Picker */}
        {showPickupMap && (
          <div className="p-4 bg-brand-card rounded-md border border-brand-border space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-brand-text uppercase tracking-wider flex items-center space-x-1.5">
                <MapPin className="w-3.5 h-3.5 text-brand-primary" />
                <span>Your Pickup Location Pin</span>
              </h2>
              <span className="text-[11px] font-mono text-brand-text-muted">
                {pickupPoint.lat.toFixed(4)}, {pickupPoint.lng.toFixed(4)}
              </span>
            </div>
            <MapPicker
              mode="single"
              value={pickupPoint}
              onChange={(pt) => {
                setHasCustomPickup(true);
                setPickupPoint(pt);
              }}
              markerLabel="PICKUP"
              markerColor="#D5E8E6"
              height="240px"
              hintText="Click anywhere on the map to move your pickup pin. Pools below automatically sort by closest corridor pass."
            />
          </div>
        )}

        {/* Feedback alerts */}
        {bookingSuccess && (
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-md text-emerald-800 dark:text-emerald-300 text-xs flex items-center space-x-2">
            <Check className="w-4 h-4 flex-shrink-0 text-emerald-600" />
            <span>{bookingSuccess}</span>
          </div>
        )}
        {bookingError && (
          <div className="p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-md text-red-800 dark:text-red-300 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-600" />
            <span>{bookingError}</span>
          </div>
        )}

        {/* Search & Filter Bar */}
        <div className="p-3 bg-brand-card rounded-md border border-brand-border flex flex-col md:flex-row gap-3">
          <div className="flex-1 relative">
            <Search className="w-4 h-4 text-brand-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by driver name, department, or pickup stop..."
              className="w-full pl-9 pr-3 py-2 rounded-md border border-brand-border bg-brand-background text-brand-text text-xs focus:ring-1 focus:ring-brand-primary min-h-[44px]"
            />
          </div>

          <div className="w-full md:w-56">
            <select
              value={selectedSuburb}
              onChange={(e) => setSelectedSuburb(e.target.value)}
              className="w-full px-3 py-2 rounded-md border border-brand-border bg-brand-background text-brand-text text-xs focus:ring-1 focus:ring-brand-primary min-h-[44px]"
              aria-label="Filter by Suburb"
            >
              <option value="all">All Pune Suburbs ({pools.length})</option>
              <option value="Kondhwa">Kondhwa / Bibwewadi</option>
              <option value="Katraj">Katraj / Dhankawadi</option>
              <option value="Kothrud">Kothrud / Paud Road</option>
              <option value="Karve Nagar">Karve Nagar / Sinhagad Rd</option>
              <option value="Wanowrie">Wanowrie / Fatima Nagar</option>
              <option value="Hinjewadi">Hinjewadi Phase 1</option>
              <option value="Kharadi">Kharadi / EON Park</option>
              <option value="Hadapsar">Hadapsar / Magarpatta</option>
              <option value="Baner">Baner / High Street</option>
              <option value="Viman">Viman Nagar / Camp</option>
            </select>
          </div>
        </div>

        {/* Carpools Grid */}
        {loading ? (
          <div className="py-16 text-center space-y-2.5">
            <div className="w-7 h-7 border-2 border-brand-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-xs text-brand-text-muted">Loading available carpools...</p>
          </div>
        ) : filteredPools.length === 0 ? (
          <div className="py-16 text-center bg-brand-card rounded-md border border-brand-border p-6">
            <Car className="w-10 h-10 text-brand-text-muted mx-auto mb-2 opacity-50" />
            <h3 className="text-sm font-semibold text-brand-text">No Matching Carpools Found</h3>
            <p className="text-xs text-brand-text-muted mt-1 max-w-md mx-auto">
              No open carpools match your current search query. Try broadening your filter or create
              a carpool if you are driving.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPools.map(({ pool, distanceToRouteKm }) => (
              <div
                key={pool.id}
                className="bg-brand-card rounded-md border border-brand-border hover:border-brand-primary/40 transition-colors p-4 flex flex-col justify-between space-y-3.5"
              >
                <div>
                  {/* Driver Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-sm text-brand-text">
                        {pool.driver?.full_name || 'Driver'}
                      </h3>
                      <p className="text-[11px] text-brand-text-muted">
                        {pool.driver?.department || 'Engineering'} &bull;{' '}
                        {pool.driver?.home_label || 'Pune'}
                      </p>
                    </div>
                    <span className="bg-brand-surface text-brand-text text-[11px] font-medium px-2 py-0.5 rounded border border-brand-border whitespace-nowrap">
                      {pool.seats_available} seats left
                    </span>
                  </div>

                  {distanceToRouteKm !== null && (
                    <div className="mt-2 inline-flex items-center space-x-1 text-[11px] font-medium px-2 py-0.5 rounded bg-brand-primary/15 text-brand-text border border-brand-primary/30">
                      <MapPin className="w-3 h-3 text-brand-primary" />
                      <span>Passes {distanceToRouteKm} km from your pin</span>
                    </div>
                  )}

                  {/* Vehicle details if available */}
                  {pool.vehicle && (
                    <div className="mt-2.5 flex items-center space-x-2 text-[11px] text-brand-text-muted bg-brand-surface px-2.5 py-1 rounded border border-brand-border">
                      <Car className="w-3 h-3 text-brand-text-muted flex-shrink-0" />
                      <span>
                        {pool.vehicle.model} ({pool.vehicle.fuel_type.toUpperCase()}) &bull;{' '}
                        {pool.vehicle.reg_number}
                      </span>
                    </div>
                  )}

                  {/* Route Waypoints list */}
                  <div className="mt-3 space-y-1.5">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-brand-text-muted block">
                      Pickup Stops
                    </span>
                    <div className="space-y-1 border-l-2 border-brand-primary/40 pl-2.5 ml-1 text-xs">
                      {pool.waypoints.map((wp) => (
                        <div key={wp.stop_order} className="flex items-center space-x-1.5 text-brand-text">
                          <span className="w-1 h-1 rounded-full bg-brand-primary flex-shrink-0"></span>
                          <span className="text-xs">{wp.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-brand-border flex items-center justify-between">
                  <div className="text-xs">
                    <div className="flex items-center space-x-1 text-brand-text-muted text-[11px]">
                      <Clock className="w-3 h-3" />
                      <span>{new Date(pool.departure_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <div className="text-[11px] font-medium text-brand-text mt-0.5">
                      {pool.estimated_rider_share_inr
                        ? `Est. DP Share: ₹ ${pool.estimated_rider_share_inr}`
                        : 'Simulated fare split'}
                      {pool.route_distance_km ? ` • ${pool.route_distance_km} km` : ''}
                    </div>
                    <div className="text-[10px] text-brand-text-muted italic">
                      Simulated, no money moves
                    </div>
                  </div>

                  <button
                    onClick={() => handleRequestSeat(pool)}
                    disabled={pool.seats_available <= 0}
                    className="px-3 py-1.5 bg-brand-primary text-white text-xs font-medium rounded-md hover:bg-brand-primary-hover disabled:opacity-40 transition-colors min-h-[44px]"
                  >
                    Request Seat
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
};

export default FindPoolPage;
