import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Trash2, MapPin, Car, Navigation, Users, Sparkles } from 'lucide-react';
import { SEO } from '../components/common/SEO.js';
import { MapPicker, CorridorPeerSuggestion } from '../components/map/MapPicker.js';
import { useAuth } from '../context/AuthContext.js';
import { siteConfig } from '../config/site.js';
import { sequenceRoute } from '@campusconnect/shared/algorithms';
import { GeoPoint } from '@campusconnect/shared/types';

const createPoolSchema = z.object({
  departure_time: z.string().min(1, 'Departure time is required'),
  seats_available: z.coerce.number().min(1, 'Minimum 1 seat').max(7, 'Maximum 7 seats'),
  waypoints: z
    .array(
      z.object({
        label: z.string().min(2, 'Stop name required'),
        lat: z.coerce.number().min(-90).max(90),
        lng: z.coerce.number().min(-180).max(180),
        stop_order: z.number().int(),
      })
    )
    .min(2, 'At least start and destination are required'),
});

type CreatePoolFormData = z.infer<typeof createPoolSchema>;

export const CreatePoolPage: React.FC = () => {
  const { user, profile, isDriver, getAuthHeaders } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const prefill = (location.state as any)?.prefillPool;

  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [mapTool, setMapTool] = useState<'set-origin' | 'add-stop'>('set-origin');
  const [findingPeers, setFindingPeers] = useState(false);
  const [suggestedPeers, setSuggestedPeers] = useState<CorridorPeerSuggestion[]>([]);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const defaultOriginLat = profile?.home_lat ? Number(profile.home_lat) : 18.5074;
  const defaultOriginLng = profile?.home_lng ? Number(profile.home_lng) : 73.8077;
  const defaultOriginLabel = profile?.home_label || 'Origin (Driver Departure)';

  const initialWaypoints =
    prefill?.waypoints && prefill.waypoints.length >= 2
      ? prefill.waypoints
      : [
          { label: defaultOriginLabel, lat: defaultOriginLat, lng: defaultOriginLng, stop_order: 1 },
          {
            label: 'VIT Pune Gate 1 (Kondhwa)',
            lat: siteConfig.coordinates.lat,
            lng: siteConfig.coordinates.lng,
            stop_order: 2,
          },
        ];

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CreatePoolFormData>({
    resolver: zodResolver(createPoolSchema),
    defaultValues: {
      departure_time: new Date(Date.now() + 60 * 60000).toISOString().slice(0, 16),
      seats_available: prefill?.seats_available || 3,
      waypoints: initialWaypoints,
    },
  });

  const { fields, replace, insert, remove } = useFieldArray({
    control,
    name: 'waypoints',
  });

  const currentWaypoints = watch('waypoints');
  const seatsAvailable = watch('seats_available');

  const reindexAndReplace = (next: Array<{ label: string; lat: number; lng: number; stop_order: number }>) => {
    replace(next.map((w, idx) => ({ ...w, stop_order: idx + 1 })));
  };

  const handleMapClick = (lat: number, lng: number) => {
    setStatusNotice(null);
    const list = [...currentWaypoints];
    if (mapTool === 'set-origin' || list.length === 0) {
      if (list.length === 0) {
        list.push({
          label: `Start (${lat.toFixed(3)}, ${lng.toFixed(3)})`,
          lat,
          lng,
          stop_order: 1,
        });
      } else {
        list[0] = {
          ...list[0],
          lat,
          lng,
          label: `Driver Start (${lat.toFixed(3)}, ${lng.toFixed(3)})`,
        };
      }
      reindexAndReplace(list);
      setStatusNotice(`Updated Driver Start location to (${lat.toFixed(4)}, ${lng.toFixed(4)}).`);
    } else {
      const insertIdx = Math.max(1, list.length - 1);
      insert(insertIdx, {
        label: `Pickup Stop #${insertIdx} (${lat.toFixed(3)}, ${lng.toFixed(3)})`,
        lat,
        lng,
        stop_order: insertIdx + 1,
      });
      setStatusNotice(`Added pickup stop at (${lat.toFixed(4)}, ${lng.toFixed(4)}).`);
    }
  };

  const handleFindCorridorPeers = async () => {
    if (currentWaypoints.length === 0) return;
    setFindingPeers(true);
    setStatusNotice(null);
    const origin = currentWaypoints[0];

    try {
      const res = await fetch('/api/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          driver_id: user?.id || '00000000-0000-0000-0000-000000000008',
          origin_lat: Number(origin.lat),
          origin_lng: Number(origin.lng),
          origin_label: origin.label,
          matching_mode: 'corridor',
          corridor_max_detour_km: 5.0,
          max_seats: Math.min(7, Number(seatsAvailable) || 3),
          day_of_week: 1,
        }),
      });
      const data = await res.json();
      if (data.success && data.recommended_pool?.riders) {
        const peers: CorridorPeerSuggestion[] = data.recommended_pool.riders.map((r: any) => ({
          id: r.profile.id,
          name: r.profile.full_name,
          lat: Number(r.profile.home_lat),
          lng: Number(r.profile.home_lng),
          department: r.profile.department,
          perpendicular_km: r.perpendicular_km,
          detour_km: r.detour_km,
        }));
        setSuggestedPeers(peers);
        setStatusNotice(
          `Found ${peers.length} commuter(s) along your corridor to VIT Pune. Click any peer pin or "+ Add Stop" to include them.`
        );
      }
    } catch (err: any) {
      setServerError(err.message || 'Could not query corridor peers');
    } finally {
      setFindingPeers(false);
    }
  };

  const handleAddPeerAsStop = (peer: CorridorPeerSuggestion) => {
    const alreadyExists = currentWaypoints.some(
      (w) => Math.abs(Number(w.lat) - peer.lat) < 0.0002 && Math.abs(Number(w.lng) - peer.lng) < 0.0002
    );
    if (alreadyExists) {
      setStatusNotice(`${peer.name} is already included in your route.`);
      return;
    }

    const list = [...currentWaypoints];
    const insertIdx = Math.max(1, list.length - 1);
    list.splice(insertIdx, 0, {
      label: `Pickup: ${peer.name}`,
      lat: peer.lat,
      lng: peer.lng,
      stop_order: insertIdx + 1,
    });
    reindexAndReplace(list);
    setStatusNotice(`Added ${peer.name} as a pickup stop along the way.`);
  };

  const handleOptimizeStops = () => {
    if (currentWaypoints.length < 3) return;
    const points: GeoPoint[] = currentWaypoints.map((w, idx) => ({
      id: `wp_${idx}`,
      lat: Number(w.lat),
      lng: Number(w.lng),
      label: w.label,
    }));

    const sequenced = sequenceRoute(points);
    const reordered = sequenced.ordered_points.map((pt, idx) => ({
      label: pt.label || `Stop ${idx + 1}`,
      lat: pt.lat,
      lng: pt.lng,
      stop_order: idx + 1,
    }));
    replace(reordered);
    setStatusNotice(
      `Optimized stop order using ${sequenced.algorithm} (${sequenced.total_distance_km} km total).`
    );
  };

  const onSubmit = async (data: CreatePoolFormData) => {
    setSubmitting(true);
    setServerError(null);

    const orderedWaypoints = data.waypoints.map((w, idx) => ({
      ...w,
      lat: Number(w.lat),
      lng: Number(w.lng),
      stop_order: idx + 1,
    }));

    try {
      const authHeaders = await getAuthHeaders();
      const res = await fetch('/api/pools', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({
          ...data,
          waypoints: orderedWaypoints,
        }),
      });

      const resData = await res.json();
      if (resData.success) {
        navigate('/my-rides');
      } else {
        setServerError(resData.error || 'Failed to create carpool');
      }
    } catch (err: any) {
      setServerError(err.message || 'Network error');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isDriver) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <Car className="w-12 h-12 text-brand-primary mx-auto mb-3" />
        <h1 className="text-xl font-bold text-brand-text">Driver Status Required</h1>
        <p className="text-xs text-brand-text-muted mt-2">
          Only verified student and faculty drivers can publish new carpools. Update your role on
          the Onboarding page if you are driving.
        </p>
      </div>
    );
  }

  return (
    <>
      <SEO
        title="Create a Carpool | CampusConnect"
        description="Publish a student carpool from your Pune neighborhood to VIT Pune campus. Pick your start location on the map, add peers along the way, and optimize stops."
        canonicalPath="/create-pool"
      />

      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-brand-card p-6 rounded-md border border-brand-border space-y-6">
          <div className="border-b border-brand-border pb-3.5">
            <span className="text-xs font-semibold text-brand-primary uppercase tracking-wider">
              Driver Portal
            </span>
            <h1 className="text-xl font-bold text-brand-text mt-0.5">
              Create a New Campus Carpool
            </h1>
            <p className="text-xs text-brand-text-muted mt-0.5">
              Click the map to choose your starting point, find riders along your corridor to VIT
              Pune, and sequence pickup stops via Held-Karp dynamic programming.
            </p>
          </div>

          {serverError && (
            <div className="p-3 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 rounded-md text-red-700 dark:text-red-300 text-xs">
              {serverError}
            </div>
          )}

          {statusNotice && (
            <div className="p-3 bg-brand-surface border border-brand-primary/30 rounded-md text-brand-text text-xs">
              {statusNotice}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="departure_time" className="block text-xs font-semibold text-brand-text uppercase mb-1">
                  Departure Date &amp; Time <span className="text-brand-danger">*</span>
                </label>
                <input
                  id="departure_time"
                  type="datetime-local"
                  {...register('departure_time')}
                  aria-required="true"
                  className="w-full px-2.5 py-1.5 rounded-md border border-brand-border bg-brand-background text-brand-text text-xs min-h-[44px]"
                />
                {errors.departure_time && (
                  <span className="text-brand-danger text-xs mt-1 block">
                    {errors.departure_time.message}
                  </span>
                )}
              </div>

              <div>
                <label htmlFor="seats_available" className="block text-xs font-semibold text-brand-text uppercase mb-1">
                  Seats Available <span className="text-brand-danger">*</span>
                </label>
                <input
                  id="seats_available"
                  type="number"
                  min="1"
                  max="7"
                  {...register('seats_available')}
                  aria-required="true"
                  className="w-full px-2.5 py-1.5 rounded-md border border-brand-border bg-brand-background text-brand-text text-xs min-h-[44px]"
                />
                {errors.seats_available && (
                  <span className="text-brand-danger text-xs mt-1 block">
                    {errors.seats_available.message}
                  </span>
                )}
              </div>
            </div>

            {/* Interactive Map Stop Picker */}
            <div className="space-y-3 pt-3.5 border-t border-brand-border">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setMapTool('set-origin')}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors flex items-center space-x-1.5 min-h-[38px] ${
                      mapTool === 'set-origin'
                        ? 'bg-brand-primary text-white border-brand-primary'
                        : 'bg-brand-surface text-brand-text border-brand-border hover:bg-brand-surface/80'
                    }`}
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>Click Map: Set Start Origin</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMapTool('add-stop')}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors flex items-center space-x-1.5 min-h-[38px] ${
                      mapTool === 'add-stop'
                        ? 'bg-brand-primary text-white border-brand-primary'
                        : 'bg-brand-surface text-brand-text border-brand-border hover:bg-brand-surface/80'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Click Map: Add Pickup Stop</span>
                  </button>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={handleFindCorridorPeers}
                    disabled={findingPeers}
                    className="px-3 py-1.5 bg-brand-surface text-brand-text text-xs font-semibold rounded-md hover:bg-brand-surface/80 border border-brand-primary/40 transition-colors flex items-center space-x-1.5 min-h-[38px]"
                  >
                    <Users className="w-3.5 h-3.5 text-brand-primary" />
                    <span>{findingPeers ? 'Scanning Corridor...' : 'Find Peers On The Way'}</span>
                  </button>
                  {currentWaypoints.length >= 3 && (
                    <button
                      type="button"
                      onClick={handleOptimizeStops}
                      className="px-3 py-1.5 bg-brand-surface text-brand-text text-xs font-medium rounded-md hover:bg-brand-surface/80 border border-brand-border transition-colors flex items-center space-x-1.5 min-h-[38px]"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-brand-primary" />
                      <span>Optimize Order</span>
                    </button>
                  )}
                </div>
              </div>

              <MapPicker
                mode="waypoints"
                waypoints={currentWaypoints}
                onMapClick={handleMapClick}
                suggestedPeers={suggestedPeers}
                onPeerClick={handleAddPeerAsStop}
                height="320px"
                hintText={
                  mapTool === 'set-origin'
                    ? 'Click anywhere on the map to set your Driver Start location.'
                    : 'Click anywhere along your route to insert an intermediate pickup stop.'
                }
              />

              {/* Suggested Corridor Commuters */}
              {suggestedPeers.length > 0 && (
                <div className="p-3 bg-brand-surface/60 rounded-md border border-brand-border space-y-2">
                  <div className="text-xs font-semibold text-brand-text flex items-center space-x-1.5">
                    <Users className="w-3.5 h-3.5 text-brand-primary" />
                    <span>Commuters Along Your Way to VIT Pune</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {suggestedPeers.map((peer) => (
                      <div
                        key={peer.id}
                        className="p-2 bg-brand-card rounded border border-brand-border flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-brand-text truncate">{peer.name}</div>
                          <div className="text-[11px] text-brand-text-muted truncate">
                            {peer.perpendicular_km !== undefined
                              ? `${peer.perpendicular_km.toFixed(1)} km off route`
                              : peer.department}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAddPeerAsStop(peer)}
                          className="px-2 py-1 bg-brand-primary text-white rounded text-[11px] font-medium hover:bg-brand-primary-hover flex-shrink-0"
                        >
                          + Add Stop
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Route Waypoints List */}
            <div className="space-y-3 pt-3.5 border-t border-brand-border">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xs font-semibold text-brand-text uppercase">
                    Route Waypoints &amp; Stops ({fields.length})
                  </h2>
                  <p className="text-[11px] text-brand-text-muted">
                    Stop #1 is your Start Origin; the final stop is VIT Pune Campus.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const insertIdx = Math.max(1, currentWaypoints.length - 1);
                    insert(insertIdx, {
                      label: `Intermediate Pickup #${insertIdx}`,
                      lat: 18.48,
                      lng: 73.84,
                      stop_order: insertIdx + 1,
                    });
                  }}
                  className="px-2.5 py-1 bg-brand-surface text-brand-text text-xs font-medium rounded-md hover:bg-brand-surface/80 border border-brand-border transition-colors flex items-center space-x-1 min-h-[36px]"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Manual Stop</span>
                </button>
              </div>

              <div className="space-y-2">
                {fields.map((field, idx) => {
                  const isStart = idx === 0;
                  const isEnd = idx === fields.length - 1;
                  return (
                    <div
                      key={field.id}
                      className="p-2.5 bg-brand-surface rounded-md border border-brand-border flex flex-col sm:flex-row sm:items-center gap-2"
                    >
                      <div className="flex items-center gap-2 flex-1">
                        <span
                          className={`w-6 h-6 rounded-full text-[11px] font-semibold flex items-center justify-center flex-shrink-0 ${
                            isEnd
                              ? 'bg-brand-danger text-[#1F2040]'
                              : isStart
                              ? 'bg-brand-primary text-white'
                              : 'bg-brand-card text-brand-text border border-brand-border'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <input
                          type="text"
                          {...register(`waypoints.${idx}.label` as const)}
                          placeholder="Stop name / landmark"
                          className="flex-1 px-2.5 py-1 rounded-md border border-brand-border bg-brand-card text-brand-text text-xs min-h-[36px]"
                        />
                      </div>

                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          step="0.000001"
                          aria-label={`Stop ${idx + 1} Latitude`}
                          {...register(`waypoints.${idx}.lat` as const)}
                          onChange={(e) => setValue(`waypoints.${idx}.lat`, Number(e.target.value))}
                          className="w-24 px-2 py-1 rounded-md border border-brand-border bg-brand-card text-brand-text text-[11px] font-mono min-h-[36px]"
                        />
                        <input
                          type="number"
                          step="0.000001"
                          aria-label={`Stop ${idx + 1} Longitude`}
                          {...register(`waypoints.${idx}.lng` as const)}
                          onChange={(e) => setValue(`waypoints.${idx}.lng`, Number(e.target.value))}
                          className="w-24 px-2 py-1 rounded-md border border-brand-border bg-brand-card text-brand-text text-[11px] font-mono min-h-[36px]"
                        />
                        {fields.length > 2 && !isStart && !isEnd && (
                          <button
                            type="button"
                            onClick={() => remove(idx)}
                            className="p-1.5 text-brand-danger hover:bg-red-50 dark:hover:bg-red-950/20 rounded min-h-[36px]"
                            aria-label="Remove Stop"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="p-2.5 bg-brand-surface rounded-md border border-brand-border text-[11px] text-brand-text-muted">
              Note: Cost contributions are strictly simulated according to DAA Unit III dynamic
              programming algorithms. No commercial monetary transactions occur.
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 bg-brand-primary text-white font-semibold rounded-md hover:bg-brand-primary-hover disabled:opacity-40 transition-colors min-h-[44px] text-xs"
            >
              {submitting ? 'Publishing Pool...' : 'Publish Carpool Route'}
            </button>
          </form>
        </div>
      </div>
    </>
  );
};

export default CreatePoolPage;
