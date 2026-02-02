'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { getSessionWithContext } from '@/lib/analytics-queries';
import { format } from 'date-fns';
import {
  ArrowLeft,
  Clock,
  User,
  Calendar,
  Video,
  MapPin,
  Heart,
  Bookmark,
  Search,
  Home,
  Map,
  Play,
  Pause,
  SkipForward,
  ShoppingBag,
  ExternalLink,
  Smartphone,
  PartyPopper,
} from 'lucide-react';
import type { UserActivityWithContext } from '@/types/analytics';

interface SessionData {
  session_id: string;
  user_id: string;
  start_time: string;
  end_time: string;
  duration_seconds: number;
  event_count: number;
  has_conversion: boolean;
  events: UserActivityWithContext[];
}

// Conversion keywords - same as in analytics-queries.ts
const CONVERSION_KEYWORDS = ['ubereats', 'opentable', 'takeout', 'reservation', 'navigation'];

function isConversionAction(action: string): boolean {
  const lower = action.toLowerCase();
  return CONVERSION_KEYWORDS.some(kw => lower.includes(kw));
}

// Map actions to icons and colors
function getActionDisplay(action: string): { icon: React.ReactNode; color: string; label: string } {
  const lower = action.toLowerCase();

  // Check for conversion actions first
  if (isConversionAction(action)) {
    if (lower.includes('ubereats')) {
      return { icon: <ShoppingBag className="h-4 w-4" />, color: 'bg-emerald-500', label: 'Uber Eats Tap' };
    }
    if (lower.includes('opentable')) {
      return { icon: <ShoppingBag className="h-4 w-4" />, color: 'bg-emerald-500', label: 'OpenTable Tap' };
    }
    if (lower.includes('takeout')) {
      return { icon: <ShoppingBag className="h-4 w-4" />, color: 'bg-emerald-500', label: 'Takeout Tap' };
    }
    if (lower.includes('reservation')) {
      return { icon: <ShoppingBag className="h-4 w-4" />, color: 'bg-emerald-500', label: 'Reservation Tap' };
    }
    if (lower.includes('navigation')) {
      return { icon: <MapPin className="h-4 w-4" />, color: 'bg-emerald-500', label: 'Directions Tap' };
    }
  }

  if (lower.includes('launch') || lower.includes('open')) {
    return { icon: <Smartphone className="h-4 w-4" />, color: 'bg-blue-500', label: 'App Launch' };
  }
  if (lower.includes('home') || lower.includes('feed') || lower.includes('discover')) {
    return { icon: <Home className="h-4 w-4" />, color: 'bg-purple-500', label: 'Home/Feed' };
  }
  if (lower.includes('map')) {
    return { icon: <Map className="h-4 w-4" />, color: 'bg-green-500', label: 'Map View' };
  }
  if (lower.includes('video_view') || lower.includes('video_watch')) {
    return { icon: <Play className="h-4 w-4" />, color: 'bg-red-500', label: 'Video View' };
  }
  if (lower.includes('video_pause')) {
    return { icon: <Pause className="h-4 w-4" />, color: 'bg-orange-500', label: 'Video Paused' };
  }
  if (lower.includes('video_loop') || lower.includes('video_replay')) {
    return { icon: <SkipForward className="h-4 w-4" />, color: 'bg-pink-500', label: 'Video Replayed' };
  }
  if (lower.includes('like')) {
    return { icon: <Heart className="h-4 w-4" />, color: 'bg-red-400', label: 'Liked' };
  }
  if (lower.includes('save')) {
    return { icon: <Bookmark className="h-4 w-4" />, color: 'bg-yellow-500', label: 'Saved' };
  }
  if (lower.includes('place') || lower.includes('restaurant')) {
    return { icon: <MapPin className="h-4 w-4" />, color: 'bg-teal-500', label: 'Place View' };
  }
  if (lower.includes('search')) {
    return { icon: <Search className="h-4 w-4" />, color: 'bg-indigo-500', label: 'Search' };
  }
  if (lower.includes('creator') || lower.includes('profile')) {
    return { icon: <User className="h-4 w-4" />, color: 'bg-violet-500', label: 'Creator Profile' };
  }
  if (lower.includes('background') || lower.includes('close') || lower.includes('terminate')) {
    return { icon: <ExternalLink className="h-4 w-4" />, color: 'bg-gray-500', label: 'App Background' };
  }

  return { icon: <Video className="h-4 w-4" />, color: 'bg-gray-400', label: action };
}

