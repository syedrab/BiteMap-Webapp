'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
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
import { getRecentSessions, getSessionsForPeriod, getSessionStatsForPeriod } from '@/lib/analytics-queries';
import type { SessionSummary } from '@/types/analytics';
import type { SessionStats } from '@/lib/analytics-queries';
import { formatDistanceToNow } from 'date-fns';
import {
  ArrowLeft,
  Clock,
  Activity,
  CheckCircle2,
  Filter,
  ExternalLink,
  User,
} from 'lucide-react';

type FilterType = 'all' | 'converted' | 'long' | 'short';

function SessionsPageContent() {
  const searchParams = useSearchParams();
  const daysParam = searchParams.get('days');
  const fromDashboard = !!daysParam;

  const [loading, setLoading] = useState(true);
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [filteredSessions, setFilteredSessions] = useState<SessionSummary[]>([]);
  const [filter, setFilter] = useState<FilterType>('all');
  const [stats, setStats] = useState<SessionStats | null>(null);
  const [timeFilter, setTimeFilter] = useState<string>(daysParam || '30');

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const days = timeFilter === 'all' ? 365 : parseInt(timeFilter);
        const [statsData, sessionsData] = await Promise.all([
          getSessionStatsForPeriod(days),
          getSessionsForPeriod(days, 200),
        ]);
        setStats(statsData);
        setSessions(sessionsData);
        setFilteredSessions(sessionsData);
      } catch (error) {
        console.error('Failed to fetch sessions:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [timeFilter]);

  useEffect(() => {
    let result = sessions;

    switch (filter) {
      case 'converted':
        result = sessions.filter(s => s.has_conversion);
        break;
      case 'long':
        result = sessions.filter(s => s.duration_seconds > 300);
        break;
      case 'short':
        result = sessions.filter(s => s.duration_seconds < 60);
        break;
    }

    setFilteredSessions(result);
  }, [filter, sessions]);

  // Use accurate stats from summary table when available, fallback to loaded sessions
  const totalSessions = stats?.totalSessions ?? sessions.length;
  const convertedSessions = stats?.sessionsWithConversion ?? sessions.filter(s => s.has_conversion).length;
  const avgDuration = sessions.length > 0
    ? Math.round(sessions.reduce((sum, s) => sum + s.duration_seconds, 0) / sessions.length)
    : 0;
  const avgEvents = sessions.length > 0
    ? Math.round(sessions.reduce((sum, s) => sum + s.event_count, 0) / sessions.length)
    : 0;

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

  const formatDuration = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`;
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
  };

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
          <h1 className="text-2xl font-bold">Sessions</h1>
          <p className="text-muted-foreground">
            Explore individual user sessions and their journeys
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

      {/* Stats Cards */}
      <div className="grid grid-cols-4 gap-4">
        <Card
          className={`cursor-pointer transition-all ${filter === 'all' ? 'ring-2 ring-primary' : 'hover:border-primary/50'}`}
          onClick={() => setFilter('all')}
        >
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <Activity className="h-4 w-4" />
              <span className="text-sm">All Sessions</span>
            </div>
            <div className="text-2xl font-bold">{totalSessions.toLocaleString()}</div>
          </CardContent>
        </Card>

        <Card
          className={`cursor-pointer transition-all ${filter === 'converted' ? 'ring-2 ring-green-500' : 'hover:border-green-500/50'}`}
          onClick={() => setFilter('converted')}
        >
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-green-600 mb-2">
              <CheckCircle2 className="h-4 w-4" />
              <span className="text-sm">With Conversion</span>
            </div>
            <div className="text-2xl font-bold text-green-600">{convertedSessions.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              {totalSessions > 0 ? ((convertedSessions / totalSessions) * 100).toFixed(1) : 0}% of sessions
            </p>
          </CardContent>
        </Card>

        <Card
          className={`cursor-pointer transition-all ${filter === 'long' ? 'ring-2 ring-blue-500' : 'hover:border-blue-500/50'}`}
          onClick={() => setFilter('long')}
        >
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-blue-600 mb-2">
              <Clock className="h-4 w-4" />
              <span className="text-sm">Long Sessions (&gt;5m)</span>
            </div>
            <div className="text-2xl font-bold text-blue-600">
              {sessions.filter(s => s.duration_seconds > 300).length}
            </div>
            <p className="text-xs text-muted-foreground">Engaged users</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <Activity className="h-4 w-4" />
              <span className="text-sm">Avg Session</span>
            </div>
            <div className="text-2xl font-bold">{formatDuration(avgDuration)}</div>
            <p className="text-xs text-muted-foreground">{avgEvents} events avg</p>
          </CardContent>
        </Card>
      </div>

      {/* Sessions Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base">
              {filter === 'all' ? 'Recent Sessions' :
               filter === 'converted' ? 'Sessions with Conversions' :
               filter === 'long' ? 'Long Sessions (>5 min)' : 'Short Sessions (<1 min)'}
              <span className="text-muted-foreground font-normal ml-2">
                ({filteredSessions.length}{stats && totalSessions > sessions.length ? ` of ${totalSessions.toLocaleString()}` : ''})
              </span>
            </CardTitle>
            {stats && totalSessions > sessions.length && (
              <p className="text-xs text-muted-foreground mt-1">
                Showing most recent sessions. Total in period: {totalSessions.toLocaleString()}
              </p>
            )}
          </div>
          <Select value={filter} onValueChange={(v) => setFilter(v as FilterType)}>
            <SelectTrigger className="w-48">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Sessions</SelectItem>
              <SelectItem value="converted">With Conversion</SelectItem>
              <SelectItem value="long">Long (&gt;5 min)</SelectItem>
              <SelectItem value="short">Short (&lt;1 min)</SelectItem>
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Session</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Started</TableHead>
                <TableHead className="text-right">Duration</TableHead>
                <TableHead className="text-right">Events</TableHead>
                <TableHead>Key Actions</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredSessions.slice(0, 100).map((session) => (
                <TableRow key={session.session_id} className="hover:bg-muted/50">
                  <TableCell>
                    <Link
                      href={`/sessions/${session.session_id}`}
                      className="font-mono text-sm text-primary hover:underline"
                    >
                      {session.session_id.slice(0, 8)}...
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`/users/${session.user_id}`}
                      className="hover:text-primary"
                    >
                      <div className="flex items-center gap-1 text-sm font-medium">
                        <User className="h-3 w-3" />
                        {session.user_name || 'Unknown'}
                      </div>
                      <div className="font-mono text-xs text-muted-foreground">
                        {session.user_id.slice(0, 8)}...
                      </div>
                    </Link>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDistanceToNow(new Date(session.start_time), { addSuffix: true })}
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatDuration(session.duration_seconds)}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">
                    {session.event_count}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1 max-w-xs">
                      {session.actions?.slice(0, 3).map((action, i) => (
                        <code key={i} className="text-xs bg-muted px-1 py-0.5 rounded truncate max-w-[100px]">
                          {action}
                        </code>
                      ))}
                      {(session.actions?.length || 0) > 3 && (
                        <span className="text-xs text-muted-foreground">
                          +{session.actions!.length - 3}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {session.has_conversion && (
                        <Badge variant="default" className="bg-green-500 text-xs">
                          Converted
                        </Badge>
                      )}
                      <Link
                        href={`/sessions/${session.session_id}`}
                        className="text-xs text-primary hover:underline flex items-center gap-1"
                      >
                        View
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {filteredSessions.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No sessions found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          {filteredSessions.length > 100 && (
            <div className="p-4 text-center text-sm text-muted-foreground border-t">
              Showing 100 of {filteredSessions.length} sessions
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function SessionsLoading() {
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

export default function SessionsPage() {
  return (
    <Suspense fallback={<SessionsLoading />}>
      <SessionsPageContent />
    </Suspense>
  );
}
