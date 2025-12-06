'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { loadGoogleMaps } from '@/lib/google-maps';
import type { Place } from '@/types/database';

interface CreatorCoverageMapProps {
  places: Place[];
}

export function CreatorCoverageMap({ places }: CreatorCoverageMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!mapRef.current || places.length === 0) {
      setIsLoading(false);
      return;
    }

    loadGoogleMaps()
      .then(({ Map }) => {
        // Calculate bounds from places
        const bounds = new google.maps.LatLngBounds();
        const validPlaces = places.filter((p) => p.latitude && p.longitude);

        validPlaces.forEach((place) => {
          bounds.extend({ lat: place.latitude!, lng: place.longitude! });
        });

        const map = new Map(mapRef.current!, {
          center: bounds.getCenter(),
          zoom: 12,
          mapId: 'bitemap-creator',
          disableDefaultUI: false,
          zoomControl: true,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
        });

        // Fit bounds if multiple places
        if (validPlaces.length > 1) {
          map.fitBounds(bounds);
        }

        // Add markers with consistent styling
        validPlaces.forEach((place) => {
          const marker = new google.maps.Marker({
            map,
            position: { lat: place.latitude!, lng: place.longitude! },
            title: place.name || undefined,
          });

          // Info window on click
          const infoWindow = new google.maps.InfoWindow({
            content: `
              <div style="padding: 8px; max-width: 200px;">
                <p style="font-weight: 600; margin: 0 0 4px 0;">${place.name}</p>
                ${place.address ? `<p style="font-size: 12px; color: #666; margin: 0;">${place.address}</p>` : ''}
              </div>
            `,
          });

          marker.addListener('click', () => {
            infoWindow.open(map, marker);
          });
        });

        setIsLoading(false);
      })
      .catch((error) => {
        console.error('Error loading map:', error);
        setIsLoading(false);
      });
  }, [places]);

  if (places.length === 0) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-muted">
        <p className="text-muted-foreground">No places to display on map</p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full">
      <div ref={mapRef} className="w-full h-full" />
      {isLoading && (
        <div className="absolute inset-0 bg-background/50 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      )}
    </div>
  );
}
