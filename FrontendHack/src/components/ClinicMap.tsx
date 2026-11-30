import { useEffect, useMemo } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Link } from 'react-router-dom';
import type { Clinic } from '../types';

interface Props {
  center: { lat: number; lng: number } | null;
  clinics: Clinic[];
  activeId?: number | null;
  onSelect?: (id: number | null) => void;
  /** When set, clicking empty map sets the user's position (a way to fix a wrong browser location). */
  onPick?: (pos: { lat: number; lng: number }) => void;
  height?: number | string;
}

function PickHandler({ onPick }: { onPick?: Props['onPick'] }) {
  useMapEvents({ click: (e) => onPick?.({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}

const clinicIcon = (active: boolean, index: number) =>
  L.divIcon({
    className: '',
    iconSize: [30, 40],
    iconAnchor: [15, 40],
    popupAnchor: [0, -36],
    // `marker-drop` plays the small bounce on mount; the delay staggers the markers.
    html: `<div class="marker-drop" style="animation-delay:${Math.min(index, 12) * 60}ms">
      <svg width="30" height="40" viewBox="0 0 30 40" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M15 1C7.8 1 2 6.8 2 14c0 9.6 13 25 13 25s13-15.4 13-25C28 6.8 22.2 1 15 1z" fill="${active ? '#B08D57' : '#1F2A44'}" stroke="#FAF7F0" stroke-width="2"/>
        <path d="M15 8v12M9 14h12" stroke="#FAF7F0" stroke-width="2.6" stroke-linecap="round"/>
      </svg></div>`,
  });

const youIcon = L.divIcon({
  className: '',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
  html: '<div style="width:18px;height:18px;border-radius:50%;background:#2F4A3A;border:3px solid #FAF7F0;box-shadow:0 0 0 2px #2F4A3A"></div>',
});

function Recenter({ center, clinics }: { center: Props['center']; clinics: Clinic[] }) {
  const map = useMap();
  useEffect(() => {
    const pts: [number, number][] = clinics
      .filter((c) => c.address?.latitude != null && c.address?.longitude != null)
      .map((c) => [c.address!.latitude!, c.address!.longitude!]);
    if (center) pts.push([center.lat, center.lng]);
    if (pts.length > 1) map.fitBounds(L.latLngBounds(pts), { padding: [40, 40], maxZoom: 15, animate: true });
    else if (pts.length === 1) map.setView(pts[0], 14, { animate: true });
  }, [center, clinics, map]);
  return null;
}

/** OpenStreetMap tiles via react-leaflet (no API key). Markers drop in with a small bounce. */
export function ClinicMap({ center, clinics, activeId, onSelect, onPick, height = 420 }: Props) {
  const valid = useMemo(
    () => clinics.filter((c) => c.address?.latitude != null && c.address?.longitude != null),
    [clinics],
  );
  const start: [number, number] = center ? [center.lat, center.lng] : [20.5937, 78.9629];

  return (
    <div className="overflow-hidden rounded-lg border border-line shadow-card" style={{ height }}>
      <MapContainer center={start} zoom={center ? 12 : 4} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Recenter center={center} clinics={valid} />
        {onPick && <PickHandler onPick={onPick} />}
        {center && <Marker position={[center.lat, center.lng]} icon={youIcon} title="Your location" />}
        {valid.map((c, i) => (
          <Marker
            key={c.id}
            position={[c.address!.latitude!, c.address!.longitude!]}
            icon={clinicIcon(activeId === c.id, i)}
            title={c.clinicName ?? 'Clinic'}
            eventHandlers={{ click: () => onSelect?.(c.id), popupclose: () => onSelect?.(null) }}
          >
            <Popup>
              <div className="font-sans">
                <p className="font-serif text-base font-semibold text-navy">{c.clinicName}</p>
                {c.speciality && <p className="text-sm text-ink-soft">{c.speciality}</p>}
                {c.distance != null && <p className="text-xs text-ink-muted">{c.distance.toFixed(1)} km away</p>}
                {c.doctor?.id != null && (
                  <Link to={`/patient/clinic/${c.doctor.id}`} className="mt-1 inline-block text-sm font-medium text-gold-dark underline">
                    View &amp; book
                  </Link>
                )}
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
