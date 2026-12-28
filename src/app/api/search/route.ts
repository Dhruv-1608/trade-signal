import { NextRequest, NextResponse } from 'next/server';
import { searchSymbols } from '@/lib/market/search';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * GET /api/search?q=tata&limit=8
 *
 * Searches NSE/BSE equities and indices via Yahoo Finance, augmented with the
 * curated universe. Used by the symbol search combobox and command palette.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q') ?? '';
  const limitRaw = Number(searchParams.get('limit') ?? '8');
  const limit = Number.isFinite(limitRaw) ? Math.min(20, Math.max(1, Math.floor(limitRaw))) : 8;

  if (!q.trim()) {
    return NextResponse.json({ results: [] });
  }

  try {
    const results = await searchSymbols(q, limit);
    return NextResponse.json(
      { results },
      { headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120' } }
    );
  } catch {
    return NextResponse.json({ error: 'Search failed' }, { status: 500 });
  }
}
