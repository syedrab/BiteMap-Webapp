import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { MapPin, Video, Eye, Heart, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { VideoCard } from '@/components/video/video-card';
import { PlaceCard } from '@/components/place/place-card';
import { CreatorCoverageMap } from '@/components/creator/creator-coverage-map';
import { createClient } from '@/lib/supabase/server';
import { formatNumber } from '@/lib/format';
import type { VideoWithRelations, Place, CreatorProfile } from '@/types/database';

interface CreatorPageProps {
  params: Promise<{ id: string }>;
}

async function getCreatorData(id: string) {
  const supabase = await createClient();

  // Get creator
  const { data: creator, error: creatorError } = await supabase
    .from('Creator')
    .select(`
      *,
      profiles:Creator_Profile(*)
    `)
    .eq('id', id)
    .single();

  if (creatorError || !creator) {
    return null;
  }

  // Get videos by this creator with place info
  const { data: videos } = await supabase
    .from('Videos')
    .select(`
      *,
      place:Places(*)
    `)
    .eq('creator_id', id)
    .eq('status', true)
    .order('created_at', { ascending: false });

  // Get unique places
  const placesMap = new Map<string, Place>();
  (videos || []).forEach((video: VideoWithRelations) => {
    if (video.place) {
      placesMap.set(video.place.id, video.place);
    }
  });

  return {
    ...creator,
    videos: videos || [],
    places: Array.from(placesMap.values()),
  };
}

export default async function CreatorPage({ params }: CreatorPageProps) {
  const { id } = await params;
  const creator = await getCreatorData(id);

  if (!creator) {
    notFound();
  }

  const profile = (creator.profiles as CreatorProfile[])?.[0];
  const videos = creator.videos as VideoWithRelations[];
  const places = creator.places as Place[];

  // Calculate totals
  const totalViews = videos.reduce((sum, v) => sum + (v.views || 0), 0);
  const totalLikes = videos.reduce((sum, v) => sum + (v.likes || 0), 0);

  // Get platform links
  const platformLinks = [];
  if (profile?.platform === 'tiktok' && profile?.username) {
    platformLinks.push({
      name: 'TikTok',
      url: `https://tiktok.com/@${profile.username}`,
      icon: '/tiktok-icon.svg',
    });
  }
  if (profile?.platform === 'instagram' && profile?.username) {
    platformLinks.push({
      name: 'Instagram',
      url: `https://instagram.com/${profile.username}`,
      icon: '/instagram-icon.svg',
    });
  }

  return (
    <div className="min-h-screen pb-12">
      {/* Profile Header */}
      <div className="bg-gradient-to-b from-muted to-background">
        <div className="container py-8">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
            {/* Avatar */}
            <Avatar className="h-32 w-32 md:h-40 md:w-40 border-4 border-background shadow-xl">
              <AvatarImage src={creator.image_url || undefined} />
              <AvatarFallback className="text-4xl">
                {creator.name?.charAt(0).toUpperCase() || 'C'}
              </AvatarFallback>
            </Avatar>

            {/* Info */}
            <div className="flex-1 text-center md:text-left">
              <h1 className="text-2xl md:text-3xl font-bold">
                {creator.full_name || creator.name}
              </h1>
              {profile?.username && (
                <p className="text-muted-foreground mt-1">@{profile.username}</p>
              )}

              {/* Stats */}
              <div className="flex items-center justify-center md:justify-start gap-6 mt-4">
                <div className="text-center">
                  <p className="text-2xl font-bold">{places.length}</p>
                  <p className="text-sm text-muted-foreground">Places</p>
                </div>
                <Separator orientation="vertical" className="h-10" />
                <div className="text-center">
                  <p className="text-2xl font-bold">{videos.length}</p>
                  <p className="text-sm text-muted-foreground">Videos</p>
                </div>
                <Separator orientation="vertical" className="h-10" />
                <div className="text-center">
                  <p className="text-2xl font-bold">{formatNumber(totalViews)}</p>
                  <p className="text-sm text-muted-foreground">Views</p>
                </div>
              </div>

              {/* Platform Links */}
              {platformLinks.length > 0 && (
                <div className="flex items-center justify-center md:justify-start gap-2 mt-4">
                  {platformLinks.map((link) => (
                    <Button key={link.name} variant="outline" size="sm" asChild>
                      <a href={link.url} target="_blank" rel="noopener noreferrer">
                        {link.name}
                        <ExternalLink className="h-3 w-3 ml-1" />
                      </a>
                    </Button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Content Tabs */}
      <div className="container mt-6">
        <Tabs defaultValue="videos" className="w-full">
          <TabsList className="w-full justify-start">
            <TabsTrigger value="videos" className="flex items-center gap-2">
              <Video className="h-4 w-4" />
              Videos
            </TabsTrigger>
            <TabsTrigger value="places" className="flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              Places
            </TabsTrigger>
            <TabsTrigger value="map" className="flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              Coverage Map
            </TabsTrigger>
          </TabsList>

          {/* Videos Tab */}
          <TabsContent value="videos" className="mt-6">
            {videos.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {videos.map((video, index) => (
                  <VideoCard
                    key={video.id}
                    video={video}
                    videos={videos}
                    index={index}
                    showCreator={false}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <Video className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No videos yet</p>
              </div>
            )}
          </TabsContent>

          {/* Places Tab */}
          <TabsContent value="places" className="mt-6">
            {places.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {places.map((place) => (
                  <PlaceCard key={place.id} place={place} showCreatorCount={false} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <MapPin className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No places featured yet</p>
              </div>
            )}
          </TabsContent>

          {/* Coverage Map Tab */}
          <TabsContent value="map" className="mt-6">
            <div className="h-[500px] rounded-lg overflow-hidden border">
              <CreatorCoverageMap places={places} />
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
