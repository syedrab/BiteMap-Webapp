'use client';

import { useEffect, useState } from 'react';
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
  getWeeklyRetention,
  getKPIMetrics,
  getOnboardingFunnel,
} from '@/lib/analytics-queries';
import type { RetentionCohort, OnboardingStep } from '@/lib/analytics-queries';
import type { KPIMetrics } from '@/types/analytics';
import { Progress } from '@/components/ui/progress';
import {
  Users,
  TrendingUp,
  Zap,
  ArrowDown,
} from 'lucide-react';

export default function RetentionPage() {
  const [loading, setLoading] = useState(true);
  const [cohortWeeks, setCohortWeeks] = useState<string>('8');
  const [retention, setRetention] = useState<RetentionCohort[]>([]);
  const [kpis, setKpis] = useState<KPIMetrics | null>(null);
  const [onboarding, setOnboarding] = useState<OnboardingStep[]>([]);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const weeks = parseInt(cohortWeeks);
        const [retentionData, kpiData, onboardingData] = await Promise.all([
          getWeeklyRetention(weeks),
          getKPIMetrics(),
          getOnboardingFunnel(),
        ]);

        setRetention(retentionData);
        setKpis(kpiData);
        setOnboarding(onboardingData);
      } catch (error) {
        console.error('Failed to fetch retention data:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [cohortWeeks]);

  if (loading) {
    return (
      <div className="p-8 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  // Calculate stickiness
  const stickiness = kpis && kpis.wau > 0 ? Math.round((kpis.dau / kpis.wau) * 100) : 0;

  // Get color for retention cell
  const getRetentionColor = (value: number) => {
    if (value >= 80) return 'bg-green-500';
    if (value >= 60) return 'bg-green-400';
    if (value >= 40) return 'bg-yellow-400';
    if (value >= 20) return 'bg-orange-400';
    return 'bg-red-400';
  };

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Retention</h1>
          <p className="text-muted-foreground">
            Are users coming back? Track cohort retention and stickiness
          </p>
        </div>
        <Select value={cohortWeeks} onValueChange={setCohortWeeks}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Cohorts" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="4">Last 4 weeks</SelectItem>
            <SelectItem value="8">Last 8 weeks</SelectItem>
            <SelectItem value="12">Last 12 weeks</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <Users className="h-4 w-4" />
              <span className="text-sm">DAU</span>
            </div>
            <div className="text-3xl font-bold">{kpis?.dau || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Daily active users</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <TrendingUp className="h-4 w-4" />
              <span className="text-sm">WAU</span>
            </div>
            <div className="text-3xl font-bold">{kpis?.wau || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Weekly active users</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <Users className="h-4 w-4" />
              <span className="text-sm">MAU</span>
            </div>
            <div className="text-3xl font-bold">{kpis?.mau || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">Monthly active users</p>
          </CardContent>
        </Card>

        <Card className={stickiness >= 40 ? 'border-green-500' : stickiness >= 20 ? 'border-yellow-500' : 'border-red-500'}>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <Zap className="h-4 w-4" />
              <span className="text-sm">Stickiness</span>
            </div>
            <div className="text-3xl font-bold">{stickiness}%</div>
            <p className="text-xs text-muted-foreground mt-1">
              DAU/WAU ratio
              {stickiness >= 40 && ' (Excellent!)'}
              {stickiness >= 20 && stickiness < 40 && ' (Good)'}
              {stickiness < 20 && ' (Needs work)'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Onboarding Funnel */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Onboarding Funnel</CardTitle>
        </CardHeader>
        <CardContent>
          {onboarding.length > 0 ? (
            <div className="space-y-4">
              {onboarding.map((step, index) => (
                <div key={step.step}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium">{step.step}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">{step.users} users</span>
                      <span className="font-medium">{step.percentage}%</span>
                    </div>
                  </div>
                  <div className="relative">
                    <Progress
                      value={step.percentage}
                      className={`h-6 ${
                        step.percentage >= 80
                          ? '[&>div]:bg-green-500'
                          : step.percentage >= 50
                          ? '[&>div]:bg-yellow-500'
                          : '[&>div]:bg-red-500'
                      }`}
                    />
                    <div className="absolute inset-0 flex items-center justify-center text-xs font-medium">
                      {step.percentage > 10 && `${step.percentage}%`}
                    </div>
                  </div>
                  {index < onboarding.length - 1 && (
                    <div className="flex justify-center py-2">
                      <ArrowDown className="h-4 w-4 text-muted-foreground" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              Not enough onboarding data yet
            </div>
          )}
        </CardContent>
      </Card>

      {/* Cohort Retention Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Weekly Cohort Retention</CardTitle>
          <p className="text-sm text-muted-foreground">
            What percentage of users from each cohort returned in subsequent weeks?
          </p>
        </CardHeader>
        <CardContent>
          {retention.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-2 font-medium">Cohort</th>
                    <th className="text-center py-3 px-2 font-medium">Users</th>
                    {Array.from({ length: 8 }).map((_, i) => (
                      <th key={i} className="text-center py-3 px-2 font-medium">
                        Week {i}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {retention.map((cohort) => (
                    <tr key={cohort.cohort_week} className="border-b">
                      <td className="py-3 px-2 font-medium">{cohort.cohort_week}</td>
                      <td className="text-center py-3 px-2">{cohort.users}</td>
                      {Array.from({ length: 8 }).map((_, i) => {
                        const value = cohort.retention[i];
                        if (value === undefined) {
                          return (
                            <td key={i} className="text-center py-3 px-2">
                              <div className="w-12 h-8 mx-auto bg-muted rounded" />
                            </td>
                          );
                        }
                        return (
                          <td key={i} className="text-center py-3 px-2">
                            <div
                              className={`w-12 h-8 mx-auto rounded flex items-center justify-center text-white font-medium ${getRetentionColor(
                                value
                              )}`}
                            >
                              {value}%
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              Not enough data for cohort analysis yet. Need more weeks of data.
            </div>
          )}

          {/* Legend */}
          <div className="flex items-center gap-6 mt-6 justify-center">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-green-500" />
              <span className="text-xs text-muted-foreground">80%+</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-green-400" />
              <span className="text-xs text-muted-foreground">60-79%</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-yellow-400" />
              <span className="text-xs text-muted-foreground">40-59%</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-orange-400" />
              <span className="text-xs text-muted-foreground">20-39%</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded bg-red-400" />
              <span className="text-xs text-muted-foreground">&lt;20%</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* What This Means */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Understanding Retention</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-muted-foreground">
          <div className="p-4 rounded-lg bg-muted">
            <p className="font-medium text-foreground mb-2">Stickiness (DAU/WAU)</p>
            <p>
              Measures how frequently weekly active users engage with your app daily.
              A 40%+ stickiness is excellent for a consumer app, meaning users come back
              almost every other day.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-muted">
            <p className="font-medium text-foreground mb-2">Week 0 Retention</p>
            <p>
              Always 100% - this is when users first joined. Watch Week 1 retention
              closely - it shows how many users come back after their first week.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-muted">
            <p className="font-medium text-foreground mb-2">What to look for</p>
            <ul className="list-disc list-inside space-y-1 mt-2">
              <li>Week 1 retention above 40% is good for consumer apps</li>
              <li>Stable retention (not declining each week) means product-market fit</li>
              <li>Recent cohorts with better retention = your improvements are working</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
