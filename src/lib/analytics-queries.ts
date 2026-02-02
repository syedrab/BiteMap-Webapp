import { createClient } from '@/lib/supabase/client';
import type {
  UserActivity,
  UserSummary,
  SessionSummary,
  KPIMetrics,
  TimeSeriesDataPoint,
  ActionCount,
  ContentPerformance,
  FunnelStep,
  FeatureAdoption,
  UserSegment,
  ParsedContext,
} from '@/types/analytics';
import { startOfDay, subDays, format, differenceInDays } from 'date-fns';
import { batchReverseGeocode } from '@/lib/geocoding';

const supabase = createClient();

// ====================================
// ACTION CATEGORIES (from your real data)
// ====================================
export const ACTION_CATEGORIES = {
  // High volume
  video_engagement: { label: 'Video', color: '#ec4899', icon: 'play' },
  map_engagement: { label: 'Map', color: '#f59e0b', icon: 'map' },
  auth: { label: 'Auth', color: '#6366f1', icon: 'key' },
  video_performance: { label: 'Playback', color: '#14b8a6', icon: 'activity' },
  screen_view: { label: 'Screens', color: '#8b5cf6', icon: 'navigation' },
  feed: { label: 'Feed', color: '#22c55e', icon: 'layout-list' },
  session: { label: 'Sessions', color: '#3b82f6', icon: 'clock' },
  // Medium volume
  explore: { label: 'Explore', color: '#06b6d4', icon: 'compass' },
  engagement: { label: 'Engagement', color: '#10b981', icon: 'heart' },
  search: { label: 'Search', color: '#eab308', icon: 'search' },
  map_interaction: { label: 'Map Filters', color: '#fb923c', icon: 'filter' },
  // Conversions
  place_engagement: { label: 'Place Actions', color: '#06C167', icon: 'utensils' },
  takeout_engagement: { label: 'Takeout', color: '#FF3008', icon: 'shopping-bag' },
  // Lower volume
  profile_engagement: { label: 'Profile', color: '#a855f7', icon: 'user' },
  place: { label: 'Place Data', color: '#0ea5e9', icon: 'map-pin' },
  permissions: { label: 'Permissions', color: '#64748b', icon: 'shield' },
  onboarding: { label: 'Onboarding', color: '#f97316', icon: 'rocket' },
  feature_request: { label: 'Feature Requests', color: '#ef4444', icon: 'message-square' },
  settings: { label: 'Settings', color: '#71717a', icon: 'settings' },
  feed_interaction: { label: 'Feed Actions', color: '#84cc16', icon: 'refresh-cw' },
  explore_interaction: { label: 'Explore Actions', color: '#2dd4bf', icon: 'refresh-cw' },
  ui: { label: 'UI', color: '#a1a1aa', icon: 'layout' },
} as const;

// Conversion action keywords - matches actual iOS action names
const CONVERSION_KEYWORDS = [
  'ubereats',      // ubereats_direct_clicked, place_ubereats_tapped
  'opentable',     // place_opentable_tapped
  'takeout',       // takeout_options_opened, video_takeout_tapped, takeout_opened_from_popup
  'reservation',   // reservation_options_opened, video_reservation_tapped, reservation_opened_from_popup
  'navigation',    // place_navigation_tapped, navigation_opened, video_navigation_tapped
];

const DELIVERY_PLATFORMS = [
  { key: 'ubereats', label: 'Uber Eats', color: '#06C167' },
  { key: 'opentable', label: 'OpenTable', color: '#DA3743' },
  { key: 'takeout', label: 'Takeout/Delivery', color: '#FF3008' },
  { key: 'reservation', label: 'Reservations', color: '#8B5CF6' },
  { key: 'navigation', label: 'Directions', color: '#3B82F6' },
];

// Helper to parse context JSON
function parseContext(contextStr: string | null): ParsedContext | null {
  if (!contextStr) return null;
  try {
    let parsed: unknown = contextStr;
    if (typeof parsed === 'string') {
      parsed = JSON.parse(parsed);
    }
    if (typeof parsed === 'string') {
      parsed = JSON.parse(parsed);
    }
    return parsed as ParsedContext;
  } catch {
    return null;
  }
}

// Determine user segments - can have multiple overlapping segments
function getUserSegments(
  lastActive: Date,
  firstSeen: Date,
  maxSessionDurationSeconds: number // longest session duration
): UserSegment[] {
  const now = new Date();
  const hoursSinceActive = (now.getTime() - lastActive.getTime()) / (1000 * 60 * 60);
  const daysSinceActive = differenceInDays(now, lastActive);
  const daysSinceFirstSeen = differenceInDays(now, firstSeen);

  const segments: UserSegment[] = [];

  // Recency-based segments (mutually exclusive)
  if (daysSinceActive > 30) {
    segments.push('churned');
  } else if (daysSinceActive > 14) {
    segments.push('dormant');
  } else if (hoursSinceActive <= 48) {
    segments.push('active');
  }

  // Power user: has session(s) with 5+ min duration
  if (maxSessionDurationSeconds >= 300) {
    segments.push('power');
  }

  // New user: first seen within 7 days
  if (daysSinceFirstSeen <= 7) {
    segments.push('new');
  }

  return segments;
}

function isConversionAction(action: string): boolean {
  const lower = action.toLowerCase();
  return CONVERSION_KEYWORDS.some(kw => lower.includes(kw));
}

// =====================================================
// KPI Queries - OPTIMIZED with user_activity_summary
// =====================================================

export async function getKPIMetrics(): Promise<KPIMetrics> {
  const now = new Date();
  const todayStr = format(now, 'yyyy-MM-dd');
  const weekAgoStr = format(subDays(now, 7), 'yyyy-MM-dd');
  const monthAgoStr = format(subDays(now, 30), 'yyyy-MM-dd');

  // Use summary table for fast DAU/WAU/MAU
  const [
    totalUsersResult,
    dauResult,
    wauResult,
    mauResult,
    todaySessionsResult,
    weekSessionsResult,
    conversionsResult,
  ] = await Promise.all([
    // Total unique users (all time from summary)
    supabase.from('user_activity_summary').select('user_id'),
    // DAU - users active today
    supabase.from('user_activity_summary').select('user_id').eq('activity_date', todayStr),
    // WAU - users active in last 7 days
    supabase.from('user_activity_summary').select('user_id').gte('activity_date', weekAgoStr),
    // MAU - users active in last 30 days
    supabase.from('user_activity_summary').select('user_id').gte('activity_date', monthAgoStr),
    // Today's sessions
    supabase.from('user_activity_summary').select('session_count').eq('activity_date', todayStr),
    // Week's sessions
    supabase.from('user_activity_summary').select('session_count').gte('activity_date', weekAgoStr),
    // Conversions from raw table (need action detail)
    supabase.from('user_activity').select('action, timestamp')
      .or('action.ilike.%uber%,action.ilike.%doordash%,action.ilike.%opentable%,action.ilike.%skip%,action.ilike.%order%'),
  ]);

  const totalUsers = new Set((totalUsersResult.data || []).map(r => r.user_id)).size;
  const dau = new Set((dauResult.data || []).map(r => r.user_id)).size;
  const wau = new Set((wauResult.data || []).map(r => r.user_id)).size;
  const mau = new Set((mauResult.data || []).map(r => r.user_id)).size;

  const todaySessions = (todaySessionsResult.data || []).reduce((sum, r) => sum + (r.session_count || 0), 0);
  const weekSessions = (weekSessionsResult.data || []).reduce((sum, r) => sum + (r.session_count || 0), 0);

  const todayStart = startOfDay(now);
  const weekAgo = subDays(now, 7);
  const conversions = conversionsResult.data || [];
  const conversionsToday = conversions.filter(c => new Date(c.timestamp) >= todayStart).length;
  const conversionsWeek = conversions.filter(c => new Date(c.timestamp) >= weekAgo).length;

  return {
    total_users: totalUsers,
    dau,
    wau,
    mau,
    total_sessions_today: todaySessions,
    total_sessions_week: weekSessions,
    conversions_today: conversionsToday,
    conversions_week: conversionsWeek,
  };
}

// Period-based KPIs for dashboard
export interface PeriodKPIs {
  new_users: number;
  active_users: number;
  total_sessions: number;
  total_conversions: number;
  sessions_with_conversion: number;
  churned_users: number;
  at_risk_users: number;
}

