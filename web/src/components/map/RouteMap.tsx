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

// Automatically fit bounds and resize map container whenever waypoints change
const RouteBoundsHandler: React.FC<{ positions: [number, number][] }> = ({ positions }) => {
  const map = useMap();
  const positionsKey = positions.map((p) => `${p[0].toFixed(5)},${p[1].toFixed(5)}`).join('|');

  useEffect(() => {
    map.invalidateSize();
    if (positions.length > 0) {
      try {
        const bounds = L.latLngBounds(positions);
        map.fitBounds(bounds, { padding: [45, 45], maxZoom: 15 });
      } catch {
        // Fallback
      }
    }
  }, [map, positionsKey]);

  return null;
};

const createWaypointIcon = (index: number, isLast: boolean) => {
  const isStart = index === 0;
  const bg = isLast ? '#DC2626' : isStart ? '#2563EB' : '#0D9488';
  const label = isLast ? 'VIT' : isStart ? 'START' : `${index}`;
  const size = isStart || isLast ? 34 : 28;

  return L.divIcon({
    className: 'route-waypoint-pin',
    html: `
      <div style="
        background-color: ${bg};
        color: #FFFFFF;
        font-weight: 800;
        font-size: ${isStart ? '9px' : '11px'};
        letter-spacing: 0.02em;
        width: ${size}px;
        height: ${size}px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 2px 6px rgba(0,0,0,0.35);
        border: 2px solid #FFFFFF;
      ">
        ${label}
      </div>
    `,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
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

  const validWaypoints = waypoints.filter(
    (p) => Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lng))
  );
  const positions: [number, number][] = validWaypoints.map((p) => [Number(p.lat), Number(p.lng)]);
  const center = positions[Math.floor(positions.length / 2)] || [
    siteConfig.coordinates.lat,
    siteConfig.coordinates.lng,
  ];
  const directBaseline: [number, number][] | null =
    positions.length >= 3 ? [positions[0], positions[positions.length - 1]] : null;
  const pickupCount = Math.max(0, validWaypoints.length - 2);

  return (
    <div className="relative rounded-md overflow-hidden border border-brand-border shadow-sm bg-brand-card">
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

          {/* Direct start -> destination baseline for comparing pickup detour */}
          {directBaseline && (
            <Polyline
              positions={directBaseline}
              pathOptions={{ color: '#94A3B8', weight: 2, opacity: 0.7, dashArray: '6, 8' }}
            />
          )}

          {/* Sequenced multi-stop polyline: [start, ...sequencedStops, destination] */}
          <Polyline
            positions={positions}
            pathOptions={{ color: '#2563EB', weight: 4, opacity: 0.9 }}
          />

          {/* Waypoint Markers */}
          {validWaypoints.map((pt, idx) => {
            const isLast = idx === validWaypoints.length - 1;
            const isStart = idx === 0;
            const icon = createWaypointIcon(idx, isLast);
            const zIndexOffset = isStart ? 200 : isLast ? 250 : 400 + idx;

            return (
              <Marker
                key={`${pt.id}-${idx}-${pt.lat}-${pt.lng}`}
                position={[Number(pt.lat), Number(pt.lng)]}
                icon={icon}
                zIndexOffset={zIndexOffset}
              >
                <Popup>
                  <div className="text-xs p-1 text-slate-800">
                    <div className="font-semibold text-xs">
                      {isLast
                        ? 'Final Destination (VIT Pune)'
                        : isStart
                        ? 'Driver Start Location'
                        : `Pickup Stop #${idx}`}
                    </div>
                    <div className="text-slate-600 mt-0.5">{pt.label || 'Pickup Location'}</div>
                    <div className="text-slate-400 font-mono text-[10px] mt-0.5">
                      {Number(pt.lat).toFixed(4)}, {Number(pt.lng).toFixed(4)}
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>

      {/* Compact Route Legend */}
      <div className="px-3 py-1.5 bg-brand-surface/80 border-t border-brand-border flex flex-wrap items-center justify-between gap-2 text-[11px] text-brand-text-muted">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB] inline-block" />
            <span>Start</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#0D9488] inline-block" />
            <span>Pickup Stops ({pickupCount})</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626] inline-block" />
            <span>VIT Pune</span>
          </span>
        </div>
        {directBaseline && <span className="italic">Dashed: Direct corridor baseline</span>}
      </div>
    </div>
  );
};

export default RouteMap;
