import { createClient } from '@/lib/supabase/client';
import type {
  Video,
  Place,
  Creator,
  CreatorProfile,
  VideoWithRelations,
  PlaceWithRelations,
  CreatorWithProfile,
  UberEatsLocation,
} from '@/types/database';

const supabase = createClient();

// Videos
export async function getVideos(options?: {
  limit?: number;
  offset?: number;
  placeId?: string;
  creatorId?: string;
  tags?: string[];
}) {
  let query = supabase
    .from('Videos')
    .select(`
      *,
      creator:Creator(*),
      place:Places(*)
    `)
    .eq('status', true)
    .order('created_at', { ascending: false });

  if (options?.placeId) {
    query = query.eq('place_id', options.placeId);
  }

  if (options?.creatorId) {
    query = query.eq('creator_id', options.creatorId);
  }

  if (options?.tags && options.tags.length > 0) {
    query = query.contains('tags', options.tags);
  }

  if (options?.limit) {
    query = query.limit(options.limit);
  }

  if (options?.offset) {
    query = query.range(options.offset, options.offset + (options?.limit || 20) - 1);
  }

  const { data, error } = await query;

  if (error) throw error;
  return data as VideoWithRelations[];
}

export async function getVideoById(id: string) {
  const { data, error } = await supabase
    .from('Videos')
    .select(`
      *,
      creator:Creator(*),
      place:Places(*)
    `)
    .eq('id', id)
    .single();

  if (error) throw error;
  return data as VideoWithRelations;
}

export async function getTrendingVideos(limit = 20) {
  const { data, error } = await supabase
    .from('Videos')
    .select(`
      *,
      creator:Creator(*),
      place:Places(*)
    `)
    .eq('status', true)
    .order('views', { ascending: false })
    .limit(limit);

  if (error) throw error;
  return data as VideoWithRelations[];
}

// Places
export async function getPlaces(options?: {
  limit?: number;
  offset?: number;
  bounds?: { north: number; south: number; east: number; west: number };
  cuisines?: string[];
  priceLevel?: number[];
  minRating?: number;
}) {
  let query = supabase
    .from('Places')
    .select('*')
    .not('latitude', 'is', null)
    .not('longitude', 'is', null);

  if (options?.bounds) {
    query = query
      .gte('latitude', options.bounds.south)
      .lte('latitude', options.bounds.north)
      .gte('longitude', options.bounds.west)
      .lte('longitude', options.bounds.east);
  }

  if (options?.priceLevel && options.priceLevel.length > 0) {
    query = query.in('price_level', options.priceLevel);
  }

  if (options?.minRating) {
    query = query.gte('rating', options.minRating);
  }

  if (options?.limit) {
    query = query.limit(options.limit);
  }

  const { data, error } = await query;

  if (error) throw error;
  return data as Place[];
}

export async function getPlaceById(id: string) {
  const { data, error } = await supabase
    .from('Places')
    .select('*')
    .eq('id', id)
    .single();

  if (error) throw error;
  return data as Place;
}

export async function getPlaceWithVideos(id: string) {
  const [placeResult, videosResult, uberEatsResult] = await Promise.all([
    supabase.from('Places').select('*').eq('id', id).single(),
    supabase
      .from('Videos')
      .select(`
        *,
        creator:Creator(*)
      `)
      .eq('place_id', id)
      .eq('status', true)
      .order('views', { ascending: false }),
    supabase.from('ubereats_locations').select('*').eq('place_id', id).maybeSingle(),
  ]);

  if (placeResult.error) throw placeResult.error;

  const place = placeResult.data as PlaceWithRelations;
  place.videos = videosResult.data as VideoWithRelations[];
  place.ubereats_location = uberEatsResult.data as UberEatsLocation | undefined;

  // Get unique creator count
  const creatorIds = new Set(place.videos?.map((v) => v.creator_id));
  place.creator_count = creatorIds.size;

  return place;
}

export async function getPlacesWithCreatorCount(options?: {
  limit?: number;
  bounds?: { north: number; south: number; east: number; west: number };
}) {
  // Get places with video counts
  let query = supabase
    .from('Places')
    .select(`
      *,
      videos:Videos(creator_id)
    `)
    .not('latitude', 'is', null)
    .not('longitude', 'is', null);

  if (options?.bounds) {
    query = query
      .gte('latitude', options.bounds.south)
      .lte('latitude', options.bounds.north)
      .gte('longitude', options.bounds.west)
      .lte('longitude', options.bounds.east);
  }

  if (options?.limit) {
    query = query.limit(options.limit);
  }

  const { data, error } = await query;

  if (error) throw error;

  // Calculate unique creator count for each place
  return (data || []).map((place) => {
    const creatorIds = new Set(place.videos?.map((v: { creator_id: string }) => v.creator_id) || []);
    return {
      ...place,
      creator_count: creatorIds.size,
      videos: undefined,
    } as PlaceWithRelations;
  });
}

// Creators
export async function getCreators(options?: {
  limit?: number;
  offset?: number;
  search?: string;
}) {
  let query = supabase
    .from('Creator')
    .select(`
      *,
      profiles:Creator_Profile(*)
    `)
    .eq('status', true)
    .order('name', { ascending: true });

  if (options?.search) {
    query = query.or(`name.ilike.%${options.search}%,full_name.ilike.%${options.search}%`);
  }

  if (options?.limit) {
    query = query.limit(options.limit);
  }

  if (options?.offset) {
    query = query.range(options.offset, options.offset + (options?.limit || 20) - 1);
  }

  const { data, error } = await query;

  if (error) throw error;
  return data as CreatorWithProfile[];
}

