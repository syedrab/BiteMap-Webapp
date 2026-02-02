import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import {
  MapPin,
  Star,
  Users,
  Clock,
  Globe,
  Phone,
  ExternalLink,
  Bookmark,
  Share2,
  Navigation,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { VideoCard } from '@/components/video/video-card';
import { PlaceMiniMap } from '@/components/place/place-mini-map';
import { createClient } from '@/lib/supabase/server';
import { formatPrice } from '@/lib/format';
import type { PlaceWithRelations, VideoWithRelations, Creator } from '@/types/database';

interface PlacePageProps {
  params: Promise<{ id: string }>;
}

async function getPlaceData(id: string) {
  const supabase = await createClient();

  // Get place
  const { data: place, error: placeError } = await supabase
    .from('Places')
    .select('*')
    .eq('id', id)
    .single();

  if (placeError || !place) {
    return null;
  }

  // Get videos for this place with creator info
  const { data: videos } = await supabase
    .from('Videos')
    .select(`
      *,
      creator:Creator(*)
    `)
    .eq('place_id', id)
    .eq('status', true)
    .order('views', { ascending: false });

  // Get UberEats location data if available
  const { data: ubereatsLocation } = await supabase
    .from('ubereats_locations')
    .select('*')
    .eq('place_id', id)
    .maybeSingle();

  // Calculate unique creators
  const creatorMap = new Map<string, Creator>();
  (videos || []).forEach((video: VideoWithRelations) => {
    if (video.creator) {
      creatorMap.set(video.creator.id, video.creator);
    }
  });

  return {
    ...place,
    videos: videos || [],
    ubereats_location: ubereatsLocation,
    creators: Array.from(creatorMap.values()),
    creator_count: creatorMap.size,
  } as PlaceWithRelations & { creators: Creator[] };
}

export default async function PlacePage({ params }: PlacePageProps) {
  const { id } = await params;
  const place = await getPlaceData(id);

  if (!place) {
    notFound();
  }

  const imageUrl = place.photo_reference
    ? `https://maps.googleapis.com/maps/api/place/photo?maxwidth=800&photo_reference=${place.photo_reference}&key=${process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}`
    : '/placeholder-restaurant.jpg';

  const creators = (place as PlaceWithRelations & { creators: Creator[] }).creators || [];
  const videos = place.videos || [];

  return (
    <div className="min-h-screen pb-12">
      {/* Hero Image */}
      <div className="relative h-64 md:h-80 bg-muted">
        <Image
          src={imageUrl}
          alt={place.name || 'Restaurant'}
          fill
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />

        {/* Back navigation overlay actions */}
        <div className="absolute bottom-4 right-4 flex items-center gap-2">
          <Button variant="secondary" size="sm">
            <Bookmark className="h-4 w-4 mr-2" />
            Save
          </Button>
          <Button variant="secondary" size="sm">
            <Share2 className="h-4 w-4 mr-2" />
            Share
          </Button>
        </div>
      </div>

      <div className="container">
        {/* Header Section */}
        <div className="relative -mt-16 bg-background rounded-t-2xl px-6 pt-6 pb-4">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold">{place.name}</h1>

              <div className="flex flex-wrap items-center gap-3 mt-2 text-muted-foreground">
                {place.rating && (
                  <div className="flex items-center gap-1">
                    <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    <span className="font-medium text-foreground">
                      {place.rating.toFixed(1)}
                    </span>
                    {place.user_ratings_total && (
                      <span>({place.user_ratings_total} reviews)</span>
                    )}
                  </div>
                )}
                {place.price_level && (
                  <>
                    <span>·</span>
                    <span>{formatPrice(place.price_level)}</span>
                  </>
                )}
                {place.tags && place.tags.length > 0 && (
                  <>
                    <span>·</span>
                    <span>{place.tags[0]}</span>
                  </>
                )}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-2">
              {place.latitude && place.longitude && (
                <Button asChild>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Navigation className="h-4 w-4 mr-2" />
                    Directions
                  </a>
                </Button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 px-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Creator Coverage */}
            {creators.length > 0 && (
              <section>
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Featured by {creators.length} Creator{creators.length > 1 ? 's' : ''}
                </h2>
                <div className="flex flex-wrap gap-3">
                  {creators.map((creator) => (
                    <Link
                      key={creator.id}
                      href={`/creator/${creator.id}`}
                      className="flex items-center gap-2 px-3 py-2 rounded-full bg-muted hover:bg-muted/80 transition-colors"
                    >
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={creator.image_url || undefined} />
                        <AvatarFallback>
                          {creator.name?.charAt(0).toUpperCase() || 'C'}
                        </AvatarFallback>
                      </Avatar>
                      <span className="font-medium text-sm">
                        {creator.full_name || creator.name}
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            <Separator />

            {/* Videos Grid */}
            {videos.length > 0 && (
              <section>
                <h2 className="text-lg font-semibold mb-4">
                  Videos ({videos.length})
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {videos.map((video, index) => (
                    <VideoCard
                      key={video.id}
                      video={video as VideoWithRelations}
                      videos={videos as VideoWithRelations[]}
                      index={index}
                      showPlace={false}
                    />
                  ))}
                </div>
              </section>
            )}

            {videos.length === 0 && (
              <div className="text-center py-12 text-muted-foreground">
                <p>No videos available for this place yet.</p>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Mini Map */}
            {place.latitude && place.longitude && (
              <div className="rounded-lg overflow-hidden border">
                <Suspense fallback={<Skeleton className="h-48 w-full" />}>
                  <PlaceMiniMap
                    lat={place.latitude}
                    lng={place.longitude}
                    name={place.name || ''}
                  />
                </Suspense>
              </div>
            )}

            {/* Details Card */}
            <div className="rounded-lg border p-4 space-y-4">
              <h3 className="font-semibold">Details</h3>

              {place.address && (
                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm">{place.address}</p>
                  </div>
                </div>
              )}

              {place.hours && (
                <div className="flex items-start gap-3">
                  <Clock className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm whitespace-pre-line">{place.hours}</p>
                  </div>
                </div>
              )}

              {place.website && (
                <div className="flex items-start gap-3">
                  <Globe className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-0.5" />
                  <a
                    href={place.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-primary hover:underline flex items-center gap-1"
                  >
                    Visit Website
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}

              {/* Tags */}
              {place.tags && place.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {place.tags.map((tag) => (
                    <Badge key={tag} variant="secondary">
                      {tag}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            {/* UberEats Link */}
            {place.ubereats_location && (
              <div className="rounded-lg border p-4">
                <h3 className="font-semibold mb-3">Order Online</h3>
                <Button asChild variant="outline" className="w-full">
                  <a
                    href={place.ubereats_location.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Image
                      src="/ubereats-logo.svg"
                      alt="UberEats"
                      width={20}
                      height={20}
                      className="mr-2"
                    />
                    Order on UberEats
                    <ExternalLink className="h-4 w-4 ml-2" />
                  </a>
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
