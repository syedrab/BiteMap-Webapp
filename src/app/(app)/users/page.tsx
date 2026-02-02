'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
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
import { getUsers, getUsersForPeriod } from '@/lib/analytics-queries';
import type { UserSummary, UserSegment } from '@/types/analytics';
import { format, formatDistanceToNow } from 'date-fns';
import { Search, Flame, CheckCircle, Moon, Sparkles, DollarSign, ArrowLeft, UserX } from 'lucide-react';

// Engagement segments (based on activity level)
const segmentConfig: Record<UserSegment, { label: string; icon: React.ReactNode; color: string; description: string }> = {
  power: { label: 'Power', icon: <Flame className="h-3.5 w-3.5" />, color: 'bg-orange-500', description: '5+ min session' },
  active: { label: 'Active', icon: <CheckCircle className="h-3.5 w-3.5" />, color: 'bg-green-500', description: 'Active <48h' },
  new: { label: 'New', icon: <Sparkles className="h-3.5 w-3.5" />, color: 'bg-blue-500', description: 'Joined <7 days' },
  dormant: { label: 'At Risk', icon: <Moon className="h-3.5 w-3.5" />, color: 'bg-amber-500', description: 'Inactive 14-30 days' },
  churned: { label: 'Churned', icon: <UserX className="h-3.5 w-3.5" />, color: 'bg-red-500', description: 'Inactive 30+ days' },
};

// Engagement segments to display (churned hidden - no data yet)
// Note: 'converted' is now a filter, not a segment (users can be Power AND converted)
const displaySegments: UserSegment[] = ['power', 'active', 'new', 'dormant'];

// Extended type for period-filtered users
interface ExtendedUserSummary extends UserSummary {
  is_new_in_period?: boolean;
  active_in_period?: boolean;
}

