'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getTopContent, getTagConversions, type TagConversion } from '@/lib/analytics-queries';
import type { ContentPerformance } from '@/types/analytics';
import {
  Video,
  MapPin,
  User,
  Eye,
  Bookmark,
  ShoppingBag,
  TrendingUp,
  Tag,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

export default function ContentPage() {
  const [loading, setLoading] = useState(true);
  const [timeFilter, setTimeFilter] = useState<string>('30');
  const [videos, setVideos] = useState<ContentPerformance[]>([]);
  const [places, setPlaces] = useState<ContentPerformance[]>([]);
  const [creators, setCreators] = useState<ContentPerformance[]>([]);
  const [tagConversions, setTagConversions] = useState<TagConversion[]>([]);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const days = timeFilter === 'all' ? undefined : parseInt(timeFilter);
        const [contentData, tagsData] = await Promise.all([
          getTopContent(days),
          getTagConversions(days),
        ]);
        setVideos(contentData.videos);
        setPlaces(contentData.places);
        setCreators(contentData.creators);
        setTagConversions(tagsData);
      } catch (error) {
        console.error('Failed to fetch content:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [timeFilter]);

  if (loading) {
    return (
      <div className="p-8 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-3 gap-6">
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }

  const ContentList = ({
    items,
    icon: Icon,
    type,
  }: {
    items: ContentPerformance[];
    icon: React.ComponentType<{ className?: string }>;
    type: 'video' | 'place' | 'creator';
  }) => (
    <div className="space-y-3">
      {items.map((item, index) => (
        <div
          key={item.id}
          className="flex items-center gap-4 p-3 rounded-lg border hover:bg-muted/50 transition-colors"
        >
          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-muted flex items-center justify-center text-sm font-medium">
            {index + 1}
          </div>
          <Icon className="h-5 w-5 text-muted-foreground flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="font-medium truncate" title={item.title}>
              {item.title}
            </div>
          </div>
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Eye className="h-4 w-4" />
              <span>{item.views}</span>
            </div>
            {type !== 'creator' && (
              <>
                <div className="flex items-center gap-1">
                  <Bookmark className="h-4 w-4" />
                  <span>{item.saves}</span>
                </div>
                <div className="flex items-center gap-1">
                  <ShoppingBag className="h-4 w-4" />
                  <span>{item.conversions}</span>
                </div>
              </>
            )}
          </div>
        </div>
      ))}
      {items.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          No data yet
        </div>
      )}
    </div>
  );

  // Prepare chart data
  const videoChartData = videos.slice(0, 5).map((v) => ({
    name: v.title.length > 20 ? v.title.slice(0, 20) + '...' : v.title,
    views: v.views,
    conversions: v.conversions,
  }));

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Content Performance</h1>
          <p className="text-muted-foreground">See what content drives engagement and conversions</p>
        </div>
        <Select value={timeFilter} onValueChange={setTimeFilter}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Time range" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1">Today</SelectItem>
            <SelectItem value="7">Last 7 days</SelectItem>
            <SelectItem value="30">Last 30 days</SelectItem>
            <SelectItem value="90">Last 90 days</SelectItem>
            <SelectItem value="all">All time</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <Video className="h-4 w-4" />
              <span className="text-sm">Total Video Views</span>
            </div>
            <div className="text-2xl font-bold">
              {videos.reduce((sum, v) => sum + v.views, 0)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <MapPin className="h-4 w-4" />
              <span className="text-sm">Total Place Views</span>
            </div>
            <div className="text-2xl font-bold">
              {places.reduce((sum, p) => sum + p.views, 0)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <TrendingUp className="h-4 w-4" />
              <span className="text-sm">Total Conversions</span>
            </div>
            <div className="text-2xl font-bold">
              {videos.reduce((sum, v) => sum + v.conversions, 0) +
                places.reduce((sum, p) => sum + p.conversions, 0)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Videos Chart */}
      {videoChartData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top Videos by Views</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={videoChartData} layout="vertical">
                  <XAxis type="number" tick={{ fontSize: 12 }} />
                  <YAxis
                    dataKey="name"
                    type="category"
                    tick={{ fontSize: 11 }}
                    width={150}
                  />
                  <Tooltip />
                  <Bar dataKey="views" fill="hsl(var(--primary))" name="Views" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="conversions" fill="hsl(142, 76%, 36%)" name="Conversions" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tag Conversions */}
      {tagConversions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Tag className="h-4 w-4" />
              Tag-Based Conversions
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Which content tags drive the most conversions
            </p>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {tagConversions.slice(0, 10).map((tag, index) => (
                <div
                  key={tag.tag}
                  className="flex items-center gap-4 p-3 rounded-lg border hover:bg-muted/50 transition-colors"
                >
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-muted flex items-center justify-center text-sm font-medium">
                    {index + 1}
                  </div>
                  <Badge variant="secondary" className="font-medium">
                    {tag.tag}
                  </Badge>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      {tag.platforms.map((platform) => (
                        <div
                          key={platform.platform}
                          className="flex items-center gap-1 text-xs"
                        >
                          <div
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: platform.color }}
                          />
                          <span className="text-muted-foreground">
                            {platform.platform}:
                          </span>
                          <span className="font-medium">{platform.count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-sm font-medium">
                    <ShoppingBag className="h-4 w-4 text-green-600" />
                    <span>{tag.total_conversions}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Content Tabs */}
      <Tabs defaultValue="videos">
        <TabsList>
          <TabsTrigger value="videos" className="gap-2">
            <Video className="h-4 w-4" />
            Videos
          </TabsTrigger>
          <TabsTrigger value="places" className="gap-2">
            <MapPin className="h-4 w-4" />
            Places
          </TabsTrigger>
          <TabsTrigger value="creators" className="gap-2">
            <User className="h-4 w-4" />
            Creators
          </TabsTrigger>
        </TabsList>

        <TabsContent value="videos" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Top Videos</CardTitle>
            </CardHeader>
            <CardContent>
              <ContentList items={videos} icon={Video} type="video" />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="places" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Top Places</CardTitle>
            </CardHeader>
            <CardContent>
              <ContentList items={places} icon={MapPin} type="place" />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="creators" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Top Creators</CardTitle>
            </CardHeader>
            <CardContent>
              <ContentList items={creators} icon={User} type="creator" />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
