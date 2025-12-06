'use client';

import { useEffect, useState } from 'react';
import { Clock, Video, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { VideoCard } from '@/components/video/video-card';
import { Skeleton } from '@/components/ui/skeleton';
import { createClient } from '@/lib/supabase/client';
import type { VideoWithRelations } from '@/types/database';
import Link from 'next/link';

interface WatchHistoryTabProps {
  userId: string;
}

export function WatchHistoryTab({ userId }: WatchHistoryTabProps) {
  const [videos, setVideos] = useState<VideoWithRelations[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadWatchHistory() {
      const supabase = createClient();

      const { data, error } = await supabase
        .from('Watch_History')
        .select(`
          *,
          video:Videos(
            *,
            creator:Creator(*),
            place:Places(*)
          )
        `)
        .eq('user_id', userId)
        .order('watched_at', { ascending: false })
        .limit(50);

      if (!error && data) {
        // Deduplicate by video id (keep most recent)
        const seen = new Set<string>();
        const uniqueVideos = data
          .filter((item) => {
            if (!item.video || seen.has(item.video.id)) return false;
            seen.add(item.video.id);
            return true;
          })
          .map((item) => item.video) as VideoWithRelations[];

        setVideos(uniqueVideos);
      }

      setIsLoading(false);
    }

    loadWatchHistory();
  }, [userId]);

  const clearHistory = async () => {
    const supabase = createClient();
    await supabase.from('Watch_History').delete().eq('user_id', userId);
    setVideos([]);
  };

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
        <Clock className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
        <h3 className="text-lg font-medium mb-2">No watch history</h3>
        <p className="text-muted-foreground mb-4">
          Videos you watch will appear here.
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
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-muted-foreground">
          {videos.length} video{videos.length !== 1 ? 's' : ''} in history
        </p>
        <Button variant="outline" size="sm" onClick={clearHistory}>
          <Trash2 className="h-4 w-4 mr-2" />
          Clear History
        </Button>
      </div>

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
