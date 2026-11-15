import React, { useState, useEffect } from 'react';
import { Search, MapPin, Clock, Users, Car, Check, AlertCircle } from 'lucide-react';
import { SEO } from '../components/common/SEO.js';
import { useAuth } from '../context/AuthContext.js';
import { trackEvent } from '../lib/analytics.js';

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
}

export const FindPoolPage: React.FC = () => {
  const { user } = useAuth();
  const [pools, setPools] = useState<PoolItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSuburb, setSelectedSuburb] = useState('all');
  const [bookingSuccess, setBookingSuccess] = useState<string | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);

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
      const res = await fetch(`/api/pools/${pool.id}/join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('campusconnect_token') || 'demo-rider-token'}`,
        },
        body: JSON.stringify({
          pickup_lat: pool.waypoints[0]?.lat || 18.5074,
          pickup_lng: pool.waypoints[0]?.lng || 73.8077,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setBookingSuccess(`Seat request sent to ${pool.driver?.full_name || 'Driver'}!`);
        trackEvent('funnel_accepted', { pool_id: pool.id });
      } else {
        setBookingError(data.error || 'Could not request seat');
      }
    } catch (err: any) {
      setBookingError(err.message || 'Network error requesting seat');
    }
  };

  const filteredPools = pools.filter((p) => {
    const q = searchQuery.toLowerCase();
    const matchSearch =
      !q ||
      p.driver?.full_name?.toLowerCase().includes(q) ||
      p.driver?.department?.toLowerCase().includes(q) ||
      p.waypoints.some((w) => w.label.toLowerCase().includes(q));

    const matchSuburb =
      selectedSuburb === 'all' ||
      p.driver?.home_label?.toLowerCase().includes(selectedSuburb.toLowerCase()) ||
      p.waypoints.some((w) => w.label.toLowerCase().includes(selectedSuburb.toLowerCase()));

    return matchSearch && matchSuburb;
  });

  return (
    <>
      <SEO
        title="Find a Carpool | CampusConnect"
        description="Search active student carpools departing from Kothrud, Hinjewadi, Kharadi, Hadapsar, Baner, and Kondhwa to VIT Pune campus with simulated fare split."
        canonicalPath="/find-pool"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div>
          <span className="text-xs font-bold text-brand-primary uppercase tracking-wider">
            Commuter Search
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-text mt-1">
            Find an Open Campus Carpool
          </h1>
          <p className="text-xs text-brand-text-muted mt-1 max-w-2xl">
            Browse active carpools created by verified VIT Pune student and faculty drivers.
            Reserve an empty seat with automated DP cost calculation.
          </p>
        </div>

        {/* Feedback alerts */}
        {bookingSuccess && (
          <div className="p-4 bg-emerald-100 dark:bg-emerald-950/40 border border-emerald-400 rounded-xl text-emerald-800 dark:text-emerald-300 text-sm flex items-center space-x-2 animate-in fade-in">
            <Check className="w-5 h-5 flex-shrink-0" />
            <span>{bookingSuccess}</span>
          </div>
        )}
        {bookingError && (
          <div className="p-4 bg-brand-danger/15 border border-brand-danger rounded-xl text-brand-danger text-sm flex items-center space-x-2 animate-in fade-in">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span>{bookingError}</span>
          </div>
        )}

        {/* Search & Filter Bar */}
        <div className="p-4 bg-brand-card rounded-2xl border border-brand-border shadow-sm flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="w-5 h-5 text-brand-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by driver name, department, or pickup stop..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-brand-border bg-brand-background text-brand-text text-sm focus:ring-2 focus:ring-brand-primary min-h-[44px]"
            />
          </div>

          <div className="w-full md:w-64">
            <select
              value={selectedSuburb}
              onChange={(e) => setSelectedSuburb(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-brand-border bg-brand-background text-brand-text text-sm focus:ring-2 focus:ring-brand-primary min-h-[44px]"
              aria-label="Filter by Suburb"
            >
              <option value="all">All Pune Suburbs</option>
              <option value="Kondhwa">Kondhwa / Bibwewadi</option>
              <option value="Kothrud">Kothrud / Paud Road</option>
              <option value="Hinjewadi">Hinjewadi Phase 1</option>
              <option value="Kharadi">Kharadi / EON Park</option>
              <option value="Hadapsar">Hadapsar / Magarpatta</option>
              <option value="Baner">Baner / High Street</option>
              <option value="Viman">Viman Nagar</option>
            </select>
          </div>
        </div>

        {/* Carpools Grid */}
        {loading ? (
          <div className="py-20 text-center space-y-3">
            <div className="w-10 h-10 border-4 border-brand-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-sm font-semibold text-brand-text-muted">Loading available carpools...</p>
          </div>
        ) : filteredPools.length === 0 ? (
          <div className="py-20 text-center bg-brand-card rounded-2xl border border-brand-border p-8">
            <Car className="w-12 h-12 text-brand-primary mx-auto mb-3 opacity-60" />
            <h3 className="text-base font-bold text-brand-text">No Matching Carpools Found</h3>
            <p className="text-xs text-brand-text-muted mt-1 max-w-md mx-auto">
              No open carpools match your current search query. Try broadening your filter or create
              a carpool if you are driving.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPools.map((pool) => (
              <div
                key={pool.id}
                className="bg-brand-card rounded-2xl border border-brand-border shadow-sm hover:shadow-md transition-shadow p-6 flex flex-col justify-between space-y-4"
              >
                <div>
                  {/* Driver Header */}
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-bold text-base text-brand-text">
                        {pool.driver?.full_name || 'Driver'}
                      </h3>
                      <p className="text-xs text-brand-text-muted">
                        {pool.driver?.department || 'Engineering'} &bull;{' '}
                        {pool.driver?.home_label || 'Pune'}
                      </p>
                    </div>
                    <span className="bg-brand-surface text-brand-text text-xs font-bold px-2 py-1 rounded-lg">
                      {pool.seats_available} seats left
                    </span>
                  </div>

                  {/* Vehicle details if available */}
                  {pool.vehicle && (
                    <div className="mt-3 flex items-center space-x-2 text-xs text-brand-text-muted bg-brand-surface/30 px-3 py-1.5 rounded-lg border border-brand-border">
                      <Car className="w-3.5 h-3.5 text-brand-primary flex-shrink-0" />
                      <span>
                        {pool.vehicle.model} ({pool.vehicle.fuel_type.toUpperCase()}) &bull;{' '}
                        {pool.vehicle.reg_number}
                      </span>
                    </div>
                  )}

                  {/* Route Waypoints list */}
                  <div className="mt-4 space-y-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-brand-text-muted block">
                      Pickup Route Stops
                    </span>
                    <div className="space-y-1.5 border-l-2 border-brand-primary/40 pl-3 ml-1 text-xs">
                      {pool.waypoints.map((wp) => (
                        <div key={wp.stop_order} className="flex items-center space-x-2 text-brand-text">
                          <span className="w-1.5 h-1.5 rounded-full bg-brand-primary flex-shrink-0"></span>
                          <span>{wp.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-brand-border flex items-center justify-between">
                  <div className="text-xs">
                    <div className="flex items-center space-x-1 text-brand-text-muted">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{new Date(pool.departure_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <div className="text-[10px] text-brand-text-muted italic mt-0.5">
                      Simulated, no money moves
                    </div>
                  </div>

                  <button
                    onClick={() => handleRequestSeat(pool)}
                    disabled={pool.seats_available <= 0}
                    className="px-4 py-2 bg-brand-primary text-brand-text text-xs font-bold rounded-xl shadow hover:bg-brand-primary-hover disabled:opacity-50 transition-colors min-h-[44px]"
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

