import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const limit = parseInt(searchParams.get('limit') || '100');
  const north = parseFloat(searchParams.get('north') || '90');
  const south = parseFloat(searchParams.get('south') || '-90');
  const east = parseFloat(searchParams.get('east') || '180');
  const west = parseFloat(searchParams.get('west') || '-180');

  const supabase = await createClient();

  let query = supabase
    .from('Places')
    .select(`
      *,
      videos:Videos(creator_id)
    `)
    .not('latitude', 'is', null)
    .not('longitude', 'is', null)
    .gte('latitude', south)
    .lte('latitude', north)
    .gte('longitude', west)
    .lte('longitude', east)
    .limit(limit);

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Calculate unique creator count for each place
  const placesWithCounts = (data || []).map((place) => {
    const creatorIds = new Set(
      place.videos?.map((v: { creator_id: string }) => v.creator_id) || []
    );
    return {
      ...place,
      creator_count: creatorIds.size,
      videos: undefined,
    };
  });

  return NextResponse.json({ data: placesWithCounts });
}