export async function getCreatorById(id: string) {
  const { data, error } = await supabase
    .from('Creator')
    .select(`
      *,
      profiles:Creator_Profile(*)
    `)
    .eq('id', id)
    .single();

  if (error) throw error;
  return data as CreatorWithProfile;
}

export async function getCreatorWithContent(id: string) {
  const [creatorResult, videosResult] = await Promise.all([
    supabase
      .from('Creator')
      .select(`
        *,
        profiles:Creator_Profile(*)
      `)
      .eq('id', id)
      .single(),
    supabase
      .from('Videos')
      .select(`
        *,
        place:Places(*)
      `)
      .eq('creator_id', id)
      .eq('status', true)
      .order('created_at', { ascending: false }),
  ]);

  if (creatorResult.error) throw creatorResult.error;

  const creator = creatorResult.data as CreatorWithProfile;
  creator.videos = videosResult.data as VideoWithRelations[];

  // Get unique places count
  const placeIds = new Set(creator.videos?.map((v) => v.place_id).filter(Boolean));
  creator.places_count = placeIds.size;

  return creator;
}

export async function getCreatorPlaces(creatorId: string) {
  const { data, error } = await supabase
    .from('Videos')
    .select(`
      place:Places(*)
    `)
    .eq('creator_id', creatorId)
    .eq('status', true)
    .not('place_id', 'is', null);

  if (error) throw error;

  // Get unique places
  const placesMap = new Map<string, Place>();
  (data as unknown as Array<{ place: Place | null }>)?.forEach((item) => {
    if (item.place) {
      placesMap.set(item.place.id, item.place);
    }
  });

  return Array.from(placesMap.values());
}

// Search
export async function search(query: string, limit = 10) {
  const searchTerm = `%${query}%`;

  const [placesResult, creatorsResult, videosResult] = await Promise.all([
    supabase
      .from('Places')
      .select('*')
      .or(`name.ilike.${searchTerm},address.ilike.${searchTerm}`)
      .limit(limit),
    supabase
      .from('Creator')
      .select(`*, profiles:Creator_Profile(*)`)
      .eq('status', true)
      .or(`name.ilike.${searchTerm},full_name.ilike.${searchTerm}`)
      .limit(limit),
    supabase
      .from('Videos')
      .select(`*, creator:Creator(*), place:Places(*)`)
      .eq('status', true)
      .or(`caption.ilike.${searchTerm},keywords.ilike.${searchTerm}`)
      .limit(limit),
  ]);

  return {
    places: (placesResult.data || []) as Place[],
    creators: (creatorsResult.data || []) as CreatorWithProfile[],
    videos: (videosResult.data || []) as VideoWithRelations[],
  };
}

// Categories / Tags
export async function getPopularTags(limit = 20) {
  const { data, error } = await supabase
    .from('Videos')
    .select('tags')
    .eq('status', true)
    .not('tags', 'is', null);

  if (error) throw error;

  // Count tag occurrences
  const tagCounts = new Map<string, number>();
  data?.forEach((video) => {
    video.tags?.forEach((tag: string) => {
      tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
    });
  });

  // Sort by count and return top tags
  return Array.from(tagCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([tag, count]) => ({ tag, count }));
}

// UberEats locations
export async function getUberEatsLocation(placeId: string) {
  const { data, error } = await supabase
    .from('ubereats_locations')
    .select('*')
    .eq('place_id', placeId)
    .maybeSingle();

  if (error) throw error;
  return data as UberEatsLocation | null;
}

// Get nearby videos based on lat/long
export async function getNearbyVideos(options: {
  lat: number;
  lng: number;
  radiusKm?: number;
  limit?: number;
}) {
  const { lat, lng, radiusKm = 25, limit = 50 } = options;

  // Calculate bounding box (rough approximation)
  // 1 degree lat ≈ 111km, 1 degree lng varies by latitude
  const latDelta = radiusKm / 111;
  const lngDelta = radiusKm / (111 * Math.cos(lat * Math.PI / 180));

  const bounds = {
    north: lat + latDelta,
    south: lat - latDelta,
    east: lng + lngDelta,
    west: lng - lngDelta,
  };

  // Get places within bounds
  const { data: places, error: placesError } = await supabase
    .from('Places')
    .select('id')
    .gte('latitude', bounds.south)
    .lte('latitude', bounds.north)
    .gte('longitude', bounds.west)
    .lte('longitude', bounds.east);

  if (placesError) throw placesError;

  if (!places || places.length === 0) {
    return [];
  }

  const placeIds = places.map(p => p.id);

  // Get videos for those places
  const { data: videos, error: videosError } = await supabase
    .from('Videos')
    .select(`
      *,
      creator:Creator(*),
      place:Places(*)
    `)
    .in('place_id', placeIds)
    .eq('status', true)
    .order('views', { ascending: false })
    .limit(limit);

  if (videosError) throw videosError;

  return videos as VideoWithRelations[];
}
