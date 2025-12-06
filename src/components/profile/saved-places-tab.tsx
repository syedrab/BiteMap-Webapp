'use client';

import { useEffect, useState } from 'react';
import { Bookmark, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PlaceCard } from '@/components/place/place-card';
import { Skeleton } from '@/components/ui/skeleton';
import { createClient } from '@/lib/supabase/client';
import type { Place } from '@/types/database';
import Link from 'next/link';

interface SavedPlacesTabProps {
  userId: string;
}

export function SavedPlacesTab({ userId }: SavedPlacesTabProps) {
  const [places, setPlaces] = useState<Place[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadSavedPlaces() {
      const supabase = createClient();

      const { data, error } = await supabase
        .from('Saved_Places')
        .select(`
          *,
          place:Places(*)
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (!error && data) {
        setPlaces(data.map((item) => item.place).filter(Boolean) as Place[]);
      }

      setIsLoading(false);
    }

    loadSavedPlaces();
  }, [userId]);

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i}>
            <Skeleton className="aspect-[4/3] rounded-lg" />
            <Skeleton className="h-4 w-full mt-2" />
            <Skeleton className="h-3 w-24 mt-1" />
          </div>
        ))}
      </div>
    );
  }

  if (places.length === 0) {
    return (
      <div className="text-center py-12">
        <Bookmark className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
        <h3 className="text-lg font-medium mb-2">No saved places yet</h3>
        <p className="text-muted-foreground mb-4">
          Save places you want to visit and they'll appear here.
        </p>
        <Button asChild>
          <Link href="/map">
            <MapPin className="h-4 w-4 mr-2" />
            Explore the Map
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-muted-foreground">
          {places.length} saved place{places.length !== 1 ? 's' : ''}
        </p>
        <Button variant="outline" size="sm" asChild>
          <Link href="/map?saved=true">
            <MapPin className="h-4 w-4 mr-2" />
            View on Map
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {places.map((place) => (
          <PlaceCard key={place.id} place={place} />
        ))}
      </div>
    </div>
  );
}
