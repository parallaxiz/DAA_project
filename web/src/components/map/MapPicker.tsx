import React, { useEffect } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  Circle,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import L from 'leaflet';
import { Crosshair } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext.js';
import { siteConfig } from '../../config/site.js';

export interface PickedPoint {
  lat: number;
  lng: number;
  label?: string;
}

export interface WaypointItem {
  label: string;
  lat: number;
  lng: number;
  stop_order: number;
}

export interface CorridorPeerSuggestion {
  id: string;
  name: string;
  lat: number;
  lng: number;
  department?: string;
  perpendicular_km?: number;
  detour_km?: number;
}

const createPinIcon = (bg: string, label: string) =>
  L.divIcon({
    className: 'map-picker-pin',
    html: `
      <div style="position: relative; display: flex; flex-direction: column; align-items: center;">
        <div style="
          background-color: ${bg};
          color: #1F2040;
          font-weight: 800;
          font-size: 10px;
          min-width: 28px;
          height: 28px;
          padding: 0 6px;
          border-radius: 9999px;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 3px 10px rgba(0,0,0,0.3);
          border: 2px solid #FFFFFF;
          white-space: nowrap;
        ">${label}</div>
        <div style="
          width: 0;
          height: 0;
          border-left: 5px solid transparent;
          border-right: 5px solid transparent;
          border-top: 7px solid ${bg};
          margin-top: -2px;
        "></div>
      </div>
    `,
    iconSize: [34, 38],
    iconAnchor: [17, 36],
    popupAnchor: [0, -34],
  });

const campusIcon = createPinIcon('#FF7171', 'VIT');
const peerIcon = createPinIcon('#FFA940', 'PEER');

const MapResizeFix: React.FC<{ center?: [number, number] }> = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    map.invalidateSize();
    const t = setTimeout(() => map.invalidateSize(), 200);
    return () => clearTimeout(t);
  }, [map]);

  useEffect(() => {
    if (center) {
      map.panTo(center, { animate: true });
    }
  }, [center?.[0], center?.[1], map]);

  return null;
};

