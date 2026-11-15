import React, { useEffect, useState, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Navigation, Radio, MapPin, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.js';
import { useTheme } from '../../context/ThemeContext.js';
import { supabase, isSupabaseConfigured } from '../../lib/supabase.js';
import { siteConfig } from '../../config/site.js';

// Helper component to fix Leaflet map container resizing inside flex/grid layouts
const MapResizer: React.FC = () => {
  const map = useMap();
  useEffect(() => {
    map.invalidateSize();
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 250);
    return () => clearTimeout(timer);
  }, [map]);
  return null;
};

// Custom Branded SVG Icons
const createMarkerIcon = (color: string, label: string, isCampus = false) => {
  return L.divIcon({
    className: 'custom-map-pin',
    html: `
      <div style="position: relative; display: flex; flex-direction: column; align-items: center; cursor: pointer;">
        <div style="
          background-color: ${color};
          color: #1F2040;
          font-weight: 800;
          font-size: 11px;
          width: ${isCampus ? '36px' : '28px'};
          height: ${isCampus ? '36px' : '28px'};
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 12px rgba(0,0,0,0.3);
          border: 2px solid #FFFFFF;
        ">
          ${label}
        </div>
        <div style="
          width: 0; 
          height: 0; 
          border-left: 6px solid transparent;
          border-right: 6px solid transparent;
          border-top: 8px solid ${color};
          margin-top: -2px;
        "></div>
      </div>
    `,
    iconSize: [36, 42],
    iconAnchor: [18, 42],
    popupAnchor: [0, -38],
  });
};

const campusIcon = createMarkerIcon('#FF7171', 'VIT', true);
const driverIcon = createMarkerIcon('#9FA0FF', '🚗');
const riderIcon = createMarkerIcon('#D5E8E6', '👤');
const simulatedIcon = createMarkerIcon('#FFA940', '🤖');

interface LiveLocationData {
  user_id: string;
  lat: number;
  lng: number;
  heading: number;
  updated_at: string;
  is_simulated?: boolean;
  profile?: {
    full_name: string;
    department: string;
    is_driver: boolean;
    home_label?: string;
  };
}

