'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, ChevronRight as ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { VideoCard } from '@/components/video/video-card';
import { getVideos, getTrendingVideos } from '@/lib/queries';
import type { VideoWithRelations } from '@/types/database';
import { cn } from '@/lib/utils';

interface CategoryRowProps {
  category: {
    id: string;
    name: string;
    type: 'dynamic' | 'cuisine' | 'dietary' | 'context' | 'price';
  };
}

export function CategoryRow({ category }: CategoryRowProps) {
  const [videos, setVideos] = useState<VideoWithRelations[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  useEffect(() => {
    async function loadVideos() {
      try {
        let data: VideoWithRelations[];

        if (category.id === 'trending') {
          data = await getTrendingVideos(15);
        } else if (category.id === 'new') {
          data = await getVideos({ limit: 15 });
        } else {
          // Filter by tag/category
          data = await getVideos({ tags: [category.id], limit: 15 });
        }

        setVideos(data);
      } catch (error) {
        console.error(`Failed to load videos for ${category.name}:`, error);
      } finally {
        setIsLoading(false);
      }
    }

    loadVideos();
  }, [category]);

  const checkScrollButtons = () => {
    const container = scrollContainerRef.current;
    if (!container) return;

    setCanScrollLeft(container.scrollLeft > 0);
    setCanScrollRight(
      container.scrollLeft < container.scrollWidth - container.clientWidth - 10
    );
  };

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    checkScrollButtons();
    container.addEventListener('scroll', checkScrollButtons);
    window.addEventListener('resize', checkScrollButtons);

    return () => {
      container.removeEventListener('scroll', checkScrollButtons);
      window.removeEventListener('resize', checkScrollButtons);
    };
  }, [videos]);

  const scroll = (direction: 'left' | 'right') => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const scrollAmount = container.clientWidth * 0.8;
    container.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  };

  if (isLoading) {
    return null; // Suspense fallback will handle this
  }

  if (videos.length === 0) {
    return null; // Don't show empty categories
  }

  return (
    <div className="relative group/row">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">{category.name}</h2>
        <Link
          href={`/category/${category.id}`}
          className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1"
        >
          See All
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Scroll Container */}
      <div className="relative -mx-4 px-4">
        {/* Left Arrow */}
        <Button
          variant="secondary"
          size="icon"
          onClick={() => scroll('left')}
          className={cn(
            'absolute left-0 top-1/2 -translate-y-1/2 z-10 h-10 w-10 rounded-full shadow-lg transition-opacity',
            canScrollLeft
              ? 'opacity-0 group-hover/row:opacity-100'
              : 'opacity-0 pointer-events-none'
          )}
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>

        {/* Videos */}
        <div
          ref={scrollContainerRef}
          className="flex gap-4 overflow-x-auto scrollbar-hide scroll-smooth pb-2"
        >
          {videos.map((video, index) => (
            <div key={video.id} className="flex-shrink-0 w-44 md:w-48">
              <VideoCard
                video={video}
                videos={videos}
                index={index}
                aspectRatio="9:16"
              />
            </div>
          ))}
        </div>

        {/* Right Arrow */}
        <Button
          variant="secondary"
          size="icon"
          onClick={() => scroll('right')}
          className={cn(
            'absolute right-0 top-1/2 -translate-y-1/2 z-10 h-10 w-10 rounded-full shadow-lg transition-opacity',
            canScrollRight
              ? 'opacity-0 group-hover/row:opacity-100'
              : 'opacity-0 pointer-events-none'
          )}
        >
          <ChevronRight className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}