export async function getPeriodKPIs(days: number): Promise<PeriodKPIs> {
  const startDateStr = format(subDays(new Date(), days), 'yyyy-MM-dd');
  const startDateISO = subDays(new Date(), days).toISOString();
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const atRiskCutoff = format(subDays(new Date(), 14), 'yyyy-MM-dd'); // 14 days ago
  const churnedCutoff = format(subDays(new Date(), 30), 'yyyy-MM-dd'); // 30 days ago

  // All queries use count: 'exact' where possible, minimal data otherwise
  const [
    // 1. Conversions: pure count query (most efficient)
    conversionsResult,
    // 2. Sessions with conversions: get unique session_ids
    sessionsWithConversionResult,
    // 3. Period summary data (need to sum sessions + count distinct users)
    periodSummaryResult,
    // 4. All activity dates per user (for first/last activity)
    allActivityResult,
  ] = await Promise.all([
    // Conversions: COUNT only, no data returned
    supabase
      .from('user_activity')
      .select('*', { count: 'exact', head: true })
      .gte('timestamp', startDateISO)
      .or('action.ilike.%ubereats%,action.ilike.%opentable%,action.ilike.%takeout%,action.ilike.%reservation%,action.ilike.%navigation%'),

    // Sessions with conversions: get unique session_ids
    supabase
      .from('user_activity')
      .select('session_id')
      .gte('timestamp', startDateISO)
      .or('action.ilike.%ubereats%,action.ilike.%opentable%,action.ilike.%takeout%,action.ilike.%reservation%,action.ilike.%navigation%')
      .not('session_id', 'is', null),

    // Period data: just user_id and session_count for the period
    supabase
      .from('user_activity_summary')
      .select('user_id, session_count')
      .gte('activity_date', startDateStr),

    // All activity dates per user (for first seen and last active)
    supabase
      .from('user_activity_summary')
      .select('user_id, activity_date')
      .order('activity_date', { ascending: true }),
  ]);

  // Conversions: direct from count
  const totalConversions = conversionsResult.count || 0;

  // Sessions with conversion: count unique session_ids
  const sessionsWithConversionData = sessionsWithConversionResult.data || [];
  const uniqueConversionSessions = new Set(sessionsWithConversionData.map(d => d.session_id));
  const sessionsWithConversion = uniqueConversionSessions.size;

  // Active users + Sessions from period summary
  const periodData = periodSummaryResult.data || [];
  const activeUserIds = new Set<string>();
  let totalSessions = 0;
  periodData.forEach(row => {
    activeUserIds.add(row.user_id);
    totalSessions += row.session_count || 0;
  });

  // Track first and last activity per user
  const allActivityData = allActivityResult.data || [];
  const userDates = new Map<string, { first: string; last: string }>();
  allActivityData.forEach(row => {
    if (!userDates.has(row.user_id)) {
      userDates.set(row.user_id, { first: row.activity_date, last: row.activity_date });
    } else {
      // Since sorted ascending, update last
      userDates.get(row.user_id)!.last = row.activity_date;
    }
  });

  // Calculate metrics
  let newUsers = 0;
  let churnedUsers = 0;
  let atRiskUsers = 0;

  userDates.forEach(({ first, last }) => {
    // New user = first activity in period
    if (first >= startDateStr) newUsers++;

    // Churned = last activity > 30 days ago
    if (last < churnedCutoff) churnedUsers++;
    // At risk = last activity 14-30 days ago
    else if (last < atRiskCutoff) atRiskUsers++;
  });

  const result = {
    new_users: newUsers,
    active_users: activeUserIds.size,
    total_sessions: totalSessions,
    total_conversions: totalConversions,
    sessions_with_conversion: sessionsWithConversion,
    churned_users: churnedUsers,
    at_risk_users: atRiskUsers,
  };

  console.log('[getPeriodKPIs]', days, 'days →', result);

  return result;
}

// =====================================================
// Category Analytics - NEW using user_activity_summary
// =====================================================

export interface CategoryBreakdown {
  category: string;
  label: string;
  action_count: number;
  session_count: number;
  unique_users: number;
  percentage: number;
  color: string;
}

export async function getCategoryBreakdown(days: number = 30): Promise<CategoryBreakdown[]> {
  const startDate = format(subDays(new Date(), days), 'yyyy-MM-dd');

  const { data, error } = await supabase
    .from('user_activity_summary')
    .select('action_category, action_count, session_count, user_id')
    .gte('activity_date', startDate);

  if (error) {
    console.error('Error fetching category breakdown:', error);
    return [];
  }

  const categoryMap = new Map<string, { actions: number; sessions: number; users: Set<string> }>();

  (data || []).forEach(row => {
    const cat = row.action_category || 'other';
    if (!categoryMap.has(cat)) {
      categoryMap.set(cat, { actions: 0, sessions: 0, users: new Set() });
    }
    const entry = categoryMap.get(cat)!;
    entry.actions += row.action_count || 0;
    entry.sessions += row.session_count || 0;
    entry.users.add(row.user_id);
  });

  const totalActions = Array.from(categoryMap.values()).reduce((sum, v) => sum + v.actions, 0);

  const results: CategoryBreakdown[] = [];
  categoryMap.forEach((value, key) => {
    const catInfo = ACTION_CATEGORIES[key as keyof typeof ACTION_CATEGORIES];
    results.push({
      category: key,
      label: catInfo?.label || key,
      action_count: value.actions,
      session_count: value.sessions,
      unique_users: value.users.size,
      percentage: totalActions > 0 ? Math.round((value.actions / totalActions) * 100) : 0,
      color: catInfo?.color || '#94a3b8',
    });
  });

  return results.sort((a, b) => b.action_count - a.action_count);
}

export interface CategoryTrend {
  date: string;
  [key: string]: string | number;
}

export async function getCategoryTrends(days: number = 14): Promise<CategoryTrend[]> {
  const startDate = format(subDays(new Date(), days), 'yyyy-MM-dd');

  const { data, error } = await supabase
    .from('user_activity_summary')
    .select('activity_date, action_category, action_count')
    .gte('activity_date', startDate)
    .order('activity_date', { ascending: true });

  if (error) {
    console.error('Error fetching category trends:', error);
    return [];
  }

  const dateMap = new Map<string, Map<string, number>>();

  (data || []).forEach(row => {
    const date = row.activity_date;
    if (!dateMap.has(date)) {
      dateMap.set(date, new Map());
    }
    const dayData = dateMap.get(date)!;
    const cat = row.action_category || 'other';
    dayData.set(cat, (dayData.get(cat) || 0) + (row.action_count || 0));
  });

  const results: CategoryTrend[] = [];
  for (let i = days; i >= 0; i--) {
    const date = format(subDays(new Date(), i), 'yyyy-MM-dd');
    const dayData = dateMap.get(date) || new Map();

    const entry: CategoryTrend = { date };
    Object.keys(ACTION_CATEGORIES).forEach(cat => {
      entry[cat] = dayData.get(cat) || 0;
    });
    results.push(entry);
  }

  return results;
}

// =====================================================
// Conversion Analytics - DETAILED
// =====================================================

export interface ConversionDetail {
  id: string;
  user_id: string;
  action: string;
  platform: string;
  platform_color: string;
  timestamp: string;
  session_id: string | null;
  context: ParsedContext | null;
  place_name?: string;
  video_title?: string;
}

export async function getConversionEvents(days: number = 30): Promise<ConversionDetail[]> {
  const startDate = subDays(new Date(), days).toISOString();

  // Use same filter as getPeriodKPIs for consistent counts
  const { data, error } = await supabase
    .from('user_activity')
    .select('*')
    .or('action.ilike.%ubereats%,action.ilike.%opentable%,action.ilike.%takeout%,action.ilike.%reservation%,action.ilike.%navigation%')
    .gte('timestamp', startDate)
    .order('timestamp', { ascending: false });

  if (error) {
    console.error('Error fetching conversion events:', error);
    return [];
  }

  // Collect place IDs for enrichment
  const placeIds = new Set<string>();
  const videoIds = new Set<string>();

  (data || []).forEach(event => {
    const ctx = parseContext(event.context);
    if (ctx?.place_id) placeIds.add(ctx.place_id);
    if (ctx?.video_id) videoIds.add(ctx.video_id);
  });

  // Fetch enrichment data
  const [placesResult, videosResult] = await Promise.all([
    placeIds.size > 0 ? supabase.from('Places').select('id, name').in('id', Array.from(placeIds)) : { data: [] },
    videoIds.size > 0 ? supabase.from('Videos').select('id, caption').in('id', Array.from(videoIds)) : { data: [] },
  ]);

  const placeMap = new Map((placesResult.data || []).map(p => [p.id, p.name]));
  const videoMap = new Map((videosResult.data || []).map(v => [v.id, v.caption]));

  return (data || []).map(event => {
    const action = event.action?.toLowerCase() || '';
    let platform = 'Other';
    let platformColor = '#94a3b8';

    for (const p of DELIVERY_PLATFORMS) {
      if (action.includes(p.key)) {
        platform = p.label;
        platformColor = p.color;
        break;
      }
    }

    const ctx = parseContext(event.context);

    return {
      id: event.id,
      user_id: event.user_id,
      action: event.action || '',
      platform,
      platform_color: platformColor,
      timestamp: event.timestamp,
      session_id: event.session_id,
      context: ctx,
      place_name: ctx?.place_id ? placeMap.get(ctx.place_id) : undefined,
      video_title: ctx?.video_id ? videoMap.get(ctx.video_id) : undefined,
    };
  });
}

