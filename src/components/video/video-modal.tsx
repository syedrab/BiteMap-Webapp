'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Hls from 'hls.js';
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
  const hlsRef = useRef<Hls | null>(null);
  const [videoError, setVideoError] = useState(false);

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

  // Cleanup HLS instance
  useEffect(() => {
    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, []);

  // Handle video source changes
  useEffect(() => {
    if (!currentVideo || !isVideoModalOpen) return;

    setVideoError(false);

    // Destroy previous HLS instance
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const video = currentVideo;
    let videoUrl: string | null = null;
    let isHls = false;

    // Determine the video URL
    if (video.bunny_cdn_url) {
      // Check if it's already a full URL with extension
      if (video.bunny_cdn_url.includes('.m3u8')) {
        videoUrl = video.bunny_cdn_url;
        isHls = true;
      } else if (video.bunny_cdn_url.includes('.mp4') || video.bunny_cdn_url.includes('.webm')) {
        videoUrl = video.bunny_cdn_url;
      } else {
        // Bunny.net Stream format: use HLS playlist
        videoUrl = `${video.bunny_cdn_url}/playlist.m3u8`;
        isHls = true;
      }
    } else if (video.source_url) {
      videoUrl = video.source_url;
      isHls = video.source_url.includes('.m3u8');
    }

    if (!videoUrl || !videoRef.current) return;

    const videoElement = videoRef.current;

    if (isHls && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
      });
      hlsRef.current = hls;

      hls.loadSource(videoUrl);
      hls.attachMedia(videoElement);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        videoElement.play().catch(() => {
          // Autoplay failed
        });
      });

      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) {
          console.error('HLS fatal error:', data);
          // Try fallback to mp4 if HLS fails
          if (video.bunny_cdn_url && !video.bunny_cdn_url.includes('.')) {
            const mp4Url = `${video.bunny_cdn_url}/play.mp4`;
            videoElement.src = mp4Url;
            videoElement.play().catch(() => {});
          } else if (video.source_url) {
            videoElement.src = video.source_url;
            videoElement.play().catch(() => {});
          } else {
            setVideoError(true);
          }
        }
      });
    } else if (isHls && videoElement.canPlayType('application/vnd.apple.mpegurl')) {
      // Native HLS support (Safari)
      videoElement.src = videoUrl;
      videoElement.play().catch(() => {});
    } else {
      // Direct video playback
      videoElement.src = videoUrl;
      videoElement.play().catch(() => {});
    }
  }, [currentVideo, isVideoModalOpen]);

  if (!currentVideo) return null;

  const video = currentVideo;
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
              {videoError ? (
                <div className="w-full h-full flex items-center justify-center text-white">
                  Video unavailable
                </div>
              ) : (
                <video
                  ref={videoRef}
                  controls
                  className="w-full h-full object-contain"
                  playsInline
                  autoPlay
                />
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
