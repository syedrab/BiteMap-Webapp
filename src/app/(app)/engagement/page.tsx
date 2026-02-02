'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  getCategoryBreakdown,
  getCategoryTrends,
  getCommonJourneys,
  ACTION_CATEGORIES,
} from '@/lib/analytics-queries';
import type { CategoryBreakdown, CategoryTrend, UserJourneyPath } from '@/lib/analytics-queries';
import { format } from 'date-fns';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts';
import {
  Key,
  LayoutList,
  Map,
  Navigation,
  Clock,
  Play,
  Activity,
  Rocket,
  Shield,
  User,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  auth: <Key className="h-4 w-4" />,
  feed: <LayoutList className="h-4 w-4" />,
  map_engagement: <Map className="h-4 w-4" />,
  screen_view: <Navigation className="h-4 w-4" />,
  session: <Clock className="h-4 w-4" />,
  video_engagement: <Play className="h-4 w-4" />,
  video_performance: <Activity className="h-4 w-4" />,
  onboarding: <Rocket className="h-4 w-4" />,
  permissions: <Shield className="h-4 w-4" />,
  profile_engagement: <User className="h-4 w-4" />,
};

export default function EngagementPage() {
  const [loading, setLoading] = useState(true);
  const [timeFilter, setTimeFilter] = useState<string>('30');
  const [categories, setCategories] = useState<CategoryBreakdown[]>([]);
  const [trends, setTrends] = useState<CategoryTrend[]>([]);
  const [journeys, setJourneys] = useState<UserJourneyPath[]>([]);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const days = timeFilter === 'all' ? 365 : parseInt(timeFilter);
        const trendDays = Math.min(days, 14); // Trends limited to 14 days for readability
        const [categoriesData, trendsData, journeysData] = await Promise.all([
          getCategoryBreakdown(days),
          getCategoryTrends(trendDays),
          getCommonJourneys(8),
        ]);

        setCategories(categoriesData);
        setTrends(trendsData);
        setJourneys(journeysData);
      } catch (error) {
        console.error('Failed to fetch engagement data:', error);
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
        <div className="grid grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-6">
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }

  // Get top 5 categories for summary cards
  const topCategories = categories.slice(0, 5);
  const totalActions = categories.reduce((sum, c) => sum + c.action_count, 0);

  // Prepare pie chart data
  const pieData = categories.map((c) => ({
    name: c.label,
    value: c.action_count,
    color: c.color,
  }));

  // Prepare area chart data for trends
  const trendColors = Object.entries(ACTION_CATEGORIES).slice(0, 5);

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Engagement</h1>
          <p className="text-muted-foreground">
            How users interact with your app by category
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

      {/* Top Categories Summary */}
      <div className="grid grid-cols-5 gap-4">
        {topCategories.map((cat) => (
          <Card key={cat.category}>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 text-muted-foreground mb-2">
                <div style={{ color: cat.color }}>
                  {CATEGORY_ICONS[cat.category] || <Activity className="h-4 w-4" />}
                </div>
                <span className="text-xs truncate">{cat.label}</span>
              </div>
              <div className="text-2xl font-bold">{cat.action_count.toLocaleString()}</div>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs text-muted-foreground">
                  {cat.percentage}% of total
                </span>
                <span className="text-xs text-muted-foreground">
                  {cat.unique_users} users
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-2 gap-6">
        {/* Category Distribution Pie */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Activity Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={2}
                    dataKey="value"
                    label={({ name, percent }) =>
                      (percent ?? 0) > 0.05 ? `${name} ${((percent ?? 0) * 100).toFixed(0)}%` : ''
                    }
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => [
                      `${Number(value).toLocaleString()} actions`,
                      'Count',
                    ]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="text-center mt-2">
              <span className="text-2xl font-bold">{totalActions.toLocaleString()}</span>
              <span className="text-muted-foreground ml-2">total actions</span>
            </div>
          </CardContent>
        </Card>

        {/* All Categories Bar Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">All Categories</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categories} layout="vertical">
                  <XAxis type="number" tick={{ fontSize: 12 }} />
                  <YAxis
                    dataKey="label"
                    type="category"
                    tick={{ fontSize: 11 }}
                    width={100}
                  />
                  <Tooltip
                    formatter={(value) => [
                      `${Number(value).toLocaleString()} actions`,
                      'Count',
                    ]}
                  />
                  <Bar dataKey="action_count" radius={[0, 4, 4, 0]}>
                    {categories.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Category Trends */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Category Trends (Last 14 Days)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends}>
                <XAxis
                  dataKey="date"
                  tickFormatter={(d) => format(new Date(d), 'MMM d')}
                  tick={{ fontSize: 11 }}
                />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  labelFormatter={(d) => format(new Date(d as string), 'MMM d, yyyy')}
                  formatter={(value, name) => [
                    Number(value).toLocaleString(),
                    ACTION_CATEGORIES[name as keyof typeof ACTION_CATEGORIES]?.label || name,
                  ]}
                />
                {trendColors.map(([key, config]) => (
                  <Area
                    key={key}
                    type="monotone"
                    dataKey={key}
                    stackId="1"
                    stroke={config.color}
                    fill={config.color}
                    fillOpacity={0.6}
                  />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-4 mt-4 justify-center">
            {trendColors.map(([key, config]) => (
              <div key={key} className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: config.color }}
                />
                <span className="text-xs text-muted-foreground">{config.label}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Detailed Category Stats */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Category Details</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            {categories.map((cat) => (
              <div
                key={cat.category}
                className="p-4 rounded-lg border flex items-center justify-between"
                style={{ borderLeftColor: cat.color, borderLeftWidth: 4 }}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="p-2 rounded-lg"
                    style={{ backgroundColor: `${cat.color}20` }}
                  >
                    <div style={{ color: cat.color }}>
                      {CATEGORY_ICONS[cat.category] || <Activity className="h-5 w-5" />}
                    </div>
                  </div>
                  <div>
                    <div className="font-medium">{cat.label}</div>
                    <div className="text-sm text-muted-foreground">
                      {cat.action_count.toLocaleString()} actions
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold">{cat.unique_users}</div>
                  <div className="text-xs text-muted-foreground">users</div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Common User Journeys */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Common User Journeys</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {journeys.map((journey, index) => (
              <div
                key={index}
                className="p-4 rounded-lg border hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-bold text-muted-foreground">
                      #{index + 1}
                    </span>
                    <span className="text-sm font-medium">
                      {journey.count} sessions
                    </span>
                    {journey.has_conversion && (
                      <Badge variant="default" className="text-xs">
                        Converts
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {journey.path.map((action, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="text-xs px-2 py-1 bg-muted rounded">
                        {action.length > 25 ? action.slice(0, 25) + '...' : action}
                      </span>
                      {i < journey.path.length - 1 && (
                        <ArrowRight className="h-3 w-3 text-muted-foreground" />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {journeys.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                No journey data yet
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