function UsersPageContent() {
  const searchParams = useSearchParams();
  const initialSegment = searchParams.get('segment') || 'all';
  const days = searchParams.get('days');
  const fromDashboard = !!days;

  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<ExtendedUserSummary[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<ExtendedUserSummary[]>([]);
  const [search, setSearch] = useState('');
  const [segmentFilter, setSegmentFilter] = useState<string>(initialSegment);
  const [timeFilter, setTimeFilter] = useState<string>('all');

  useEffect(() => {
    async function fetchData() {
      try {
        // Use period-aware query when coming from dashboard
        if (days) {
          const data = await getUsersForPeriod(parseInt(days));
          setUsers(data as ExtendedUserSummary[]);
        } else {
          const data = await getUsers();
          setUsers(data as ExtendedUserSummary[]);
        }
      } catch (error) {
        console.error('Failed to fetch users:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [days]);

  // Update filter when URL params change
  useEffect(() => {
    if (initialSegment && initialSegment !== 'all') {
      setSegmentFilter(initialSegment);
    }
  }, [initialSegment]);

  useEffect(() => {
    let result = users;

    // Filter by time window
    if (timeFilter !== 'all') {
      const now = new Date();
      const daysAgo = parseInt(timeFilter);
      const cutoff = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
      result = result.filter((u) => new Date(u.last_active) >= cutoff);
    }

    if (search) {
      result = result.filter((u) =>
        u.user_id.toLowerCase().includes(search.toLowerCase())
      );
    }

    // Filter by segment or converted status
    if (segmentFilter !== 'all') {
      if (segmentFilter === 'converted') {
        // "Converted" filters by has_converted flag (not a segment)
        result = result.filter((u) => u.has_converted);
      } else if (segmentFilter === 'new' && fromDashboard) {
        // "New" from dashboard = first seen in period
        result = result.filter((u) => u.is_new_in_period === true);
      } else if (segmentFilter === 'active' && fromDashboard) {
        // "Active" from dashboard = was active in period
        result = result.filter((u) => u.active_in_period === true);
      } else {
        // Normal segment filter - check if user has this segment
        result = result.filter((u) => u.segments.includes(segmentFilter as UserSegment));
      }
    }

    setFilteredUsers(result);
  }, [search, segmentFilter, timeFilter, users, fromDashboard]);

  // Calculate segment counts (users can be in multiple segments)
  const segmentCounts = users.reduce(
    (acc, user) => {
      user.segments.forEach(seg => {
        acc[seg] = (acc[seg] || 0) + 1;
      });
      return acc;
    },
    {} as Record<string, number>
  );

  if (loading) {
    return (
      <div className="p-8 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-5 gap-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  const segmentLabel = segmentFilter !== 'all' ? segmentConfig[segmentFilter as UserSegment]?.label : null;

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div>
        {fromDashboard && (
          <Link href="/dashboard" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary mb-2">
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
        )}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">
              {segmentLabel ? `${segmentLabel} Users` : 'All Users'}
            </h1>
            <p className="text-muted-foreground">
              {filteredUsers.length} of {users.length} users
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
      </div>

      {/* Segment Overview Cards */}
      <div className="grid grid-cols-5 gap-3">
        {displaySegments.map((segment) => {
          const config = segmentConfig[segment];
          return (
            <Card
              key={segment}
              className={`cursor-pointer transition-all ${
                segmentFilter === segment ? 'ring-2 ring-primary' : 'hover:border-primary/50'
              }`}
              onClick={() => setSegmentFilter(segmentFilter === segment ? 'all' : segment)}
            >
              <CardContent className="pt-4 pb-3">
                <div className="flex items-center gap-2 mb-2">
                  <div className={`p-1.5 rounded ${config.color} text-white`}>
                    {config.icon}
                  </div>
                  <span className="text-sm font-medium">{config.label}</span>
                </div>
                <div className="text-2xl font-bold">{segmentCounts[segment] || 0}</div>
                <p className="text-xs text-muted-foreground mt-1">{config.description}</p>
              </CardContent>
            </Card>
          );
        })}
        {/* Converted is a separate filter (users can be Power AND converted) */}
        <Card
          className={`cursor-pointer transition-all ${
            segmentFilter === 'converted' ? 'ring-2 ring-emerald-500' : 'hover:border-emerald-500/50'
          }`}
          onClick={() => setSegmentFilter(segmentFilter === 'converted' ? 'all' : 'converted')}
        >
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-2 mb-2">
              <div className="p-1.5 rounded bg-emerald-500 text-white">
                <DollarSign className="h-3.5 w-3.5" />
              </div>
              <span className="text-sm font-medium">Converted</span>
            </div>
            <div className="text-2xl font-bold">{users.filter(u => u.has_converted).length}</div>
            <p className="text-xs text-muted-foreground mt-1">Has ordered</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by user ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={segmentFilter} onValueChange={setSegmentFilter}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="All segments" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All segments</SelectItem>
            <SelectItem value="power">Power Users</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="new">New</SelectItem>
            <SelectItem value="dormant">At Risk</SelectItem>
            {/* <SelectItem value="churned">Churned</SelectItem> */}
            <SelectItem value="converted">Converted</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Users Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User ID</TableHead>
                <TableHead>First Seen</TableHead>
                <TableHead>Last Active</TableHead>
                <TableHead className="text-right">Sessions</TableHead>
                <TableHead className="text-right">Events</TableHead>
                <TableHead>Segment</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.map((user) => {
                return (
                  <TableRow key={user.user_id}>
                    <TableCell>
                      <Link
                        href={`/users/${user.user_id}`}
                        className="hover:underline"
                      >
                        <div className="font-medium text-primary">
                          {user.user_name || 'Unknown'}
                        </div>
                        <div className="font-mono text-xs text-muted-foreground">
                          {user.user_id.slice(0, 8)}...
                        </div>
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {format(new Date(user.first_seen), 'MMM d, yyyy')}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDistanceToNow(new Date(user.last_active), { addSuffix: true })}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {user.total_sessions}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {user.total_events}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1">
                        {user.segments.map((seg) => {
                          const config = segmentConfig[seg];
                          return (
                            <Badge
                              key={seg}
                              variant="secondary"
                              className={`${config.color} text-white gap-1`}
                            >
                              {config.icon}
                              {config.label}
                            </Badge>
                          );
                        })}
                        {user.has_converted && (
                          <Badge
                            variant="secondary"
                            className="bg-emerald-500 text-white gap-1"
                          >
                            <DollarSign className="h-3 w-3" />
                            Converted
                          </Badge>
                        )}
                        {user.conversion_platforms && user.conversion_platforms.length > 0 && (
                          <span className="text-xs text-muted-foreground">
                            via {user.conversion_platforms.join(', ')}
                          </span>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
              {filteredUsers.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    No users found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function UsersLoading() {
  return (
    <div className="p-8 space-y-6">
      <Skeleton className="h-8 w-48" />
      <div className="grid grid-cols-6 gap-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
      <Skeleton className="h-96" />
    </div>
  );
}

export default function UsersPage() {
  return (
    <Suspense fallback={<UsersLoading />}>
      <UsersPageContent />
    </Suspense>
  );
}
