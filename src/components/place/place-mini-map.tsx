'use client';

import { useEffect, useRef, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { loadGoogleMaps } from '@/lib/google-maps';

interface PlaceMiniMapProps {
  lat: number;
  lng: number;
  name: string;
}

export function PlaceMiniMap({ lat, lng, name }: PlaceMiniMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    if (!mapRef.current) return;

    loadGoogleMaps()
      .then(({ Map }) => {
        const map = new Map(mapRef.current!, {
          center: { lat, lng },
          zoom: 15,
          disableDefaultUI: true,
          zoomControl: false,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          gestureHandling: 'none',
        });

        // Add marker
        new google.maps.Marker({
          map,
          position: { lat, lng },
          title: name,
        });

        setIsLoaded(true);
      })
      .catch(console.error);
  }, [lat, lng, name]);

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

  return (
    <div className="relative">
      <div ref={mapRef} className="w-full h-48" />
      <a
        href={mapsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="absolute bottom-2 right-2"
      >
        <Button size="sm" variant="secondary">
          <ExternalLink className="h-3 w-3 mr-1" />
          View Larger
        </Button>
      </a>
    </div>
  );
}
