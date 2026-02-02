'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  getConversionFunnel,
  getConversionEvents,
  getConversionsByPlatform,
  getConversionTrend,
} from '@/lib/analytics-queries';
import type { FunnelStep, TimeSeriesDataPoint } from '@/types/analytics';
import type { ConversionDetail } from '@/lib/analytics-queries';
import { format, formatDistanceToNow } from 'date-fns';
import {
  TrendingUp,
  ShoppingBag,
  ArrowDown,
  ArrowLeft,
  MapPin,
  Video,
  User,
  ExternalLink,
  Calendar,
  Utensils,
  Navigation,
  CalendarCheck,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

// Platform config with icons
const PLATFORM_CONFIG: Record<string, { color: string; icon: React.ReactNode; label: string }> = {
  'Uber Eats': { color: '#06C167', icon: <Utensils className="h-4 w-4" />, label: 'Uber Eats' },
  'OpenTable': { color: '#DA3743', icon: <CalendarCheck className="h-4 w-4" />, label: 'OpenTable' },
  'Takeout/Delivery': { color: '#FF3008', icon: <ShoppingBag className="h-4 w-4" />, label: 'Takeout' },
  'Reservations': { color: '#8B5CF6', icon: <Calendar className="h-4 w-4" />, label: 'Reservations' },
  'Directions': { color: '#3B82F6', icon: <Navigation className="h-4 w-4" />, label: 'Directions' },
  'Other': { color: '#94a3b8', icon: <ShoppingBag className="h-4 w-4" />, label: 'Other' },
};

type TimePeriod = '1' | '7' | '30' | '90' | 'all';

function ConversionsPageContent() {
  const searchParams = useSearchParams();
  const initialDays = (searchParams.get('days') || '30') as TimePeriod;
  const fromDashboard = searchParams.has('days');

  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState<TimePeriod>(initialDays);
  const [platformFilter, setPlatformFilter] = useState<string>('all');
  const [funnel, setFunnel] = useState<FunnelStep[]>([]);
  const [platformBreakdown, setPlatformBreakdown] = useState<
    { platform: string; count: number; unique_users: number; color: string }[]
  >([]);
  const [conversionTrend, setConversionTrend] = useState<TimeSeriesDataPoint[]>([]);
  const [allConversions, setAllConversions] = useState<ConversionDetail[]>([]);
  const [filteredConversions, setFilteredConversions] = useState<ConversionDetail[]>([]);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const daysNum = days === 'all' ? 365 : parseInt(days);
        const [funnelData, platformData, trendData, eventsData] = await Promise.all([
          getConversionFunnel(),
          getConversionsByPlatform(daysNum),
          getConversionTrend(daysNum),
          getConversionEvents(daysNum),
        ]);

        setFunnel(funnelData);
        setPlatformBreakdown(platformData);
        setConversionTrend(trendData);
        setAllConversions(eventsData);
        setFilteredConversions(eventsData);
      } catch (error) {
        console.error('Failed to fetch conversion data:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [days]);

  useEffect(() => {
    if (platformFilter === 'all') {
      setFilteredConversions(allConversions);
    } else {
      setFilteredConversions(allConversions.filter(c => c.platform === platformFilter));
    }
  }, [platformFilter, allConversions]);

  if (loading) {
    return (
      <div className="p-8 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  const totalConversions = platformBreakdown.reduce((sum, b) => sum + b.count, 0);
  const conversionRate = funnel.find((f) => f.name === 'Order Tap')?.percentage || 0;
  const uniqueConverters = new Set(allConversions.map(c => c.user_id)).size;

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          {fromDashboard && (
            <Link href="/dashboard" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary mb-2">
              <ArrowLeft className="h-4 w-4" />
              Back to Dashboard
            </Link>
          )}
          <h1 className="text-2xl font-bold">Conversions</h1>
          <p className="text-muted-foreground">
            Every time a user tapped to order, reserve, or navigate
          </p>
        </div>
        <Select value={days} onValueChange={(v) => setDays(v as TimePeriod)}>
          <SelectTrigger className="w-36">
            <SelectValue />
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

      {/* Platform Cards - Clickable Filters */}
      <div className="grid grid-cols-6 gap-3">
        <Card
          className={`cursor-pointer transition-all ${platformFilter === 'all' ? 'ring-2 ring-primary' : 'hover:border-primary/50'}`}
          onClick={() => setPlatformFilter('all')}
        >
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground">All</span>
            </div>
            <div className="text-2xl font-bold">{totalConversions}</div>
            <p className="text-xs text-muted-foreground">{uniqueConverters} users</p>
          </CardContent>
        </Card>

        {platformBreakdown.slice(0, 5).map((platform) => {
          const config = PLATFORM_CONFIG[platform.platform] || PLATFORM_CONFIG['Other'];
          const isSelected = platformFilter === platform.platform;
          return (
            <Card
              key={platform.platform}
              className={`cursor-pointer transition-all ${isSelected ? 'ring-2' : 'hover:border-primary/50'}`}
              style={{
                borderColor: isSelected ? config.color : undefined,
                ...(isSelected && { '--tw-ring-color': config.color } as React.CSSProperties)
              }}
              onClick={() => setPlatformFilter(isSelected ? 'all' : platform.platform)}
            >
              <CardContent className="pt-4 pb-3">
                <div className="flex items-center gap-2 mb-2">
                  <div style={{ color: config.color }}>{config.icon}</div>
                  <span className="text-xs font-medium truncate">{config.label}</span>
                </div>
                <div className="text-2xl font-bold" style={{ color: config.color }}>
                  {platform.count}
                </div>
                <p className="text-xs text-muted-foreground">{platform.unique_users} users</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Conversion Funnel</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {funnel.map((step, index) => (
                <div key={step.name}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium">{step.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">{step.count.toLocaleString()}</span>
                      <span className="font-medium">{step.percentage}%</span>
                    </div>
                  </div>
                  <div className="relative">
                    <Progress value={step.percentage} className="h-8" />
                  </div>
                  {index < funnel.length - 1 && (
                    <div className="flex justify-center py-2">
                      <ArrowDown className="h-4 w-4 text-muted-foreground" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Conversions Over Time</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={conversionTrend}>
                  <XAxis
                    dataKey="date"
                    tickFormatter={(d) => format(new Date(d), 'MMM d')}
                    tick={{ fontSize: 12 }}
                    interval="preserveStartEnd"
                  />
                  <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                  <Tooltip
                    labelFormatter={(d) => format(new Date(d as string), 'MMM d, yyyy')}
                    formatter={(value) => [value, 'Conversions']}
                  />
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke="#06C167"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Conversions Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">
            {platformFilter === 'all' ? 'All Conversions' : `${platformFilter} Conversions`}
            <span className="text-muted-foreground font-normal ml-2">
              ({filteredConversions.length})
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Platform</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Triggered By</TableHead>
                <TableHead>When</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredConversions.slice(0, 50).map((conversion) => {
                const config = PLATFORM_CONFIG[conversion.platform] || PLATFORM_CONFIG['Other'];
                return (
                  <TableRow key={conversion.id} className="hover:bg-muted/50">
                    <TableCell>
                      <Badge
                        style={{ backgroundColor: config.color, color: 'white' }}
                        className="gap-1"
                      >
                        {config.icon}
                        {conversion.platform}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/users/${conversion.user_id}`}
                        className="font-mono text-sm text-primary hover:underline flex items-center gap-1"
                      >
                        <User className="h-3 w-3" />
                        {conversion.user_id.slice(0, 8)}...
                      </Link>
                    </TableCell>
                    <TableCell>
                      <code className="text-xs bg-muted px-1.5 py-0.5 rounded">
                        {conversion.action}
                      </code>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        {conversion.place_name && (
                          <span className="flex items-center gap-1 text-sm">
                            <MapPin className="h-3 w-3 text-muted-foreground" />
                            {conversion.place_name}
                          </span>
                        )}
                        {conversion.video_title && (
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Video className="h-3 w-3" />
                            {conversion.video_title.slice(0, 40)}...
                          </span>
                        )}
                        {!conversion.place_name && !conversion.video_title && (
                          <span className="text-xs text-muted-foreground">-</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDistanceToNow(new Date(conversion.timestamp), { addSuffix: true })}
                    </TableCell>
                    <TableCell>
                      {conversion.session_id && (
                        <Link
                          href={`/sessions/${conversion.session_id}`}
                          className="text-xs text-primary hover:underline flex items-center gap-1"
                        >
                          Session
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
              {filteredConversions.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    No conversions found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          {filteredConversions.length > 50 && (
            <div className="p-4 text-center text-sm text-muted-foreground border-t">
              Showing 50 of {filteredConversions.length} conversions
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ConversionsLoading() {
  return (
    <div className="p-8 space-y-6">
      <Skeleton className="h-8 w-48" />
      <div className="grid grid-cols-5 gap-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
      <Skeleton className="h-96" />
    </div>
  );
}

export default function ConversionsPage() {
  return (
    <Suspense fallback={<ConversionsLoading />}>
      <ConversionsPageContent />
    </Suspense>
  );
}
