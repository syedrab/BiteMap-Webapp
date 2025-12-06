import { Suspense } from 'react';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { CreatorCard } from '@/components/creator/creator-card';
import { Skeleton } from '@/components/ui/skeleton';
import { createClient } from '@/lib/supabase/server';
import type { CreatorWithProfile } from '@/types/database';

async function getCreators(search?: string) {
  const supabase = await createClient();

  let query = supabase
    .from('Creator')
    .select(`
      *,
      profiles:Creator_Profile(*)
    `)
    .eq('status', true)
    .order('name', { ascending: true });

  if (search) {
    query = query.or(`name.ilike.%${search}%,full_name.ilike.%${search}%`);
  }

  const { data, error } = await query.limit(100);

  if (error) {
    console.error('Failed to fetch creators:', error);
    return [];
  }

  return data as CreatorWithProfile[];
}

interface CreatorsPageProps {
  searchParams: Promise<{ q?: string }>;
}

export default async function CreatorsPage({ searchParams }: CreatorsPageProps) {
  const { q: search } = await searchParams;
  const creators = await getCreators(search);

  return (
    <div className="container py-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold">Food Creators</h1>
          <p className="text-muted-foreground mt-1">
            Discover trusted food content creators
          </p>
        </div>

        {/* Search */}
        <form className="relative w-full md:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            name="q"
            defaultValue={search}
            placeholder="Search creators..."
            className="pl-9"
          />
        </form>
      </div>

      {/* Results */}
      {search && (
        <p className="text-sm text-muted-foreground mb-4">
          {creators.length} result{creators.length !== 1 ? 's' : ''} for "{search}"
        </p>
      )}

      {/* Creators Grid */}
      {creators.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {creators.map((creator) => (
            <CreatorCard key={creator.id} creator={creator} />
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <p className="text-muted-foreground">
            {search ? 'No creators found matching your search.' : 'No creators found.'}
          </p>
        </div>
      )}
    </div>
  );
}
