'use client';

import { useState } from 'react';
import { Filter, ChevronDown, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { MapFilters as MapFiltersType } from '@/types/database';
import { cn } from '@/lib/utils';

interface MapFiltersProps {
  filters: MapFiltersType;
  onFiltersChange: (filters: MapFiltersType) => void;
}

const cuisineOptions = [
  'Mexican', 'Italian', 'Asian', 'American', 'Indian',
  'Japanese', 'Chinese', 'Thai', 'Vietnamese', 'Korean',
  'Mediterranean', 'BBQ', 'Pizza', 'Burgers', 'Seafood',
];

const dietaryOptions = ['Halal', 'Vegetarian', 'Vegan', 'Gluten-Free'];

const priceOptions = [
  { value: 1, label: '$' },
  { value: 2, label: '$$' },
  { value: 3, label: '$$$' },
  { value: 4, label: '$$$$' },
];

export function MapFilters({ filters, onFiltersChange }: MapFiltersProps) {
  const [isOpen, setIsOpen] = useState(false);

  const toggleCuisine = (cuisine: string) => {
    const newCuisines = filters.cuisines.includes(cuisine)
      ? filters.cuisines.filter((c) => c !== cuisine)
      : [...filters.cuisines, cuisine];
    onFiltersChange({ ...filters, cuisines: newCuisines });
  };

  const toggleDietary = (dietary: string) => {
    const newDietary = filters.dietary.includes(dietary)
      ? filters.dietary.filter((d) => d !== dietary)
      : [...filters.dietary, dietary];
    onFiltersChange({ ...filters, dietary: newDietary });
  };

  const togglePrice = (price: number) => {
    const newPriceRange = filters.priceRange.includes(price)
      ? filters.priceRange.filter((p) => p !== price)
      : [...filters.priceRange, price];
    onFiltersChange({ ...filters, priceRange: newPriceRange });
  };

  const clearFilters = () => {
    onFiltersChange({
      cuisines: [],
      priceRange: [],
      dietary: [],
      minCreatorCount: 1,
      creatorId: null,
      openNow: false,
    });
  };

  const activeFilterCount =
    filters.cuisines.length +
    filters.priceRange.length +
    filters.dietary.length +
    (filters.minCreatorCount > 1 ? 1 : 0) +
    (filters.openNow ? 1 : 0);

  const FilterContent = () => (
    <div className="space-y-6">
      {/* Cuisine Types */}
      <div>
        <h3 className="font-medium mb-3">Cuisine Type</h3>
        <div className="flex flex-wrap gap-2">
          {cuisineOptions.map((cuisine) => (
            <Badge
              key={cuisine}
              variant={filters.cuisines.includes(cuisine) ? 'default' : 'outline'}
              className="cursor-pointer"
              onClick={() => toggleCuisine(cuisine)}
            >
              {cuisine}
            </Badge>
          ))}
        </div>
      </div>

      <Separator />

      {/* Price Range */}
      <div>
        <h3 className="font-medium mb-3">Price Range</h3>
        <div className="flex gap-2">
          {priceOptions.map((option) => (
            <Button
              key={option.value}
              variant={filters.priceRange.includes(option.value) ? 'default' : 'outline'}
              size="sm"
              onClick={() => togglePrice(option.value)}
              className="flex-1"
            >
              {option.label}
            </Button>
          ))}
        </div>
      </div>

      <Separator />

      {/* Dietary */}
      <div>
        <h3 className="font-medium mb-3">Dietary</h3>
        <div className="flex flex-wrap gap-2">
          {dietaryOptions.map((dietary) => (
            <Badge
              key={dietary}
              variant={filters.dietary.includes(dietary) ? 'default' : 'outline'}
              className="cursor-pointer"
              onClick={() => toggleDietary(dietary)}
            >
              {dietary}
            </Badge>
          ))}
        </div>
      </div>

      <Separator />

      {/* Creator Coverage */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-medium">Min. Creator Coverage</h3>
          <span className="text-sm text-muted-foreground">
            {filters.minCreatorCount}+ creators
          </span>
        </div>
        <Slider
          value={[filters.minCreatorCount]}
          onValueChange={([value]) =>
            onFiltersChange({ ...filters, minCreatorCount: value })
          }
          min={1}
          max={10}
          step={1}
          className="w-full"
        />
      </div>

      <Separator />

      {/* Open Now */}
      <div className="flex items-center justify-between">
        <h3 className="font-medium">Open Now</h3>
        <Switch
          checked={filters.openNow}
          onCheckedChange={(checked) =>
            onFiltersChange({ ...filters, openNow: checked })
          }
        />
      </div>

      {/* Clear Filters */}
      {activeFilterCount > 0 && (
        <>
          <Separator />
          <Button variant="outline" className="w-full" onClick={clearFilters}>
            Clear All Filters
          </Button>
        </>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <div className="hidden md:block w-72 border-r bg-background">
        <div className="p-4 border-b">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold flex items-center gap-2">
              <Filter className="h-4 w-4" />
              Filters
            </h2>
            {activeFilterCount > 0 && (
              <Badge variant="secondary">{activeFilterCount}</Badge>
            )}
          </div>
        </div>
        <ScrollArea className="h-[calc(100vh-64px-57px)]">
          <div className="p-4">
            <FilterContent />
          </div>
        </ScrollArea>
      </div>

      {/* Mobile Filter Button */}
      <div className="md:hidden absolute bottom-20 left-4 z-10">
        <Sheet open={isOpen} onOpenChange={setIsOpen}>
          <SheetTrigger asChild>
            <Button className="shadow-lg">
              <Filter className="h-4 w-4 mr-2" />
              Filters
              {activeFilterCount > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {activeFilterCount}
                </Badge>
              )}
            </Button>
          </SheetTrigger>
          <SheetContent side="bottom" className="h-[80vh]">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                <Filter className="h-4 w-4" />
                Filters
              </SheetTitle>
            </SheetHeader>
            <ScrollArea className="h-full py-4">
              <FilterContent />
            </ScrollArea>
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}
