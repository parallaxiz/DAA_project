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
  const bg = isLast ? '#FF7171' : index === 0 ? '#9FA0FF' : '#D5E8E6';
  const label = isLast ? 'VIT' : index === 0 ? 'START' : `${index}`;

  return L.divIcon({
    className: 'route-waypoint-pin',
    html: `
      <div style="
        background-color: ${bg};
        color: #1F2040;
        font-weight: 800;
        font-size: 11px;
        width: 30px;
        height: 30px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 3px 8px rgba(0,0,0,0.3);
        border: 2px solid #FFFFFF;
      ">
        ${label}
      </div>
    `,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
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
        className="w-full flex items-center justify-center bg-brand-surface/20 rounded-2xl border border-brand-border text-brand-text-muted"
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
    <div className="relative rounded-2xl overflow-hidden shadow-md border border-brand-border">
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
            pathOptions={{ color: '#9FA0FF', weight: 5, opacity: 0.85, dashArray: '1, 8' }}
          />
          <Polyline
            positions={positions}
            pathOptions={{ color: '#8889FF', weight: 3, opacity: 0.95 }}
          />

          {/* Waypoint Markers */}
          {waypoints.map((pt, idx) => {
            const isLast = idx === waypoints.length - 1;
            const icon = createWaypointIcon(idx, isLast);

            return (
              <Marker key={`${pt.id}-${idx}`} position={[pt.lat, pt.lng]} icon={icon}>
                <Popup>
                  <div className="text-xs p-1 text-[#1F2040]">
                    <div className="font-bold text-sm">
                      {isLast ? 'Final Destination' : idx === 0 ? 'Driver Departure' : `Stop #${idx}`}
                    </div>
                    <div>{pt.label || 'Pickup Location'}</div>
                    <div className="text-gray-500 font-mono text-[10px]">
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

