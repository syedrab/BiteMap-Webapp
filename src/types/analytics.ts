// Analytics types for user activity tracking

export interface UserActivity {
  id: string;
  user_id: string;
  action: string;
  action_category: string;
  context: string | null; // JSON string
  timestamp: string;
  session_id: string | null;
  location_data: string | null;
  device_platform: string | null;
  app_version: string | null;
  duration_ms: number | null;
  created_at: string;
}

export interface ParsedContext {
  video_id?: string;
  place_id?: string;
  creator_id?: string;
  platform?: string;
  [key: string]: string | undefined;
}

export interface UserActivityWithContext extends Omit<UserActivity, 'context'> {
  context: ParsedContext | null;
  video_title?: string;
  place_name?: string;
  creator_name?: string;
}

// User summary for user list
export interface UserSummary {
  user_id: string;
  user_name: string | null; // From Creator.name
  first_seen: string;
  last_active: string;
  total_sessions: number;
  total_events: number;
  has_converted: boolean;
  conversion_platforms: string[]; // e.g., ['Uber Eats', 'OpenTable']
  segments: UserSegment[]; // Can have multiple: e.g., ['power', 'active']
}

// Segments can overlap:
// - active: last active within 48 hours
// - power: has session(s) with 20+ min duration
// - new: first seen within 7 days
// - dormant: not active for 14+ days (but < 30)
// - churned: not active for 30+ days
export type UserSegment = 'power' | 'active' | 'new' | 'dormant' | 'churned';

// Session summary
export interface SessionSummary {
  session_id: string;
  user_id: string;
  user_name: string | null; // From Creator.name
  start_time: string;
  end_time: string;
  duration_seconds: number;
  event_count: number;
  has_conversion: boolean;
  actions: string[]; // summary of key actions
}

// KPI metrics
export interface KPIMetrics {
  total_users: number;
  dau: number; // daily active users
  wau: number; // weekly active users
  mau: number; // monthly active users
  total_sessions_today: number;
  total_sessions_week: number;
  conversions_today: number;
  conversions_week: number;
}

// Chart data types
export interface TimeSeriesDataPoint {
  date: string;
  value: number;
}

export interface ActionCount {
  action: string;
  count: number;
  category: string;
}

export interface ContentPerformance {
  id: string;
  title: string;
  type: 'video' | 'place' | 'creator';
  views: number;
  saves: number;
  conversions: number;
}

// Funnel data
export interface FunnelStep {
  name: string;
  count: number;
  percentage: number;
}

// Feature adoption
export interface FeatureAdoption {
  feature: string;
  users: number;
  percentage: number;
}

// Health insights
export interface HealthInsight {
  type: 'problem' | 'good' | 'insight';
  message: string;
  value?: number;
}

// Date range for filters
export interface DateRange {
  from: Date;
  to: Date;
}
