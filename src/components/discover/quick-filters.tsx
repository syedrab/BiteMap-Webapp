'use client';

import { useState } from 'react';
import { TrendingUp, MapPin, Clock, DollarSign } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const filters = [
  { id: 'trending', label: 'Trending', icon: TrendingUp },
  { id: 'nearby', label: 'Nearby', icon: MapPin },
  { id: 'open-now', label: 'Open Now', icon: Clock },
  { id: 'under-15', label: 'Under $15', icon: DollarSign },
];

export function QuickFilters() {
  const [activeFilters, setActiveFilters] = useState<string[]>(['trending']);

  const toggleFilter = (id: string) => {
    setActiveFilters((prev) =>
      prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]
    );
  };

  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
      {filters.map((filter) => {
        const Icon = filter.icon;
        const isActive = activeFilters.includes(filter.id);

        return (
          <button
            key={filter.id}
            onClick={() => toggleFilter(filter.id)}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-colors whitespace-nowrap',
              isActive
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted hover:bg-muted/80 text-muted-foreground'
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            {filter.label}
          </button>
        );
      })}
    </div>
  );
}
