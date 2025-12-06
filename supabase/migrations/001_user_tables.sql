-- User Saved Places table
CREATE TABLE IF NOT EXISTS "Saved_Places" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    place_id UUID NOT NULL REFERENCES "Places"(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE(user_id, place_id)
);

-- User Liked Videos table
CREATE TABLE IF NOT EXISTS "Liked_Videos" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    video_id UUID NOT NULL REFERENCES "Videos"(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE(user_id, video_id)
);

-- User Watch History table
CREATE TABLE IF NOT EXISTS "Watch_History" (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    video_id UUID NOT NULL REFERENCES "Videos"(id) ON DELETE CASCADE,
    watched_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    watch_duration INTEGER DEFAULT 0
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_saved_places_user_id ON "Saved_Places"(user_id);
CREATE INDEX IF NOT EXISTS idx_saved_places_place_id ON "Saved_Places"(place_id);
CREATE INDEX IF NOT EXISTS idx_liked_videos_user_id ON "Liked_Videos"(user_id);
CREATE INDEX IF NOT EXISTS idx_liked_videos_video_id ON "Liked_Videos"(video_id);
CREATE INDEX IF NOT EXISTS idx_watch_history_user_id ON "Watch_History"(user_id);
CREATE INDEX IF NOT EXISTS idx_watch_history_watched_at ON "Watch_History"(watched_at DESC);

-- Enable Row Level Security
ALTER TABLE "Saved_Places" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Liked_Videos" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Watch_History" ENABLE ROW LEVEL SECURITY;

-- RLS Policies for Saved_Places
CREATE POLICY "Users can view their own saved places"
    ON "Saved_Places" FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own saved places"
    ON "Saved_Places" FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own saved places"
    ON "Saved_Places" FOR DELETE
    USING (auth.uid() = user_id);

-- RLS Policies for Liked_Videos
CREATE POLICY "Users can view their own liked videos"
    ON "Liked_Videos" FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own liked videos"
    ON "Liked_Videos" FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own liked videos"
    ON "Liked_Videos" FOR DELETE
    USING (auth.uid() = user_id);

-- RLS Policies for Watch_History
CREATE POLICY "Users can view their own watch history"
    ON "Watch_History" FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own watch history"
    ON "Watch_History" FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own watch history"
    ON "Watch_History" FOR DELETE
    USING (auth.uid() = user_id);
