'use client';

import { useState, useCallback, useEffect } from 'react';
import { MapFilters } from '@/components/map/map-filters';
import { MapView } from '@/components/map/map-view';
import { PlacePreviewCard } from '@/components/map/place-preview-card';
import { MapSearch } from '@/components/map/map-search';
import { getPlacesWithCreatorCount } from '@/lib/queries';
import type { PlaceWithRelations, MapFilters as MapFiltersType } from '@/types/database';

export default function MapPage() {
  const [places, setPlaces] = useState<PlaceWithRelations[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<PlaceWithRelations | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [bounds, setBounds] = useState<{
    north: number;
    south: number;
    east: number;
    west: number;
  } | null>(null);
  const [filters, setFilters] = useState<MapFiltersType>({
    cuisines: [],
    priceRange: [],
    dietary: [],
    minCreatorCount: 1,
    creatorId: null,
    openNow: false,
  });

  const loadPlaces = useCallback(async () => {
    if (!bounds) return;

    setIsLoading(true);
    try {
      const data = await getPlacesWithCreatorCount({
        bounds,
        limit: 200,
      });

      // Apply local filters
      let filteredData = data;

      if (filters.minCreatorCount > 1) {
        filteredData = filteredData.filter(
          (p) => (p.creator_count || 0) >= filters.minCreatorCount
        );
      }

      if (filters.priceRange.length > 0) {
        filteredData = filteredData.filter(
          (p) => p.price_level && filters.priceRange.includes(p.price_level)
        );
      }

      setPlaces(filteredData);
    } catch (error) {
      console.error('Failed to load places:', error);
    } finally {
      setIsLoading(false);
    }
  }, [bounds, filters]);

  useEffect(() => {
    loadPlaces();
  }, [loadPlaces]);

  const handleBoundsChange = useCallback(
    (newBounds: { north: number; south: number; east: number; west: number }) => {
      setBounds(newBounds);
    },
    []
  );

  const handlePlaceClick = (place: PlaceWithRelations) => {
    setSelectedPlace(place);
  };

  const handleClosePreview = () => {
    setSelectedPlace(null);
  };

  return (
    <div className="h-[calc(100vh-64px)] flex">
      {/* Filters Sidebar */}
      <MapFilters filters={filters} onFiltersChange={setFilters} />

      {/* Map Container */}
      <div className="flex-1 relative">
        {/* Search Bar */}
        <div className="absolute top-4 left-4 right-4 z-10 md:left-auto md:right-4 md:w-96">
          <MapSearch onPlaceSelect={handlePlaceClick} />
        </div>

        {/* Map */}
        <MapView
          places={places}
          selectedPlace={selectedPlace}
          onBoundsChange={handleBoundsChange}
          onPlaceClick={handlePlaceClick}
          isLoading={isLoading}
        />

        {/* Place Preview Card */}
        {selectedPlace && (
          <PlacePreviewCard place={selectedPlace} onClose={handleClosePreview} />
        )}
      </div>
    </div>
  );
}
