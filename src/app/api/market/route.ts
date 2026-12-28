import { NextRequest, NextResponse } from 'next/server';
import { getMarketDataset, listUniverse, UnknownSymbolError } from '@/lib/market/yahoo';
import { isSupportedSymbol } from '@/lib/market/universe';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const ALLOWED_RANGES = new Set(['1y', '2y', '3y', '5y', '10y']);

/**
 * GET /api/market?symbol=RELIANCE&range=5y
 * Returns a validated daily OHLCV dataset for a supported NSE symbol.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const symbol = (searchParams.get('symbol') ?? '').toUpperCase();
  const range = searchParams.get('range') ?? '5y';

  if (!symbol) {
    return NextResponse.json(
      { error: 'Missing required query parameter: symbol', universe: listUniverse() },
      { status: 400 }
    );
  }

  if (!isSupportedSymbol(symbol)) {
    return NextResponse.json(
      { error: `Unsupported symbol: ${symbol}`, universe: listUniverse() },
      { status: 404 }
    );
  }

  if (!ALLOWED_RANGES.has(range)) {
    return NextResponse.json(
      { error: `Unsupported range: ${range}. Allowed: ${Array.from(ALLOWED_RANGES).join(', ')}` },
      { status: 400 }
    );
  }

  try {
    const { dataset, live, cached } = await getMarketDataset(symbol, range);
    return NextResponse.json(
      {
        dataset,
        meta: {
          live,
          cached,
          fetchedAt: new Date().toISOString(),
          candles: dataset.candles.length,
        },
      },
      {
        headers: {
          // Cache at the edge briefly; the upstream layer already TTL-caches.
          'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300',
        },
      }
    );
  } catch (error) {
    if (error instanceof UnknownSymbolError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    return NextResponse.json(
      { error: 'Failed to load market dataset' },
      { status: 500 }
    );
  }
}