function getCategoryColor(category: string): string {
  switch (category?.toLowerCase()) {
    case 'video_engagement':
      return 'bg-red-100 text-red-800';
    case 'navigation':
      return 'bg-blue-100 text-blue-800';
    case 'conversion':
      return 'bg-emerald-100 text-emerald-800';
    case 'interaction':
      return 'bg-purple-100 text-purple-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
}

// Get display category (override for conversions)
function getDisplayCategory(action: string, originalCategory: string | null): string {
  if (isConversionAction(action)) return 'conversion';
  return originalCategory || 'other';
}

export default function SessionJourneyPage() {
  const params = useParams();
  const sessionId = params.id as string;
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<SessionData | null>(null);
  const [hiddenCategories, setHiddenCategories] = useState<Set<string>>(new Set());

  useEffect(() => {
    async function fetchData() {
      try {
        const data = await getSessionWithContext(sessionId);
        setSession(data);
      } catch (error) {
        console.error('Failed to fetch session:', error);
      } finally {
        setLoading(false);
      }
    }

    if (sessionId) {
      fetchData();
    }
  }, [sessionId]);

  // Get unique categories from events
  const categories = session?.events
    ? Array.from(new Set(session.events.map(e => getDisplayCategory(e.action, e.action_category))))
        .sort((a, b) => a.localeCompare(b))
    : [];

  // Toggle category visibility
  const toggleCategory = (category: string) => {
    setHiddenCategories(prev => {
      const next = new Set(prev);
      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }
      return next;
    });
  };

  // Filter events by visible categories
  const visibleEvents = session?.events.filter(
    e => !hiddenCategories.has(getDisplayCategory(e.action, e.action_category))
  ) || [];

  if (loading) {
    return (
      <div className="p-8 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="p-8">
        <div className="text-center py-16">
          <h2 className="text-xl font-semibold mb-2">Session not found</h2>
          <p className="text-muted-foreground mb-4">No data for this session.</p>
          <Link href="/users">
            <Button>Back to Users</Button>
          </Link>
        </div>
      </div>
    );
  }

  const formatDuration = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}m ${secs}s`;
  };

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href={`/users/${session.user_id}`}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">Session Journey</h1>
          <p className="text-muted-foreground">
            {format(new Date(session.start_time), 'MMMM d, yyyy \'at\' h:mm a')}
          </p>
        </div>
        {session.has_conversion && (
          <Badge className="bg-emerald-500 ml-4">
            <PartyPopper className="h-3.5 w-3.5 mr-1" />
            Converted
          </Badge>
        )}
      </div>

      {/* Session Stats */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <User className="h-4 w-4" />
              <span className="text-sm">User</span>
            </div>
            <Link
              href={`/users/${session.user_id}`}
              className="font-mono text-sm text-primary hover:underline"
            >
              {session.user_id.slice(0, 12)}...
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <Calendar className="h-4 w-4" />
              <span className="text-sm">Date</span>
            </div>
            <div className="font-medium">
              {format(new Date(session.start_time), 'MMM d, yyyy')}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <Clock className="h-4 w-4" />
              <span className="text-sm">Duration</span>
            </div>
            <div className="font-medium">
              {formatDuration(session.duration_seconds)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="text-muted-foreground text-sm mb-1">Events</div>
            <div className="text-2xl font-bold">{session.event_count}</div>
          </CardContent>
        </Card>
      </div>

      {/* Timeline */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Event Timeline</CardTitle>
            <span className="text-sm text-muted-foreground">
              {visibleEvents.length} of {session.event_count} events
            </span>
          </div>
          {/* Category Filter Chips */}
          <div className="flex flex-wrap gap-2 mt-3">
            {categories.map(category => {
              const isHidden = hiddenCategories.has(category);
              const count = session.events.filter(
                e => getDisplayCategory(e.action, e.action_category) === category
              ).length;
              return (
                <button
                  key={category}
                  onClick={() => toggleCategory(category)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium transition-all ${
                    isHidden
                      ? 'bg-gray-100 text-gray-400 line-through'
                      : getCategoryColor(category)
                  }`}
                >
                  {category}
                  <span className={`text-xs ${isHidden ? 'text-gray-300' : 'opacity-60'}`}>
                    ({count})
                  </span>
                </button>
              );
            })}
          </div>
        </CardHeader>
        <CardContent>
          <div className="relative">
            {/* Timeline line */}
            <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-border" />

            {/* Events */}
            <div className="space-y-6">
              {visibleEvents.map((event, index) => {
                const display = getActionDisplay(event.action);
                const isConversion = isConversionAction(event.action || '');
                // Override category for conversion events (iOS may send wrong category)
                const displayCategory = isConversion ? 'conversion' : event.action_category;

                return (
                  <div key={event.id} className="relative flex gap-4">
                    {/* Icon */}
                    <div
                      className={`relative z-10 flex-shrink-0 w-12 h-12 rounded-full ${display.color} text-white flex items-center justify-center shadow-sm`}
                    >
                      {display.icon}
                    </div>

                    {/* Content */}
                    <div className={`flex-1 pb-4 ${isConversion ? 'bg-emerald-50 -ml-2 pl-4 pr-4 py-3 rounded-lg border border-emerald-200' : ''}`}>
                      <div className="flex items-center gap-3 mb-1">
                        <span className="text-sm text-muted-foreground font-mono">
                          {format(new Date(event.timestamp), 'h:mm:ss a')}
                        </span>
                        <span className="font-medium">{display.label}</span>
                        {displayCategory && (
                          <Badge variant="secondary" className={getCategoryColor(displayCategory)}>
                            {displayCategory}
                          </Badge>
                        )}
                        {isConversion && (
                          <span className="text-emerald-600 font-medium flex items-center gap-1">
                            <PartyPopper className="h-4 w-4" />
                            Conversion!
                          </span>
                        )}
                      </div>

                      {/* Context details */}
                      <div className="text-sm text-muted-foreground space-y-1">
                        {event.video_title && (
                          <div className="flex items-center gap-2">
                            <Video className="h-3.5 w-3.5" />
                            <span>"{event.video_title}"</span>
                          </div>
                        )}
                        {event.place_name && (
                          <div className="flex items-center gap-2">
                            <MapPin className="h-3.5 w-3.5" />
                            <span>{event.place_name}</span>
                          </div>
                        )}
                        {event.creator_name && (
                          <div className="flex items-center gap-2">
                            <User className="h-3.5 w-3.5" />
                            <span>@{event.creator_name}</span>
                          </div>
                        )}
                        {event.duration_ms && event.duration_ms > 0 && (
                          <div className="flex items-center gap-2">
                            <Clock className="h-3.5 w-3.5" />
                            <span>{(event.duration_ms / 1000).toFixed(1)}s</span>
                          </div>
                        )}
                      </div>

                      {/* Raw action for debugging */}
                      <div className="text-xs text-muted-foreground/50 mt-2 font-mono">
                        {event.action}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
