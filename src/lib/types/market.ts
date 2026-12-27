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
  dataSource: string;
  downloadDate: string;
  adjustmentMethodology: string;
  candles: OHLCV[];
}
