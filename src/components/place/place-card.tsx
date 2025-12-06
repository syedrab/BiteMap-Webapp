'use client';

import Image from 'next/image';
import Link from 'next/link';
import { MapPin, Star, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { PlaceWithRelations } from '@/types/database';
import { formatPrice } from '@/lib/format';

interface PlaceCardProps {
  place: PlaceWithRelations;
  showCreatorCount?: boolean;
}

export function PlaceCard({ place, showCreatorCount = true }: PlaceCardProps) {
  const imageUrl = place.photo_reference
    ? `https://maps.googleapis.com/maps/api/place/photo?maxwidth=400&photo_reference=${place.photo_reference}&key=${process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}`
    : '/placeholder-restaurant.jpg';

  return (
    <Link href={`/place/${place.id}`} className="group block">
      <div className="relative overflow-hidden rounded-lg aspect-[4/3] bg-muted">
        <Image
          src={imageUrl}
          alt={place.name || 'Restaurant'}
          fill
          className="object-cover transition-transform group-hover:scale-105"
          sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
        />

        {/* Price badge */}
        {place.price_level && (
          <Badge variant="secondary" className="absolute top-2 right-2">
            {formatPrice(place.price_level)}
          </Badge>
        )}

        {/* Creator count */}
        {showCreatorCount && place.creator_count && place.creator_count > 0 && (
          <div className="absolute bottom-2 left-2 flex items-center gap-1 text-xs text-white bg-black/60 px-2 py-1 rounded-full">
            <Users className="h-3 w-3" />
            <span>{place.creator_count} creators</span>
          </div>
        )}
      </div>

      <div className="mt-2">
        <h3 className="font-medium line-clamp-1 group-hover:underline">
          {place.name}
        </h3>

        <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
          {place.rating && (
            <div className="flex items-center gap-1">
              <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
              <span>{place.rating.toFixed(1)}</span>
            </div>
          )}

          {place.tags && place.tags.length > 0 && (
            <>
              <span>·</span>
              <span className="line-clamp-1">{place.tags[0]}</span>
            </>
          )}
        </div>

        {place.address && (
          <p className="flex items-center gap-1 mt-1 text-xs text-muted-foreground line-clamp-1">
            <MapPin className="h-3 w-3 flex-shrink-0" />
            {place.address}
          </p>
        )}
      </div>
    </Link>
  );
}
