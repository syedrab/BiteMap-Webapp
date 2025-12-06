import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const limit = parseInt(searchParams.get('limit') || '20');

  const supabase = await createClient();

  const { data, error } = await supabase
    .from('Videos')
    .select(`
      *,
      creator:Creator(*),
      place:Places(*)
    `)
    .eq('status', true)
    .order('views', { ascending: false })
    .limit(limit);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data });
}