export async function getConversionsByPlatform(days: number = 30) {
  const conversions = await getConversionEvents(days);

  const platformCounts = new Map<string, { count: number; color: string; users: Set<string> }>();

  conversions.forEach(c => {
    if (!platformCounts.has(c.platform)) {
      platformCounts.set(c.platform, { count: 0, color: c.platform_color, users: new Set() });
    }
    const entry = platformCounts.get(c.platform)!;
    entry.count++;
    entry.users.add(c.user_id);
  });

  return Array.from(platformCounts.entries())
    .map(([platform, data]) => ({
      platform,
      count: data.count,
      unique_users: data.users.size,
      color: data.color,
    }))
    .sort((a, b) => b.count - a.count);
}

export async function getConversionTrend(days: number = 30): Promise<TimeSeriesDataPoint[]> {
  const conversions = await getConversionEvents(days);

  const dateMap = new Map<string, number>();

  conversions.forEach(c => {
    const date = format(new Date(c.timestamp), 'yyyy-MM-dd');
    dateMap.set(date, (dateMap.get(date) || 0) + 1);
  });

  const results: TimeSeriesDataPoint[] = [];
  for (let i = days; i >= 0; i--) {
    const date = format(subDays(new Date(), i), 'yyyy-MM-dd');
    results.push({
      date,
      value: dateMap.get(date) || 0,
    });
  }

  return results;
}

// =====================================================
// Retention / Cohort Analysis - NEW
// =====================================================

export interface RetentionCohort {
  cohort_week: string;
  users: number;
  retention: number[];  // [week0, week1, week2, ...]
}

export async function getWeeklyRetention(weeks: number = 8): Promise<RetentionCohort[]> {
  // Get all user first activity dates
  const { data: activities } = await supabase
    .from('user_activity')
    .select('user_id, timestamp')
    .order('timestamp', { ascending: true });

  if (!activities || activities.length === 0) return [];

  // Find each user's first activity (cohort) and all active weeks
  const userFirstSeen = new Map<string, Date>();
  const userActiveWeeks = new Map<string, Set<number>>();

  activities.forEach(a => {
    const date = new Date(a.timestamp);
    const weekNum = Math.floor(date.getTime() / (7 * 24 * 60 * 60 * 1000));

    if (!userFirstSeen.has(a.user_id)) {
      userFirstSeen.set(a.user_id, date);
    }

    if (!userActiveWeeks.has(a.user_id)) {
      userActiveWeeks.set(a.user_id, new Set());
    }
    userActiveWeeks.get(a.user_id)!.add(weekNum);
  });

  // Group users by cohort week
  const cohorts = new Map<number, string[]>();

  userFirstSeen.forEach((firstDate, userId) => {
    const cohortWeek = Math.floor(firstDate.getTime() / (7 * 24 * 60 * 60 * 1000));
    if (!cohorts.has(cohortWeek)) {
      cohorts.set(cohortWeek, []);
    }
    cohorts.get(cohortWeek)!.push(userId);
  });

  // Calculate retention for each cohort
  const now = new Date();
  const currentWeek = Math.floor(now.getTime() / (7 * 24 * 60 * 60 * 1000));

  const results: RetentionCohort[] = [];
  const sortedCohorts = Array.from(cohorts.keys()).sort((a, b) => b - a).slice(0, weeks);

  sortedCohorts.forEach(cohortWeek => {
    const users = cohorts.get(cohortWeek)!;
    const cohortSize = users.length;

    const retention: number[] = [];
    for (let w = 0; w <= Math.min(weeks - 1, currentWeek - cohortWeek); w++) {
      const weekToCheck = cohortWeek + w;
      const retained = users.filter(userId => {
        const activeWeeks = userActiveWeeks.get(userId);
        return activeWeeks?.has(weekToCheck);
      }).length;
      retention.push(Math.round((retained / cohortSize) * 100));
    }

    const cohortDate = new Date(cohortWeek * 7 * 24 * 60 * 60 * 1000);
    results.push({
      cohort_week: format(cohortDate, 'MMM d'),
      users: cohortSize,
      retention,
    });
  });

  return results;
}

// =====================================================
// User Journey Analysis - NEW
// =====================================================

export interface UserJourneyPath {
  path: string[];
  count: number;
  has_conversion: boolean;
}

