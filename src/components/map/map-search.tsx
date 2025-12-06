'use client';

import { useState, useCallback } from 'react';
import { Search, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { search } from '@/lib/queries';
import type { PlaceWithRelations } from '@/types/database';
import { useDebounce } from '@/hooks/use-debounce';
import { cn } from '@/lib/utils';

interface MapSearchProps {
  onPlaceSelect: (place: PlaceWithRelations) => void;
}

export function MapSearch({ onPlaceSelect }: MapSearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlaceWithRelations[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const debouncedQuery = useDebounce(query, 300);

  const handleSearch = useCallback(async (searchQuery: string) => {
    if (searchQuery.length < 2) {
      setResults([]);
      return;
    }

    setIsLoading(true);
    try {
      const data = await search(searchQuery, 10);
      setResults(data.places as PlaceWithRelations[]);
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Effect to trigger search
  useState(() => {
    handleSearch(debouncedQuery);
  });

  const handleSelect = (place: PlaceWithRelations) => {
    onPlaceSelect(place);
    setQuery('');
    setResults([]);
    setIsOpen(false);
  };

  return (
    <div className="relative">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
            handleSearch(e.target.value);
          }}
          onFocus={() => setIsOpen(true)}
          placeholder="Search places..."
          className="pl-9 bg-background shadow-lg"
        />
        {isLoading && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
        )}
      </div>

      {/* Results Dropdown */}
      {isOpen && results.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-background border rounded-lg shadow-lg overflow-hidden z-50">
          {results.map((place) => (
            <button
              key={place.id}
              onClick={() => handleSelect(place)}
              className="w-full px-4 py-3 text-left hover:bg-muted transition-colors flex items-start gap-3"
            >
              <div className="flex-1 min-w-0">
                <p className="font-medium line-clamp-1">{place.name}</p>
                {place.address && (
                  <p className="text-sm text-muted-foreground line-clamp-1">
                    {place.address}
                  </p>
                )}
              </div>
              {place.creator_count && place.creator_count > 0 && (
                <span className="text-xs text-muted-foreground flex-shrink-0">
                  {place.creator_count} creators
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Click outside to close */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  );
}
