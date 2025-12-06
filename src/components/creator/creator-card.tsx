'use client';

import Image from 'next/image';
import Link from 'next/link';
import { MapPin, Video, Eye } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import type { CreatorWithProfile } from '@/types/database';
import { formatNumber } from '@/lib/format';

interface CreatorCardProps {
  creator: CreatorWithProfile;
}

export function CreatorCard({ creator }: CreatorCardProps) {
  const profile = creator.profiles?.[0];

  return (
    <Link href={`/creator/${creator.id}`} className="group block">
      <div className="flex items-center gap-4 p-4 rounded-lg border bg-card hover:bg-accent/50 transition-colors">
        <Avatar className="h-16 w-16">
          <AvatarImage src={creator.image_url || undefined} />
          <AvatarFallback className="text-xl">
            {creator.name?.charAt(0).toUpperCase() || 'C'}
          </AvatarFallback>
        </Avatar>

        <div className="flex-1 min-w-0">
          <h3 className="font-semibold group-hover:underline">
            {creator.full_name || creator.name}
          </h3>
          {profile?.username && (
            <p className="text-sm text-muted-foreground">@{profile.username}</p>
          )}

          <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
            {profile?.total_videos && (
              <div className="flex items-center gap-1">
                <Video className="h-3.5 w-3.5" />
                <span>{formatNumber(profile.total_videos)} videos</span>
              </div>
            )}
            {profile?.total_views && (
              <div className="flex items-center gap-1">
                <Eye className="h-3.5 w-3.5" />
                <span>{formatNumber(profile.total_views)} views</span>
              </div>
            )}
            {creator.places_count && (
              <div className="flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                <span>{creator.places_count} places</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}

export function CreatorCardCompact({ creator }: CreatorCardProps) {
  const profile = creator.profiles?.[0];

  return (
    <Link href={`/creator/${creator.id}`} className="group flex flex-col items-center gap-2 text-center">
      <Avatar className="h-20 w-20 transition-transform group-hover:scale-105">
        <AvatarImage src={creator.image_url || undefined} />
        <AvatarFallback className="text-2xl">
          {creator.name?.charAt(0).toUpperCase() || 'C'}
        </AvatarFallback>
      </Avatar>

      <div>
        <p className="font-medium text-sm line-clamp-1 group-hover:underline">
          {creator.full_name || creator.name}
        </p>
        {profile?.username && (
          <p className="text-xs text-muted-foreground">@{profile.username}</p>
        )}
      </div>
    </Link>
  );
}
