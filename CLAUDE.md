# BiteMap Analytics Dashboard

## Project Overview

Internal analytics dashboard for monitoring BiteMap iOS app user behavior. Built for the founder/team to understand user activity, session journeys, and conversion events.

**This is NOT a consumer-facing app.** It's an internal tool for tracking and analyzing user behavior from the BiteMap iOS app.

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS + shadcn/ui
- **Database**: Supabase (PostgreSQL)
- **Auth**: Supabase Auth (admin-only access)
- **Charts**: Recharts
- **Date utilities**: date-fns

## Key Database Tables

### Content Tables
- `Videos` - Video content
- `Places` - Restaurant/location data
- `Creator` - Content creators
- `Creator_Profile` - Creator platform stats

### User Activity Tables
- `user_activity` - Main event tracking table
  - `id`, `user_id`, `action`, `action_category`
  - `context` (JSON with video_id, creator_id, etc.)
  - `timestamp`, `session_id`
  - `device_platform`, `app_version`, `duration_ms`
- `user_saved` - Saved places/videos
- `user_watched` - Watch history

### Key Fields in user_activity
- `session_id` - Groups events into sessions (critical for journey tracking)
- `action` - Event type (video_paused, video_looped, uber_eats_tap, etc.)
- `action_category` - Event category (video_engagement, navigation, conversion)
- `context` - JSON metadata (video_id, creator_id, place_id, etc.)

## App Structure

```
/src/app/
  /(app)/                        # Main app routes (authenticated)
    /analytics/                  # Overview dashboard - KPIs, charts, recent sessions
      /users/                    # User list with segments
        /[id]/                   # User detail + session list
      /sessions/
        /[id]/                   # Session journey timeline
      /content/                  # Content performance (videos, places, creators)
      /conversion/               # Conversion funnel + platform breakdown
      /health/                   # App health, feature adoption, insights
  /login/                        # Admin login

/src/lib/
  /analytics-queries.ts          # All analytics data fetching functions
  /queries.ts                    # Content queries (Videos, Places, Creators)

/src/types/
  /analytics.ts                  # Analytics-specific types
  /database.ts                   # Content types
```

## Key Features

1. **Overview Dashboard** (`/analytics`) - KPIs, trend charts, highlights, recent sessions
2. **Users** (`/analytics/users`) - User list with segments (power, active, new, dormant, converted)
3. **User Detail** (`/analytics/users/[id]`) - User stats, session history
4. **Session Journey** (`/analytics/sessions/[id]`) - Visual timeline of events
5. **Content** (`/analytics/content`) - Top videos, places, creators by engagement
6. **Conversion** (`/analytics/conversion`) - Funnel visualization, platform breakdown
7. **Health** (`/analytics/health`) - Problems, good signs, feature adoption

## Commands

```bash
npm run dev      # Start dev server
npm run build    # Production build
npm run lint     # Run ESLint
```

## Environment Variables

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

## Notes

- Edge functions can be created in Supabase for heavy aggregations
- All queries should filter by date range for performance
- Session journey should show human-readable labels (video names, place names)
