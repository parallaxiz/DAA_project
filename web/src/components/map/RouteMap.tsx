import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { GeoPoint } from '@campusconnect/shared/types';
import { useTheme } from '../../context/ThemeContext.js';
import { siteConfig } from '../../config/site.js';

interface RouteMapProps {
  waypoints: GeoPoint[];
  height?: string;
}

// Automatically fit bounds and resize map container
const RouteBoundsHandler: React.FC<{ positions: [number, number][] }> = ({ positions }) => {
  const map = useMap();
  useEffect(() => {
    map.invalidateSize();
    if (positions.length > 0) {
      try {
        const bounds = L.latLngBounds(positions);
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
      } catch {
        // Fallback
      }
    }
  }, [map, positions]);
  return null;
};

const createWaypointIcon = (index: number, isLast: boolean) => {
  const bg = isLast ? '#DC2626' : index === 0 ? '#2563EB' : '#0D9488';
  const label = isLast ? 'VIT' : index === 0 ? 'START' : `${index}`;

  return L.divIcon({
    className: 'route-waypoint-pin',
    html: `
      <div style="
        background-color: ${bg};
        color: #FFFFFF;
        font-weight: 700;
        font-size: 10px;
        letter-spacing: 0.02em;
        width: 26px;
        height: 26px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 1px 3px rgba(0,0,0,0.25);
        border: 2px solid #FFFFFF;
      ">
        ${label}
      </div>
    `,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
  });
};

export const RouteMap: React.FC<RouteMapProps> = ({ waypoints, height = '400px' }) => {
  const { theme } = useTheme();
  const mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN;
  const tileUrl = mapboxToken
    ? `https://api.mapbox.com/styles/v1/mapbox/${theme === 'dark' ? 'dark-v11' : 'streets-v12'}/tiles/256/{z}/{x}/{y}?access_token=${mapboxToken}`
    : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
  const tileAttribution = mapboxToken
    ? '&copy; <a href="https://www.mapbox.com/about/maps/">Mapbox</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

  if (waypoints.length === 0) {
    return (
      <div
        style={{ height }}
        className="w-full flex items-center justify-center bg-brand-surface rounded-md border border-brand-border text-brand-text-muted text-sm"
      >
        No route waypoints selected.
      </div>
    );
  }

  const positions: [number, number][] = waypoints.map((p) => [p.lat, p.lng]);
  const center = positions[Math.floor(positions.length / 2)] || [
    siteConfig.coordinates.lat,
    siteConfig.coordinates.lng,
  ];

  return (
    <div className="relative rounded-md overflow-hidden border border-brand-border shadow-sm">
      <div style={{ height }}>
        <MapContainer center={center} zoom={12} scrollWheelZoom={false} className="w-full h-full">
          <RouteBoundsHandler positions={positions} />
          <TileLayer
            key={tileUrl}
            attribution={tileAttribution}
            url={tileUrl}
            tileSize={256}
            maxZoom={19}
          />

          {/* Polyline connecting stops */}
          <Polyline
            positions={positions}
            pathOptions={{ color: '#2563EB', weight: 4, opacity: 0.8 }}
          />

          {/* Waypoint Markers */}
          {waypoints.map((pt, idx) => {
            const isLast = idx === waypoints.length - 1;
            const icon = createWaypointIcon(idx, isLast);

            return (
              <Marker key={`${pt.id}-${idx}`} position={[pt.lat, pt.lng]} icon={icon}>
                <Popup>
                  <div className="text-xs p-1 text-slate-800">
                    <div className="font-semibold text-xs">
                      {isLast ? 'Final Destination' : idx === 0 ? 'Driver Departure' : `Stop #${idx}`}
                    </div>
                    <div className="text-slate-600 mt-0.5">{pt.label || 'Pickup Location'}</div>
                    <div className="text-slate-400 font-mono text-[10px] mt-0.5">
                      {pt.lat.toFixed(4)}, {pt.lng.toFixed(4)}
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>
    </div>
  );
};

export default RouteMap;

