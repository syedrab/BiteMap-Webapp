import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q');
  const limit = parseInt(searchParams.get('limit') || '10');

  if (!query || query.length < 2) {
    return NextResponse.json({
      places: [],
      creators: [],
      videos: [],
    });
  }

  const supabase = await createClient();
  const searchTerm = `%${query}%`;

  const [placesResult, creatorsResult, videosResult] = await Promise.all([
    supabase
      .from('Places')
      .select('*')
      .or(`name.ilike.${searchTerm},address.ilike.${searchTerm}`)
      .limit(limit),
    supabase
      .from('Creator')
      .select(`*, profiles:Creator_Profile(*)`)
      .eq('status', true)
      .or(`name.ilike.${searchTerm},full_name.ilike.${searchTerm}`)
      .limit(limit),
    supabase
      .from('Videos')
      .select(`*, creator:Creator(*), place:Places(*)`)
      .eq('status', true)
      .or(`caption.ilike.${searchTerm},keywords.ilike.${searchTerm}`)
      .limit(limit),
  ]);

  return NextResponse.json({
    places: placesResult.data || [],
    creators: creatorsResult.data || [],
    videos: videosResult.data || [],
  });
}
