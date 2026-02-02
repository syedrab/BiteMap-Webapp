'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { getHealthInsights, getKPIMetrics } from '@/lib/analytics-queries';
import type { FeatureAdoption, KPIMetrics } from '@/types/analytics';
import {
  AlertCircle,
  CheckCircle2,
  Lightbulb,
  TrendingUp,
  Users,
  Activity,
  Zap,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface HealthData {
  problems: { message: string; value?: number }[];
  goodSigns: { message: string; value?: number }[];
  insights: { message: string; value?: number }[];
  featureAdoption: FeatureAdoption[];
}

export default function HealthPage() {
  const [loading, setLoading] = useState(true);
  const [health, setHealth] = useState<HealthData | null>(null);
  const [kpis, setKpis] = useState<KPIMetrics | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const [healthData, kpiData] = await Promise.all([
          getHealthInsights(),
          getKPIMetrics(),
        ]);

        setHealth(healthData);
        setKpis(kpiData);
      } catch (error) {
        console.error('Failed to fetch health data:', error);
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
        <div className="grid grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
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

  // Calculate stickiness
  const stickiness = kpis && kpis.wau > 0 ? Math.round((kpis.dau / kpis.wau) * 100) : 0;

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">App Health</h1>
        <p className="text-muted-foreground">Problems to fix, wins to celebrate, insights to act on</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <Users className="h-4 w-4" />
              <span className="text-sm">Total Users</span>
            </div>
            <div className="text-2xl font-bold">{kpis?.total_users || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <Activity className="h-4 w-4" />
              <span className="text-sm">DAU / WAU</span>
            </div>
            <div className="text-2xl font-bold">
              {kpis?.dau || 0} / {kpis?.wau || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <Zap className="h-4 w-4" />
              <span className="text-sm">Stickiness</span>
            </div>
            <div className="text-2xl font-bold">{stickiness}%</div>
            <p className="text-xs text-muted-foreground mt-1">DAU/WAU ratio</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <TrendingUp className="h-4 w-4" />
              <span className="text-sm">Conversions</span>
            </div>
            <div className="text-2xl font-bold">{kpis?.conversions_week || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">This week</p>
          </CardContent>
        </Card>
      </div>

      {/* Problems and Good Signs */}
      <div className="grid grid-cols-2 gap-6">
        {/* Problems */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-amber-500" />
              Needs Attention
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {health?.problems.map((problem, index) => (
                <div key={index} className="flex items-start gap-3 p-3 rounded-lg bg-amber-50 border border-amber-200">
                  <AlertCircle className="h-5 w-5 text-amber-500 mt-0.5 flex-shrink-0" />
                  <span className="text-sm">{problem.message}</span>
                </div>
              ))}
              {(!health?.problems || health.problems.length === 0) && (
                <div className="text-center py-8 text-muted-foreground">
                  <CheckCircle2 className="h-8 w-8 mx-auto mb-2 text-green-500" />
                  <p>No problems detected!</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Good Signs */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-500" />
              Good Signs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {health?.goodSigns.map((sign, index) => (
                <div key={index} className="flex items-start gap-3 p-3 rounded-lg bg-green-50 border border-green-200">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span className="text-sm">{sign.message}</span>
                </div>
              ))}
              {(!health?.goodSigns || health.goodSigns.length === 0) && (
                <div className="text-center py-8 text-muted-foreground">
                  <p>Keep collecting data to see positive signals!</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Insights */}
      {health?.insights && health.insights.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-blue-500" />
              Insights
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              {health.insights.map((insight, index) => (
                <div key={index} className="flex items-start gap-3 p-3 rounded-lg bg-blue-50 border border-blue-200">
                  <Lightbulb className="h-5 w-5 text-blue-500 mt-0.5 flex-shrink-0" />
                  <span className="text-sm">{insight.message}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Feature Adoption */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Feature Adoption</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-8">
            {/* Bar Chart */}
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={health?.featureAdoption || []} layout="vertical">
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <YAxis
                    dataKey="feature"
                    type="category"
                    tick={{ fontSize: 11 }}
                    width={120}
                  />
                  <Tooltip
                    formatter={(value) => [`${value}%`, 'Adoption']}
                  />
                  <Bar
                    dataKey="percentage"
                    fill="hsl(var(--primary))"
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* List View */}
            <div className="space-y-4">
              {health?.featureAdoption.map((feature) => (
                <div key={feature.feature}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium">{feature.feature}</span>
                    <span className="text-sm text-muted-foreground">
                      {feature.users} users ({feature.percentage}%)
                    </span>
                  </div>
                  <Progress
                    value={feature.percentage}
                    className={`h-2 ${
                      feature.percentage < 20
                        ? '[&>div]:bg-red-500'
                        : feature.percentage < 50
                        ? '[&>div]:bg-amber-500'
                        : '[&>div]:bg-green-500'
                    }`}
                  />
                </div>
              ))}
              {(!health?.featureAdoption || health.featureAdoption.length === 0) && (
                <div className="text-center py-8 text-muted-foreground">
                  No feature data yet
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
