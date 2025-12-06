'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Play, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useUIStore } from '@/store/ui';
import { getTrendingVideos } from '@/lib/queries';
import type { VideoWithRelations } from '@/types/database';

export function HeroSection() {
  const [videos, setVideos] = useState<VideoWithRelations[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const { openVideoModal } = useUIStore();

  useEffect(() => {
    async function loadVideos() {
      try {
        const data = await getTrendingVideos(5);
        setVideos(data);
      } catch (error) {
        console.error('Failed to load hero videos:', error);
      } finally {
        setIsLoading(false);
      }
    }
    loadVideos();
  }, []);

  useEffect(() => {
    if (videos.length === 0) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % videos.length);
    }, 6000);

    return () => clearInterval(interval);
  }, [videos.length]);

  const currentVideo = videos[currentIndex];

  const goToPrev = () => {
    setCurrentIndex((prev) => (prev - 1 + videos.length) % videos.length);
  };

  const goToNext = () => {
    setCurrentIndex((prev) => (prev + 1) % videos.length);
  };

  if (isLoading) {
    return (
      <div className="relative h-[400px] md:h-[500px] bg-muted animate-pulse" />
    );
  }

  if (!currentVideo) {
    return (
      <div className="relative h-[400px] md:h-[500px] bg-gradient-to-r from-primary/20 to-primary/5 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            Discover Food Through Creators You Trust
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Find the best places to eat based on recommendations from food creators you love.
          </p>
        </div>
      </div>
    );
  }

  const thumbnailUrl = currentVideo.bunny_cdn_url
    ? `${currentVideo.bunny_cdn_url}/thumbnail.jpg`
    : '/placeholder-hero.jpg';

  return (
    <div className="relative h-[400px] md:h-[500px] overflow-hidden">
      {/* Background Image */}
      <div className="absolute inset-0">
        <Image
          src={thumbnailUrl}
          alt={currentVideo.caption || 'Featured video'}
          fill
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-transparent" />
      </div>

      {/* Content */}
      <div className="relative h-full container flex items-center">
        <div className="max-w-xl text-white">
          {currentVideo.place && (
            <p className="text-sm font-medium text-primary-foreground/80 mb-2">
              Featured Place
            </p>
          )}
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-4">
            {currentVideo.place?.name || 'Featured Video'}
          </h1>
          {currentVideo.caption && (
            <p className="text-lg text-white/80 mb-6 line-clamp-2">
              {currentVideo.caption}
            </p>
          )}
          <div className="flex items-center gap-4">
            <Button
              size="lg"
              onClick={() => openVideoModal(currentVideo, videos, currentIndex)}
              className="gap-2"
            >
              <Play className="h-5 w-5 fill-current" />
              Watch Video
            </Button>
            {currentVideo.creator && (
              <div className="flex items-center gap-2 text-white/80">
                <span>by</span>
                <span className="font-medium">
                  {currentVideo.creator.full_name || currentVideo.creator.name}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Navigation */}
      {videos.length > 1 && (
        <>
          <Button
            variant="ghost"
            size="icon"
            onClick={goToPrev}
            className="absolute left-4 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-black/30 text-white hover:bg-black/50"
          >
            <ChevronLeft className="h-6 w-6" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={goToNext}
            className="absolute right-4 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-black/30 text-white hover:bg-black/50"
          >
            <ChevronRight className="h-6 w-6" />
          </Button>

          {/* Dots */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2">
            {videos.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentIndex(index)}
                className={`h-2 rounded-full transition-all ${
                  index === currentIndex ? 'w-8 bg-white' : 'w-2 bg-white/50'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
