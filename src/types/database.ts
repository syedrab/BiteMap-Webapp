// Database types based on Supabase schema

export interface Creator {
  id: string;
  created_at: string;
  name: string | null;
  full_name: string | null;
  updated_at: string | null;
  image_url: string | null;
  status: boolean | null;
  email: string | null;
}

export interface CreatorProfile {
  id: string;
  created_at: string;
  username: string;
  platform: string;
  followers: number | null;
  total_videos: number | null;
  total_views: number | null;
  total_likes: number | null;
  total_comments: number | null;
  updated_at: string | null;
  total_shares: number | null;
  creator_id: string;
  total_saves: number | null;
}

export interface Place {
  id: string;
  created_at: string;
  google_id: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  rating: number | null;
  user_ratings_total: number | null;
  tags: string[] | null;
  icon: string | null;
  photo_reference: string | null;
  compound_code: string | null;
  global_code: string | null;
  name: string | null;
  business_status: string | null;
  last_updated_at: string | null;
  price_level: number | null;
  apple_id: string | null;
  name_norm: string | null;
  hours: string | null;
  website: string | null;
  price: string | null;
  city_id: string | null;
  neighborhood_id: string | null;
}

export interface Video {
  id: string;
  created_at: string;
  creator_id: string;
  source_url: string | null;
  views: number | null;
  comments: number | null;
  likes: number | null;
  shares: number | null;
  saves: number | null;
  sound_url: string | null;
  caption: string | null;
  duration: string | null;
  transcript: string | null;
  place_id: string | null;
  platform: string | null;
  tags: string[] | null;
  sentiment: string | null;
  last_updated_at: string | null;
  source_id: string | null;
  keywords: string | null;
  status: boolean | null;
  apple_keywords: string | null;
  inappropriate_status: boolean | null;
  location_status: boolean | null;
  food_status: boolean | null;
  bunny_video_id: string | null;
  bunny_collection_id: string | null;
  bunny_cdn_url: string | null;
  shareable_code: string | null;
}

export interface UberEatsLocation {
  id: string;
  name: string;
  address: string | null;
  rating: number | null;
  reviews_count: string | null;
  cuisines: string[] | null;
  image_url: string | null;
  url: string;
  notes: string | null;
  place_id: string | null;
  created_at: string | null;
  updated_at: string | null;
  latitude: number | null;
  longitude: number | null;
  promos: string | null;
}

// Extended types with relations
export interface VideoWithRelations extends Video {
  creator?: Creator;
  place?: Place;
}

export interface PlaceWithRelations extends Place {
  videos?: Video[];
  ubereats_location?: UberEatsLocation;
  creator_count?: number;
}

export interface CreatorWithProfile extends Creator {
  profiles?: CreatorProfile[];
  videos?: Video[];
  places_count?: number;
}

// User types for authentication
export interface User {
  id: string;
  email: string | null;
  created_at: string;
}

export interface SavedPlace {
  id: string;
  user_id: string;
  place_id: string;
  created_at: string;
  place?: Place;
}

export interface LikedVideo {
  id: string;
  user_id: string;
  video_id: string;
  created_at: string;
  video?: Video;
}

export interface WatchHistory {
  id: string;
  user_id: string;
  video_id: string;
  watched_at: string;
  watch_duration: number | null;
  video?: Video;
}

// API response types
export interface PaginatedResponse<T> {
  data: T[];
  count: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface SearchResults {
  places: Place[];
  creators: Creator[];
  videos: Video[];
}

// Category types for discover page
export interface Category {
  id: string;
  name: string;
  slug: string;
  type: 'cuisine' | 'dietary' | 'context' | 'price' | 'dynamic';
}

// Map filter types
export interface MapFilters {
  cuisines: string[];
  priceRange: number[];
  dietary: string[];
  minCreatorCount: number;
  creatorId: string | null;
  openNow: boolean;
}