export async function getCommonJourneys(limit: number = 10): Promise<UserJourneyPath[]> {
  const { data } = await supabase
    .from('user_activity')
    .select('session_id, action, timestamp')
    .order('timestamp', { ascending: true });

  if (!data || data.length === 0) return [];

  // Group by session
  const sessionPaths = new Map<string, string[]>();

  data.forEach(event => {
    if (!event.session_id) return;
    if (!sessionPaths.has(event.session_id)) {
      sessionPaths.set(event.session_id, []);
    }
    sessionPaths.get(event.session_id)!.push(event.action || 'unknown');
  });

  // Simplify paths (first 5 actions) and count
  const pathCounts = new Map<string, { count: number; hasConversion: boolean }>();

  sessionPaths.forEach(actions => {
    const simplePath = actions.slice(0, 5);
    const pathKey = simplePath.join(' → ');
    const hasConversion = actions.some(a => isConversionAction(a));

    if (!pathCounts.has(pathKey)) {
      pathCounts.set(pathKey, { count: 0, hasConversion: false });
    }
    const entry = pathCounts.get(pathKey)!;
    entry.count++;
    if (hasConversion) entry.hasConversion = true;
  });

  return Array.from(pathCounts.entries())
    .map(([path, data]) => ({
      path: path.split(' → '),
      count: data.count,
      has_conversion: data.hasConversion,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

// =====================================================
// Onboarding Funnel - NEW
// =====================================================

export interface OnboardingStep {
  step: string;
  users: number;
  percentage: number;
}

export async function getOnboardingFunnel(): Promise<OnboardingStep[]> {
  const { data } = await supabase
    .from('user_activity')
    .select('user_id, action, action_category')
    .in('action_category', ['onboarding', 'permissions', 'auth', 'session']);

  if (!data || data.length === 0) return [];

  const userActions = new Map<string, Set<string>>();

  data.forEach(event => {
    if (!userActions.has(event.user_id)) {
      userActions.set(event.user_id, new Set());
    }
    userActions.get(event.user_id)!.add(event.action?.toLowerCase() || '');
  });

  const totalUsers = userActions.size;
  if (totalUsers === 0) return [];

  // Define onboarding steps
  const steps = [
    { name: 'App Opened', check: (actions: Set<string>) => actions.size > 0 },
    { name: 'Signed Up', check: (actions: Set<string>) =>
      Array.from(actions).some(a => a.includes('signup') || a.includes('register') || a.includes('auth')) },
    { name: 'Permissions Granted', check: (actions: Set<string>) =>
      Array.from(actions).some(a => a.includes('permission') || a.includes('location') || a.includes('notification')) },
    { name: 'Completed Onboarding', check: (actions: Set<string>) =>
      Array.from(actions).some(a => a.includes('complete') || a.includes('finish') || a.includes('done')) },
  ];

  return steps.map(step => {
    const users = Array.from(userActions.values()).filter(step.check).length;
    return {
      step: step.name,
      users,
      percentage: Math.round((users / totalUsers) * 100),
    };
  });
}

// ===================
// User Queries
// ===================

export async function getUsers(): Promise<UserSummary[]> {
  // Use summary table to avoid 1000 row limit on raw user_activity
  const { data: summaryData, error: summaryError } = await supabase
    .from('user_activity_summary')
    .select('user_id, activity_date, session_count, action_count')
    .order('activity_date', { ascending: true });

  if (summaryError) {
    console.error('Error fetching users:', summaryError);
    return [];
  }

  // Build user data from summary
  const userMap = new Map<string, {
    firstSeen: string;
    lastActive: string;
    totalSessions: number;
    totalEvents: number;
  }>();

  (summaryData || []).forEach(row => {
    if (!userMap.has(row.user_id)) {
      userMap.set(row.user_id, {
        firstSeen: row.activity_date,
        lastActive: row.activity_date,
        totalSessions: 0,
        totalEvents: 0,
      });
    }
    const user = userMap.get(row.user_id)!;
    user.lastActive = row.activity_date; // Since sorted ascending, last one is most recent
    user.totalSessions += row.session_count || 0;
    user.totalEvents += row.action_count || 0;
  });

  // Check for conversions with platform info
  const { data: conversionData } = await supabase
    .from('user_activity')
    .select('user_id, action')
    .or('action.ilike.%ubereats%,action.ilike.%opentable%,action.ilike.%takeout%,action.ilike.%reservation%,action.ilike.%navigation%');

  // Build map of user_id -> conversion platforms
  const userConversionPlatforms = new Map<string, Set<string>>();
  (conversionData || []).forEach(c => {
    if (!userConversionPlatforms.has(c.user_id)) {
      userConversionPlatforms.set(c.user_id, new Set());
    }
    const platforms = userConversionPlatforms.get(c.user_id)!;
    const action = (c.action || '').toLowerCase();
    if (action.includes('ubereats')) platforms.add('Uber Eats');
    else if (action.includes('opentable')) platforms.add('OpenTable');
    else if (action.includes('takeout')) platforms.add('Takeout');
    else if (action.includes('reservation')) platforms.add('Reservations');
    else if (action.includes('navigation')) platforms.add('Directions');
  });

  // Get max session duration per user (for power user detection)
  // Query sessions by getting first/last timestamp per session_id
  const { data: sessionData } = await supabase
    .from('user_activity')
    .select('user_id, session_id, timestamp')
    .not('session_id', 'is', null)
    .order('timestamp', { ascending: true });

  // Calculate max session duration per user
  const userMaxSessionDuration = new Map<string, number>();
  if (sessionData && sessionData.length > 0) {
    // Group by session_id to find duration
    const sessionBounds = new Map<string, { user_id: string; first: Date; last: Date }>();
    for (const row of sessionData) {
      if (!row.session_id) continue;
      const ts = new Date(row.timestamp);
      if (!sessionBounds.has(row.session_id)) {
        sessionBounds.set(row.session_id, { user_id: row.user_id, first: ts, last: ts });
      } else {
        const bounds = sessionBounds.get(row.session_id)!;
        if (ts < bounds.first) bounds.first = ts;
        if (ts > bounds.last) bounds.last = ts;
      }
    }
    // Calculate duration and track max per user
    for (const [, bounds] of sessionBounds) {
      const durationSeconds = (bounds.last.getTime() - bounds.first.getTime()) / 1000;
      const current = userMaxSessionDuration.get(bounds.user_id) || 0;
      if (durationSeconds > current) {
        userMaxSessionDuration.set(bounds.user_id, durationSeconds);
      }
    }
  }

  // Fetch Creator names for all user_ids
  const userIds = Array.from(userMap.keys());
  const { data: creatorData } = await supabase
    .from('Creator')
    .select('id, name')
    .in('id', userIds);

  const creatorNames = new Map<string, string | null>();
  (creatorData || []).forEach(c => {
    creatorNames.set(c.id, c.name);
  });

  const users: UserSummary[] = [];
  userMap.forEach((data, id) => {
    const conversionPlatforms = userConversionPlatforms.get(id);
    const hasConverted = !!conversionPlatforms && conversionPlatforms.size > 0;
    const maxSessionDuration = userMaxSessionDuration.get(id) || 0;
    users.push({
      user_id: id,
      user_name: creatorNames.get(id) || null,
      first_seen: data.firstSeen,
      last_active: data.lastActive,
      total_sessions: data.totalSessions,
      total_events: data.totalEvents,
      has_converted: hasConverted,
      conversion_platforms: conversionPlatforms ? Array.from(conversionPlatforms) : [],
      segments: getUserSegments(
        new Date(data.lastActive),
        new Date(data.firstSeen),
        maxSessionDuration
      ),
    });
  });

  return users.sort((a, b) =>
    new Date(b.last_active).getTime() - new Date(a.last_active).getTime()
  );
}

export async function getUserDetail(userId: string) {
  const { data, error } = await supabase
    .from('user_activity')
    .select('*')
    .eq('user_id', userId)
    .order('timestamp', { ascending: true });

  if (error) {
    console.error('Error fetching user detail:', error);
    return null;
  }

  const activities = data || [];
  if (activities.length === 0) return null;

  // Also get likes and watched counts
  const [likesResult, watchedResult] = await Promise.all([
    supabase.from('user_liked').select('id').eq('user_id', userId),
    supabase.from('user_watched').select('id').eq('user_id', userId),
  ]);

  const likesCount = likesResult.data?.length || 0;
  const watchedCount = watchedResult.data?.length || 0;

  // Group by session
  const sessionMap = new Map<string, UserActivity[]>();
  activities.forEach(activity => {
    const sessionId = activity.session_id || 'unknown';
    if (!sessionMap.has(sessionId)) {
      sessionMap.set(sessionId, []);
    }
    sessionMap.get(sessionId)!.push(activity);
  });

  const sessions: SessionSummary[] = [];

  sessionMap.forEach((events, sessionId) => {
    const sortedEvents = events.sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );

    const startTime = new Date(sortedEvents[0].timestamp);
    const endTime = new Date(sortedEvents[sortedEvents.length - 1].timestamp);
    const durationSeconds = Math.round((endTime.getTime() - startTime.getTime()) / 1000);

    const hasConversion = sortedEvents.some(e => isConversionAction(e.action || ''));
    const keyActions = [...new Set(sortedEvents.map(e => e.action))].slice(0, 5);

    sessions.push({
      session_id: sessionId,
      user_id: userId,
      user_name: null, // Will be filled by caller if needed
      start_time: startTime.toISOString(),
      end_time: endTime.toISOString(),
      duration_seconds: durationSeconds,
      event_count: events.length,
      has_conversion: hasConversion,
      actions: keyActions,
    });
  });

  sessions.sort((a, b) =>
    new Date(b.start_time).getTime() - new Date(a.start_time).getTime()
  );

  // Calculate stats from activities
  const videoViews = activities.filter(a =>
    a.action?.toLowerCase().includes('video')
  ).length;

  const placeViews = activities.filter(a =>
    a.action?.toLowerCase().includes('place') ||
    a.action?.toLowerCase().includes('restaurant')
  ).length;

  const saves = activities.filter(a =>
    a.action?.toLowerCase().includes('save')
  ).length;

  const conversions = activities.filter(a => isConversionAction(a.action || '')).length;

  // Category breakdown for this user
  const categoryBreakdown = new Map<string, number>();
  activities.forEach(a => {
    const cat = a.action_category || 'other';
    categoryBreakdown.set(cat, (categoryBreakdown.get(cat) || 0) + 1);
  });

  // Extract locations from location_data - count unique positions per city
  const cityUniqueCoords = new Map<string, Set<string>>(); // city -> set of unique coord keys
  const coordsToGeocode: Array<{ lat: number; lng: number; key: string }> = [];

  activities.forEach(a => {
    if (a.location_data) {
      try {
        let locData = a.location_data;
        // Parse if it's a string
        if (typeof locData === 'string') {
          locData = JSON.parse(locData);
        }

        // Get precise coordinates for uniqueness (round to ~1km precision)
        const lat = locData?.latitude;
        const lng = locData?.longitude;
        const preciseKey = lat && lng ? `${(Math.round(lat * 100) / 100)},${(Math.round(lng * 100) / 100)}` : null;

        // Try to get city or area name first
        const city = locData?.city || locData?.locality || locData?.subLocality || locData?.area;
        if (city && typeof city === 'string') {
          if (!cityUniqueCoords.has(city)) {
            cityUniqueCoords.set(city, new Set());
          }
          if (preciseKey) {
            cityUniqueCoords.get(city)!.add(preciseKey);
          } else {
            cityUniqueCoords.get(city)!.add('unknown');
          }
        } else if (lat && lng) {
          // Collect coordinates for batch geocoding (round to ~10km for city lookup)
          const roundedLat = Math.round(lat * 10) / 10;
          const roundedLng = Math.round(lng * 10) / 10;
          const coordKey = `${roundedLat},${roundedLng}`;
          // Only add unique coordinates for geocoding
          if (!coordsToGeocode.some(c => c.key === coordKey)) {
            coordsToGeocode.push({ lat: roundedLat, lng: roundedLng, key: coordKey });
          }
          // Track this precise position for this coord key
          if (!cityUniqueCoords.has(coordKey)) {
            cityUniqueCoords.set(coordKey, new Set());
          }
          cityUniqueCoords.get(coordKey)!.add(preciseKey!);
        }
      } catch {
        // Ignore parse errors
      }
    }
  });

  // Batch reverse geocode coordinates to city names
  const locationCounts = new Map<string, number>();

  // First add cities that already have names
  for (const [city, coords] of cityUniqueCoords.entries()) {
    if (!city.includes(',')) { // Not a coordinate key
      locationCounts.set(city, coords.size);
    }
  }

  if (coordsToGeocode.length > 0) {
    try {
      const geocodedNames = await batchReverseGeocode(
        coordsToGeocode.map(c => ({ lat: c.lat, lng: c.lng }))
      );

      // Merge geocoded names into location counts
      for (const coord of coordsToGeocode) {
        const cityName = geocodedNames.get(coord.key);
        const uniquePositions = cityUniqueCoords.get(coord.key)?.size || 1;
        if (cityName) {
          // Use geocoded city name - merge unique positions
          const existing = locationCounts.get(cityName) || 0;
          locationCounts.set(cityName, existing + uniquePositions);
        } else {
          // Fallback to coordinates if geocoding failed
          const fallbackKey = `${coord.lat.toFixed(1)}°, ${coord.lng.toFixed(1)}°`;
          locationCounts.set(fallbackKey, uniquePositions);
        }
      }
    } catch {
      // If geocoding fails entirely, fall back to coordinates
      for (const coord of coordsToGeocode) {
        const uniquePositions = cityUniqueCoords.get(coord.key)?.size || 1;
        const fallbackKey = `${coord.lat.toFixed(1)}°, ${coord.lng.toFixed(1)}°`;
        locationCounts.set(fallbackKey, uniquePositions);
      }
    }
  }

  // Sort locations by unique position count (most first)
  const locations = Array.from(locationCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([location, count]) => ({ location, count }));

  // Get device platform
  const platforms = [...new Set(activities.map(a => a.device_platform).filter(Boolean))];

  return {
    user_id: userId,
    first_seen: activities[0].timestamp,
    last_active: activities[activities.length - 1].timestamp,
    total_sessions: sessions.length,
    total_events: activities.length,
    app_versions: [...new Set(activities.map(a => a.app_version).filter(Boolean))],
    device_platforms: platforms,
    locations,
    stats: {
      video_views: videoViews + watchedCount,
      place_views: placeViews,
      saves,
      likes: likesCount,
      conversions,
    },
    category_breakdown: Object.fromEntries(categoryBreakdown),
    sessions,
  };
}

// ===================
// Session Queries
// ===================

export async function getSessionEvents(sessionId: string): Promise<UserActivity[]> {
  const { data, error } = await supabase
    .from('user_activity')
    .select('*')
    .eq('session_id', sessionId)
    .order('timestamp', { ascending: true });

  if (error) {
    console.error('Error fetching session events:', error);
    return [];
  }
  return data || [];
}

export async function getSessionWithContext(sessionId: string) {
  const events = await getSessionEvents(sessionId);
  if (events.length === 0) return null;

  // Collect IDs for enrichment
  const videoIds = new Set<string>();
  const placeIds = new Set<string>();
  const creatorIds = new Set<string>();

  events.forEach(event => {
    const context = parseContext(event.context);
    if (context?.video_id) videoIds.add(context.video_id);
    if (context?.place_id) placeIds.add(context.place_id);
    if (context?.creator_id) creatorIds.add(context.creator_id);
  });

  // Fetch related data
  const [videosResult, placesResult, creatorsResult] = await Promise.all([
    videoIds.size > 0
      ? supabase.from('Videos').select('id, caption').in('id', Array.from(videoIds))
      : { data: [] },
    placeIds.size > 0
      ? supabase.from('Places').select('id, name').in('id', Array.from(placeIds))
      : { data: [] },
    creatorIds.size > 0
      ? supabase.from('Creator').select('id, name').in('id', Array.from(creatorIds))
      : { data: [] },
  ]);

  const videoMap = new Map((videosResult.data || []).map(v => [v.id, v.caption]));
  const placeMap = new Map((placesResult.data || []).map(p => [p.id, p.name]));
  const creatorMap = new Map((creatorsResult.data || []).map(c => [c.id, c.name]));

  const enrichedEvents = events.map(event => {
    const context = parseContext(event.context);
    return {
      ...event,
      context,
      video_title: context?.video_id ? videoMap.get(context.video_id) : undefined,
      place_name: context?.place_id ? placeMap.get(context.place_id) : undefined,
      creator_name: context?.creator_id ? creatorMap.get(context.creator_id) : undefined,
    };
  });

  const startTime = new Date(events[0].timestamp);
  const endTime = new Date(events[events.length - 1].timestamp);

  const hasConversion = events.some(e => isConversionAction(e.action || ''));

  return {
    session_id: sessionId,
    user_id: events[0].user_id,
    start_time: startTime.toISOString(),
    end_time: endTime.toISOString(),
    duration_seconds: Math.round((endTime.getTime() - startTime.getTime()) / 1000),
    event_count: events.length,
    has_conversion: hasConversion,
    events: enrichedEvents,
  };
}

// =====================================================
// Chart Data Queries - OPTIMIZED with user_activity_summary
// =====================================================

export async function getUsersOverTime(days: number = 30): Promise<TimeSeriesDataPoint[]> {
  const startDateStr = format(subDays(new Date(), days), 'yyyy-MM-dd');

  const { data: summaryData, error } = await supabase
    .from('user_activity_summary')
    .select('user_id, activity_date')
    .gte('activity_date', startDateStr);

  if (error || !summaryData || summaryData.length === 0) {
    return [];
  }

  // Group by date - count unique users per day
  const dateMap = new Map<string, Set<string>>();
  summaryData.forEach(row => {
    const dateStr = row.activity_date;
    if (!dateStr) return;

    if (!dateMap.has(dateStr)) {
      dateMap.set(dateStr, new Set());
    }
    dateMap.get(dateStr)!.add(row.user_id);
  });

  // Build complete date range (fill in missing days with 0)
  const results: TimeSeriesDataPoint[] = [];
  for (let i = days; i >= 0; i--) {
    const date = format(subDays(new Date(), i), 'yyyy-MM-dd');
    results.push({
      date,
      value: dateMap.get(date)?.size || 0,
    });
  }

  return results;
}

export async function getSessionsOverTime(days: number = 30): Promise<TimeSeriesDataPoint[]> {
  const startDate = format(subDays(new Date(), days), 'yyyy-MM-dd');

  const { data, error } = await supabase
    .from('user_activity_summary')
    .select('activity_date, session_count')
    .gte('activity_date', startDate);

  if (error) {
    console.error('Error fetching sessions over time:', error);
    return [];
  }

  const dateMap = new Map<string, number>();

  (data || []).forEach(row => {
    dateMap.set(row.activity_date, (dateMap.get(row.activity_date) || 0) + (row.session_count || 0));
  });

  const dataPoints: TimeSeriesDataPoint[] = [];
  for (let i = days; i >= 0; i--) {
    const date = format(subDays(new Date(), i), 'yyyy-MM-dd');
    dataPoints.push({
      date,
      value: dateMap.get(date) || 0,
    });
  }

  return dataPoints;
}

export async function getTopActions(limit: number = 10, days: number = 30): Promise<ActionCount[]> {
  const startDateStr = format(subDays(new Date(), days), 'yyyy-MM-dd');

  // Use summary table for accurate counts (no 1000 row limit issues)
  const { data, error } = await supabase
    .from('user_activity_summary')
    .select('action_category, action_count')
    .gte('activity_date', startDateStr);

  if (error) {
    console.error('Error fetching top actions:', error);
    return [];
  }

  // Aggregate by category
  const categoryCounts = new Map<string, number>();
  (data || []).forEach(row => {
    const cat = row.action_category || 'other';
    categoryCounts.set(cat, (categoryCounts.get(cat) || 0) + (row.action_count || 0));
  });

  const sorted = Array.from(categoryCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit);

  return sorted.map(([category, count]) => {
    const catInfo = ACTION_CATEGORIES[category as keyof typeof ACTION_CATEGORIES];
    return {
      action: catInfo?.label || category,
      count,
      category,
    };
  });
}

// ===================
// Content Performance
// ===================

export async function getTopContent(days?: number): Promise<{
  videos: ContentPerformance[];
  places: ContentPerformance[];
  creators: ContentPerformance[];
}> {
  const cutoffDate = days
    ? new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()
    : undefined;

  // Get watched videos (with optional date filter)
  let watchedQuery = supabase.from('user_watched').select('video_id, created_at');
  if (cutoffDate) {
    watchedQuery = watchedQuery.gte('created_at', cutoffDate);
  }
  const { data: watchedData } = await watchedQuery;

  // Get liked videos (with optional date filter)
  let likedQuery = supabase.from('user_liked').select('video_id, created_at');
  if (cutoffDate) {
    likedQuery = likedQuery.gte('created_at', cutoffDate);
  }
  const { data: likedData } = await likedQuery;

  // Count video views
  const videoViews = new Map<string, { views: number; likes: number }>();

  (watchedData || []).forEach(item => {
    if (!videoViews.has(item.video_id)) {
      videoViews.set(item.video_id, { views: 0, likes: 0 });
    }
    videoViews.get(item.video_id)!.views++;
  });

  (likedData || []).forEach(item => {
    if (!videoViews.has(item.video_id)) {
      videoViews.set(item.video_id, { views: 0, likes: 0 });
    }
    videoViews.get(item.video_id)!.likes++;
  });

  // Get top video IDs
  const topVideoIds = Array.from(videoViews.entries())
    .sort((a, b) => b[1].views - a[1].views)
    .slice(0, 10)
    .map(([id]) => id);

  // Fetch video details
  const { data: videosData } = topVideoIds.length > 0
    ? await supabase.from('Videos').select('id, caption, creator_id, place_id').in('id', topVideoIds)
    : { data: [] };

  const videos: ContentPerformance[] = (videosData || []).map(v => ({
    id: v.id,
    title: v.caption || 'Untitled Video',
    type: 'video' as const,
    views: videoViews.get(v.id)?.views || 0,
    saves: videoViews.get(v.id)?.likes || 0,
    conversions: 0,
  })).sort((a, b) => b.views - a.views);

  // Get place views from activity (with optional date filter)
  let placeQuery = supabase
    .from('user_activity')
    .select('context, timestamp')
    .or('action.ilike.%place%,action.ilike.%restaurant%');
  if (cutoffDate) {
    placeQuery = placeQuery.gte('timestamp', cutoffDate);
  }
  const { data: placeActivities } = await placeQuery;

  const placeViews = new Map<string, number>();
  (placeActivities || []).forEach(activity => {
    const context = parseContext(activity.context);
    if (context?.place_id) {
      placeViews.set(context.place_id, (placeViews.get(context.place_id) || 0) + 1);
    }
  });

  const topPlaceIds = Array.from(placeViews.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([id]) => id);

  const { data: placesData } = topPlaceIds.length > 0
    ? await supabase.from('Places').select('id, name').in('id', topPlaceIds)
    : { data: [] };

  const places: ContentPerformance[] = (placesData || []).map(p => ({
    id: p.id,
    title: p.name || 'Unknown Place',
    type: 'place' as const,
    views: placeViews.get(p.id) || 0,
    saves: 0,
    conversions: 0,
  })).sort((a, b) => b.views - a.views);

  // Get creator views from videos
  const creatorViews = new Map<string, number>();
  (videosData || []).forEach(v => {
    if (v.creator_id) {
      const views = videoViews.get(v.id)?.views || 0;
      creatorViews.set(v.creator_id, (creatorViews.get(v.creator_id) || 0) + views);
    }
  });

  const topCreatorIds = Array.from(creatorViews.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([id]) => id);

  const { data: creatorsData } = topCreatorIds.length > 0
    ? await supabase.from('Creator').select('id, name').in('id', topCreatorIds)
    : { data: [] };

  const creators: ContentPerformance[] = (creatorsData || []).map(c => ({
    id: c.id,
    title: c.name || 'Unknown Creator',
    type: 'creator' as const,
    views: creatorViews.get(c.id) || 0,
    saves: 0,
    conversions: 0,
  })).sort((a, b) => b.views - a.views);

  return { videos, places, creators };
}

// ===================
// Tag-based Conversions
// ===================

export interface TagConversion {
  tag: string;
  total_conversions: number;
  platforms: {
    platform: string;
    count: number;
    color: string;
  }[];
}

export async function getTagConversions(days?: number): Promise<TagConversion[]> {
  const cutoffDate = days
    ? new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()
    : undefined;

  // Get all videos with their tags
  const { data: videosData } = await supabase
    .from('Videos')
    .select('id, tags')
    .not('tags', 'is', null);

  if (!videosData || videosData.length === 0) {
    return [];
  }

  // Build video_id -> tags map
  const videoTags = new Map<string, string[]>();
  videosData.forEach(v => {
    if (v.tags && v.tags.length > 0) {
      videoTags.set(v.id, v.tags);
    }
  });

  // Get conversion events with video context
  let conversionQuery = supabase
    .from('user_activity')
    .select('action, context')
    .or('action.ilike.%ubereats%,action.ilike.%opentable%,action.ilike.%takeout%,action.ilike.%reservation%,action.ilike.%navigation%');

  if (cutoffDate) {
    conversionQuery = conversionQuery.gte('timestamp', cutoffDate);
  }

  const { data: conversions } = await conversionQuery;

  // Map conversions to tags
  const tagStats = new Map<string, Map<string, number>>();

  (conversions || []).forEach(conv => {
    // Parse context to get video_id
    let videoId: string | null = null;
    if (conv.context) {
      try {
        const ctx = typeof conv.context === 'string' ? JSON.parse(conv.context) : conv.context;
        videoId = ctx.video_id || null;
      } catch {
        // Ignore parse errors
      }
    }

    if (!videoId || !videoTags.has(videoId)) return;

    // Determine platform from action
    const action = (conv.action || '').toLowerCase();
    let platform = 'Other';
    if (action.includes('ubereats')) platform = 'Uber Eats';
    else if (action.includes('opentable')) platform = 'OpenTable';
    else if (action.includes('takeout')) platform = 'Takeout';
    else if (action.includes('reservation')) platform = 'Reservations';
    else if (action.includes('navigation')) platform = 'Directions';

    // Add to each tag for this video
    const tags = videoTags.get(videoId)!;
    tags.forEach(tag => {
      if (!tagStats.has(tag)) {
        tagStats.set(tag, new Map());
      }
      const platforms = tagStats.get(tag)!;
      platforms.set(platform, (platforms.get(platform) || 0) + 1);
    });
  });

  // Platform colors
  const platformColors: Record<string, string> = {
    'Uber Eats': '#06C167',
    'OpenTable': '#DA3743',
    'Takeout': '#FF3008',
    'Reservations': '#8B5CF6',
    'Directions': '#3B82F6',
    'Other': '#94a3b8',
  };

  // Convert to result format
  const results: TagConversion[] = [];
  tagStats.forEach((platforms, tag) => {
    const platformArray = Array.from(platforms.entries())
      .map(([platform, count]) => ({
        platform,
        count,
        color: platformColors[platform] || '#94a3b8',
      }))
      .sort((a, b) => b.count - a.count);

    const total = platformArray.reduce((sum, p) => sum + p.count, 0);

    results.push({
      tag,
      total_conversions: total,
      platforms: platformArray,
    });
  });

  // Sort by total conversions
  return results.sort((a, b) => b.total_conversions - a.total_conversions);
}

// ===================
// Conversion Funnel
// ===================

export async function getConversionFunnel(): Promise<FunnelStep[]> {
  const { data: activities } = await supabase
    .from('user_activity')
    .select('session_id, action');

  const sessionActions = new Map<string, Set<string>>();
  (activities || []).forEach(activity => {
    if (!activity.session_id) return;
    if (!sessionActions.has(activity.session_id)) {
      sessionActions.set(activity.session_id, new Set());
    }
    sessionActions.get(activity.session_id)!.add(activity.action?.toLowerCase() || '');
  });

  const totalSessions = sessionActions.size;
  if (totalSessions === 0) {
    return [
      { name: 'Sessions', count: 0, percentage: 0 },
      { name: 'Watched Video', count: 0, percentage: 0 },
      { name: 'Viewed Place', count: 0, percentage: 0 },
      { name: 'Order Tap', count: 0, percentage: 0 },
    ];
  }

  let watchedVideo = 0;
  let viewedPlace = 0;
  let converted = 0;

  sessionActions.forEach(actions => {
    const actionsArr = Array.from(actions);
    const actionsStr = actionsArr.join(' ');
    if (actionsStr.includes('video') || actionsStr.includes('feed')) watchedVideo++;
    if (actionsStr.includes('place') || actionsStr.includes('restaurant')) viewedPlace++;
    if (CONVERSION_KEYWORDS.some(kw => actionsStr.includes(kw))) converted++;
  });

  return [
    { name: 'Sessions', count: totalSessions, percentage: 100 },
    { name: 'Watched Video', count: watchedVideo, percentage: Math.round((watchedVideo / totalSessions) * 100) },
    { name: 'Viewed Place', count: viewedPlace, percentage: Math.round((viewedPlace / totalSessions) * 100) },
    { name: 'Order Tap', count: converted, percentage: Math.round((converted / totalSessions) * 100) },
  ];
}

export async function getConversionBreakdown(): Promise<{ platform: string; count: number }[]> {
  const { data } = await supabase
    .from('user_activity')
    .select('action')
    .or('action.ilike.%uber%,action.ilike.%doordash%,action.ilike.%opentable%,action.ilike.%skip%');

  const breakdown = new Map<string, number>();

  (data || []).forEach(activity => {
    const action = activity.action?.toLowerCase() || '';
    let platform = 'Other';
    if (action.includes('uber')) platform = 'Uber Eats';
    else if (action.includes('doordash')) platform = 'DoorDash';
    else if (action.includes('opentable')) platform = 'OpenTable';
    else if (action.includes('skip')) platform = 'Skip The Dishes';

    breakdown.set(platform, (breakdown.get(platform) || 0) + 1);
  });

  return Array.from(breakdown.entries())
    .map(([platform, count]) => ({ platform, count }))
    .sort((a, b) => b.count - a.count);
}

// ===================
// Feature Adoption
// ===================

export async function getFeatureAdoption(): Promise<FeatureAdoption[]> {
  const { data: activities } = await supabase
    .from('user_activity')
    .select('user_id, action');

  const totalUsers = new Set((activities || []).map(a => a.user_id)).size;
  if (totalUsers === 0) {
    return [];
  }

  const featureUsers = new Map<string, Set<string>>();
  const features = [
    { name: 'Feed', keywords: ['feed', 'home', 'discover'] },
    { name: 'Video Playback', keywords: ['video'] },
    { name: 'Map', keywords: ['map'] },
    { name: 'Place Details', keywords: ['place', 'restaurant'] },
    { name: 'Save', keywords: ['save'] },
    { name: 'Like', keywords: ['like'] },
    { name: 'Creator Profile', keywords: ['creator', 'profile'] },
    { name: 'Search', keywords: ['search'] },
    { name: 'Order (Delivery)', keywords: ['uber', 'doordash', 'opentable', 'skip', 'order'] },
  ];

  features.forEach(f => featureUsers.set(f.name, new Set()));

  (activities || []).forEach(activity => {
    const action = activity.action?.toLowerCase() || '';
    features.forEach(feature => {
      if (feature.keywords.some(kw => action.includes(kw))) {
        featureUsers.get(feature.name)!.add(activity.user_id);
      }
    });
  });

  return features.map(f => ({
    feature: f.name,
    users: featureUsers.get(f.name)!.size,
    percentage: Math.round((featureUsers.get(f.name)!.size / totalUsers) * 100),
  })).sort((a, b) => b.percentage - a.percentage);
}

// ===================
// Health Insights
// ===================

export async function getHealthInsights() {
  const [users, kpis, featureAdoption, funnel, categoryBreakdown] = await Promise.all([
    getUsers(),
    getKPIMetrics(),
    getFeatureAdoption(),
    getConversionFunnel(),
    getCategoryBreakdown(30),
  ]);

  const problems: { message: string; value?: number }[] = [];
  const goodSigns: { message: string; value?: number }[] = [];
  const insights: { message: string; value?: number }[] = [];

  // Analyze user segments (users can have multiple segments)
  const dormantUsers = users.filter(u => u.segments.includes('dormant')).length;
  const powerUsers = users.filter(u => u.segments.includes('power')).length;
  const newUsers = users.filter(u => u.segments.includes('new')).length;
  const activeUsers = users.filter(u => u.segments.includes('active')).length;

  if (dormantUsers > 0) {
    problems.push({ message: `${dormantUsers} users haven't returned in 14+ days`, value: dormantUsers });
  }

  if (powerUsers > 0) {
    goodSigns.push({ message: `${powerUsers} power users (10+ sessions)`, value: powerUsers });
  }

  if (newUsers > 0) {
    goodSigns.push({ message: `${newUsers} new users this week`, value: newUsers });
  }

  if (activeUsers > 0) {
    goodSigns.push({ message: `${activeUsers} active users`, value: activeUsers });
  }

  // Analyze feature adoption
  const lowAdoptionFeatures = featureAdoption.filter(f => f.percentage < 20 && f.percentage > 0);
  lowAdoptionFeatures.forEach(f => {
    problems.push({ message: `${f.feature} only used by ${f.percentage}% of users`, value: f.percentage });
  });

  const highAdoptionFeatures = featureAdoption.filter(f => f.percentage > 60);
  highAdoptionFeatures.forEach(f => {
    goodSigns.push({ message: `${f.feature} adoption at ${f.percentage}%`, value: f.percentage });
  });

  // Conversion rate
  const conversionRate = funnel.find(f => f.name === 'Order Tap')?.percentage || 0;
  if (conversionRate > 5) {
    goodSigns.push({ message: `${conversionRate}% conversion rate`, value: conversionRate });
  } else if (conversionRate > 0 && conversionRate < 2) {
    problems.push({ message: `Low conversion rate: ${conversionRate}%`, value: conversionRate });
  }

  // Category insights
  const mapEngagement = categoryBreakdown.find(c => c.category === 'map_engagement');
  if (mapEngagement && mapEngagement.percentage > 10) {
    goodSigns.push({ message: `Map engagement: ${mapEngagement.percentage}% of all activity`, value: mapEngagement.percentage });
  }

  const videoEngagement = categoryBreakdown.find(c => c.category === 'video_engagement');
  if (videoEngagement && videoEngagement.percentage > 20) {
    goodSigns.push({ message: `Strong video engagement: ${videoEngagement.percentage}%`, value: videoEngagement.percentage });
  }

  // Insights
  if (kpis.dau > 0 && kpis.wau > 0) {
    const stickiness = Math.round((kpis.dau / kpis.wau) * 100);
    insights.push({ message: `DAU/WAU stickiness: ${stickiness}%`, value: stickiness });
  }

  if (kpis.total_users > 0) {
    insights.push({ message: `${kpis.total_users} total users tracked`, value: kpis.total_users });
  }

  // Onboarding insights from categories
  const onboarding = categoryBreakdown.find(c => c.category === 'onboarding');
  if (onboarding) {
    insights.push({ message: `${onboarding.unique_users} users went through onboarding`, value: onboarding.unique_users });
  }

  return {
    problems,
    goodSigns,
    insights,
    featureAdoption,
    categoryBreakdown,
  };
}

// ===================
// Recent Activity
// ===================

export async function getRecentActivity(limit: number = 50): Promise<UserActivity[]> {
  const { data, error } = await supabase
    .from('user_activity')
    .select('*')
    .order('timestamp', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('Error fetching recent activity:', error);
    return [];
  }
  return data || [];
}

// Get users filtered by days (for dashboard drill-down)
export async function getUsersForPeriod(days: number): Promise<UserSummary[]> {
  const startDateStr = format(subDays(new Date(), days), 'yyyy-MM-dd');

  // Get all users with their first activity date
  const { data: summaryData, error: summaryError } = await supabase
    .from('user_activity_summary')
    .select('user_id, activity_date, session_count, action_count')
    .order('activity_date', { ascending: true });

  if (summaryError) {
    console.error('Error fetching users for period:', summaryError);
    return [];
  }

  // Build user data
  const userMap = new Map<string, {
    firstSeen: string;
    lastActive: string;
    totalSessions: number;
    totalEvents: number;
    isNewInPeriod: boolean;
    activeInPeriod: boolean;
  }>();

  (summaryData || []).forEach(row => {
    if (!userMap.has(row.user_id)) {
      userMap.set(row.user_id, {
        firstSeen: row.activity_date,
        lastActive: row.activity_date,
        totalSessions: 0,
        totalEvents: 0,
        isNewInPeriod: row.activity_date >= startDateStr,
        activeInPeriod: false,
      });
    }
    const user = userMap.get(row.user_id)!;
    user.lastActive = row.activity_date; // Since sorted ascending, last one is most recent
    user.totalSessions += row.session_count || 0;
    user.totalEvents += row.action_count || 0;
    if (row.activity_date >= startDateStr) {
      user.activeInPeriod = true;
    }
  });

  // Check for conversions with platform info
  const { data: conversionData } = await supabase
    .from('user_activity')
    .select('user_id, action')
    .or('action.ilike.%ubereats%,action.ilike.%opentable%,action.ilike.%takeout%,action.ilike.%reservation%,action.ilike.%navigation%');

  // Build map of user_id -> conversion platforms
  const userConversionPlatforms = new Map<string, Set<string>>();
  (conversionData || []).forEach(c => {
    if (!userConversionPlatforms.has(c.user_id)) {
      userConversionPlatforms.set(c.user_id, new Set());
    }
    const platforms = userConversionPlatforms.get(c.user_id)!;
    const action = (c.action || '').toLowerCase();
    if (action.includes('ubereats')) platforms.add('Uber Eats');
    else if (action.includes('opentable')) platforms.add('OpenTable');
    else if (action.includes('takeout')) platforms.add('Takeout');
    else if (action.includes('reservation')) platforms.add('Reservations');
    else if (action.includes('navigation')) platforms.add('Directions');
  });

  // Get max session duration per user (for power user detection)
  const { data: sessionData } = await supabase
    .from('user_activity')
    .select('user_id, session_id, timestamp')
    .not('session_id', 'is', null)
    .order('timestamp', { ascending: true });

  const userMaxSessionDuration = new Map<string, number>();
  if (sessionData && sessionData.length > 0) {
    const sessionBounds = new Map<string, { user_id: string; first: Date; last: Date }>();
    for (const row of sessionData) {
      if (!row.session_id) continue;
      const ts = new Date(row.timestamp);
      if (!sessionBounds.has(row.session_id)) {
        sessionBounds.set(row.session_id, { user_id: row.user_id, first: ts, last: ts });
      } else {
        const bounds = sessionBounds.get(row.session_id)!;
        if (ts < bounds.first) bounds.first = ts;
        if (ts > bounds.last) bounds.last = ts;
      }
    }
    for (const [, bounds] of sessionBounds) {
      const durationSeconds = (bounds.last.getTime() - bounds.first.getTime()) / 1000;
      const current = userMaxSessionDuration.get(bounds.user_id) || 0;
      if (durationSeconds > current) {
        userMaxSessionDuration.set(bounds.user_id, durationSeconds);
      }
    }
  }

  // Fetch Creator names for all user_ids
  const userIds = Array.from(userMap.keys());
  const { data: creatorData } = await supabase
    .from('Creator')
    .select('id, name')
    .in('id', userIds);

  const creatorNames = new Map<string, string | null>();
  (creatorData || []).forEach(c => {
    creatorNames.set(c.id, c.name);
  });

  const users: UserSummary[] = [];
  userMap.forEach((data, id) => {
    const conversionPlatforms = userConversionPlatforms.get(id);
    const hasConverted = !!conversionPlatforms && conversionPlatforms.size > 0;
    const maxSessionDuration = userMaxSessionDuration.get(id) || 0;

    users.push({
      user_id: id,
      user_name: creatorNames.get(id) || null,
      first_seen: data.firstSeen,
      last_active: data.lastActive,
      total_sessions: data.totalSessions,
      total_events: data.totalEvents,
      has_converted: hasConverted,
      conversion_platforms: conversionPlatforms ? Array.from(conversionPlatforms) : [],
      segments: getUserSegments(
        new Date(data.lastActive),
        new Date(data.firstSeen),
        maxSessionDuration
      ),
      // Custom flags for filtering
      is_new_in_period: data.isNewInPeriod,
      active_in_period: data.activeInPeriod,
    } as UserSummary & { is_new_in_period: boolean; active_in_period: boolean });
  });

  return users.sort((a, b) =>
    new Date(b.last_active).getTime() - new Date(a.last_active).getTime()
  );
}

// Get session stats for a period (accurate counts from summary table)
export interface SessionStats {
  totalSessions: number;
  totalUsers: number;
  sessionsWithConversion: number;
}

export async function getSessionStatsForPeriod(days: number): Promise<SessionStats> {
  const startDateStr = format(subDays(new Date(), days), 'yyyy-MM-dd');

  const { data, error } = await supabase
    .from('user_activity_summary')
    .select('user_id, session_count')
    .gte('activity_date', startDateStr);

  if (error) {
    console.error('Error fetching session stats:', error);
    return { totalSessions: 0, totalUsers: 0, sessionsWithConversion: 0 };
  }

  const uniqueUsers = new Set<string>();
  let totalSessions = 0;

  (data || []).forEach(row => {
    uniqueUsers.add(row.user_id);
    totalSessions += row.session_count || 0;
  });

  // Get conversion count from activities
  const startDateISO = subDays(new Date(), days).toISOString();
  const { data: conversionData } = await supabase
    .from('user_activity')
    .select('session_id')
    .gte('timestamp', startDateISO)
    .or('action.ilike.%ubereats%,action.ilike.%opentable%,action.ilike.%takeout%,action.ilike.%reservation%,action.ilike.%navigation%');

  const sessionsWithConversion = new Set((conversionData || []).map(c => c.session_id)).size;

  return {
    totalSessions,
    totalUsers: uniqueUsers.size,
    sessionsWithConversion,
  };
}

// Get sessions for a period (limited to recent for display)
export async function getSessionsForPeriod(days: number, limit: number = 100): Promise<SessionSummary[]> {
  const startDateISO = subDays(new Date(), days).toISOString();

  // Fetch recent activities (Supabase default limit is 1000)
  const { data: activityData, error } = await supabase
    .from('user_activity')
    .select('session_id, user_id, action, timestamp')
    .gte('timestamp', startDateISO)
    .order('timestamp', { ascending: false })
    .limit(5000); // Try to get more

  if (error) {
    console.error('Error fetching sessions for period:', error);
    return [];
  }

  // Group by session
  const sessionMap = new Map<string, {
    user_id: string;
    events: { action: string; timestamp: string }[];
  }>();

  (activityData || []).forEach(row => {
    if (!row.session_id) return;
    if (!sessionMap.has(row.session_id)) {
      sessionMap.set(row.session_id, { user_id: row.user_id, events: [] });
    }
    sessionMap.get(row.session_id)!.events.push({
      action: row.action || '',
      timestamp: row.timestamp,
    });
  });

  // Fetch Creator names for all user_ids
  const userIds = Array.from(new Set(Array.from(sessionMap.values()).map(s => s.user_id)));
  const { data: creatorData } = await supabase
    .from('Creator')
    .select('id, name')
    .in('id', userIds);

  const creatorNames = new Map<string, string | null>();
  (creatorData || []).forEach(c => {
    creatorNames.set(c.id, c.name);
  });

  const sessions: SessionSummary[] = [];
  sessionMap.forEach((data, sessionId) => {
    const sortedEvents = data.events.sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );
    const startTime = new Date(sortedEvents[0].timestamp);
    const endTime = new Date(sortedEvents[sortedEvents.length - 1].timestamp);
    const durationSeconds = Math.round((endTime.getTime() - startTime.getTime()) / 1000);
    const hasConversion = sortedEvents.some(e => isConversionAction(e.action));
    const keyActions = [...new Set(sortedEvents.map(e => e.action))].slice(0, 5);

    sessions.push({
      session_id: sessionId,
      user_id: data.user_id,
      user_name: creatorNames.get(data.user_id) || null,
      start_time: startTime.toISOString(),
      end_time: endTime.toISOString(),
      duration_seconds: durationSeconds,
      event_count: data.events.length,
      has_conversion: hasConversion,
      actions: keyActions,
    });
  });

  return sessions
    .sort((a, b) => new Date(b.start_time).getTime() - new Date(a.start_time).getTime())
    .slice(0, limit);
}

export async function getRecentSessions(limit: number = 20): Promise<SessionSummary[]> {
  const { data, error } = await supabase
    .from('user_activity')
    .select('*')
    .order('timestamp', { ascending: false })
    .limit(500);

  if (error) {
    console.error('Error fetching recent sessions:', error);
    return [];
  }

  const activities = data || [];
  const sessionMap = new Map<string, UserActivity[]>();

  activities.forEach(activity => {
    if (!activity.session_id) return;
    if (!sessionMap.has(activity.session_id)) {
      sessionMap.set(activity.session_id, []);
    }
    sessionMap.get(activity.session_id)!.push(activity);
  });

  // Fetch Creator names for all user_ids
  const userIds = Array.from(new Set(Array.from(sessionMap.values()).map(events => events[0]?.user_id).filter(Boolean)));
  const { data: creatorData } = await supabase
    .from('Creator')
    .select('id, name')
    .in('id', userIds);

  const creatorNames = new Map<string, string | null>();
  (creatorData || []).forEach(c => {
    creatorNames.set(c.id, c.name);
  });

  const sessions: SessionSummary[] = [];

  sessionMap.forEach((events, sessionId) => {
    const sortedEvents = events.sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );

    const startTime = new Date(sortedEvents[0].timestamp);
    const endTime = new Date(sortedEvents[sortedEvents.length - 1].timestamp);
    const durationSeconds = Math.round((endTime.getTime() - startTime.getTime()) / 1000);

    const hasConversion = sortedEvents.some(e => isConversionAction(e.action || ''));
    const keyActions = [...new Set(sortedEvents.map(e => e.action))].slice(0, 5);
    const userId = sortedEvents[0].user_id;

    sessions.push({
      session_id: sessionId,
      user_id: userId,
      user_name: creatorNames.get(userId) || null,
      start_time: startTime.toISOString(),
      end_time: endTime.toISOString(),
      duration_seconds: durationSeconds,
      event_count: events.length,
      has_conversion: hasConversion,
      actions: keyActions,
    });
  });

  return sessions
    .sort((a, b) => new Date(b.start_time).getTime() - new Date(a.start_time).getTime())
    .slice(0, limit);
}

// ===================
// Location Heatmap Data
// ===================

export interface HeatmapPoint {
  lat: number;
  lng: number;
  intensity: number;
}

export async function getLocationHeatmapData(maxPerUser: number = 5, days?: number): Promise<HeatmapPoint[]> {
  // Build query with optional time filter
  let query = supabase
    .from('user_activity')
    .select('user_id, location_data, timestamp')
    .not('location_data', 'is', null)
    .order('timestamp', { ascending: false });

  if (days) {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    query = query.gte('timestamp', cutoff.toISOString());
  }

  const { data, error } = await query;

  if (error) {
    console.error('Error fetching location data:', error);
    return [];
  }

  // Track count per user to limit entries
  const userLocationCount = new Map<string, number>();
  const points: HeatmapPoint[] = [];

  for (const row of data || []) {
    // Check if user has reached max entries
    const currentCount = userLocationCount.get(row.user_id) || 0;
    if (currentCount >= maxPerUser) continue;

    try {
      let locData = row.location_data;
      if (typeof locData === 'string') {
        locData = JSON.parse(locData);
      }

      const lat = locData?.latitude;
      const lng = locData?.longitude;

      if (lat && lng && typeof lat === 'number' && typeof lng === 'number') {
        // Valid coordinates
        points.push({
          lat,
          lng,
          intensity: 1,
        });
        userLocationCount.set(row.user_id, currentCount + 1);
      }
    } catch {
      // Skip invalid location data
    }
  }

  return points;
}
