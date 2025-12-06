'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { loadGoogleMaps } from '@/lib/google-maps';
import type { PlaceWithRelations } from '@/types/database';

interface MapViewProps {
  places: PlaceWithRelations[];
  selectedPlace: PlaceWithRelations | null;
  onBoundsChange: (bounds: {
    north: number;
    south: number;
    east: number;
    west: number;
  }) => void;
  onPlaceClick: (place: PlaceWithRelations) => void;
  isLoading?: boolean;
}

// Default center (Dallas, TX)
const DEFAULT_CENTER = { lat: 32.7767, lng: -96.7970 };
const DEFAULT_ZOOM = 13;

export function MapView({
  places,
  selectedPlace,
  onBoundsChange,
  onPlaceClick,
  isLoading,
}: MapViewProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [markers, setMarkers] = useState<google.maps.Marker[]>([]);
  const [isMapLoading, setIsMapLoading] = useState(true);

  // Initialize map
  useEffect(() => {
    if (!mapRef.current) return;

    loadGoogleMaps()
      .then(({ Map }) => {
        const mapInstance = new Map(mapRef.current!, {
          center: DEFAULT_CENTER,
          zoom: DEFAULT_ZOOM,
          mapId: 'bitemap-main',
          disableDefaultUI: false,
          zoomControl: true,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
        });

        // Get user location
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            (position) => {
              mapInstance.setCenter({
                lat: position.coords.latitude,
                lng: position.coords.longitude,
              });
            },
            () => {
              // User denied location, stay at default
            }
          );
        }

        // Listen for bounds changes
        mapInstance.addListener('idle', () => {
          const bounds = mapInstance.getBounds();
          if (bounds) {
            const ne = bounds.getNorthEast();
            const sw = bounds.getSouthWest();
            onBoundsChange({
              north: ne.lat(),
              south: sw.lat(),
              east: ne.lng(),
              west: sw.lng(),
            });
          }
        });

        setMap(mapInstance);
        setIsMapLoading(false);
      })
      .catch((error) => {
        console.error('Error loading Google Maps:', error);
        setIsMapLoading(false);
      });

    return () => {
      // Cleanup
    };
  }, [onBoundsChange]);

  // Update markers when places change
  useEffect(() => {
    if (!map) return;

    // Clear existing markers
    markers.forEach((marker) => {
      marker.setMap(null);
    });

    // Create new markers
    const newMarkers = places
      .filter((place) => place.latitude && place.longitude)
      .map((place) => {
        const marker = new google.maps.Marker({
          map,
          position: { lat: place.latitude!, lng: place.longitude! },
          title: place.name || undefined,
          label: {
            text: String(place.creator_count || 1),
            color: 'white',
            fontSize: '12px',
            fontWeight: 'bold',
          },
        });

        marker.addListener('click', () => {
          onPlaceClick(place);
        });

        return marker;
      });

    setMarkers(newMarkers);
  }, [map, places, onPlaceClick, markers]);

  // Center on selected place
  useEffect(() => {
    if (!map || !selectedPlace?.latitude || !selectedPlace?.longitude) return;

    map.panTo({
      lat: selectedPlace.latitude,
      lng: selectedPlace.longitude,
    });
  }, [map, selectedPlace]);

  return (
    <div className="relative w-full h-full">
      <div ref={mapRef} className="w-full h-full" />

      {/* Loading overlay */}
      {(isMapLoading || isLoading) && (
        <div className="absolute inset-0 bg-background/50 flex items-center justify-center">
          <div className="flex items-center gap-2 bg-background px-4 py-2 rounded-lg shadow">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span>{isMapLoading ? 'Loading map...' : 'Loading places...'}</span>
          </div>
        </div>
      )}

      {/* Places count */}
      {!isMapLoading && (
        <div className="absolute bottom-4 left-4 bg-background px-3 py-1.5 rounded-full shadow text-sm">
          {places.length} places
        </div>
      )}
    </div>
  );
}
