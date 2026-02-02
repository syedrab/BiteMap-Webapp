'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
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
  ExternalLink,
  MapPin,
  Video,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
} from 'recharts';

// Platform brand colors
const PLATFORM_COLORS: Record<string, string> = {
  'Uber Eats': '#06C167',
  'DoorDash': '#FF3008',
  'OpenTable': '#DA3743',
  'Skip The Dishes': '#FF6B00',
  'Other': '#94a3b8',
};

export default function ConversionPage() {
  const [loading, setLoading] = useState(true);
  const [funnel, setFunnel] = useState<FunnelStep[]>([]);
  const [platformBreakdown, setPlatformBreakdown] = useState<
    { platform: string; count: number; unique_users: number; color: string }[]
  >([]);
  const [conversionTrend, setConversionTrend] = useState<TimeSeriesDataPoint[]>([]);
  const [recentConversions, setRecentConversions] = useState<ConversionDetail[]>([]);

  useEffect(() => {
    async function fetchData() {
      try {
        const [funnelData, platformData, trendData, eventsData] = await Promise.all([
          getConversionFunnel(),
          getConversionsByPlatform(30),
          getConversionTrend(30),
          getConversionEvents(30),
        ]);

        setFunnel(funnelData);
        setPlatformBreakdown(platformData);
        setConversionTrend(trendData);
        setRecentConversions(eventsData.slice(0, 20));
      } catch (error) {
        console.error('Failed to fetch conversion data:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="p-8 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-6">
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }

  const totalConversions = platformBreakdown.reduce((sum, b) => sum + b.count, 0);
  const conversionRate = funnel.find((f) => f.name === 'Order Tap')?.percentage || 0;
  const uniqueConverters = platformBreakdown.reduce((sum, b) => sum + b.unique_users, 0);

  // Get Uber Eats specific stats
  const uberEatsStats = platformBreakdown.find((p) => p.platform === 'Uber Eats');

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">Conversion</h1>
        <p className="text-muted-foreground">
          Track how users convert from browsing to ordering food
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <TrendingUp className="h-4 w-4" />
              <span className="text-sm">Conversion Rate</span>
            </div>
            <div className="text-3xl font-bold">{conversionRate}%</div>
            <p className="text-xs text-muted-foreground mt-1">Sessions to Order</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <ShoppingBag className="h-4 w-4" />
              <span className="text-sm">Total Order Taps</span>
            </div>
            <div className="text-3xl font-bold">{totalConversions}</div>
            <p className="text-xs text-muted-foreground mt-1">Last 30 days</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-2" style={{ color: '#06C167' }}>
              <span className="text-sm font-medium">Uber Eats</span>
            </div>
            <div className="text-3xl font-bold" style={{ color: '#06C167' }}>
              {uberEatsStats?.count || 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {uberEatsStats?.unique_users || 0} unique users
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <span className="text-sm">Unique Converters</span>
            </div>
            <div className="text-3xl font-bold">{uniqueConverters}</div>
            <p className="text-xs text-muted-foreground mt-1">Users who ordered</p>
          </CardContent>
        </Card>
      </div>

      {/* Funnel and Platform Breakdown */}
      <div className="grid grid-cols-2 gap-6">
        {/* Conversion Funnel */}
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
                      <span className="text-muted-foreground">{step.count}</span>
                      <span className="font-medium">{step.percentage}%</span>
                    </div>
                  </div>
                  <div className="relative">
                    <Progress value={step.percentage} className="h-8" />
                    <div className="absolute inset-0 flex items-center justify-center text-xs font-medium">
                      {step.percentage > 10 && `${step.percentage}%`}
                    </div>
                  </div>
                  {index < funnel.length - 1 && (
                    <div className="flex justify-center py-2">
                      <ArrowDown className="h-5 w-5 text-muted-foreground" />
                    </div>
                  )}
                </div>
              ))}
            </div>

            {funnel.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                No conversion data yet
              </div>
            )}
          </CardContent>
        </Card>

        {/* Platform Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Orders by Platform</CardTitle>
          </CardHeader>
          <CardContent>
            {platformBreakdown.length > 0 ? (
              <>
                <div className="h-48 mb-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={platformBreakdown} layout="vertical">
                      <XAxis type="number" tick={{ fontSize: 12 }} />
                      <YAxis
                        dataKey="platform"
                        type="category"
                        tick={{ fontSize: 12 }}
                        width={100}
                      />
                      <Tooltip
                        formatter={(value, name) => {
                          if (name === 'count') return [value, 'Order Taps'];
                          return [value, name];
                        }}
                      />
                      <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                        {platformBreakdown.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={PLATFORM_COLORS[entry.platform] || '#94a3b8'}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-3">
                  {platformBreakdown.map((item) => (
                    <div
                      key={item.platform}
                      className="flex items-center justify-between p-3 rounded-lg border"
                      style={{ borderLeftColor: PLATFORM_COLORS[item.platform] || '#94a3b8', borderLeftWidth: 4 }}
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{item.platform}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-bold">{item.count}</span>
                        <span className="text-muted-foreground text-sm ml-2">
                          ({item.unique_users} users)
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                No platform data yet
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Conversion Trend */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Order Taps Over Time (Last 30 Days)</CardTitle>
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
                  formatter={(value) => [value, 'Order Taps']}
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

      {/* Recent Conversions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Order Taps</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {recentConversions.map((conversion) => (
              <div
                key={conversion.id}
                className="flex items-center justify-between p-3 rounded-lg hover:bg-muted transition-colors border"
              >
                <div className="flex items-center gap-4">
                  <div
                    className="w-2 h-10 rounded-full"
                    style={{ backgroundColor: conversion.platform_color }}
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge
                        style={{
                          backgroundColor: conversion.platform_color,
                          color: 'white',
                        }}
                      >
                        {conversion.platform}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(conversion.timestamp), { addSuffix: true })}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                      {conversion.place_name && (
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {conversion.place_name}
                        </span>
                      )}
                      {conversion.video_title && (
                        <span className="flex items-center gap-1">
                          <Video className="h-3 w-3" />
                          {conversion.video_title.slice(0, 30)}...
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {conversion.session_id && (
                    <Link
                      href={`/sessions/${conversion.session_id}`}
                      className="text-xs text-primary hover:underline flex items-center gap-1"
                    >
                      View Session
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  )}
                  <span className="text-xs text-muted-foreground font-mono">
                    {conversion.user_id.slice(0, 8)}...
                  </span>
                </div>
              </div>
            ))}
            {recentConversions.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                No recent conversions yet
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
