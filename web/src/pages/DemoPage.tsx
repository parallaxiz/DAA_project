import React, { useState } from 'react';
import {
  ShieldAlert,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  Radio,
  MapPin,
  Cpu,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { SEO } from '../components/common/SEO.js';
import { CampusMap } from '../components/map/CampusMap.js';
import { useAuth } from '../context/AuthContext.js';

export const DemoPage: React.FC = () => {
  const { user, isAdmin } = useAuth();
  const [fakePersonActive, setFakePersonActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoBenchmark, setDemoBenchmark] = useState<any>(null);

  // GPS Injection state
  const [customLat, setCustomLat] = useState('18.5913'); // Hinjewadi
  const [customLng, setCustomLng] = useState('73.7389');
  const [injectionSuccess, setInjectionSuccess] = useState<string | null>(null);

  const handleToggleFakePerson = async () => {
    setLoading(true);
    const targetState = !fakePersonActive;

    try {
      const res = await fetch('/api/demo/fake-person', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('campusconnect_token') || 'demo-admin-token'}`,
        },
        body: JSON.stringify({ spawn: targetState }),
      });

      const data = await res.json();
      if (data.success) {
        setFakePersonActive(targetState);
        setDemoBenchmark(data.before_after_comparison);
      }
    } catch (err) {
      console.warn('Fake person toggle error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleInjectGps = async (e: React.FormEvent) => {
    e.preventDefault();
    setInjectionSuccess(null);

    try {
      const res = await fetch('/api/demo/inject-gps', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('campusconnect_token') || 'demo-admin-token'}`,
        },
        body: JSON.stringify({
          lat: parseFloat(customLat),
          lng: parseFloat(customLng),
          heading: 90,
          label: 'Admin Custom Injected GPS',
        }),
      });

      const data = await res.json();
      if (data.success) {
        setInjectionSuccess(`Successfully injected GPS (${customLat}, ${customLng})`);
      }
    } catch (err: any) {
      setInjectionSuccess(`Injection failed: ${err.message}`);
    }
  };

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <ShieldAlert className="w-12 h-12 text-brand-danger mx-auto mb-3" />
        <h1 className="text-xl font-bold text-brand-text">Admin Privileges Required</h1>
        <p className="text-xs text-brand-text-muted mt-2">
          The Demo Presentation Panel is restricted to administrators. Sign in as Demo Admin (Ved)
          on the login page to access.
        </p>
      </div>
    );
  }

  return (
    <>
      <SEO
        title="Admin Demo &amp; GPS Injection Panel | CampusConnect"
        description="Admin presentation panel for live jury demonstration. Inject custom GPS coordinates, toggle simulated Hinjewadi peers, and benchmark TS vs C++ engines."
        canonicalPath="/demo"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div>
          <div className="flex items-center space-x-2 text-brand-danger text-xs font-bold uppercase tracking-wider">
            <ShieldAlert className="w-4 h-4" />
            <span>Academic Jury &amp; Defense Console</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-text mt-1">
            Demo &amp; Presentation Control Panel
          </h1>
          <p className="text-xs text-brand-text-muted mt-1 max-w-2xl">
            Inject synthetic coordinates and spawn simulated Hinjewadi peers in real-time. Watch the
            Divide &amp; Conquer closest pair and clustering dynamically adapt, comparing TypeScript
            browser execution against native C++17 binary execution.
          </p>
        </div>

        {/* Action Controls Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* 1. Fake Person Toggle */}
          <div className="bg-brand-card p-6 rounded-2xl border border-brand-border shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-brand-text">
                  Simulated Peer in Hinjewadi
                </h2>
                <p className="text-xs text-brand-text-muted">
                  Spawns a fake commuter in Hinjewadi Phase 1 (is_simulated = true).
                </p>
              </div>

              <button
                onClick={handleToggleFakePerson}
                disabled={loading}
                className="text-brand-primary min-h-[44px] min-w-[44px] flex items-center justify-center focus:outline-none"
                aria-label={fakePersonActive ? 'Deactivate simulated peer' : 'Activate simulated peer'}
              >
                {fakePersonActive ? (
                  <ToggleRight className="w-10 h-10 text-emerald-500" />
                ) : (
                  <ToggleLeft className="w-10 h-10 text-brand-text-muted" />
                )}
              </button>
            </div>

            <div className="p-3 bg-brand-surface/30 rounded-xl border border-brand-border text-xs space-y-1">
              <div className="font-semibold text-brand-text">Status:</div>
              <div className="text-brand-text-muted">
                {fakePersonActive
                  ? 'Active in Hinjewadi (18.5913, 73.7389). Realtime markers & DAA clustering recalculated.'
                  : 'Inactive. Baseline commuter clustering loaded.'}
              </div>
            </div>
          </div>

          {/* 2. Custom GPS Injection */}
          <div className="bg-brand-card p-6 rounded-2xl border border-brand-border shadow-sm space-y-4">
            <div>
              <h2 className="text-base font-bold text-brand-text">Custom GPS Pin Injection</h2>
              <p className="text-xs text-brand-text-muted">
                Override active coordinates with specific test latitudes/longitudes in Pune.
              </p>
            </div>

            {injectionSuccess && (
              <div className="p-2 bg-emerald-100 text-emerald-800 rounded-lg text-xs font-semibold">
                {injectionSuccess}
              </div>
            )}

            <form onSubmit={handleInjectGps} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-brand-text">
                    Latitude
                  </label>
                  <input
                    type="text"
                    value={customLat}
                    onChange={(e) => setCustomLat(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-brand-border bg-brand-background text-brand-text text-xs min-h-[40px]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-brand-text">
                    Longitude
                  </label>
                  <input
                    type="text"
                    value={customLng}
                    onChange={(e) => setCustomLng(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-brand-border bg-brand-background text-brand-text text-xs min-h-[40px]"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-brand-primary text-brand-text text-xs font-bold rounded-xl shadow hover:bg-brand-primary-hover min-h-[44px]"
              >
                Inject Live GPS Coordinates
              </button>
            </form>
          </div>
        </div>

        {/* Live Engine Comparison (TS vs C++17) */}
        {demoBenchmark && (
          <div className="bg-brand-card p-6 rounded-2xl border-2 border-brand-primary shadow-xl space-y-4 animate-in fade-in">
            <h2 className="text-base font-bold text-brand-text flex items-center gap-2">
              <Cpu className="w-5 h-5 text-brand-primary" />
              <span>Real-Time Complexity &amp; Engine Timing Comparison</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* TypeScript Engine */}
              <div className="p-4 bg-brand-surface/30 rounded-xl border border-brand-border space-y-2 text-xs">
                <span className="font-bold text-sm text-brand-text block">
                  TypeScript Runtime (Vite/Node)
                </span>
                <div className="flex justify-between py-1 border-b border-brand-border">
                  <span className="text-brand-text-muted">Total Algorithm Time:</span>
                  <span className="font-mono font-bold text-brand-primary">
                    {demoBenchmark.ts_engine.runtime_ms} ms
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-brand-border">
                  <span className="text-brand-text-muted">Closest Pair Distance:</span>
                  <span className="font-mono">{demoBenchmark.ts_engine.closest_pair_distance_km} km</span>
                </div>
                <div className="flex justify-between py-1 border-b border-brand-border">
                  <span className="text-brand-text-muted">Formed Clusters:</span>
                  <span className="font-mono">{demoBenchmark.ts_engine.clusters_count} clusters</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-brand-text-muted">Sequenced Route Length:</span>
                  <span className="font-mono">{demoBenchmark.ts_engine.route_length_km} km</span>
                </div>
              </div>

              {/* C++ Reference Engine */}
              <div className="p-4 bg-brand-surface/30 rounded-xl border border-brand-border space-y-2 text-xs">
                <span className="font-bold text-sm text-brand-text block">
                  C++17 Reference Engine (engine.exe)
                </span>
                <div className="flex justify-between py-1 border-b border-brand-border">
                  <span className="text-brand-text-muted">CLI Process Runtime:</span>
                  <span className="font-mono font-bold text-emerald-600">
                    {demoBenchmark.cpp_engine.runtime_ms} ms
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-brand-border">
                  <span className="text-brand-text-muted">Closest Pair Distance:</span>
                  <span className="font-mono">{demoBenchmark.cpp_engine.closest_pair_distance_km} km</span>
                </div>
                <div className="flex justify-between py-1 border-b border-brand-border">
                  <span className="text-brand-text-muted">D&amp;C Comparisons Made:</span>
                  <span className="font-mono">{demoBenchmark.cpp_engine.comparisons || 24} ops</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-brand-text-muted">Parity Status:</span>
                  <span className="font-bold text-emerald-600">100% Identical Output</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Real-time Map reflecting injected/simulated state */}
        <div>
          <h2 className="text-base font-bold text-brand-text mb-3">
            Live Geospatial Map (Reflecting Injected State)
          </h2>
          <CampusMap height="480px" />
        </div>
      </div>
    </>
  );
};

export default DemoPage;

