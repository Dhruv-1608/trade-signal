/**
 * NSE equity universe supported by TradeSignal.
 *
 * `yahoo` is the ticker suffix used by the Yahoo Finance chart endpoint.
 * `sector` is used for exposure summaries and grouping in the UI.
 */
export interface UniverseEntry {
  symbol: string;
  name: string;
  exchange: 'NSE';
  sector: string;
  yahoo: string;
}

export const UNIVERSE: UniverseEntry[] = [
  {
    symbol: 'RELIANCE',
    name: 'Reliance Industries Ltd.',
    exchange: 'NSE',
    sector: 'Energy & Conglomerate',
    yahoo: 'RELIANCE.NS',
  },
  {
    symbol: 'TCS',
    name: 'Tata Consultancy Services Ltd.',
    exchange: 'NSE',
    sector: 'Information Technology',
    yahoo: 'TCS.NS',
  },
  {
    symbol: 'INFY',
    name: 'Infosys Limited',
    exchange: 'NSE',
    sector: 'Information Technology',
    yahoo: 'INFY.NS',
  },
  {
    symbol: 'HDFCBANK',
    name: 'HDFC Bank Limited',
    exchange: 'NSE',
    sector: 'Financial Services',
    yahoo: 'HDFCBANK.NS',
  },
  {
    symbol: 'ICICIBANK',
    name: 'ICICI Bank Limited',
    exchange: 'NSE',
    sector: 'Financial Services',
    yahoo: 'ICICIBANK.NS',
  },
  {
    symbol: 'SBIN',
    name: 'State Bank of India',
    exchange: 'NSE',
    sector: 'Financial Services',
    yahoo: 'SBIN.NS',
  },
  {
    symbol: 'BHARTIARTL',
    name: 'Bharti Airtel Limited',
    exchange: 'NSE',
    sector: 'Telecom',
    yahoo: 'BHARTIARTL.NS',
  },
  {
    symbol: 'ITC',
    name: 'ITC Limited',
    exchange: 'NSE',
    sector: 'Consumer Staples',
    yahoo: 'ITC.NS',
  },
  {
    symbol: 'LT',
    name: 'Larsen & Toubro Limited',
    exchange: 'NSE',
    sector: 'Capital Goods',
    yahoo: 'LT.NS',
  },
  {
    symbol: 'AXISBANK',
    name: 'Axis Bank Limited',
    exchange: 'NSE',
    sector: 'Financial Services',
    yahoo: 'AXISBANK.NS',
  },
  {
    symbol: 'MARUTI',
    name: 'Maruti Suzuki India Limited',
    exchange: 'NSE',
    sector: 'Automobile',
    yahoo: 'MARUTI.NS',
  },
  {
    symbol: 'TITAN',
    name: 'Titan Company Limited',
    exchange: 'NSE',
    sector: 'Consumer Discretionary',
    yahoo: 'TITAN.NS',
  },
  {
    symbol: 'ASIANPAINT',
    name: 'Asian Paints Limited',
    exchange: 'NSE',
    sector: 'Materials',
    yahoo: 'ASIANPAINT.NS',
  },
  {
    symbol: 'SUNPHARMA',
    name: 'Sun Pharmaceutical Industries Ltd.',
    exchange: 'NSE',
    sector: 'Healthcare',
    yahoo: 'SUNPHARMA.NS',
  },
  {
    symbol: 'BAJFINANCE',
    name: 'Bajaj Finance Limited',
    exchange: 'NSE',
    sector: 'Financial Services',
    yahoo: 'BAJFINANCE.NS',
  },
  {
    symbol: 'NIFTY50',
    name: 'NIFTY 50 Index',
    exchange: 'NSE',
    sector: 'Index',
    yahoo: '^NSEI',
  },
];

const BY_SYMBOL = new Map(UNIVERSE.map((u) => [u.symbol, u]));

export function getUniverse(): UniverseEntry[] {
  return UNIVERSE;
}

export function getUniverseEntry(symbol: string): UniverseEntry | undefined {
  return BY_SYMBOL.get(symbol.toUpperCase());
}

export function isSupportedSymbol(symbol: string): boolean {
  return BY_SYMBOL.has(symbol.toUpperCase());
}

/** Symbols that are tradeable equities (excludes benchmark indices). */
export function getTradableSymbols(): UniverseEntry[] {
  return UNIVERSE.filter((u) => u.sector !== 'Index');
}

/** Default watchlist order shown in the dashboard scan table. */
export function getSupportedSymbols(): string[] {
  return UNIVERSE.map((u) => u.symbol);
}
