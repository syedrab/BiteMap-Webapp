'use client';

import { useEffect, useState } from 'react';
import { Heart, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { VideoCard } from '@/components/video/video-card';
import { Skeleton } from '@/components/ui/skeleton';
import { createClient } from '@/lib/supabase/client';
import type { VideoWithRelations } from '@/types/database';
import Link from 'next/link';

interface LikedVideosTabProps {
  userId: string;
}

export function LikedVideosTab({ userId }: LikedVideosTabProps) {
  const [videos, setVideos] = useState<VideoWithRelations[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadLikedVideos() {
      const supabase = createClient();

      const { data, error } = await supabase
        .from('Liked_Videos')
        .select(`
          *,
          video:Videos(
            *,
            creator:Creator(*),
            place:Places(*)
          )
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (!error && data) {
        setVideos(
          data.map((item) => item.video).filter(Boolean) as VideoWithRelations[]
        );
      }

      setIsLoading(false);
    }

    loadLikedVideos();
  }, [userId]);

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i}>
            <Skeleton className="aspect-[9/16] rounded-lg" />
            <Skeleton className="h-4 w-full mt-2" />
            <Skeleton className="h-3 w-24 mt-1" />
          </div>
        ))}
      </div>
    );
  }

  if (videos.length === 0) {
    return (
      <div className="text-center py-12">
        <Heart className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
        <h3 className="text-lg font-medium mb-2">No liked videos yet</h3>
        <p className="text-muted-foreground mb-4">
          Like videos to save them here for later.
        </p>
        <Button asChild>
          <Link href="/">
            <Video className="h-4 w-4 mr-2" />
            Discover Videos
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div>
      <p className="text-sm text-muted-foreground mb-4">
        {videos.length} liked video{videos.length !== 1 ? 's' : ''}
      </p>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {videos.map((video, index) => (
          <VideoCard
            key={video.id}
            video={video}
            videos={videos}
            index={index}
          />
        ))}
      </div>
    </div>
  );
}
