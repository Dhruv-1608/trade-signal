export interface OHLCV {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  adjustedClose?: number;
}

export interface StockDataset {
  symbol: string;
  name: string;
  exchange: string;
  sector?: string;
  dataSource: string;
  downloadDate: string;
  adjustmentMethodology: string;
  /** True when candles came from a live upstream feed rather than the synthetic fallback. */
  isLive?: boolean;
  currency?: string;
  previousClose?: number;
  candles: OHLCV[];
}

export interface DatasetMeta {
  symbol: string;
  name: string;
  sector: string;
  isIndex: boolean;
}
