import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import { TerritoryDto } from '../types';
import { useAuthStore } from '../store/useAuthStore';
import { useGoogleMaps } from '../hooks/useGoogleMaps';
import { Loader, Layers } from 'lucide-react';

const MAP_DARK_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#111827' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#111827' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#6b7280' }] },
  { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#d1d5db' }] },
  { featureType: 'poi', elementType: 'labels.text.fill', stylers: [{ color: '#9ca3af' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#064e3b' }] },
  { featureType: 'poi.park', elementType: 'labels.text.fill', stylers: [{ color: '#10b981' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#1f2937' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#111827' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#9ca3af' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#374151' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#1f2937' }] },
  { featureType: 'road.highway', elementType: 'labels.text.fill', stylers: [{ color: '#f3f4f6' }] },
  { featureType: 'transit', elementType: 'geometry', stylers: [{ color: '#1f2937' }] },
  { featureType: 'transit.station', elementType: 'labels.text.fill', stylers: [{ color: '#9ca3af' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#1e3a8a' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#3b82f6' }] },
  { featureType: 'water', elementType: 'labels.text.stroke', stylers: [{ color: '#1e3a8a' }] }
];

export default function MapPage() {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const infoWindowRef = useRef<google.maps.InfoWindow | null>(null);
  const polygonsRef = useRef<google.maps.Polygon[]>([]);
  const isMapsScriptLoaded = useGoogleMaps();
  const currentUser = useAuthStore((state) => state.user);

  const [mapCenter, setMapCenter] = useState<google.maps.LatLngLiteral>({
    lat: 37.7749,
    lng: -122.4194
  });

  // Query all territories
  const { data: territories, isLoading: territoriesLoading } = useQuery<TerritoryDto[]>({
    queryKey: ['allTerritories'],
    queryFn: async () => {
      const response = await api.get('/territories');
      return response.data;
    }
  });

  // Fetch current coordinates to center the map initially
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setMapCenter({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude
          });
        },
        () => {
          // Fallback or ignore
        }
      );
    }
  }, []);

  // Initialize the Map
  useEffect(() => {
    if (!isMapsScriptLoaded || !mapRef.current) return;

    // Create Map instance
    const map = new google.maps.Map(mapRef.current, {
      center: mapCenter,
      zoom: 14,
      styles: MAP_DARK_STYLE,
      disableDefaultUI: false,
      zoomControl: true,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false
    });

    mapInstanceRef.current = map;
    infoWindowRef.current = new google.maps.InfoWindow();

    // Create current position marker
    new google.maps.Marker({
      position: mapCenter,
      map: map,
      icon: {
        path: google.maps.SymbolPath.CIRCLE,
        scale: 7,
        fillColor: '#3B82F6',
        fillOpacity: 1,
        strokeColor: '#FFFFFF',
        strokeWeight: 2
      },
      title: 'Your Location'
    });

    return () => {
      // Clean up previous polygons
      polygonsRef.current.forEach((polygon) => polygon.setMap(null));
      polygonsRef.current = [];
    };
  }, [isMapsScriptLoaded]);

  // Center map on user coordinates when they are updated
  useEffect(() => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setCenter(mapCenter);
    }
  }, [mapCenter]);

  // Draw Polygons when territories are loaded
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !territories || !isMapsScriptLoaded) return;

    console.log("Territories", territories);

    // Remove previous polygons
    polygonsRef.current.forEach((poly) => poly.setMap(null));
    polygonsRef.current = [];

    // Draw each territory
    territories.forEach((t) => {
      try {
        const path: google.maps.LatLngLiteral[] = JSON.parse(t.polygonJson);
        console.log("Coordinates", path);
        const isMyTerritory = t.userId === currentUser?.id;

        // styling parameters based on ownership
        const strokeColor = isMyTerritory ? '#3B82F6' : '#EF4444';
        const fillColor = isMyTerritory ? '#3B82F6' : '#EF4444';

        const polygon = new google.maps.Polygon({
          paths: path,
          strokeColor: strokeColor,
          strokeOpacity: 0.85,
          strokeWeight: 2,
          fillColor: fillColor,
          fillOpacity: 0.35,
          map: map
        });

        // Add Click Listener to Polygon
        polygon.addListener('click', (event: google.maps.MapMouseEvent) => {
          if (!event.latLng || !infoWindowRef.current) return;

          const date = new Date(t.capturedAt).toLocaleString();
          const contentString = `
            <div style="color: #1e293b; padding: 6px; font-family: sans-serif;">
              <h3 style="margin: 0 0 4px 0; font-size: 14px; font-weight: 700;">
                🏰 ${t.username}'s Territory
              </h3>
              <p style="margin: 0 0 4px 0; font-size: 12px; color: #475569;">
                <strong>Area:</strong> ${t.area.toFixed(4)} km²
              </p>
              <p style="margin: 0; font-size: 11px; color: #64748b;">
                <strong>Captured:</strong> ${date}
              </p>
            </div>
          `;

          infoWindowRef.current.setContent(contentString);
          infoWindowRef.current.setPosition(event.latLng);
          infoWindowRef.current.open(map);
        });

        polygonsRef.current.push(polygon);
      } catch (err) {
        console.error('Failed to parse polygon path for territory: ' + t.id, err);
      }
    });

    // Optionally auto-adjust zoom bounds to fit all territories if they exist
    if (territories.length > 0 && mapInstanceRef.current) {
      const bounds = new google.maps.LatLngBounds();
      let hasPoints = false;
      territories.forEach((t) => {
        try {
          const path: google.maps.LatLngLiteral[] = JSON.parse(t.polygonJson);
          path.forEach((pt) => {
            bounds.extend(pt);
            hasPoints = true;
          });
        } catch (e) {}
      });

      if (hasPoints) {
        mapInstanceRef.current.fitBounds(bounds);
      }
    }
  }, [territories, isMapsScriptLoaded, currentUser]);

  return (
    <div className="flex flex-col flex-1 h-[calc(100vh-140px)] space-y-4">
      {/* Title block */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center gap-3">
            <Layers className="text-blue-500" size={32} />
            World Conquest Map
          </h1>
          <p className="text-slate-400 text-sm mt-1">Real-time view of captured zones globally.</p>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 bg-slate-900/60 border border-slate-800 rounded-xl px-4 py-2 text-xs font-semibold text-slate-300 w-fit">
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded bg-blue-500/35 border border-blue-500/80" />
            Your Lands
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded bg-red-500/35 border border-red-500/80" />
            Opponents
          </div>
        </div>
      </div>

      {/* Map display */}
      <div className="flex-1 glass-panel rounded-3xl overflow-hidden shadow-2xl relative border border-white/5">
        {(!isMapsScriptLoaded || territoriesLoading) && (
          <div className="absolute inset-0 z-10 bg-slate-950/80 flex flex-col items-center justify-center gap-3">
            <Loader size={40} className="animate-spin text-blue-500" />
            <span className="text-sm text-slate-400 font-bold">Synchronizing territories...</span>
          </div>
        )}
        <div ref={mapRef} className="absolute inset-0 w-full h-full" />
      </div>
    </div>
  );
}
