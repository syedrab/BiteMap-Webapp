'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Play, Eye, Bookmark, BookmarkCheck } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { useUIStore } from '@/store/ui';
import type { VideoWithRelations } from '@/types/database';
import { formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

interface VideoCardProps {
  video: VideoWithRelations;
  videos?: VideoWithRelations[];
  index?: number;
  aspectRatio?: '16:9' | '9:16';
  showPlace?: boolean;
  showCreator?: boolean;
  isSaved?: boolean;
  onSave?: () => void;
}

function getThumbnailUrl(video: VideoWithRelations): string {
  // If bunny_cdn_url exists, use it for thumbnail
  if (video.bunny_cdn_url) {
    // Check if it already has a file extension
    if (video.bunny_cdn_url.includes('.jpg') || video.bunny_cdn_url.includes('.png') || video.bunny_cdn_url.includes('.webp')) {
      return video.bunny_cdn_url;
    }
    // Otherwise append thumbnail.jpg for Bunny.net Stream
    return `${video.bunny_cdn_url}/thumbnail.jpg`;
  }
  // Fallback to placeholder
  return '/placeholder-video.jpg';
}

export function VideoCard({
  video,
  videos = [],
  index = 0,
  aspectRatio = '9:16',
  showPlace = true,
  showCreator = true,
  isSaved = false,
  onSave,
}: VideoCardProps) {
  const { openVideoModal } = useUIStore();

  const thumbnailUrl = getThumbnailUrl(video);

  const handleClick = () => {
    openVideoModal(video, videos.length > 0 ? videos : [video], index);
  };

  return (
    <div className="group relative flex flex-col gap-2">
      {/* Thumbnail */}
      <div
        className={cn(
          'relative overflow-hidden rounded-lg bg-muted cursor-pointer',
          aspectRatio === '9:16' ? 'aspect-[9/16]' : 'aspect-video'
        )}
        onClick={handleClick}
      >
        <Image
          src={thumbnailUrl}
          alt={video.caption || 'Video thumbnail'}
          fill
          className="object-cover transition-transform group-hover:scale-105"
          sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
        />

        {/* Overlay on hover */}
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <div className="h-12 w-12 rounded-full bg-white/20 backdrop-blur flex items-center justify-center">
            <Play className="h-6 w-6 text-white fill-white" />
          </div>
        </div>

        {/* View count */}
        {video.views && (
          <div className="absolute bottom-2 left-2 flex items-center gap-1 text-xs text-white bg-black/50 px-1.5 py-0.5 rounded">
            <Eye className="h-3 w-3" />
            <span>{formatNumber(video.views)}</span>
          </div>
        )}

        {/* Save button */}
        {onSave && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-2 right-2 h-8 w-8 bg-black/50 hover:bg-black/70 text-white opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={(e) => {
              e.stopPropagation();
              onSave();
            }}
          >
            {isSaved ? (
              <BookmarkCheck className="h-4 w-4" />
            ) : (
              <Bookmark className="h-4 w-4" />
            )}
          </Button>
        )}

        {/* Place name overlay */}
        {showPlace && video.place?.name && (
          <div className="absolute bottom-2 right-2 left-12 text-right">
            <span className="text-xs text-white bg-black/50 px-1.5 py-0.5 rounded line-clamp-1">
              {video.place.name}
            </span>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex items-start gap-2">
        {showCreator && video.creator && (
          <Link href={`/creator/${video.creator.id}`} className="flex-shrink-0">
            <Avatar className="h-8 w-8">
              <AvatarImage src={video.creator.image_url || undefined} />
              <AvatarFallback>
                {video.creator.name?.charAt(0).toUpperCase() || 'C'}
              </AvatarFallback>
            </Avatar>
          </Link>
        )}
        <div className="flex-1 min-w-0">
          {video.caption && (
            <p className="text-sm font-medium line-clamp-2">{video.caption}</p>
          )}
          {showCreator && video.creator && (
            <Link
              href={`/creator/${video.creator.id}`}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              {video.creator.name || video.creator.full_name}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
