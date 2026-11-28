import React, { useState, useEffect } from 'react';
import { Car, User, Clock, Check, X, Coins, ShieldCheck } from 'lucide-react';
import { SEO } from '../components/common/SEO.js';
import { useAuth } from '../context/AuthContext.js';
import { trackEvent } from '../lib/analytics.js';

export const MyRidesPage: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'driver' | 'rider'>('driver');
  const [drivenPools, setDrivenPools] = useState<any[]>([]);
  const [joinedRides, setJoinedRides] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchMyRides();
  }, [user]);

  const fetchMyRides = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/pools/user/my-rides', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('campusconnect_token') || 'demo-admin-token'}`,
        },
      });
      const data = await res.json();
      if (data.success) {
        setDrivenPools(data.as_driver || []);
        setJoinedRides(data.as_rider || []);
      }
    } catch (err) {
      console.warn('Failed to fetch rides:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleMemberDecision = async (poolId: string, riderId: string, status: 'accepted' | 'declined') => {
    try {
      const res = await fetch(`/api/pools/${poolId}/members/${riderId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('campusconnect_token') || 'demo-admin-token'}`,
        },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (data.success) {
        setActionMessage(`Rider request ${status}!`);
        if (status === 'accepted') {
          trackEvent('funnel_accepted', { pool_id: poolId, rider_id: riderId });
        }
        fetchMyRides();
      }
    } catch (err: any) {
      setActionMessage(err.message || 'Action failed');
    }
  };

  const handleCompleteRide = (poolId: string) => {
    trackEvent('funnel_completed', { pool_id: poolId });
    setActionMessage('Trip marked completed! Simulated cost share recorded.');
  };

  return (
    <>
      <SEO
        title="My Carpools &amp; Bookings | CampusConnect"
        description="Manage your active and completed carpools at VIT Pune. Review rider requests, accept members, and inspect simulated cost receipts."
        canonicalPath="/my-rides"
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div>
          <span className="text-xs font-bold text-brand-primary uppercase tracking-wider">
            Ride History &amp; Bookings
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-text mt-1">
            My Campus Rides
          </h1>
          <p className="text-xs text-brand-text-muted mt-1">
            Manage your carpools as a driver or review your booked seats as a student rider.
          </p>
        </div>

        {actionMessage && (
          <div className="p-3 bg-brand-surface border border-brand-primary/40 rounded-xl text-brand-text text-xs font-semibold animate-in fade-in flex items-center justify-between">
            <span>{actionMessage}</span>
            <button onClick={() => setActionMessage(null)} className="text-brand-text-muted hover:text-brand-text">
              &times;
            </button>
          </div>
        )}

        {/* Tab switch */}
        <div className="flex space-x-4 border-b border-brand-border">
          <button
            onClick={() => setActiveTab('driver')}
            className={`pb-2.5 px-2 text-xs font-semibold border-b-2 transition-colors min-h-[44px] ${
              activeTab === 'driver'
                ? 'border-brand-primary text-brand-primary'
                : 'border-transparent text-brand-text-muted hover:text-brand-text'
            }`}
          >
            Pools I Am Driving ({drivenPools.length})
          </button>
          <button
            onClick={() => setActiveTab('rider')}
            className={`pb-2.5 px-2 text-xs font-semibold border-b-2 transition-colors min-h-[44px] ${
              activeTab === 'rider'
                ? 'border-brand-primary text-brand-primary'
                : 'border-transparent text-brand-text-muted hover:text-brand-text'
            }`}
          >
            Rides I Joined ({joinedRides.length})
          </button>
        </div>

        {loading ? (
          <div className="py-16 text-center text-xs text-brand-text-muted">
            Loading your rides...
          </div>
        ) : activeTab === 'driver' ? (
          drivenPools.length === 0 ? (
            <div className="py-16 text-center bg-brand-card rounded-md border border-brand-border p-6">
              <Car className="w-10 h-10 text-brand-text-muted mx-auto mb-2 opacity-50" />
              <p className="text-sm font-semibold text-brand-text">No active carpools as driver</p>
              <p className="text-xs text-brand-text-muted mt-1">
                You haven't created any carpools yet. Offer an empty seat from your neighborhood to
                campus!
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {drivenPools.map((pool) => (
                <div
                  key={pool.id}
                  className="bg-brand-card rounded-md border border-brand-border p-5 space-y-3.5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-brand-border pb-3">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="bg-brand-surface text-brand-text text-[11px] font-medium px-2 py-0.5 rounded border border-brand-border">
                          {pool.status.toUpperCase()}
                        </span>
                        <span className="text-[11px] text-brand-text-muted">
                          Departure: {new Date(pool.departure_time).toLocaleString()}
                        </span>
                      </div>
                      <h2 className="text-sm font-semibold text-brand-text mt-1">
                        Seats Left: {pool.seats_available}
                      </h2>
                    </div>
                    <button
                      onClick={() => handleCompleteRide(pool.id)}
                      className="px-2.5 py-1 bg-brand-surface text-brand-text text-xs font-medium rounded-md hover:bg-brand-surface/80 border border-brand-border transition-colors w-fit min-h-[36px]"
                    >
                      Mark Completed
                    </button>
                  </div>

                  {/* Rider Membership Requests */}
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-text mb-2">
                      Rider Requests &amp; Passengers
                    </h3>
                    {pool.members && pool.members.length > 0 ? (
                      <div className="space-y-2">
                        {pool.members.map((mem: any) => (
                          <div
                            key={mem.rider_id}
                            className="p-2.5 bg-brand-surface rounded-md border border-brand-border flex items-center justify-between text-xs"
                          >
                            <div className="flex items-center space-x-2">
                              <User className="w-3.5 h-3.5 text-brand-primary" />
                              <span className="font-semibold text-xs text-brand-text">
                                {mem.rider?.full_name || 'Student Rider'}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] uppercase font-semibold ${
                                  mem.status === 'accepted'
                                    ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                                    : mem.status === 'declined'
                                    ? 'bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800'
                                    : 'bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                                }`}
                              >
                                {mem.status}
                              </span>
                            </div>

                            {mem.status === 'requested' && (
                              <div className="flex space-x-1.5">
                                <button
                                  onClick={() => handleMemberDecision(pool.id, mem.rider_id, 'accepted')}
                                  className="px-2.5 py-1 bg-brand-primary text-white font-medium text-xs rounded-md hover:bg-brand-primary-hover flex items-center space-x-1 min-h-[36px]"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Accept</span>
                                </button>
                                <button
                                  onClick={() => handleMemberDecision(pool.id, mem.rider_id, 'declined')}
                                  className="px-2.5 py-1 bg-brand-surface text-brand-danger font-medium text-xs rounded-md hover:bg-red-50 dark:hover:bg-red-950/20 border border-brand-border flex items-center space-x-1 min-h-[36px]"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  <span>Decline</span>
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-brand-text-muted italic">
                        No rider requests received yet.
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )
        ) : joinedRides.length === 0 ? (
          <div className="py-16 text-center bg-brand-card rounded-md border border-brand-border p-6">
            <User className="w-10 h-10 text-brand-primary mx-auto mb-2 opacity-50" />
            <p className="text-sm font-semibold text-brand-text">No joined carpools</p>
            <p className="text-xs text-brand-text-muted mt-1">
              Browse the Find a Pool page to book a seat on student carpools.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {joinedRides.map((ride, idx) => (
              <div
                key={idx}
                className="bg-brand-card rounded-md border border-brand-border p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center space-x-2">
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                        ride.membership_status === 'accepted'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {ride.membership_status}
                    </span>
                    <span className="text-xs text-brand-text-muted">
                      Departure: {new Date(ride.pool?.departure_time).toLocaleString()}
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-brand-text mt-1">
                    Driver: {ride.pool?.driver?.full_name || 'Student Driver'}
                  </h2>
                  <p className="text-xs text-brand-text-muted">
                    {ride.pool?.driver?.department} &bull; Origin:{' '}
                    {ride.pool?.driver?.home_label || 'Pune'}
                  </p>
                </div>

                <div className="p-3 bg-brand-surface/30 rounded-xl border border-brand-border text-right text-xs">
                  <div className="font-extrabold text-sm text-brand-text flex items-center justify-end gap-1">
                    <Coins className="w-4 h-4 text-amber-500" />
                    <span>₹ 55.00</span>
                  </div>
                  <div className="text-[10px] text-brand-text-muted italic">
                    Simulated, no money moves
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
};

export default MyRidesPage;

