import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  candidateYahooSymbols,
  isValidSymbolFormat,
  normalizeSymbolInput,
} from '../lib/market/yahoo';
import { searchUniverse, searchSymbols, clearSearchCache } from '../lib/market/search';

describe('Symbol normalization & resolution', () => {
  it('normalizes user input', () => {
    expect(normalizeSymbolInput(' reliance ')).toBe('RELIANCE');
    expect(normalizeSymbolInput('infy.bo')).toBe('INFY.BO');
    expect(normalizeSymbolInput('^nsei')).toBe('^NSEI');
  });

  it('validates ticker formats', () => {
    expect(isValidSymbolFormat('RELIANCE')).toBe(true);
    expect(isValidSymbolFormat('^NSEI')).toBe(true);
    expect(isValidSymbolFormat('INFY.BO')).toBe(true);
    expect(isValidSymbolFormat('BAD SYMBOL')).toBe(false);
    expect(isValidSymbolFormat('')).toBe(false);
    expect(isValidSymbolFormat('TOOLONGTICKERNAME123456')).toBe(false);
  });

  it('maps known universe symbols to their Yahoo ticker', () => {
    expect(candidateYahooSymbols('RELIANCE')).toEqual(['RELIANCE.NS']);
    expect(candidateYahooSymbols('NIFTY50')).toEqual(['^NSEI']);
  });

  it('tries NSE then BSE then bare for unknown tickers', () => {
    expect(candidateYahooSymbols('WIPRO')).toEqual(['WIPRO.NS', 'WIPRO.BO', 'WIPRO']);
  });

  it('explicit .BO falls back to .NS then bare', () => {
    expect(candidateYahooSymbols('INFY.BO')).toEqual(['INFY.BO', 'INFY.NS', 'INFY']);
  });

  it('indices pass through untouched', () => {
    expect(candidateYahooSymbols('^NSEBANK')).toEqual(['^NSEBANK']);
  });
});

describe('Universe search', () => {
  it('matches by symbol, name and sector', () => {
    expect(searchUniverse('TCS').some((r) => r.symbol === 'TCS')).toBe(true);
    expect(searchUniverse('infosys').some((r) => r.symbol === 'INFY')).toBe(true);
    expect(searchUniverse('nifty').length).toBeGreaterThan(0);
  });

  it('returns empty for a blank query', () => {
    expect(searchUniverse('   ')).toEqual([]);
  });

  it('marks indices correctly', () => {
    const nifty = searchUniverse('NIFTY50').find((r) => r.symbol === 'NIFTY50');
    expect(nifty?.isIndex).toBe(true);
  });
});

describe('Remote search merging', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    clearSearchCache();
  });

  it('merges Yahoo results and keeps NSE/BSE listings only', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        quotes: [
          { symbol: 'TCS.NS', longname: 'Tata Consultancy Services Limited', exchange: 'NSI', exchDisp: 'NSE', quoteType: 'EQUITY' },
          { symbol: 'TATASTEEL.NS', longname: 'Tata Steel Limited', exchange: 'NSI', exchDisp: 'NSE', quoteType: 'EQUITY' },
          { symbol: 'TATAMOTORS', longname: 'Tata Motors ADR', exchange: 'NYQ', exchDisp: 'NYSE', quoteType: 'EQUITY' },
        ],
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const results = await searchSymbols('tata', 8);
    const symbols = results.map((r) => r.symbol);

    expect(symbols).toContain('TCS');
    expect(symbols).toContain('TATASTEEL');
    // US ADR listing must be excluded
    expect(results.some((r) => r.exchange === 'NYSE')).toBe(false);
    // TCS comes from the curated universe, de-duplicated
    expect(results.filter((r) => r.symbol === 'TCS')).toHaveLength(1);
  });

  it('falls back to the universe when the upstream search fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')));
    const results = await searchSymbols('hdfc', 8);
    expect(results.some((r) => r.symbol === 'HDFCBANK')).toBe(true);
  });

  it('caches identical queries', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ quotes: [] }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await searchSymbols('wipro', 8);
    const callsAfterFirst = fetchMock.mock.calls.length;
    await searchSymbols('wipro', 8);
    expect(fetchMock.mock.calls.length).toBe(callsAfterFirst);
  });
});
