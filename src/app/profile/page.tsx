import { redirect } from 'next/navigation';
import Link from 'next/link';
import { User, Bookmark, Heart, Clock, Settings, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { createClient } from '@/lib/supabase/server';
import { SavedPlacesTab } from '@/components/profile/saved-places-tab';
import { LikedVideosTab } from '@/components/profile/liked-videos-tab';
import { WatchHistoryTab } from '@/components/profile/watch-history-tab';

export default async function ProfilePage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  return (
    <div className="container py-8">
      {/* Profile Header */}
      <div className="flex flex-col md:flex-row items-center md:items-start gap-6 mb-8">
        <Avatar className="h-24 w-24">
          <AvatarImage src={user.user_metadata?.avatar_url} />
          <AvatarFallback className="text-2xl">
            {user.email?.charAt(0).toUpperCase() || 'U'}
          </AvatarFallback>
        </Avatar>

        <div className="flex-1 text-center md:text-left">
          <h1 className="text-2xl font-bold">
            {user.user_metadata?.full_name || 'User'}
          </h1>
          <p className="text-muted-foreground">{user.email}</p>

          <div className="flex items-center justify-center md:justify-start gap-2 mt-4">
            <Button variant="outline" size="sm" asChild>
              <Link href="/profile/settings">
                <Settings className="h-4 w-4 mr-2" />
                Settings
              </Link>
            </Button>
          </div>
        </div>
      </div>

      <Separator className="mb-8" />

      {/* Content Tabs */}
      <Tabs defaultValue="saves" className="w-full">
        <TabsList className="w-full justify-start mb-6">
          <TabsTrigger value="saves" className="flex items-center gap-2">
            <Bookmark className="h-4 w-4" />
            Saved Places
          </TabsTrigger>
          <TabsTrigger value="likes" className="flex items-center gap-2">
            <Heart className="h-4 w-4" />
            Liked Videos
          </TabsTrigger>
          <TabsTrigger value="history" className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Watch History
          </TabsTrigger>
        </TabsList>

        <TabsContent value="saves">
          <SavedPlacesTab userId={user.id} />
        </TabsContent>

        <TabsContent value="likes">
          <LikedVideosTab userId={user.id} />
        </TabsContent>

        <TabsContent value="history">
          <WatchHistoryTab userId={user.id} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
