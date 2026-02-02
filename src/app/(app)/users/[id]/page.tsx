'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { getUserDetail } from '@/lib/analytics-queries';
import { format, formatDistanceToNow } from 'date-fns';
import {
  ArrowLeft,
  Video,
  MapPin,
  Heart,
  Bookmark,
  ShoppingBag,
  Clock,
  Calendar,
  Smartphone,
  ChevronRight,
  Globe,
} from 'lucide-react';

interface UserDetailData {
  user_id: string;
  first_seen: string;
  last_active: string;
  total_sessions: number;
  total_events: number;
  app_versions: string[];
  device_platforms: string[];
  locations: { location: string; count: number }[];
  stats: {
    video_views: number;
    place_views: number;
    saves: number;
    likes: number;
    conversions: number;
  };
  sessions: {
    session_id: string;
    user_id: string;
    start_time: string;
    end_time: string;
    duration_seconds: number;
    event_count: number;
    has_conversion: boolean;
    actions: string[];
  }[];
}

export default function UserDetailPage() {
  const params = useParams();
  const userId = params.id as string;
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<UserDetailData | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const data = await getUserDetail(userId);
        setUser(data);
      } catch (error) {
        console.error('Failed to fetch user:', error);
      } finally {
        setLoading(false);
      }
    }

    if (userId) {
      fetchData();
    }
  }, [userId]);

  if (loading) {
    return (
      <div className="p-8 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="p-8">
        <div className="text-center py-16">
          <h2 className="text-xl font-semibold mb-2">User not found</h2>
          <p className="text-muted-foreground mb-4">No activity data for this user.</p>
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

  const summarizeActions = (actions: string[]) => {
    const simplified = actions.map((a) => {
      const lower = a.toLowerCase();
      if (lower.includes('video')) return 'video';
      if (lower.includes('map')) return 'map';
      if (lower.includes('place') || lower.includes('restaurant')) return 'place';
      if (lower.includes('uber') || lower.includes('doordash') || lower.includes('opentable')) return 'order';
      if (lower.includes('save')) return 'save';
      if (lower.includes('like')) return 'like';
      if (lower.includes('search')) return 'search';
      return null;
    }).filter(Boolean);

    const unique = [...new Set(simplified)];
    return unique.slice(0, 4).join(' → ');
  };

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/users">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold font-mono">{userId.slice(0, 16)}...</h1>
          <p className="text-muted-foreground">User Detail</p>
        </div>
      </div>

      {/* User Info Cards */}
      <div className="grid grid-cols-5 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <Calendar className="h-4 w-4" />
              <span className="text-sm">First Seen</span>
            </div>
            <div className="font-medium">
              {format(new Date(user.first_seen), 'MMM d, yyyy')}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <Clock className="h-4 w-4" />
              <span className="text-sm">Last Active</span>
            </div>
            <div className="font-medium">
              {formatDistanceToNow(new Date(user.last_active), { addSuffix: true })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <Smartphone className="h-4 w-4" />
              <span className="text-sm">App Version</span>
            </div>
            <div className="font-medium">
              {user.app_versions[user.app_versions.length - 1] || 'Unknown'}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="text-muted-foreground text-sm mb-1">Total Sessions</div>
            <div className="text-2xl font-bold">{user.total_sessions}</div>
          </CardContent>
        </Card>

        {/* Active Locations - far right */}
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <Globe className="h-4 w-4" />
              <span className="text-sm">Locations</span>
            </div>
            {user.locations && user.locations.length > 0 ? (
              <div className="space-y-0.5">
                {user.locations.map((loc, idx) => (
                  <div key={idx} className="text-sm whitespace-nowrap">
                    <span className="font-medium">{loc.location}</span>
                    <span className="text-muted-foreground ml-1">({loc.count})</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-muted-foreground text-sm">None</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-5 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <Video className="h-4 w-4" />
              <span className="text-sm">Videos</span>
            </div>
            <div className="text-2xl font-bold">{user.stats.video_views}</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <MapPin className="h-4 w-4" />
              <span className="text-sm">Places</span>
            </div>
            <div className="text-2xl font-bold">{user.stats.place_views}</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <Bookmark className="h-4 w-4" />
              <span className="text-sm">Saves</span>
            </div>
            <div className="text-2xl font-bold">{user.stats.saves}</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <Heart className="h-4 w-4" />
              <span className="text-sm">Likes</span>
            </div>
            <div className="text-2xl font-bold">{user.stats.likes}</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <ShoppingBag className="h-4 w-4" />
              <span className="text-sm">Orders</span>
            </div>
            <div className="text-2xl font-bold">{user.stats.conversions}</div>
          </CardContent>
        </Card>
      </div>

      {/* Sessions */}
      <Card>
        <CardHeader>
          <CardTitle>Sessions ({user.sessions.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {user.sessions.map((session) => (
              <Link
                key={session.session_id}
                href={`/sessions/${session.session_id}`}
                className="flex items-center justify-between p-4 rounded-lg border hover:bg-muted transition-colors"
              >
                <div className="flex items-center gap-6">
                  <div>
                    <div className="font-medium">
                      {format(new Date(session.start_time), 'MMM d, yyyy')}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {format(new Date(session.start_time), 'h:mm a')}
                    </div>
                  </div>

                  <div className="text-sm text-muted-foreground">
                    {formatDuration(session.duration_seconds)}
                  </div>

                  <div className="text-sm text-muted-foreground">
                    {session.event_count} events
                  </div>

                  <div className="text-sm font-mono text-muted-foreground">
                    {summarizeActions(session.actions)}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {session.has_conversion && (
                    <Badge className="bg-emerald-500">Converted</Badge>
                  )}
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
                </div>
              </Link>
            ))}
            {user.sessions.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                No sessions found
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
