import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const limit = parseInt(searchParams.get('limit') || '20');
  const offset = parseInt(searchParams.get('offset') || '0');
  const placeId = searchParams.get('placeId');
  const creatorId = searchParams.get('creatorId');
  const tags = searchParams.get('tags')?.split(',').filter(Boolean);

  const supabase = await createClient();

  let query = supabase
    .from('Videos')
    .select(`
      *,
      creator:Creator(*),
      place:Places(*)
    `)
    .eq('status', true)
    .order('created_at', { ascending: false });

  if (placeId) {
    query = query.eq('place_id', placeId);
  }

  if (creatorId) {
    query = query.eq('creator_id', creatorId);
  }

  if (tags && tags.length > 0) {
    query = query.contains('tags', tags);
  }

  query = query.range(offset, offset + limit - 1);

  const { data, error, count } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    data,
    count,
    page: Math.floor(offset / limit) + 1,
    pageSize: limit,
  });
}
