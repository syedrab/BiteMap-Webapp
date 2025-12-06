'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Search, MapPin, User, Video, Loader2 } from 'lucide-react';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command';
import { useUIStore } from '@/store/ui';
import { search } from '@/lib/queries';
import type { Place, CreatorWithProfile, VideoWithRelations } from '@/types/database';
import { useDebounce } from '@/hooks/use-debounce';

export function GlobalSearch() {
  const router = useRouter();
  const { isSearchOpen, setSearchOpen, searchQuery, setSearchQuery } = useUIStore();
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState<{
    places: Place[];
    creators: CreatorWithProfile[];
    videos: VideoWithRelations[];
  }>({ places: [], creators: [], videos: [] });

  const debouncedQuery = useDebounce(searchQuery, 300);

  const handleSearch = useCallback(async (query: string) => {
    if (query.length < 2) {
      setResults({ places: [], creators: [], videos: [] });
      return;
    }

    setIsLoading(true);
    try {
      const data = await search(query);
      setResults(data);
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    handleSearch(debouncedQuery);
  }, [debouncedQuery, handleSearch]);

  const handleSelect = (type: string, id: string) => {
    setSearchOpen(false);
    setSearchQuery('');

    switch (type) {
      case 'place':
        router.push(`/place/${id}`);
        break;
      case 'creator':
        router.push(`/creator/${id}`);
        break;
      case 'video':
        // Open video modal instead of navigating
        router.push(`/?video=${id}`);
        break;
    }
  };

  // Keyboard shortcut
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setSearchOpen(!isSearchOpen);
      }
    };

    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, [isSearchOpen, setSearchOpen]);

  const hasResults =
    results.places.length > 0 ||
    results.creators.length > 0 ||
    results.videos.length > 0;

  return (
    <CommandDialog open={isSearchOpen} onOpenChange={setSearchOpen}>
      <CommandInput
        placeholder="Search places, creators, or videos..."
        value={searchQuery}
        onValueChange={setSearchQuery}
      />
      <CommandList>
        {isLoading ? (
          <div className="flex items-center justify-center py-6">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : !hasResults && searchQuery.length >= 2 ? (
          <CommandEmpty>No results found.</CommandEmpty>
        ) : null}

        {results.places.length > 0 && (
          <CommandGroup heading="Places">
            {results.places.map((place) => (
              <CommandItem
                key={place.id}
                value={`place-${place.id}`}
                onSelect={() => handleSelect('place', place.id)}
                className="flex items-center gap-2"
              >
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <div className="flex flex-col">
                  <span>{place.name}</span>
                  {place.address && (
                    <span className="text-xs text-muted-foreground">
                      {place.address}
                    </span>
                  )}
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {results.creators.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Creators">
              {results.creators.map((creator) => (
                <CommandItem
                  key={creator.id}
                  value={`creator-${creator.id}`}
                  onSelect={() => handleSelect('creator', creator.id)}
                  className="flex items-center gap-2"
                >
                  <User className="h-4 w-4 text-muted-foreground" />
                  <div className="flex flex-col">
                    <span>{creator.full_name || creator.name}</span>
                    {creator.profiles?.[0]?.username && (
                      <span className="text-xs text-muted-foreground">
                        @{creator.profiles[0].username}
                      </span>
                    )}
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        {results.videos.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Videos">
              {results.videos.map((video) => (
                <CommandItem
                  key={video.id}
                  value={`video-${video.id}`}
                  onSelect={() => handleSelect('video', video.id)}
                  className="flex items-center gap-2"
                >
                  <Video className="h-4 w-4 text-muted-foreground" />
                  <div className="flex flex-col">
                    <span className="line-clamp-1">
                      {video.caption || 'Untitled Video'}
                    </span>
                    {video.place?.name && (
                      <span className="text-xs text-muted-foreground">
                        {video.place.name}
                      </span>
                    )}
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}

        {searchQuery.length < 2 && (
          <div className="py-6 text-center text-sm text-muted-foreground">
            <p>Type at least 2 characters to search</p>
            <p className="mt-1 text-xs">
              Press{' '}
              <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium">
                <span className="text-xs">⌘</span>K
              </kbd>{' '}
              to open search
            </p>
          </div>
        )}
      </CommandList>
    </CommandDialog>
  );
}
