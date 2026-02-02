'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getLocationHeatmapData, type HeatmapPoint } from '@/lib/analytics-queries';
import { MapPin, Users } from 'lucide-react';

// Dynamic import to avoid SSR issues with Leaflet
const Heatmap = dynamic(() => import('@/components/map/heatmap'), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full flex items-center justify-center bg-muted">
      <div className="text-muted-foreground">Loading map...</div>
    </div>
  ),
});

export default function LocationsPage() {
  const [points, setPoints] = useState<HeatmapPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeFilter, setTimeFilter] = useState<string>('30'); // Default to 30 days

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const days = timeFilter === 'all' ? undefined : parseInt(timeFilter);
        const data = await getLocationHeatmapData(5, days);
        setPoints(data);
      } catch (error) {
        console.error('Failed to fetch location data:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [timeFilter]);

  // Calculate unique users (approximate)
  const uniqueUsers = new Set(
    points.map((p) => `${p.lat.toFixed(2)},${p.lng.toFixed(2)}`)
  ).size;

  if (loading) {
    return (
      <div className="p-8 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-2 gap-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <Skeleton className="h-[600px]" />
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">User Locations</h1>
          <p className="text-muted-foreground">
            Heatmap of user activity (max 5 locations per user)
          </p>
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

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 max-w-md">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <MapPin className="h-4 w-4" />
              <span className="text-sm">Data Points</span>
            </div>
            <div className="text-2xl font-bold">{points.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <Users className="h-4 w-4" />
              <span className="text-sm">Approx. Areas</span>
            </div>
            <div className="text-2xl font-bold">{uniqueUsers}</div>
          </CardContent>
        </Card>
      </div>

      {/* Map */}
      <Card className="overflow-hidden">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Greater Toronto Area</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="h-[600px]">
            {points.length > 0 ? (
              <Heatmap
                points={points}
                center={[43.7, -79.4]} // GTA center
                zoom={10}
              />
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground">
                No location data available
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
