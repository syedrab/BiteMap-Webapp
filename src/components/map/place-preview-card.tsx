'use client';

import Image from 'next/image';
import Link from 'next/link';
import { X, Star, Users, MapPin, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { PlaceWithRelations } from '@/types/database';
import { formatPrice } from '@/lib/format';

interface PlacePreviewCardProps {
  place: PlaceWithRelations;
  onClose: () => void;
}

export function PlacePreviewCard({ place, onClose }: PlacePreviewCardProps) {
  const imageUrl = place.photo_reference
    ? `https://maps.googleapis.com/maps/api/place/photo?maxwidth=400&photo_reference=${place.photo_reference}&key=${process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}`
    : '/placeholder-restaurant.jpg';

  return (
    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[90%] max-w-md bg-background rounded-lg shadow-xl border overflow-hidden z-20 md:left-auto md:right-4 md:translate-x-0">
      {/* Close button */}
      <Button
        variant="ghost"
        size="icon"
        onClick={onClose}
        className="absolute top-2 right-2 z-10 h-8 w-8 bg-background/80 backdrop-blur"
      >
        <X className="h-4 w-4" />
      </Button>

      {/* Image */}
      <div className="relative h-32 bg-muted">
        <Image
          src={imageUrl}
          alt={place.name || 'Restaurant'}
          fill
          className="object-cover"
        />
      </div>

      {/* Content */}
      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="font-semibold text-lg line-clamp-1">{place.name}</h3>
          {place.price_level && (
            <Badge variant="secondary">{formatPrice(place.price_level)}</Badge>
          )}
        </div>

        {/* Stats */}
        <div className="flex items-center gap-3 text-sm text-muted-foreground mb-3">
          {place.rating && (
            <div className="flex items-center gap-1">
              <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
              <span>{place.rating.toFixed(1)}</span>
              {place.user_ratings_total && (
                <span>({place.user_ratings_total})</span>
              )}
            </div>
          )}
          {place.creator_count && place.creator_count > 0 && (
            <div className="flex items-center gap-1">
              <Users className="h-4 w-4" />
              <span>{place.creator_count} creators</span>
            </div>
          )}
        </div>

        {/* Tags */}
        {place.tags && place.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-3">
            {place.tags.slice(0, 3).map((tag) => (
              <Badge key={tag} variant="outline" className="text-xs">
                {tag}
              </Badge>
            ))}
          </div>
        )}

        {/* Address */}
        {place.address && (
          <p className="flex items-start gap-2 text-sm text-muted-foreground mb-4">
            <MapPin className="h-4 w-4 flex-shrink-0 mt-0.5" />
            <span className="line-clamp-2">{place.address}</span>
          </p>
        )}

        {/* Actions */}
        <div className="flex gap-2">
          <Button asChild className="flex-1">
            <Link href={`/place/${place.id}`}>
              View Details
              <ExternalLink className="h-4 w-4 ml-2" />
            </Link>
          </Button>
          {place.website && (
            <Button variant="outline" asChild>
              <a href={place.website} target="_blank" rel="noopener noreferrer">
                Website
              </a>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
