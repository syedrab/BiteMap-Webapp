import { Suspense } from 'react';
import { HeroSection } from '@/components/discover/hero-section';
import { CategoryRow } from '@/components/discover/category-row';
import { QuickFilters } from '@/components/discover/quick-filters';
import { Skeleton } from '@/components/ui/skeleton';

// Categories to display on the discover page
const categories = [
  { id: 'trending', name: 'Trending Near You', type: 'dynamic' as const },
  { id: 'new', name: 'New This Week', type: 'dynamic' as const },
  { id: 'pizza', name: 'Pizza', type: 'cuisine' as const },
  { id: 'tacos', name: 'Tacos & Mexican', type: 'cuisine' as const },
  { id: 'sushi', name: 'Sushi & Japanese', type: 'cuisine' as const },
  { id: 'bbq', name: 'BBQ', type: 'cuisine' as const },
  { id: 'vietnamese', name: 'Vietnamese', type: 'cuisine' as const },
  { id: 'indian', name: 'Indian', type: 'cuisine' as const },
  { id: 'halal', name: 'Halal', type: 'dietary' as const },
  { id: 'vegetarian', name: 'Vegetarian', type: 'dietary' as const },
  { id: 'date-night', name: 'Date Night', type: 'context' as const },
  { id: 'late-night', name: 'Late Night', type: 'context' as const },
  { id: 'brunch', name: 'Brunch', type: 'context' as const },
];

function CategoryRowSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-6 w-40" />
      <div className="flex gap-4 overflow-hidden">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex-shrink-0 w-48">
            <Skeleton className="aspect-[9/16] rounded-lg" />
            <Skeleton className="h-4 w-full mt-2" />
            <Skeleton className="h-3 w-24 mt-1" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DiscoverPage() {
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <Suspense fallback={<Skeleton className="h-[400px] w-full" />}>
        <HeroSection />
      </Suspense>

      {/* Quick Filters */}
      <div className="container py-4">
        <QuickFilters />
      </div>

      {/* Category Rows */}
      <div className="container pb-12 space-y-10">
        {categories.map((category) => (
          <Suspense key={category.id} fallback={<CategoryRowSkeleton />}>
            <CategoryRow category={category} />
          </Suspense>
        ))}
      </div>
    </div>
  );
}
