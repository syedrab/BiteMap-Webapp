'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { X, ChevronLeft, ChevronRight, Heart, Bookmark, Share2, MapPin, ExternalLink } from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useUIStore } from '@/store/ui';
import { formatNumber } from '@/lib/format';

export function VideoModal() {
  const {
    isVideoModalOpen,
    currentVideo,
    videoQueue,
    currentVideoIndex,
    closeVideoModal,
    nextVideo,
    prevVideo,
  } = useUIStore();

  const videoRef = useRef<HTMLVideoElement>(null);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isVideoModalOpen) return;

      switch (e.key) {
        case 'ArrowLeft':
          prevVideo();
          break;
        case 'ArrowRight':
          nextVideo();
          break;
        case 'Escape':
          closeVideoModal();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isVideoModalOpen, nextVideo, prevVideo, closeVideoModal]);

  // Auto-play when video changes
  useEffect(() => {
    if (videoRef.current && isVideoModalOpen) {
      videoRef.current.play().catch(() => {
        // Autoplay failed, user will need to click play
      });
    }
  }, [currentVideo, isVideoModalOpen]);

  if (!currentVideo) return null;

  const video = currentVideo;
  const videoUrl = video.bunny_cdn_url
    ? `${video.bunny_cdn_url}/play.mp4`
    : video.source_url;

  const canGoPrev = currentVideoIndex > 0;
  const canGoNext = currentVideoIndex < videoQueue.length - 1;

  return (
    <Dialog open={isVideoModalOpen} onOpenChange={closeVideoModal}>
      <DialogContent className="max-w-6xl w-full h-[90vh] p-0 gap-0 bg-black overflow-hidden">
        <div className="flex h-full">
          {/* Video Section */}
          <div className="relative flex-1 flex items-center justify-center bg-black">
            {/* Close button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={closeVideoModal}
              className="absolute top-4 left-4 z-10 text-white hover:bg-white/20"
            >
              <X className="h-6 w-6" />
            </Button>

            {/* Navigation arrows */}
            {canGoPrev && (
              <Button
                variant="ghost"
                size="icon"
                onClick={prevVideo}
                className="absolute left-4 top-1/2 -translate-y-1/2 z-10 text-white hover:bg-white/20 h-12 w-12"
              >
                <ChevronLeft className="h-8 w-8" />
              </Button>
            )}
            {canGoNext && (
              <Button
                variant="ghost"
                size="icon"
                onClick={nextVideo}
                className="absolute right-4 top-1/2 -translate-y-1/2 z-10 text-white hover:bg-white/20 h-12 w-12 md:right-[340px]"
              >
                <ChevronRight className="h-8 w-8" />
              </Button>
            )}

            {/* Video Player */}
            <div className="relative w-full max-w-md aspect-[9/16]">
              {videoUrl ? (
                <video
                  ref={videoRef}
                  src={videoUrl}
                  controls
                  className="w-full h-full object-contain"
                  playsInline
                  autoPlay
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-white">
                  Video unavailable
                </div>
              )}
            </div>
          </div>

          {/* Info Sidebar */}
          <div className="hidden md:flex flex-col w-80 bg-background border-l">
            {/* Creator Info */}
            <div className="p-4 border-b">
              {video.creator && (
                <Link
                  href={`/creator/${video.creator.id}`}
                  onClick={closeVideoModal}
                  className="flex items-center gap-3 group"
                >
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={video.creator.image_url || undefined} />
                    <AvatarFallback>
                      {video.creator.name?.charAt(0).toUpperCase() || 'C'}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium group-hover:underline">
                      {video.creator.full_name || video.creator.name}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      @{video.creator.name}
                    </p>
                  </div>
                </Link>
              )}
            </div>

            {/* Caption */}
            {video.caption && (
              <div className="p-4 border-b">
                <p className="text-sm">{video.caption}</p>
              </div>
            )}

            {/* Place Info */}
            {video.place && (
              <div className="p-4 border-b">
                <Link
                  href={`/place/${video.place.id}`}
                  onClick={closeVideoModal}
                  className="flex items-start gap-3 group"
                >
                  <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                    <MapPin className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium group-hover:underline line-clamp-1">
                      {video.place.name}
                    </p>
                    {video.place.address && (
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {video.place.address}
                      </p>
                    )}
                  </div>
                  <ExternalLink className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                </Link>
              </div>
            )}

            {/* Stats */}
            <div className="p-4 border-b">
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                {video.views && (
                  <span>{formatNumber(video.views)} views</span>
                )}
                {video.likes && (
                  <span>{formatNumber(video.likes)} likes</span>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="p-4 flex items-center gap-2">
              <Button variant="outline" size="sm" className="flex-1">
                <Heart className="h-4 w-4 mr-2" />
                Like
              </Button>
              <Button variant="outline" size="sm" className="flex-1">
                <Bookmark className="h-4 w-4 mr-2" />
                Save
              </Button>
              <Button variant="outline" size="icon">
                <Share2 className="h-4 w-4" />
              </Button>
            </div>

            {/* Queue indicator */}
            {videoQueue.length > 1 && (
              <div className="mt-auto p-4 border-t text-center text-sm text-muted-foreground">
                {currentVideoIndex + 1} of {videoQueue.length}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
