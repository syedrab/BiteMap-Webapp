'use client';

import { useEffect, useRef, useState } from 'react';
import { loadGoogleMaps } from '@/lib/google-maps';
import { getPlaces } from '@/lib/queries';
import type { Place } from '@/types/database';

export default function MapPage() {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const [places, setPlaces] = useState<Place[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  // Load places
  useEffect(() => {
    getPlaces({ limit: 200 })
      .then(setPlaces)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // Initialize map
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    loadGoogleMaps()
      .then(({ Map }) => {
        mapInstanceRef.current = new Map(mapRef.current!, {
          center: { lat: 32.7767, lng: -96.7970 }, // Dallas
          zoom: 12,
          disableDefaultUI: true,
          zoomControl: true,
          styles: [
            { featureType: 'poi', stylers: [{ visibility: 'off' }] }
          ]
        });
      })
      .catch((err) => {
        console.error('Map error:', err);
        setError('Failed to load map');
      });
  }, []);

  // Add markers when places load
  useEffect(() => {
    if (!mapInstanceRef.current || places.length === 0) return;

    const map = mapInstanceRef.current;

    places.forEach((place) => {
      if (place.latitude && place.longitude) {
        const marker = new google.maps.Marker({
          position: { lat: place.latitude, lng: place.longitude },
          map,
          title: place.name || undefined,
        });

        const infoWindow = new google.maps.InfoWindow({
          content: `
            <div style="padding: 8px; max-width: 200px; font-family: system-ui, sans-serif;">
              <p style="font-weight: 600; margin: 0 0 4px 0; font-size: 14px;">${place.name || 'Unknown'}</p>
              ${place.address ? `<p style="font-size: 12px; color: #666; margin: 0;">${place.address}</p>` : ''}
            </div>
          `
        });

        marker.addListener('click', () => {
          infoWindow.open(map, marker);
        });
      }
    });
  }, [places]);

  if (error) {
    return (
      <div style={{
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#666'
      }}>
        {error}
      </div>
    );
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div ref={mapRef} style={{ width: '100%', height: '100%' }} />
      {loading && (
        <div style={{
          position: 'absolute',
          top: 16,
          left: 16,
          background: '#fff',
          padding: '8px 12px',
          borderRadius: 6,
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          fontSize: 14
        }}>
          Loading places...
        </div>
      )}
    </div>
  );
}
