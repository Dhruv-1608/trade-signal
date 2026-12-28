import { NextResponse } from 'next/server';
import { getMarketDataset } from '@/lib/market/yahoo';
import { getUniverse, getTradableSymbols } from '@/lib/market/universe';
import { buildScanRow, ScanRow } from '@/lib/trading/analyze';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const MAX_CONCURRENCY = 4;

/** Runs an async mapper with a bounded concurrency limit. */
async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  mapper: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;

  async function worker() {
    while (cursor < items.length) {
      const index = cursor++;
      results[index] = await mapper(items[index]);
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return results;
}

/**
 * GET /api/scan?includeIndex=true
 * Computes the deterministic five-factor snapshot for every supported symbol so
 * the dashboard can rank opportunities in a single request.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const includeIndex = searchParams.get('includeIndex') === 'true';

  const entries = includeIndex ? getUniverse() : getTradableSymbols();

  try {
    const rows = await mapWithConcurrency(entries, MAX_CONCURRENCY, async (entry) => {
      try {
        const { dataset, live } = await getMarketDataset(entry.symbol, '2y');
        return buildScanRow(
          entry.symbol,
          entry.name,
          entry.sector,
          entry.sector === 'Index',
          dataset.candles,
          live
        );
      } catch {
        return null;
      }
    });

    const filtered = rows.filter((r): r is ScanRow => r !== null);
    filtered.sort((a, b) => b.compositeScore - a.compositeScore);

    return NextResponse.json(
      {
        rows: filtered,
        meta: {
          scannedAt: new Date().toISOString(),
          total: filtered.length,
          liveCount: filtered.filter((r) => r.isLive).length,
        },
      },
      { headers: { 'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300' } }
    );
  } catch {
    return NextResponse.json({ error: 'Scan failed' }, { status: 500 });
  }
}