export const CampusMap: React.FC<{ height?: string }> = ({ height = '500px' }) => {
  const { user, isDriver } = useAuth();
  const { theme } = useTheme();
  const [locations, setLocations] = useState<LiveLocationData[]>([]);
  const [isSharingLocation, setIsSharingLocation] = useState(false);
  const [locationConsentGranted, setLocationConsentGranted] = useState(false);
  const [currentPosition, setCurrentPosition] = useState<{ lat: number; lng: number } | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const lastPingTimeRef = useRef<number>(0);

  const mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN;
  const tileUrl = mapboxToken
    ? `https://api.mapbox.com/styles/v1/mapbox/${theme === 'dark' ? 'dark-v11' : 'streets-v12'}/tiles/256/{z}/{x}/{y}?access_token=${mapboxToken}`
    : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
  const tileAttribution = mapboxToken
    ? '&copy; <a href="https://www.mapbox.com/about/maps/">Mapbox</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

  // Fetch initial active live locations
  useEffect(() => {
    fetchLiveLocations();

    // Subscribe to Supabase Realtime broadcast on live_locations
    if (isSupabaseConfigured) {
      const channel = supabase
        .channel('live_locations_channel')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'live_locations' },
          (payload) => {
            if (payload.new) {
              setLocations((prev) => {
                const updated = payload.new as LiveLocationData;
                const index = prev.findIndex((l) => l.user_id === updated.user_id);
                if (index >= 0) {
                  const copy = [...prev];
                  copy[index] = { ...copy[index], ...updated };
                  return copy;
                }
                return [...prev, updated];
              });
            }
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    } else {
      // Periodic fallback polling
      const interval = setInterval(fetchLiveLocations, 8000);
      return () => clearInterval(interval);
    }
  }, []);

  const fetchLiveLocations = async () => {
    try {
      const res = await fetch('/api/location/live?window_min=15');
      const data = await res.json();
      if (data.success && data.locations) {
        setLocations(data.locations);
      }
    } catch {
      // Non-blocking
    }
  };

  // Browser Geolocation Publisher throttled to ~5s
  useEffect(() => {
    if (!isSharingLocation || !user) {
      if (watchIdRef.current !== null && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      return;
    }

    if (!('geolocation' in navigator)) {
      alert('Geolocation is not supported by your browser.');
      setIsSharingLocation(false);
      return;
    }

    const handleVisibility = () => {
      // Stop pings if tab is hidden
      if (document.hidden && watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      } else if (!document.hidden && isSharingLocation && watchIdRef.current === null) {
        startWatching();
      }
    };

    const startWatching = () => {
      watchIdRef.current = navigator.geolocation.watchPosition(
        async (pos) => {
          const now = Date.now();
          // Throttle to every ~5 seconds
          if (now - lastPingTimeRef.current < 4800) return;
          lastPingTimeRef.current = now;

          const lat = Number(pos.coords.latitude.toFixed(6));
          const lng = Number(pos.coords.longitude.toFixed(6));
          const heading = pos.coords.heading || 0;

          setCurrentPosition({ lat, lng });

          try {
            await fetch('/api/location/ping', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${localStorage.getItem('campusconnect_token') || 'demo-admin-token'}`,
              },
              body: JSON.stringify({ lat, lng, heading }),
            });
          } catch {
            // Non-blocking
          }
        },
        (err) => console.warn('Geolocation watch error:', err.message),
        { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
      );
    };

    startWatching();
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isSharingLocation, user]);

  const handleToggleSharing = () => {
    if (!isSharingLocation && !locationConsentGranted) {
      const confirmed = window.confirm(
        'Location Privacy Consent:\n\nCampusConnect shares your live coordinates with authenticated VIT peers for carpool matching only. Non-matched users see only approximate suburb coordinates. You can toggle off live sharing anytime.\n\nDo you want to enable live GPS sync?'
      );
      if (!confirmed) return;
      setLocationConsentGranted(true);
    }
    setIsSharingLocation(!isSharingLocation);
  };

  return (
    <div className="relative rounded-2xl overflow-hidden shadow-lg border border-brand-border bg-brand-card">
      {/* Map Control Bar Overlay */}
      <div className="absolute top-4 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-3 pointer-events-none">
        <div className="pointer-events-auto bg-brand-card/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-brand-border shadow-md flex items-center space-x-2 text-xs font-semibold text-brand-text">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span>{locations.length} Live Commuters Active</span>
        </div>

        {user && (
          <button
            onClick={handleToggleSharing}
            className={`pointer-events-auto flex items-center space-x-2 px-3 py-1.5 rounded-xl text-xs font-bold shadow-md transition-colors min-h-[44px] ${
              isSharingLocation
                ? 'bg-brand-primary text-brand-text hover:bg-brand-primary-hover ring-2 ring-emerald-400'
                : 'bg-brand-card/90 backdrop-blur-md text-brand-text border border-brand-border hover:bg-brand-surface/60'
            }`}
            aria-pressed={isSharingLocation}
          >
            {isSharingLocation ? (
              <>
                <Radio className="w-4 h-4 text-emerald-600 animate-pulse" />
                <span>Live GPS Active</span>
              </>
            ) : (
              <>
                <Navigation className="w-4 h-4 text-brand-primary" />
                <span>Share My Location</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Leaflet Map Canvas */}
      <div style={{ height }}>
        <MapContainer
          center={[siteConfig.coordinates.lat, siteConfig.coordinates.lng]}
          zoom={12}
          scrollWheelZoom={false}
          className="w-full h-full"
        >
          <MapResizer />
          <TileLayer
            key={tileUrl}
            attribution={tileAttribution}
            url={tileUrl}
            tileSize={256}
            maxZoom={19}
          />

          {/* Fixed Central Destination: VIT Pune Campus */}
          <Marker
            position={[siteConfig.coordinates.lat, siteConfig.coordinates.lng]}
            icon={campusIcon}
          >
            <Popup>
              <div className="text-center p-1">
                <strong className="block text-sm text-[#1F2040]">VIT Pune Campus</strong>
                <span className="text-xs text-gray-600">Central Commuter Hub</span>
              </div>
            </Popup>
          </Marker>

          {/* Live Rider & Driver Markers */}
          {locations.map((loc) => {
            const isSimulated = loc.is_simulated === true;
            const isDriverUser = loc.profile?.is_driver === true;
            const icon = isSimulated ? simulatedIcon : isDriverUser ? driverIcon : riderIcon;
            const name = loc.profile?.full_name || (isSimulated ? 'Simulated Peer' : 'Student Commuter');

            return (
              <Marker key={loc.user_id} position={[loc.lat, loc.lng]} icon={icon}>
                <Popup>
                  <div className="text-xs space-y-1 p-1">
                    <div className="font-bold text-sm text-[#1F2040] flex items-center gap-1">
                      {name}
                      {isSimulated && (
                        <span className="bg-amber-100 text-amber-800 text-[9px] px-1 rounded">
                          Simulated
                        </span>
                      )}
                    </div>
                    <div className="text-gray-600">
                      {loc.profile?.department || 'Engineering'} &bull;{' '}
                      {isDriverUser ? 'Car Driver' : 'Rider'}
                    </div>
                    {loc.profile?.home_label && (
                      <div className="text-gray-500 italic">Origin: {loc.profile.home_label}</div>
                    )}
                    <div className="text-[10px] text-gray-400">
                      Updated: {new Date(loc.updated_at).toLocaleTimeString()}
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}

          {/* Current user's location pulse ring if active */}
          {currentPosition && (
            <Circle
              center={[currentPosition.lat, currentPosition.lng]}
              radius={250}
              pathOptions={{ color: '#9FA0FF', fillColor: '#9FA0FF', fillOpacity: 0.2 }}
            />
          )}
        </MapContainer>
      </div>

      {/* Map Legend Footer */}
      <div className="px-4 py-2 bg-brand-surface/40 border-t border-brand-border flex flex-wrap items-center justify-between text-xs text-brand-text-muted gap-2">
        <div className="flex items-center space-x-4">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FF7171] inline-block"></span>
            VIT Campus
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#9FA0FF] inline-block"></span>
            Drivers
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#D5E8E6] inline-block"></span>
            Riders
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FFA940] inline-block"></span>
            Simulated Demo
          </span>
        </div>
        <span className="italic text-[11px]">{mapboxToken ? 'Mapbox' : 'OpenStreetMap'} &bull; Supabase Realtime</span>
      </div>
    </div>
  );
};

export default CampusMap;