const ClickCapture: React.FC<{ onPick: (lat: number, lng: number) => void }> = ({ onPick }) => {
  useMapEvents({
    click(e) {
      onPick(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    },
  });
  return null;
};

interface SingleMapPickerProps {
  mode?: 'single';
  value: PickedPoint;
  onChange: (pt: PickedPoint) => void;
  showRouteToCampus?: boolean;
  markerColor?: string;
  markerLabel?: string;
  height?: string;
  hintText?: string;
}

interface WaypointsMapPickerProps {
  mode: 'waypoints';
  waypoints: WaypointItem[];
  onMapClick: (lat: number, lng: number) => void;
  suggestedPeers?: CorridorPeerSuggestion[];
  onPeerClick?: (peer: CorridorPeerSuggestion) => void;
  corridorRadiusKm?: number;
  height?: string;
  hintText?: string;
}

type MapPickerProps = SingleMapPickerProps | WaypointsMapPickerProps;

export const MapPicker: React.FC<MapPickerProps> = (props) => {
  const { theme } = useTheme();
  const mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN;
  const tileUrl = mapboxToken
    ? `https://api.mapbox.com/styles/v1/mapbox/${theme === 'dark' ? 'dark-v11' : 'streets-v12'}/tiles/256/{z}/{x}/{y}?access_token=${mapboxToken}`
    : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
  const tileAttribution = mapboxToken
    ? '&copy; <a href="https://www.mapbox.com/about/maps/">Mapbox</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

  const height = props.height || '280px';

  const handleLocateMe = () => {
    if (!('geolocation' in navigator)) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        if (props.mode === 'waypoints') {
          props.onMapClick(lat, lng);
        } else {
          props.onChange({ lat, lng, label: 'Current GPS Location' });
        }
      },
      () => {
        // Ignore geolocation errors silently
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  if (props.mode === 'waypoints') {
    const positions: [number, number][] = props.waypoints.map((w) => [w.lat, w.lng]);
    const center: [number, number] =
      positions.length > 0
        ? [positions[0][0], positions[0][1]]
        : [siteConfig.coordinates.lat, siteConfig.coordinates.lng];

    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] text-brand-text-muted">
          <span>
            {props.hintText || 'Click anywhere on the map to add/update stops along your route.'}
          </span>
          <button
            type="button"
            onClick={handleLocateMe}
            className="inline-flex items-center space-x-1 px-2 py-1 rounded border border-brand-border bg-brand-card hover:bg-brand-surface text-brand-text font-medium min-h-[28px]"
          >
            <Crosshair className="w-3 h-3 text-brand-primary" />
            <span>Use GPS</span>
          </button>
        </div>

        <div
          className="rounded-md overflow-hidden border border-brand-border relative"
          style={{ height }}
        >
          <MapContainer center={center} zoom={12} scrollWheelZoom={true} className="w-full h-full">
            <MapResizeFix />
            <ClickCapture onPick={props.onMapClick} />
            <TileLayer
              key={tileUrl}
              attribution={tileAttribution}
              url={tileUrl}
              tileSize={256}
              maxZoom={19}
            />

            {positions.length >= 2 && (
              <Polyline
                positions={positions}
                pathOptions={{ color: '#9FA0FF', weight: 4, opacity: 0.9 }}
              />
            )}

            {props.waypoints.map((wp, idx) => {
              const isLast = idx === props.waypoints.length - 1;
              const isFirst = idx === 0;
              const icon = isLast
                ? campusIcon
                : createPinIcon(isFirst ? '#9FA0FF' : '#D5E8E6', isFirst ? 'START' : `${idx}`);

              return (
                <Marker key={`${idx}-${wp.lat}-${wp.lng}`} position={[wp.lat, wp.lng]} icon={icon}>
                  <Popup>
                    <div className="text-xs">
                      <strong className="block text-[#1F2040]">{wp.label}</strong>
                      <span className="text-[11px] text-gray-600">
                        Stop #{idx + 1} &bull; {wp.lat.toFixed(4)}, {wp.lng.toFixed(4)}
                      </span>
                    </div>
                  </Popup>
                </Marker>
              );
            })}

            {props.suggestedPeers?.map((peer) => (
              <Marker
                key={peer.id}
                position={[peer.lat, peer.lng]}
                icon={peerIcon}
                eventHandlers={{
                  click: () => {
                    if (props.onPeerClick) props.onPeerClick(peer);
                  },
                }}
              >
                <Popup>
                  <div className="text-xs space-y-1">
                    <strong className="block text-[#1F2040]">{peer.name}</strong>
                    <span className="block text-[11px] text-gray-600">
                      {peer.department || 'VIT Student'}
                      {peer.perpendicular_km !== undefined
                        ? ` • ${peer.perpendicular_km.toFixed(1)} km off route`
                        : ''}
                    </span>
                    {props.onPeerClick && (
                      <button
                        type="button"
                        onClick={() => props.onPeerClick!(peer)}
                        className="mt-1 px-2 py-0.5 bg-[#9FA0FF] text-[#1F2040] font-semibold rounded text-[11px]"
                      >
                        + Add Pickup Stop
                      </button>
                    )}
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      </div>
    );
  }

  // Single-point mode
  const singleIcon = createPinIcon(props.markerColor || '#9FA0FF', props.markerLabel || 'PIN');
  const routeToCampus: [number, number][] = [
    [props.value.lat, props.value.lng],
    [siteConfig.coordinates.lat, siteConfig.coordinates.lng],
  ];

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px] text-brand-text-muted">
        <span>
          {props.hintText ||
            `Click map to pick coordinates (${props.value.lat.toFixed(4)}, ${props.value.lng.toFixed(4)})`}
        </span>
        <button
          type="button"
          onClick={handleLocateMe}
          className="inline-flex items-center space-x-1 px-2 py-1 rounded border border-brand-border bg-brand-card hover:bg-brand-surface text-brand-text font-medium min-h-[28px]"
        >
          <Crosshair className="w-3 h-3 text-brand-primary" />
          <span>Use My GPS</span>
        </button>
      </div>

      <div
        className="rounded-md overflow-hidden border border-brand-border relative"
        style={{ height }}
      >
        <MapContainer
          center={[props.value.lat, props.value.lng]}
          zoom={12}
          scrollWheelZoom={true}
          className="w-full h-full"
        >
          <MapResizeFix center={[props.value.lat, props.value.lng]} />
          <ClickCapture
            onPick={(lat, lng) =>
              props.onChange({
                lat,
                lng,
                label: `Pinned (${lat.toFixed(3)}, ${lng.toFixed(3)})`,
              })
            }
          />
          <TileLayer
            key={tileUrl}
            attribution={tileAttribution}
            url={tileUrl}
            tileSize={256}
            maxZoom={19}
          />

          {props.showRouteToCampus && (
            <>
              <Polyline
                positions={routeToCampus}
                pathOptions={{ color: '#9FA0FF', weight: 3, dashArray: '6, 6', opacity: 0.85 }}
              />
              <Marker
                position={[siteConfig.coordinates.lat, siteConfig.coordinates.lng]}
                icon={campusIcon}
              >
                <Popup>
                  <strong className="text-xs text-[#1F2040]">VIT Pune Campus (Destination)</strong>
                </Popup>
              </Marker>
            </>
          )}

          <Circle
            center={[props.value.lat, props.value.lng]}
            radius={600}
            pathOptions={{ color: '#9FA0FF', fillColor: '#9FA0FF', fillOpacity: 0.12, weight: 1 }}
          />
          <Marker position={[props.value.lat, props.value.lng]} icon={singleIcon}>
            <Popup>
              <div className="text-xs">
                <strong className="block text-[#1F2040]">
                  {props.value.label || 'Selected Location'}
                </strong>
                <span className="text-[11px] text-gray-600">
                  {props.value.lat.toFixed(5)}, {props.value.lng.toFixed(5)}
                </span>
              </div>
            </Popup>
          </Marker>
        </MapContainer>
      </div>
    </div>
  );
};

export default MapPicker;
