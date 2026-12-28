import { NextRequest, NextResponse } from 'next/server';
import {
  getMarketDataset,
  isValidSymbolFormat,
  normalizeSymbolInput,
  UnknownSymbolError,
} from '@/lib/market/yahoo';
import { listUniverse } from '@/lib/market/yahoo';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const ALLOWED_RANGES = new Set(['1y', '2y', '3y', '5y', '10y']);

/**
 * GET /api/market?symbol=RELIANCE&range=5y
 *
 * Resolves ANY NSE/BSE ticker or index (e.g. RELIANCE, TCS, INFY, ^NSEI,
 * INFY.BO) and returns a validated daily OHLCV dataset. If the symbol cannot be
 * resolved upstream, `meta.live` is false and the dataset is a clearly-labelled
 * deterministic simulation.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawSymbol = searchParams.get('symbol') ?? '';
  const range = searchParams.get('range') ?? '5y';
  const symbol = normalizeSymbolInput(rawSymbol);

  if (!symbol) {
    return NextResponse.json(
      { error: 'Missing required query parameter: symbol', universe: listUniverse() },
      { status: 400 }
    );
  }

  if (!isValidSymbolFormat(symbol)) {
    return NextResponse.json(
      { error: `Invalid symbol format: ${rawSymbol}` },
      { status: 400 }
    );
  }

  if (!ALLOWED_RANGES.has(range)) {
    return NextResponse.json(
      {
        error: `Unsupported range: ${range}. Allowed: ${Array.from(ALLOWED_RANGES).join(', ')}`,
      },
      { status: 400 }
    );
  }

  try {
    const { dataset, live, cached, stale, resolved } = await getMarketDataset(symbol, range);
    return NextResponse.json(
      {
        dataset,
        resolved,
        meta: {
          live,
          cached,
          stale: stale === true,
          fetchedAt: new Date().toISOString(),
          candles: dataset.candles.length,
        },
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300',
        },
      }
    );
  } catch (error) {
    if (error instanceof UnknownSymbolError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    return NextResponse.json({ error: 'Failed to load market dataset' }, { status: 500 });
  }
}
