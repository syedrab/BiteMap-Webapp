'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  getKPIMetrics,
  getPeriodKPIs,
  getUsersOverTime,
  getSessionsOverTime,
  getTopActions,
  getCategoryBreakdown,
  getConversionsByPlatform,
  getLocationHeatmapData,
} from '@/lib/analytics-queries';
import type { CategoryBreakdown, PeriodKPIs } from '@/lib/analytics-queries';
import type { KPIMetrics, TimeSeriesDataPoint, ActionCount } from '@/types/analytics';
import { format } from 'date-fns';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  Users,
  Calendar,
  TrendingUp,
  Clock,
  Moon,
  Activity,
  Video,
  MapPin,
  ArrowRight,
  Repeat,
  ShoppingBag,
} from 'lucide-react';

type TimePeriod = '1' | '7' | '30' | '90';

const PERIOD_LABELS: Record<TimePeriod, string> = {
  '1': 'Today',
  '7': 'Last 7 Days',
  '30': 'Last 30 Days',
  '90': 'Last 90 Days',
};

export default function AnalyticsOverviewPage() {
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [period, setPeriod] = useState<TimePeriod>('30');
  const [kpis, setKpis] = useState<KPIMetrics | null>(null);
  const [periodKpis, setPeriodKpis] = useState<PeriodKPIs | null>(null);
  const [usersOverTime, setUsersOverTime] = useState<TimeSeriesDataPoint[]>([]);
  const [sessionsOverTime, setSessionsOverTime] = useState<TimeSeriesDataPoint[]>([]);
  const [topActions, setTopActions] = useState<ActionCount[]>([]);
  const [categories, setCategories] = useState<CategoryBreakdown[]>([]);
  const [today, setToday] = useState('');
  const [platformData, setPlatformData] = useState<{ platform: string; count: number; color: string }[]>([]);
  const [locationCount, setLocationCount] = useState(0);

  const fetchData = useCallback(async (days: number) => {
    setLoading(true);
    try {
      const [kpiData, periodKpiData, usersData, sessionsData, actionsData, categoryData, platforms, locations] = await Promise.all([
        getKPIMetrics(),
        getPeriodKPIs(days),
        getUsersOverTime(days),
        getSessionsOverTime(days),
        getTopActions(8, days),
        getCategoryBreakdown(days),
        getConversionsByPlatform(days),
        getLocationHeatmapData(5, days),
      ]);

      setKpis(kpiData);
      setPeriodKpis(periodKpiData);
      setUsersOverTime(usersData);
      setSessionsOverTime(sessionsData);
      setTopActions(actionsData);
      setCategories(categoryData);
      setPlatformData(platforms);
      setLocationCount(locations.length);
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setMounted(true);
    setToday(format(new Date(), 'EEEE, MMMM d, yyyy'));
    fetchData(parseInt(period));
  }, [period, fetchData]);

  if (loading) {
    return (
      <div className="p-8 space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-5 gap-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-6">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  if (!mounted) {
    return null;
  }

  return (
    <div className="p-8 space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">Good morning</h1>
          <p className="text-muted-foreground">{today}</p>
        </div>
        <Select value={period} onValueChange={(v) => setPeriod(v as TimePeriod)}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1">Today</SelectItem>
            <SelectItem value="7">Last 7 Days</SelectItem>
            <SelectItem value="30">Last 30 Days</SelectItem>
            <SelectItem value="90">Last 90 Days</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* KPI Cards - All Clickable */}
      <div className="grid grid-cols-5 gap-3">
        <Link href={`/users?segment=new&days=${period}`}>
          <Card className="hover:border-primary/50 hover:shadow-md transition-all cursor-pointer h-full">
            <CardHeader className="pb-1 pt-4 px-4">
              <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5" />
                New Users
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <div className="text-2xl font-bold">{periodKpis?.new_users || 0}</div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {kpis?.total_users || 0} total
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link href={`/users?days=${period}`}>
          <Card className="hover:border-primary/50 hover:shadow-md transition-all cursor-pointer h-full">
            <CardHeader className="pb-1 pt-4 px-4">
              <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" />
                Active
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <div className="text-2xl font-bold">{periodKpis?.active_users || 0}</div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {PERIOD_LABELS[period].toLowerCase()}
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link href={`/sessions?days=${period}`}>
          <Card className="hover:border-primary/50 hover:shadow-md transition-all cursor-pointer h-full">
            <CardHeader className="pb-1 pt-4 px-4">
              <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                Sessions
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <div className="text-2xl font-bold">{periodKpis?.total_sessions || 0}</div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {PERIOD_LABELS[period].toLowerCase()}
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link href={`/conversions?days=${period}`}>
          <Card className="hover:border-primary/50 hover:shadow-md transition-all cursor-pointer h-full">
            <CardHeader className="pb-1 pt-4 px-4">
              <CardTitle className="text-xs font-medium text-green-600 flex items-center gap-1.5">
                <TrendingUp className="h-3.5 w-3.5" />
                Conversions
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <div className="text-2xl font-bold text-green-600">{periodKpis?.total_conversions || 0}</div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {PERIOD_LABELS[period].toLowerCase()}
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link href={`/users?segment=dormant&days=${period}`}>
          <Card className="hover:border-amber-500/50 hover:shadow-md transition-all cursor-pointer h-full border-amber-200">
            <CardHeader className="pb-1 pt-4 px-4">
              <CardTitle className="text-xs font-medium text-amber-600 flex items-center gap-1.5">
                <Moon className="h-3.5 w-3.5" />
                At Risk
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <div className="text-2xl font-bold text-amber-600">{periodKpis?.at_risk_users || 0}</div>
              <p className="text-xs text-muted-foreground mt-0.5">
                14-30 days inactive
              </p>
            </CardContent>
          </Card>
        </Link>

        {/* Churned - commented out for now, no data yet
        <Link href={`/users?segment=churned&days=${period}`}>
          <Card className="hover:border-red-500/50 hover:shadow-md transition-all cursor-pointer h-full border-red-200">
            <CardHeader className="pb-1 pt-4 px-4">
              <CardTitle className="text-xs font-medium text-red-600 flex items-center gap-1.5">
                <UserX className="h-3.5 w-3.5" />
                Churned
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <div className="text-2xl font-bold text-red-600">{periodKpis?.churned_users || 0}</div>
              <p className="text-xs text-muted-foreground mt-0.5">
                30+ days inactive
              </p>
            </CardContent>
          </Card>
        </Link>
        */}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-2 gap-6">
        {/* Users Over Time */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Active Users
              {usersOverTime.length > 0 && (
                <span className="text-xs font-normal text-muted-foreground ml-2">
                  {format(new Date(usersOverTime[0].date), 'MMM d')} - {format(new Date(usersOverTime[usersOverTime.length - 1].date), 'MMM d, yyyy')}
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              {usersOverTime.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={usersOverTime}>
                    <XAxis
                      dataKey="date"
                      tickFormatter={(d) => format(new Date(d), 'MMM d')}
                      tick={{ fontSize: 12 }}
                      interval="preserveStartEnd"
                    />
                    <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                    <Tooltip
                      labelFormatter={(d) => format(new Date(d as string), 'MMM d, yyyy')}
                      formatter={(value) => [value, 'Users']}
                    />
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      dot={true}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-muted-foreground">
                  No user activity data available
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Top Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topActions} layout="vertical">
                  <XAxis type="number" tick={{ fontSize: 12 }} />
                  <YAxis
                    dataKey="action"
                    type="category"
                    tick={{ fontSize: 11 }}
                    width={120}
                    tickFormatter={(v) => v.length > 18 ? v.slice(0, 18) + '...' : v}
                  />
                  <Tooltip />
                  <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Section Cards - Story Flow */}
      <div className="grid grid-cols-3 gap-4">
        {/* Engagement Section */}
        <Link href={`/engagement`}>
          <Card className="hover:border-primary/50 hover:shadow-md transition-all cursor-pointer h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-blue-500" />
                  Engagement
                </span>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold mb-2">
                {categories.reduce((sum, c) => sum + c.action_count, 0).toLocaleString()}
              </div>
              <p className="text-xs text-muted-foreground mb-3">total actions</p>
              <div className="flex gap-1">
                {categories.slice(0, 4).map((cat) => (
                  <div
                    key={cat.category}
                    className="h-2 rounded-full flex-1"
                    style={{ backgroundColor: cat.color }}
                    title={`${cat.label}: ${cat.percentage}%`}
                  />
                ))}
              </div>
            </CardContent>
          </Card>
        </Link>

        {/* Content Section */}
        <Link href={`/content`}>
          <Card className="hover:border-primary/50 hover:shadow-md transition-all cursor-pointer h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Video className="h-4 w-4 text-purple-500" />
                  Content
                </span>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {topActions.slice(0, 3).map((action, i) => (
                  <div key={i} className="flex items-center justify-between text-sm">
                    <span className="truncate text-muted-foreground">{action.action}</span>
                    <span className="font-medium">{action.count}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </Link>

        {/* Conversions Section */}
        <Link href={`/conversions?days=${period}`}>
          <Card className="hover:border-green-500/50 hover:shadow-md transition-all cursor-pointer h-full border-green-200">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center justify-between">
                <span className="flex items-center gap-2 text-green-600">
                  <ShoppingBag className="h-4 w-4" />
                  Conversions
                </span>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600 mb-2">
                {periodKpis?.total_conversions || 0}
              </div>
              <div className="space-y-1">
                {platformData.slice(0, 3).map((p) => (
                  <div key={p.platform} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
                      {p.platform}
                    </span>
                    <span className="font-medium">{p.count}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Second Row of Section Cards */}
      <div className="grid grid-cols-3 gap-4">
        {/* Sessions Section */}
        <Link href={`/sessions?days=${period}`}>
          <Card className="hover:border-primary/50 hover:shadow-md transition-all cursor-pointer h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-indigo-500" />
                  Sessions
                </span>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold mb-1">{periodKpis?.total_sessions || 0}</div>
              <p className="text-xs text-muted-foreground">
                {periodKpis?.sessions_with_conversion || 0} with conversion ({periodKpis && periodKpis.total_sessions > 0 ? ((periodKpis.sessions_with_conversion / periodKpis.total_sessions) * 100).toFixed(1) : 0}%)
              </p>
            </CardContent>
          </Card>
        </Link>

        {/* Retention Section */}
        <Link href={`/retention`}>
          <Card className="hover:border-primary/50 hover:shadow-md transition-all cursor-pointer h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Repeat className="h-4 w-4 text-orange-500" />
                  Retention
                </span>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <div className="text-lg font-bold">{kpis?.dau || 0}</div>
                  <p className="text-xs text-muted-foreground">DAU</p>
                </div>
                <div>
                  <div className="text-lg font-bold">{kpis?.wau || 0}</div>
                  <p className="text-xs text-muted-foreground">WAU</p>
                </div>
                <div>
                  <div className="text-lg font-bold">{kpis?.mau || 0}</div>
                  <p className="text-xs text-muted-foreground">MAU</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>

        {/* Locations Section */}
        <Link href={`/locations`}>
          <Card className="hover:border-primary/50 hover:shadow-md transition-all cursor-pointer h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-red-500" />
                  Locations
                </span>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold mb-1">{locationCount}</div>
              <p className="text-xs text-muted-foreground">
                data points in GTA heatmap
              </p>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  );
}
