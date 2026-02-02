# BiteMap Analytics Dashboard
## Product Requirements Document — v2.0

| Field | Value |
|-------|-------|
| Owner | Mohib Rahman |
| Updated | December 2024 |
| Status | In Development |
| Stack | Next.js, TypeScript, Supabase, Tailwind, shadcn/ui |

---

## Executive Summary

Internal analytics dashboard for the BiteMap iOS app. Built for a solo founder / small team to understand user behavior, track growth, and make product decisions.

**Not a data analytics platform.** This is a founder's tool — answers real questions, surfaces insights, highlights problems.

---

## Core Questions This Dashboard Answers

| Question | Page |
|----------|------|
| "How's my app doing today?" | Overview |
| "Who's using it?" | Users |
| "What did this user do?" | Session Journey |
| "What content works?" | Content |
| "Are people ordering food?" | Conversion |
| "What should I fix?" | Health |

---

## Data Model

### Primary Table: `user_activity`

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| user_id | UUID | User identifier |
| action | string | Event type |
| action_category | string | Category |
| context | JSON | Metadata (video_id, place_id, etc.) |
| timestamp | timestamp | When event occurred |
| session_id | UUID | Groups events into sessions |
| device_platform | string | iOS |
| app_version | string | 1.0.4, etc. |
| duration_ms | number | Duration for timed events |

### Supporting Tables
- `Videos`, `Places`, `Creator` — for enriching context
- `user_saved`, `user_watched` — additional user data

---

## Pages

### 1. Overview (`/analytics`)

The daily check. Open every morning, know your app's state in 30 seconds.

**KPI Cards:**
- Active users today (vs yesterday, vs last week)
- Sessions today
- Conversions today

**Charts:**
- Users over last 30 days (line chart)
- Sessions over last 30 days

**Highlights This Week:**
- Engaged users (5+ videos watched)
- Conversions
- Returning users
- Feature adoption highlights

**Needs Attention:**
- Bounce rate (sessions < 30s)
- Underused features
- Dormant users

---

### 2. Users (`/analytics/users`)

All users with stats. Click to drill down.

**Table Columns:**
- User ID (truncated, clickable)
- First Seen
- Last Active
- Sessions
- Type (🔥 Power, ✓ Active, 😴 Dormant, 🆕 New, 💰 Converted)

**User Segments (auto-calculated):**
- Power: 10+ sessions
- Active: Used in last 7 days
- Dormant: No activity in 14+ days
- New: First seen in last 7 days
- Converted: Has order tap event

**Features:**
- Search by user_id
- Filter by segment
- Sort by any column

---

### 3. User Detail (`/analytics/users/[id]`)

Everything about one user.

**Header:**
- User ID
- Segment badge
- First seen / Last active
- App version

**Stats:**
- Total sessions
- Videos watched
- Places viewed
- Saves / Likes
- Conversions (uber_eats_tap, etc.)

**Session List:**
- Date/time
- Event count
- Duration
- Summary (video→map→uber ✓)
- Click → journey view

---

### 4. Session Journey (`/analytics/sessions/[id]`)

Visual timeline of a single session. The "replay" view.

**Header:**
- Session date/time
- User ID
- Duration
- Event count

**Timeline:**
Vertical timeline, each event shows:
- Timestamp
- Action (human readable)
- Category badge (color coded)
- Context: video title, place name, creator name
- Duration if applicable
- Conversion highlighted with 🎉

---

### 5. Content (`/analytics/content`)

What content drives engagement.

**Sections:**
- Top Videos (by views)
- Top Videos (by conversions)
- Top Places (by views, saves)
- Top Creators (by video views)

**Each item shows:**
- Title/name
- View count
- Save/like count
- Conversion count

---

### 6. Conversion (`/analytics/conversion`)

The money metrics. Are users ordering food?

**Funnel Visualization:**
```
Sessions (100%)
    ↓
Watched video (X%)
    ↓
Viewed place (X%)
    ↓
Order tap (X%) ← conversion rate
```

**Breakdown:**
- Uber Eats taps
- DoorDash taps
- OpenTable taps

**Trend:**
- Conversions per week chart
- Conversion rate over time

---

### 7. Health (`/analytics/health`)

Problems to fix. Opportunities to grab.

**Problems (⚠️):**
- High bounce rate sessions
- Underused features
- Dormant users count

**Good Signs (✓):**
- Conversion rate trends
- Power user count
- Healthy session duration

**Insights (💡):**
- Correlations (e.g., "users who watch 3+ videos convert 4x more")
- Feature impact

**Feature Adoption Bar Chart:**
- Feed: 95%
- Video: 85%
- Map: 67%
- Save: 42%
- Creator profile: 8%
- etc.

---

## Navigation

Sidebar:
- Overview
- Users
- Content
- Conversion
- Health

Breadcrumbs for drill-down:
- Users → User abc123 → Session xyz789

---

## Technical Notes

### Queries (via Supabase)
- Aggregate queries with date filters
- Consider Edge Functions for heavy calculations
- Join context JSON fields to content tables

### Session Definition
- Grouped by `session_id` from iOS
- Duration = last_event - first_event

### User Segments
- Calculated client-side or via Edge Function
- Based on session count and last_active

---

## Component Library

shadcn/ui:
- Card, Table, Badge, Button
- Tabs, Select, Input
- Custom: Timeline component

Charts:
- Recharts for line/bar/pie charts
- Custom funnel visualization

---

*End of Document*
